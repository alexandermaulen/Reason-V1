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

import { createClip, moveClip, splitClip, toggleClipMute, eraseClip } from "../src/core/playlist-model.js";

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
