# Reason V1 — Playlist implementation v1

**Branch:** `feature/reason10-sequencer-song-view`  
**Reference:** Reason 10.1 Operation Manual and Reason 10 Key Commands.  
**Scope:** Song View / Arrange Mode and the foundation for Edit Mode.  
**Explicit exclusion:** Blocks are not part of Reason V1. No Blocks View, Blocks Track, Block Automation Clips, or Blocks-specific workflow is implemented or planned in this Playlist.

## 1. Structure implemented

The Playlist is rebuilt around the hierarchy:

`Song → Track → Lane → Clip → Event`

- **Transport Track:** fixed structural row with Tempo and Time Signature lanes. It cannot be deleted.
- **Audio Track:** audio lane and audio clip model.
- **Instrument Track:** note lane and note clip model.
- **Automation Track:** parameter automation lane and automation clip model.
- Each lane owns its clips. Each clip stores type, name, start, length, mute state and an event collection.
- Musical positions are stored in bars/beats as fractional bar units; the screen position is derived from timeline width and zoom. Snap modifies edit gestures, not the underlying time model.

## 2. Song View interface

The current layout contains:
- Playlist header and track-creation actions.
- Toolbar: Arrow (Q), Pencil (W), Eraser (E), Razor (R), Mute (T), Magnifying Glass (Y), Hand (U).
- Audio editor mode selectors: Slice, Pitch and Comp.
- Snap toggle and resolution selector.
- Undo / Redo.
- Ruler with bar numbers.
- Track List and lane rows.
- Arrangement area with typed clip previews.
- Song Navigator and zoom controls.
- Contextual Inspector.
- Status strip.

The desktop arrangement is adapted for smaller screens by horizontal scrolling and compact track controls. This responsive treatment is a Reason V1 adaptation, not a claim about the original desktop application's touch behavior.

## 3. Interactions in this pass

- Add Audio, Instrument and Automation tracks.
- Select tracks, lanes and clips.
- Draw clips with Pencil on a lane.
- Move clips by dragging.
- Resize clip start/end edges.
- Split clips with Razor at the clicked timeline position.
- Erase clips with Eraser.
- Toggle clip mute with Mute tool or keyboard shortcut M.
- Duplicate, mute and delete clips through the clip context menu.
- Edit clip position, length and name in the Inspector; audio clips also expose fade and level fields.
- Toggle Snap and select grid resolution.
- Zoom in/out and show all.
- Fold/unfold track lanes.
- Rename tracks.
- Toggle track mute, solo, record-enable and automation-record-enable UI states.
- Undo/Redo for structural and clip edits.
- Keyboard tool selection and delete/undo shortcuts.

## 4. Deliberately not claimed as complete

This is the first functional Playlist foundation, not yet a full Reason 10 clone:
- Edit Mode currently establishes the selected-clip transition; the full piano-roll, audio editors and automation editor still need separate implementations.
- Slice/Pitch/Comp selectors are mode selection UI only; audio slicing, pitch detection/correction and comp-take playback are not implemented.
- The waveform/note/automation clip previews are visual placeholders until connected to actual audio/MIDI/automation data.
- Transport playback, recording, Q Record, Dub, Alt, click and pre-count are not connected to the audio engine in this pass.
- Tempo and time-signature lanes are structural placeholders; automation curves and meter/tempo event editing remain pending.
- Track Mute/Solo/Record controls currently store UI state; they do not yet control audio routing or recording.
- Persistence, real device/Rack/Mixer bindings, multi-take comping, performance controllers, automation cleanup, Insert/Remove Bars and Bounce in Place remain pending.
- Exact pixel-level comparison against original Reason 10 screenshots remains pending.

## 5. Validation and release rules

- Run `npm run check` / `node --check src/ui/sequencer.js` and the repository checks.
- Verify app boot and all interactions in browser.
- Test desktop and iPhone layout, horizontal timeline navigation and pointer/touch drag.
- Compare against authentic Reason 10 screenshots.
- Keep this work on the feature branch. Do not merge into `main` or deploy until checks and visual/interaction QA pass.

## 6. Source of truth

The Reason 10 manual defines the functional reference. This implementation note records what the current code actually does. Any behavior not implemented above remains pending and must not be represented as completed.
