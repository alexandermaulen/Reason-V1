import test from "node:test";
import assert from "node:assert/strict";
import { snapBarsFor, snapBarFor, laneBarFromPointer } from "../src/core/playlist-model.js";

test("Reason snap values map musical divisions to bar fractions", () => {
  assert.equal(snapBarsFor("1/4"), 0.25);
  assert.equal(snapBarsFor("1/8"), 0.125);
  assert.equal(snapBarsFor("1/16"), 0.0625);
  assert.equal(snapBarsFor("1/32"), 0.03125);
  assert.equal(snapBarsFor("OFF"), 0);
});

test("snap rounds to the selected grid and OFF preserves free placement", () => {
  assert.equal(snapBarFor(0.13, "1/8"), 0.125);
  assert.equal(snapBarFor(0.14, "1/8"), 0.125);
  assert.equal(snapBarFor(0.14, "OFF"), 0.14);
  assert.equal(snapBarFor(-1, "1/16"), 0);
});

test("Pencil pointer position uses the scrolled lane rectangle exactly once", () => {
  // A lane at -400px after scrolling: pointer at -176px is bar 2 at 112px/bar.
  assert.equal(laneBarFromPointer(-176, -400, 112, 1), 2);
  // Zoom is included in the conversion.
  assert.equal(laneBarFromPointer(48, -400, 112, 2), 2);
});

test("Pencil pointer geometry rejects invalid dimensions", () => {
  assert.throws(() => laneBarFromPointer(10, 0, 0, 1), RangeError);
  assert.throws(() => laneBarFromPointer(10, 0, 112, 0), RangeError);
});

import { createClip, moveClip, resizeClip, splitClip, duplicateClip, toggleClipMute, eraseClip } from "../src/core/playlist-model.js";

test("Pencil creates a clip in the target lane", () => {
  const lane = { clips: [] };
  const clip = { id: "c1", start: 0, length: 1, kind: "notes" };
  assert.equal(createClip(lane, clip), clip);
  assert.deepEqual(lane.clips, [clip]);
});

test("Arrow movement applies the active Snap grid", () => {
  const clip = { id: "c1", start: 0 };
  assert.equal(moveClip(clip, 1.13, "1/8"), 1.125);
  assert.equal(clip.start, 1.125);
});

test("Razor splits a clip and preserves its total arrangement length", () => {
  const lane = { clips: [{ id: "c1", name: "Pattern", start: 2, length: 4, kind: "notes", notes: [{ n: 36, s: 0, l: 1 }, { n: 38, s: 3, l: 1 }] }] };
  const right = splitClip(lane, "c1", 4, "c2");
  assert.equal(lane.clips.length, 2);
  assert.equal(lane.clips[0].length, 2);
  assert.equal(right.start, 4);
  assert.equal(right.length, 2);
  assert.equal(right.id, "c2");
  assert.equal(right.notes[0].s, 1);
  assert.equal(splitClip(lane, "c1", 2.01, "c3"), null);

  const crossingLane = { clips: [{ id: "cross", name: "Crossing", start: 0, length: 4, notes: [{ n: 60, s: 1, l: 2 }] }] };
  const crossingRight = splitClip(crossingLane, "cross", 2, "cross-right");
  assert.equal(crossingLane.clips[0].notes[0].l, 1);
  assert.equal(crossingRight.notes[0].s, 0);
  assert.equal(crossingRight.notes[0].l, 1);
});

test("Mute toggles on and off", () => {
  const clip = { id: "c1" };
  assert.equal(toggleClipMute(clip), true);
  assert.equal(toggleClipMute(clip), false);
});

test("Eraser removes only the requested clip", () => {
  const lane = { clips: [{ id: "a" }, { id: "b" }] };
  assert.equal(eraseClip(lane, "a"), true);
  assert.deepEqual(lane.clips, [{ id: "b" }]);
  assert.equal(eraseClip(lane, "missing"), false);
});

import { createHistory } from "../src/core/playlist-model.js";

test("Undo and Redo restore clip snapshots and new checkpoints clear Redo", () => {
  let state = [{ id: "clip-a", start: 0 }];
  const history = createHistory(() => state, next => { state = next; });
  history.checkpoint();
  state[0].start = 2;
  assert.equal(history.undo(), true);
  assert.equal(state[0].start, 0);
  assert.equal(history.redo(), true);
  assert.equal(state[0].start, 2);
  history.checkpoint();
  state[0].start = 3;
  assert.equal(history.undo(), true);
  history.checkpoint();
  assert.equal(history.redo(), false);
});

import { snapBeatsFor, snapBeatFor, createNote, moveNote, resizeNote, setNoteVelocity, quantizeNotes, transposeNotes, toggleStep, setStepVelocity } from "../src/core/playlist-model.js";

test("MIDI snap converts Reason note divisions into quarter-note beats", () => {
  assert.equal(snapBeatsFor("1/4"), 1);
  assert.equal(snapBeatsFor("1/8"), 0.5);
  assert.equal(snapBeatsFor("1/16"), 0.25);
  assert.equal(snapBeatsFor("1/32"), 0.125);
  assert.equal(snapBeatFor(0.37, "1/16"), 0.25);
  assert.equal(snapBeatFor(0.37, "OFF"), 0.37);
});

test("MIDI notes can be created, moved and resized on the active grid", () => {
  const clip = { notes: [] };
  const note = createNote(clip, { n: 60, s: 0.37, l: 0.7, v: 90 }, "n1");
  assert.equal(note.n, 60);
  assert.equal(note.s, 0.37);
  moveNote(note, 1.13, 64, "1/8");
  assert.equal(note.s, 1);
  assert.equal(note.n, 64);
  assert.equal(resizeNote(note, 0.62, "1/8"), 0.5);
  assert.equal(clip.notes.length, 1);
});

test("MIDI velocity, quantize and transpose are bounded and selection-aware", () => {
  const notes = [
    { id: "a", n: 60, s: 0.37, l: 1, v: 80 },
    { id: "b", n: 127, s: 1.13, l: 1, v: 90 }
  ];
  assert.equal(setNoteVelocity(notes[0], 150), 127);
  assert.equal(quantizeNotes(notes, "1/8", ["a"]), 1);
  assert.equal(notes[0].s, 0.5);
  assert.equal(notes[1].s, 1.13);
  assert.equal(transposeNotes(notes, 2, ["b"]), 1);
  assert.equal(notes[1].n, 127);
  assert.equal(transposeNotes(notes, -12, ["a"]), 1);
  assert.equal(notes[0].n, 48);
});

test("MIDI note model rejects invalid structures and clamps pitch/velocity", () => {
  assert.throws(() => createNote(null, {}, "n"), TypeError);
  const clip = { notes: [] };
  const note = createNote(clip, { n: 200, s: -1, l: 0, v: 0 }, "n2");
  assert.equal(note.n, 127);
  assert.equal(note.s, 0);
  assert.equal(note.v, 86);
});


test("Step Sequencer toggles sixteenth steps into the shared MIDI note clip", () => {
  const clip = { notes: [] };
  assert.equal(toggleStep(clip, 36, 0), true);
  assert.deepEqual(clip.notes[0], { id: "step-36-0", n: 36, s: 0, l: 0.25, v: 100 });
  assert.equal(toggleStep(clip, 36, 0), false);
  assert.equal(clip.notes.length, 0);
  assert.equal(toggleStep(clip, 42, 15), true);
  assert.equal(clip.notes[0].s, 3.75);
  assert.equal(clip.notes[0].n, 42);
});

test("Step Sequencer supports up to 128 steps and rejects out-of-range values", () => {
  const clip = { notes: [] };
  assert.equal(toggleStep(clip, 36, 16), true);
  assert.equal(clip.notes[0].s, 4);
  assert.throws(() => toggleStep(clip, 36, 128), RangeError);
  assert.throws(() => toggleStep(null, 36, 0), TypeError);
  assert.equal(clip.notes.length, 1);
});

test("Step velocity is editable and remains within MIDI 1–127", () => {
  const clip = { notes: [] };
  toggleStep(clip, 36, 7);
  assert.equal(setStepVelocity(clip, 36, 7, 63), 63);
  assert.equal(clip.notes[0].v, 63);
  assert.equal(setStepVelocity(clip, 36, 7, 200), 127);
  assert.equal(setStepVelocity(clip, 36, 7, 0), 1);
  assert.equal(setStepVelocity(clip, 38, 7, 90), false);
});

test("Duplicate copies a clip to the next available position with independent note data", () => {
  const lane = { clips: [{ id: "source", name: "Pattern", start: 2, length: 4, kind: "notes", notes: [{ id: "n1", n: 36, s: 0, l: 0.25, v: 90 }] }] };
  const copy = duplicateClip(lane, "source", "copy");
  assert.equal(copy.id, "copy");
  assert.equal(copy.name, "Pattern Copy");
  assert.equal(copy.start, 6);
  assert.equal(copy.length, 4);
  assert.notEqual(copy.notes, lane.clips[0].notes);
  copy.notes[0].v = 50;
  assert.equal(lane.clips[0].notes[0].v, 90);
  assert.equal(duplicateClip(lane, "missing", "other"), null);
});

test("Arrow resize changes clip length on the active snap and enforces a minimum", () => {
  const clip = { id: "resize", length: 2 };
  assert.equal(resizeClip(clip, 3.13, "1/8"), 3.125);
  assert.equal(resizeClip(clip, 0, "1/16"), 0.0625);
  assert.throws(() => resizeClip(clip, Number.NaN, "1/16"), TypeError);
});
