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
