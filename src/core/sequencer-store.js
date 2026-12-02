export const SEQUENCER_STORAGE_KEY = "reason-v1:sequencer-state:v1";

function isFiniteNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}

export function isValidSequencerTracks(tracks) {
  return Array.isArray(tracks) && tracks.length > 0 && tracks.every(track =>
    track && typeof track.id === "string" && typeof track.name === "string" &&
    Array.isArray(track.lanes) && track.lanes.every(lane =>
      lane && typeof lane.id === "string" && typeof lane.name === "string" &&
      Array.isArray(lane.clips) && lane.clips.every(clip =>
        clip && typeof clip.id === "string" && typeof clip.name === "string" &&
        isFiniteNumber(clip.start) && isFiniteNumber(clip.length) && clip.length > 0 &&
        typeof clip.kind === "string" &&
        (clip.notes === undefined || (Array.isArray(clip.notes) && clip.notes.every(note =>
          note && Number.isInteger(note.n) && isFiniteNumber(note.s) &&
          isFiniteNumber(note.l) && note.l > 0 &&
          (note.v === undefined || (Number.isFinite(note.v) && note.v >= 1 && note.v <= 127))
        )))
      )
    )
  );
}

export function loadSequencerTracks(storage, fallbackFactory) {
  if (!storage) return fallbackFactory();
  try {
    const raw = storage.getItem(SEQUENCER_STORAGE_KEY);
    if (raw === null) return fallbackFactory();
    const saved = JSON.parse(raw);
    if (saved?.version === 1 && isValidSequencerTracks(saved.tracks)) return saved.tracks;
  } catch {
    // Corrupt or unavailable browser storage must never prevent the workspace from opening.
  }
  return fallbackFactory();
}

export function saveSequencerTracks(tracks, storage) {
  if (!storage || !isValidSequencerTracks(tracks)) return false;
  try {
    const existing = storage.getItem(SEQUENCER_STORAGE_KEY);
    if (existing !== null) {
      let validExisting = false;
      try {
        const parsed = JSON.parse(existing);
        validExisting = parsed?.version === 1 && isValidSequencerTracks(parsed.tracks);
      } catch {
        validExisting = false;
      }
      if (!validExisting) storage.setItem(SEQUENCER_STORAGE_KEY + ".backup", existing);
    }
    storage.setItem(SEQUENCER_STORAGE_KEY, JSON.stringify({ version: 1, tracks }));
    return true;
  } catch {
    return false;
  }
}
