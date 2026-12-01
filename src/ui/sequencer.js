const COLORS = { audio: "#9aa66b", notes: "#7896b7", automation: "#b18ab7", transport: "#858d91" };
const state = {
  tracks: [
    { id: "transport", name: "Transport", type: "transport", color: COLORS.transport, locked: true, lanes: [
      { id: "tempo", name: "Tempo", type: "tempo", clips: [] },
      { id: "meter", name: "Time Signature", type: "meter", clips: [] }
    ]},
    { id: "audio-1", name: "Audio 1", type: "audio", color: COLORS.audio, lanes: [{ id: "audio-1-lane", name: "Audio Lane", type: "audio", clips: [] }] },
    { id: "instrument-1", name: "Instrument 1", type: "instrument", color: COLORS.notes, lanes: [{ id: "instrument-1-notes", name: "Notes", type: "notes", clips: [] }] }
  ],
  selectedTrack: "instrument-1", selectedLane: "instrument-1-notes", selectedClip: null,
  tool: "arrow", snap: true, snapValue: 0.25, zoom: 1, scroll: 0, bars: 32,
  editMode: false, editAudioMode: "slice", cursor: 0, left: 0, right: 8,
  playing: false, follow: true, clipboard: null, undo: [], redo: [], drag: null
};
const $ = (selector, root = document) => root.querySelector(selector);
const esc = value => String(value).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
const trackOf = id => state.tracks.find(t => t.id === id);
const laneOf = id => state.tracks.flatMap(t => t.lanes).find(l => l.id === id);
const clipOf = id => state.tracks.flatMap(t => t.lanes).flatMap(l => l.clips).find(c => c.id === id);
const snapAt = value => Math.max(0, state.snap ? Math.round(value / state.snapValue) * state.snapValue : value);
const clone = value => JSON.parse(JSON.stringify(value));
function checkpoint() {
  state.undo.push(JSON.stringify({ tracks: state.tracks, bars: state.bars, left: state.left, right: state.right }));
  if (state.undo.length > 80) state.undo.shift();
  state.redo.length = 0;
}
function restoreSnapshot(raw) {
  const data = JSON.parse(raw);
  state.tracks = data.tracks; state.bars = data.bars; state.left = data.left; state.right = data.right;
  if (!trackOf(state.selectedTrack)) state.selectedTrack = state.tracks.find(t => !t.locked)?.id || "transport";
  render();
}
function undo() {
  if (!state.undo.length) return;
  state.redo.push(JSON.stringify({ tracks: state.tracks, bars: state.bars, left: state.left, right: state.right }));
  restoreSnapshot(state.undo.pop());
}
function redo() {
  if (!state.redo.length) return;
  state.undo.push(JSON.stringify({ tracks: state.tracks, bars: state.bars, left: state.left, right: state.right }));
  restoreSnapshot(state.redo.pop());
}
function selectedClipData() { return clipOf(state.selectedClip); }
function createTrack(kind) {
  const type = kind === "audio" ? "audio" : kind === "automation" ? "automation" : "instrument";
  const n = state.tracks.filter(t => t.type === type).length + 1;
  const id = type + "-" + Date.now();
  checkpoint();
  const laneType = type === "audio" ? "audio" : type === "automation" ? "automation" : "notes";
  state.tracks.push({ id, name: (type === "audio" ? "Audio " : type === "automation" ? "Automation " : "Instrument ") + n,
    type, color: COLORS[laneType === "automation" ? "automation" : laneType === "audio" ? "audio" : "notes"],
    lanes: [{ id: id + "-lane", name: laneType === "notes" ? "Notes" : laneType === "audio" ? "Audio Lane" : "Automation", type: laneType, clips: [] }] });
  state.selectedTrack = id; state.selectedLane = id + "-lane"; state.selectedClip = null; render();
}
function createClip(laneId, start, length = 4) {
  const lane = laneOf(laneId);
  if (!lane) return;
  checkpoint();
  const id = "clip-" + Date.now() + "-" + Math.floor(Math.random() * 1000);
  const type = lane.type;
  lane.clips.push({ id, name: type === "audio" ? "Audio Clip" : type === "automation" ? "Automation Clip" : "Note Clip",
    type, start: snapAt(start), length: Math.max(state.snapValue, length), muted: false, events: [] });
  state.selectedClip = id; state.selectedLane = lane.id;
  const track = state.tracks.find(t => t.lanes.some(l => l.id === lane.id));
  state.selectedTrack = track.id; render();
}
function removeSelection() {
  const clip = selectedClipData();
  if (clip) {
    checkpoint();
    const lane = laneOf(state.selectedLane);
    lane.clips = lane.clips.filter(c => c.id !== clip.id);
    state.selectedClip = null; render(); return;
  }
  const track = trackOf(state.selectedTrack);
  if (track && !track.locked) {
    checkpoint(); state.tracks = state.tracks.filter(t => t.id !== track.id);
    state.selectedTrack = state.tracks.find(t => !t.locked)?.id || "transport";
    state.selectedLane = trackOf(state.selectedTrack)?.lanes[0]?.id || "tempo"; render();
  }
}
function clipMarkup(clip, lane, track) {
  const left = clip.start / state.bars * 100, width = clip.length / state.bars * 100;
  const selected = state.selectedClip === clip.id;
  const preview = clip.type === "audio" ? '<span class="r10-waveform" aria-hidden="true"></span>' :
    clip.type === "notes" ? '<span class="r10-note-preview" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>' :
    '<span class="r10-auto-preview" aria-hidden="true"></span>';
  return '<div class="r10-clip ' + esc(clip.type) + (selected ? ' selected' : '') + (clip.muted ? ' muted' : '') +
    '" data-clip-id="' + esc(clip.id) + '" data-lane-id="' + esc(lane.id) + '" style="left:' + left +
    '%;width:' + Math.max(width, .45) + '%;--clip-color:' + track.color + '" role="button" tabindex="0" aria-label="' +
    esc(clip.name) + '"><span class="r10-clip-title">' + esc(clip.name) + '</span>' + preview +
    '<span class="r10-clip-handle left" data-resize="left"></span><span class="r10-clip-handle right" data-resize="right"></span></div>';
}
function renderTrack(track) {
  const trackSelected = state.selectedTrack === track.id;
  const trackControls = track.locked ? '<span class="r10-track-lock">LOCK</span>' :
    '<button data-track-action="mute" title="Mute">M</button><button data-track-action="solo" title="Solo">S</button><button data-track-action="record" title="Record Enable">●</button><button data-track-action="automation" title="Automation Record Enable">A</button>';
  const header = '<div class="r10-track-header ' + (trackSelected ? 'selected' : '') + '" data-track-id="' + esc(track.id) +
    '" style="--track-color:' + track.color + '"><span class="r10-track-color"></span><button class="r10-track-fold" data-action="fold-track" title="Fold lanes">▾</button>' +
    '<span class="r10-track-icon">' + (track.type === "audio" ? "◧" : track.type === "instrument" ? "♫" : track.type === "automation" ? "⌁" : "◷") +
    '</span><button class="r10-track-name" data-action="select-track">' + esc(track.name) + '</button><span class="r10-track-controls">' +
    trackControls + '</span><button class="r10-track-more" data-action="rename-track" title="Track options">⋯</button></div>';
  const lanes = track.lanes.map(lane => '<div class="r10-lane-row ' + (state.selectedLane === lane.id ? 'selected' : '') +
    '" data-lane-id="' + esc(lane.id) + '" data-track-id="' + esc(track.id) + '"><div class="r10-lane-label">' +
    '<span>' + esc(lane.name) + '</span><button data-action="lane-menu" title="Lane options">⋯</button></div><div class="r10-lane-timeline" data-lane-canvas="' +
    esc(lane.id) + '">' + lane.clips.map(c => clipMarkup(c, lane, track)).join("") + '</div></div>').join("");
  return '<div class="r10-track-group" data-track-group="' + esc(track.id) + '">' + header + '<div class="r10-track-lanes">' + lanes + '</div></div>';
}
function render() {
  const root = $("#sequencer-panel");
  if (!root) return;
  const ruler = Array.from({ length: state.bars }, (_, i) => '<span>' + (i + 1) + '</span>').join("");
  const selected = selectedClipData();
  const inspector = selected ? '<label>POSITION <input type="number" step="0.01" min="1" data-inspector="start" value="' + (selected.start + 1) + '"></label>' +
    '<label>LENGTH <input type="number" step="0.01" min="0.25" data-inspector="length" value="' + selected.length + '"></label>' +
    '<label>NAME <input type="text" data-inspector="name" value="' + esc(selected.name) + '"></label>' +
    (selected.type === "audio" ? '<label>FADE IN <input type="number" min="0" step="0.01" data-inspector="fadeIn" value="' + (selected.fadeIn || 0) + '"></label><label>FADE OUT <input type="number" min="0" step="0.01" data-inspector="fadeOut" value="' + (selected.fadeOut || 0) + '"></label><label>LEVEL <input type="number" step="0.1" data-inspector="level" value="' + (selected.level ?? 0) + '"></label>' : '') +
    '<span class="r10-inspector-note">' + selected.type.toUpperCase() + ' CLIP</span>' : '<span class="r10-inspector-empty">Select a clip to inspect its properties</span>';
  root.innerHTML = '<section class="r10-playlist">' +
    '<header class="r10-playlist-head"><div><small>REASON V1 · SEQUENCER</small><strong>Sequencer</strong></div><div class="r10-head-actions">' +
    '<button data-action="toggle-edit" class="' + (state.editMode ? 'active' : '') + '">EDIT MODE</button>' +
    '<button data-action="add-audio">＋ AUDIO</button><button data-action="add-instrument">＋ INSTRUMENT</button><button data-action="add-automation">＋ AUTOMATION</button>' +
    '</div></header>' +
    '<div class="r10-toolbar"><div class="r10-toolset">' +
    [['arrow','↖','Arrow (Q)'],['pencil','✎','Pencil (W)'],['eraser','⌫','Eraser (E)'],['razor','╱','Razor (R)'],['mute','M','Mute (T)'],['zoom','⌕','Magnifying Glass (Y)'],['hand','✋','Hand (U)']].map(([id,glyph,label]) => '<button data-tool="' + id + '" title="' + label + '" class="' + (state.tool === id ? 'active' : '') + '">' + glyph + '</button>').join("") +
    '</div>' + (trackOf(state.selectedTrack)?.type === 'audio' ? '<div class="r10-audio-modes"><button data-action="audio-mode" data-mode="slice" class="' + (state.editAudioMode === 'slice' ? 'active' : '') + '">SLICE</button><button data-action="audio-mode" data-mode="pitch" class="' + (state.editAudioMode === 'pitch' ? 'active' : '') + '">PITCH</button><button data-action="audio-mode" data-mode="comp" class="' + (state.editAudioMode === 'comp' ? 'active' : '') + '">COMP</button></div>' : '') +
    '<div class="r10-snap-controls"><button data-action="toggle-snap" class="' + (state.snap ? 'active' : '') + '">SNAP</button><select data-setting="snap"><option value="0.0625">1/64</option><option value="0.125">1/32</option><option value="0.25" selected>1/16</option><option value="0.5">1/8</option><option value="1">1/4</option><option value="4">Bar</option></select><button data-action="undo" title="Undo">↶</button><button data-action="redo" title="Redo">↷</button></div></div>' +
    '<div class="r10-arrangement-scroll"><div class="r10-arrangement" style="--bars:' + state.bars + ';--zoom:' + state.zoom + '">' +
    '<div class="r10-ruler"><div class="r10-ruler-label">TRACK LIST</div><div class="r10-ruler-bars">' + ruler + '</div></div>' +
    '<div class="r10-song-position-line" style="left:calc(190px + ' + state.cursor / state.bars * 100 + '%)"></div>' +
    '<div class="r10-track-stack">' + state.tracks.map(renderTrack).join("") + '</div></div></div>' +
    '<div class="r10-song-navigator"><span>SONG NAVIGATOR</span><input type="range" min="0" max="100" value="' + state.scroll + '" data-setting="navigator" aria-label="Song navigator"><span>' +
    (Math.floor(state.cursor) + 1) + '.1</span><button data-action="zoom-out">−</button><button data-action="zoom-in">＋</button><button data-action="show-all">ALL</button></div>' +
    '<div class="r10-inspector"><strong>INSPECTOR</strong>' + inspector + '</div>' +
    '<footer class="r10-seq-status"><span>' + state.tracks.length + ' TRACKS</span><span>' + (state.editMode ? 'EDIT MODE' : 'SONG VIEW') +
    '</span><span>' + state.tool.toUpperCase() + ' TOOL</span><span>' + (state.snap ? 'SNAP ON' : 'SNAP OFF') + '</span></footer></section>';
}
function setTool(tool) { state.tool = tool; render(); }
function action(name, element) {
  if (name === "add-audio") return createTrack("audio");
  if (name === "add-instrument") return createTrack("instrument");
  if (name === "add-automation") return createTrack("automation");
  if (name === "toggle-edit") { state.editMode = !state.editMode; render(); return; }
  if (name === "toggle-snap") { state.snap = !state.snap; render(); return; }
  if (name === "undo") return undo();
  if (name === "redo") return redo();
  if (name === "zoom-in") { state.zoom = Math.min(4, state.zoom * 1.25); render(); return; }
  if (name === "zoom-out") { state.zoom = Math.max(.5, state.zoom / 1.25); render(); return; }
  if (name === "show-all") { state.zoom = 1; state.scroll = 0; render(); return; }
  if (name === "audio-mode") { state.editAudioMode = element.dataset.mode; render(); return; }
  if (name === "select-track") {
    const track = trackOf(element.closest("[data-track-id]")?.dataset.trackId);
    if (track) { state.selectedTrack = track.id; state.selectedLane = track.lanes[0]?.id; state.selectedClip = null; render(); }
    return;
  }
  if (name === "rename-track") {
    const track = trackOf(element.closest("[data-track-id]")?.dataset.trackId);
    if (track && !track.locked) { const name = window.prompt("Track name", track.name); if (name?.trim()) { checkpoint(); track.name = name.trim(); render(); } }
    return;
  }
  if (name === "fold-track") { element.closest(".r10-track-group")?.classList.toggle("folded"); return; }
  if (name === "lane-menu") { state.selectedLane = element.closest("[data-lane-id]")?.dataset.laneId; render(); return; }
  if (name === "zoom-in" || name === "zoom-out") return;
  if (name === "delete") return removeSelection();
  if (name === "duplicate" && selectedClipData()) {
    const clip = selectedClipData(); checkpoint(); const copy = clone(clip); copy.id = "clip-" + Date.now(); copy.start += copy.length; laneOf(state.selectedLane).clips.push(copy); state.selectedClip = copy.id; render();
  }
}
function pointerDown(event, root) {
  const clipEl = event.target.closest("[data-clip-id]");
  if (!clipEl) return;
  const clip = clipOf(clipEl.dataset.clipId), lane = laneOf(clipEl.dataset.laneId);
  if (!clip || !lane) return;
  state.selectedClip = clip.id; state.selectedLane = lane.id;
  const track = state.tracks.find(t => t.lanes.some(l => l.id === lane.id)); state.selectedTrack = track.id;
  const resize = event.target.closest("[data-resize]");
  if (state.tool === "eraser") { checkpoint(); lane.clips = lane.clips.filter(c => c.id !== clip.id); state.selectedClip = null; render(); return; }
  if (state.tool === "mute") { checkpoint(); clip.muted = !clip.muted; render(); return; }
  if (state.tool === "razor") { const rect = clipEl.parentElement.getBoundingClientRect(); const at = snapAt((event.clientX - rect.left) / rect.width * state.bars); if (at > clip.start && at < clip.start + clip.length) { checkpoint(); const right = clone(clip); right.id = "clip-" + Date.now(); right.length = clip.start + clip.length - at; right.start = at; clip.length = at - clip.start; lane.clips.push(right); } render(); return; }
  const rect = clipEl.parentElement.getBoundingClientRect();
  state.drag = { id: clip.id, laneId: lane.id, startX: event.clientX, originalStart: clip.start, originalLength: clip.length, width: rect.width, mode: resize?.dataset.resize || "move" };
  root.querySelectorAll(".r10-clip").forEach(node => node.classList.toggle("selected", node.dataset.clipId === clip.id));
}
function pointerMove(event, root) {
  if (!state.drag) return;
  const clip = clipOf(state.drag.id); if (!clip) return;
  const delta = (event.clientX - state.drag.startX) / state.drag.width * state.bars;
  if (state.drag.mode === "right") clip.length = Math.max(state.snapValue, snapAt(state.drag.originalLength + delta));
  else if (state.drag.mode === "left") {
    const end = state.drag.originalStart + state.drag.originalLength;
    clip.start = Math.min(end - state.snapValue, snapAt(state.drag.originalStart + delta));
    clip.length = end - clip.start;
  } else clip.start = snapAt(state.drag.originalStart + delta);
  const el = $('[data-clip-id="' + clip.id + '"]', root);
  if (el) { el.style.left = (clip.start / state.bars * 100) + "%"; el.style.width = (clip.length / state.bars * 100) + "%"; }
}
function pointerUp() { if (state.drag) { checkpoint(); state.drag = null; render(); } }
export function renderSequencer() { render(); return $("#sequencer-panel")?.innerHTML || ""; }
export function bindSequencerControls() {
  const root = $("#sequencer-panel");
  if (!root || root.dataset.bound) return;
  root.dataset.bound = "1";
  root.addEventListener("click", event => {
    const trackControl = event.target.closest("[data-track-action]");
    if (trackControl) { const track = trackOf(trackControl.closest("[data-track-id]")?.dataset.trackId); if (track) { const key = ({ mute: "muted", solo: "solo", record: "recordEnabled", automation: "automationRecordEnabled" })[trackControl.dataset.trackAction]; track[key] = !track[key]; trackControl.classList.toggle("active", track[key]); trackControl.setAttribute("aria-pressed", String(track[key])); } return; }
    const tool = event.target.closest("[data-tool]");
    if (tool) { setTool(tool.dataset.tool); return; }
    const button = event.target.closest("[data-action]");
    if (button) { action(button.dataset.action, button); return; }
    const laneCanvas = event.target.closest("[data-lane-canvas]");
    if (laneCanvas && !event.target.closest("[data-clip-id]")) {
      const rect = laneCanvas.getBoundingClientRect();
      const bar = (event.clientX - rect.left) / rect.width * state.bars;
      if (state.tool === "pencil") createClip(laneCanvas.dataset.laneCanvas, bar);
      else if (state.tool === "arrow") { state.selectedLane = laneCanvas.dataset.laneCanvas; state.selectedClip = null; render(); }
    }
  });
  root.addEventListener("pointerdown", event => pointerDown(event, root));
  root.addEventListener("pointermove", event => pointerMove(event, root));
  root.addEventListener("pointerup", pointerUp);
  root.addEventListener("pointercancel", pointerUp);
  root.addEventListener("change", event => {
    if (event.target.dataset.setting === "snap") { state.snapValue = Number(event.target.value); return; }
    if (event.target.dataset.setting === "navigator") {
      state.scroll = Number(event.target.value);
      const scroller = $(".r10-arrangement-scroll", root);
      if (scroller) scroller.scrollLeft = (scroller.scrollWidth - scroller.clientWidth) * state.scroll / 100;
      return;
    }
    if (event.target.dataset.inspector) {
      const clip = selectedClipData(); if (!clip) return;
      checkpoint();
      const key = event.target.dataset.inspector;
      if (key === "start") clip.start = snapAt(Number(event.target.value) - 1);
      else if (key === "length") clip.length = Math.max(state.snapValue, Number(event.target.value));
      else if (key === "name") clip.name = event.target.value;
      else clip[key] = Number(event.target.value);
      render();
    }
  });
  root.addEventListener("dblclick", event => {
    const clip = event.target.closest("[data-clip-id]");
    if (clip) { state.selectedClip = clip.dataset.clipId; state.selectedLane = clip.dataset.laneId; state.editMode = true; render(); }
  });
  root.addEventListener("contextmenu", event => {
    const clipEl = event.target.closest("[data-clip-id]");
    if (!clipEl) return;
    event.preventDefault();
    state.selectedClip = clipEl.dataset.clipId; state.selectedLane = clipEl.dataset.laneId;
    const choice = window.prompt("Clip: duplicate / mute / delete");
    if (choice === "duplicate") action("duplicate");
    else if (choice === "mute") { const clip = selectedClipData(); checkpoint(); clip.muted = !clip.muted; render(); }
    else if (choice === "delete") removeSelection();
  });
  root.addEventListener("keydown", event => {
    if (event.target.matches("input,select,textarea")) return;
    const tools = { q: "arrow", w: "pencil", e: "eraser", r: "razor", t: "mute", y: "zoom", u: "hand" };
    if (tools[event.key.toLowerCase()]) { event.preventDefault(); setTool(tools[event.key.toLowerCase()]); }
    else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") { event.preventDefault(); undo(); }
    else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "y") { event.preventDefault(); redo(); }
    else if (event.key === "Delete" || event.key === "Backspace") { event.preventDefault(); removeSelection(); }
    else if (event.key === "Escape") { state.selectedClip = null; render(); }
  });
  document.addEventListener("keydown", event => {
    if (!root.isConnected || event.target.matches("input,select,textarea")) return;
    if (event.key.toLowerCase() === "s" && !event.ctrlKey && !event.metaKey) { state.snap = !state.snap; render(); }
    if (event.key.toLowerCase() === "m" && selectedClipData()) { const clip = selectedClipData(); checkpoint(); clip.muted = !clip.muted; render(); }
  });
  render();
}
