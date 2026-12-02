export function snapBarsFor(snap) {
  return ({ "1/4": 0.25, "1/8": 0.125, "1/16": 0.0625, "1/32": 0.03125, OFF: 0 })[snap] ?? 0.0625;
}

export function snapBarFor(value, snap) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 0;
  const step = snapBarsFor(snap);
  return step ? Math.max(0, Math.round(numeric / step) * step) : Math.max(0, numeric);
}

// getBoundingClientRect() already includes the scroll offset. Adding scrollLeft
// again would count the horizontal scroll twice and place clips too far right.
export function laneBarFromPointer(clientX, laneRectLeft, barWidth, zoom) {
  if (![clientX, laneRectLeft, barWidth, zoom].every(Number.isFinite) || barWidth <= 0 || zoom <= 0) {
    throw new RangeError("Invalid Playlist pointer geometry");
  }
  return Math.max(0, (clientX - laneRectLeft) / (barWidth * zoom));
}

export function createClip(lane, clip) {
  if (!lane || !Array.isArray(lane.clips) || !clip?.id) throw new TypeError("Invalid lane or clip");
  lane.clips.push(clip);
  return clip;
}

export function moveClip(clip, start, snap) {
  if (!clip) throw new TypeError("Clip is required");
  clip.start = snapBarFor(start, snap);
  return clip.start;
}

export function splitClip(lane, clipId, cut, nextId) {
  const index = lane?.clips?.findIndex(item => item.id === clipId) ?? -1;
  if (index < 0) return null;
  const clip = lane.clips[index];
  const local = cut - clip.start;
  if (!Number.isFinite(cut) || local <= 0.05 || local >= clip.length - 0.05) return null;
  const right = JSON.parse(JSON.stringify(clip));
  right.id = nextId;
  right.name = clip.name + " (2)";
  right.start = cut;
  right.length = clip.start + clip.length - cut;
  if (clip.notes) {
    const leftNotes = [];
    const rightNotes = [];
    for (const note of clip.notes) {
      const noteEnd = note.s + note.l;
      if (note.s < local) {
        leftNotes.push({ ...note, l: Math.min(noteEnd, local) - note.s });
      }
      if (noteEnd > local) {
        rightNotes.push({ ...note, s: Math.max(0, note.s - local), l: noteEnd - Math.max(note.s, local) });
      }
    }
    clip.notes = leftNotes;
    right.notes = rightNotes;
  }
  clip.length = local;
  lane.clips.splice(index + 1, 0, right);
  return right;
}


/** Duplicate a clip to the end of its source, preserving its note/event data. */

/** Resize a Playlist clip to the active musical snap, keeping a positive length. */
export function resizeClip(clip, length, snap) {
  if (!clip) throw new TypeError("Clip is required");
  const step = snapBarsFor(snap) || snapBarsFor("1/32");
  const value = Number(length);
  if (!Number.isFinite(value)) throw new TypeError("Invalid clip length");
  clip.length = Math.max(step, snapBarFor(value, snap));
  return clip.length;
}

export function duplicateClip(lane, clipId, nextId) {
  const source = lane?.clips?.find(item => item.id === clipId);
  if (!source || !nextId) return null;
  const copy = JSON.parse(JSON.stringify(source));
  copy.id = nextId;
  copy.name = source.name + " Copy";
  copy.start = source.start + source.length;
  lane.clips.push(copy);
  return copy;
}

export function toggleClipMute(clip) {
  if (!clip) throw new TypeError("Clip is required");
  clip.muted = !clip.muted;
  return clip.muted;
}

export function eraseClip(lane, clipId) {
  if (!lane || !Array.isArray(lane.clips)) return false;
  const before = lane.clips.length;
  lane.clips = lane.clips.filter(clip => clip.id !== clipId);
  return lane.clips.length !== before;
}

export function createHistory(readState, writeState, limit = 80) {
  const undoStack = [];
  const redoStack = [];
  return {
    checkpoint() {
      undoStack.push(JSON.stringify(readState()));
      if (undoStack.length > limit) undoStack.shift();
      redoStack.length = 0;
    },
    undo() {
      if (!undoStack.length) return false;
      redoStack.push(JSON.stringify(readState()));
      writeState(JSON.parse(undoStack.pop()));
      return true;
    },
    redo() {
      if (!redoStack.length) return false;
      undoStack.push(JSON.stringify(readState()));
      writeState(JSON.parse(redoStack.pop()));
      return true;
    }
  };
}

// MIDI note positions are stored in quarter-note beats, not bars.
export function snapBeatsFor(snap) {
  return snapBarsFor(snap) * 4;
}

export function snapBeatFor(value, snap) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 0;
  const step = snapBeatsFor(snap);
  return step ? Math.max(0, Math.round(numeric / step) * step) : Math.max(0, numeric);
}

export function createNote(clip, values, id) {
  if (!clip || !Array.isArray(clip.notes) || !values || !id) {
    throw new TypeError("A note clip, note values and id are required");
  }
  const note = {
    id,
    n: Math.max(0, Math.min(127, Math.round(Number(values.n)))),
    s: Math.max(0, Number(values.s) || 0),
    l: Math.max(snapBeatsFor("1/32"), Number(values.l) || snapBeatsFor("1/16")),
    v: Math.max(1, Math.min(127, Math.round(Number(values.v) || 86)))
  };
  if (!Number.isFinite(note.n) || !Number.isFinite(note.s) || !Number.isFinite(note.l)) {
    throw new TypeError("Invalid MIDI note values");
  }
  clip.notes.push(note);
  return note;
}

export function moveNote(note, start, pitch, snap) {
  if (!note) throw new TypeError("Note is required");
  note.s = snapBeatFor(start, snap);
  note.n = Math.max(0, Math.min(127, Math.round(Number(pitch))));
  return note;
}

export function resizeNote(note, length, snap) {
  if (!note) throw new TypeError("Note is required");
  const step = snapBeatsFor(snap) || snapBeatsFor("1/32");
  note.l = Math.max(step, snapBeatFor(length, snap));
  return note.l;
}

export function setNoteVelocity(note, velocity) {
  if (!note) throw new TypeError("Note is required");
  note.v = Math.max(1, Math.min(127, Math.round(Number(velocity) || 1)));
  return note.v;
}

export function quantizeNotes(notes, snap, ids = null) {
  if (!Array.isArray(notes)) throw new TypeError("Notes must be an array");
  const selected = ids ? new Set(ids) : null;
  let changed = 0;
  for (const note of notes) {
    if (!selected || selected.has(note.id)) {
      note.s = snapBeatFor(note.s, snap);
      changed++;
    }
  }
  return changed;
}


/**
 * Toggle one of the 16 sixteenth-note steps in the first bar of a note clip.
 * Step positions use quarter-note beats (four steps per beat).
 */
export function toggleStep(clip, pitch, step) {
  if (!clip || !Array.isArray(clip.notes)) throw new TypeError("A note clip is required");
  const index = Number(step), midiPitch = Math.max(0, Math.min(127, Math.round(Number(pitch))));
  if (!Number.isInteger(index) || index < 0 || index > 127 || !Number.isFinite(midiPitch)) {
    throw new RangeError("Step must be between 0 and 127 and pitch must be MIDI");
  }
  const start = index / 4;
  const existing = clip.notes.findIndex(note => note.n === midiPitch && Math.abs(note.s - start) < 0.0001);
  if (existing >= 0) {
    clip.notes.splice(existing, 1);
    return false;
  }
  clip.notes.push({ id: "step-" + midiPitch + "-" + index, n: midiPitch, s: start, l: 0.25, v: 100 });
  return true;
}


/** Set the velocity of an existing MIDI step without changing its position. */
export function setStepVelocity(clip, pitch, step, velocity) {
  if (!clip || !Array.isArray(clip.notes)) throw new TypeError("A note clip is required");
  const index = Number(step), midiPitch = Math.max(0, Math.min(127, Math.round(Number(pitch))));
  if (!Number.isInteger(index) || index < 0 || index > 127 || !Number.isFinite(midiPitch)) {
    throw new RangeError("Step must be between 0 and 127 and pitch must be MIDI");
  }
  const note = clip.notes.find(item => item.n === midiPitch && Math.abs(item.s - index / 4) < 0.0001);
  if (!note) return false;
  note.v = Math.max(1, Math.min(127, Math.round(Number(velocity) || 1)));
  return note.v;
}

export function transposeNotes(notes, semitones, ids = null) {
  if (!Array.isArray(notes)) throw new TypeError("Notes must be an array");
  const delta = Math.round(Number(semitones));
  if (!Number.isFinite(delta)) throw new TypeError("Invalid transpose interval");
  const selected = ids ? new Set(ids) : null;
  let changed = 0;
  for (const note of notes) {
    if (!selected || selected.has(note.id)) {
      note.n = Math.max(0, Math.min(127, note.n + delta));
      changed++;
    }
  }
  return changed;
}

