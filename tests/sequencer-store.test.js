import test from "node:test";
import assert from "node:assert/strict";
import { SEQUENCER_STORAGE_KEY, loadSequencerTracks, saveSequencerTracks } from "../src/core/sequencer-store.js";

function createStorage(seed = {}) {
  const values = new Map(Object.entries(seed));
  return {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); },
    values
  };
}

const sampleTracks = () => [{
  id: "track-1", name: "KONG", type: "INSTRUMENT",
  lanes: [{
    id: "lane-1", name: "Notes",
    clips: [{
      id: "clip-1", name: "Pattern", start: 0, length: 2, kind: "notes",
      notes: [{ id: "n1", n: 36, s: 0, l: 0.25, v: 100 }]
    }]
  }]
}];

test("Sequencer session storage round-trips versioned tracks", () => {
  const storage = createStorage();
  const tracks = sampleTracks();
  assert.equal(saveSequencerTracks(tracks, storage), true);
  const loaded = loadSequencerTracks(storage, () => []);
  assert.deepEqual(loaded, tracks);
  loaded[0].lanes[0].clips[0].notes[0].v = 40;
  assert.equal(tracks[0].lanes[0].clips[0].notes[0].v, 100);
});

test("Missing, corrupt or unsupported session data falls back without crashing", () => {
  const fallback = sampleTracks;
  assert.deepEqual(loadSequencerTracks(createStorage(), fallback), fallback());
  const corrupt = createStorage({ [SEQUENCER_STORAGE_KEY]: "{broken" });
  assert.deepEqual(loadSequencerTracks(corrupt, fallback), fallback());
  const unsupported = createStorage({ [SEQUENCER_STORAGE_KEY]: JSON.stringify({ version: 9, tracks: sampleTracks() }) });
  assert.deepEqual(loadSequencerTracks(unsupported, fallback), fallback());
});

test("Saving over invalid session data preserves the old bytes as a backup", () => {
  const old = "{not-valid-session";
  const storage = createStorage({ [SEQUENCER_STORAGE_KEY]: old });
  assert.equal(saveSequencerTracks(sampleTracks(), storage), true);
  assert.equal(storage.getItem(SEQUENCER_STORAGE_KEY + ".backup"), old);
  assert.deepEqual(loadSequencerTracks(storage, () => []), sampleTracks());
});

test("Invalid tracks and unavailable storage fail safely", () => {
  assert.equal(saveSequencerTracks([], createStorage()), false);
  assert.equal(saveSequencerTracks(sampleTracks(), null), false);
  const failing = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); } };
  assert.equal(loadSequencerTracks(failing, () => ["fallback"])[0], "fallback");
  assert.equal(saveSequencerTracks(sampleTracks(), failing), false);
});
