import { loadSequencerTracks, saveSequencerTracks } from "../core/sequencer-store.js";
import { snapBarsFor, snapBarFor, laneBarFromPointer, createClip, moveClip, resizeClip, splitClip, duplicateClip, toggleClipMute, eraseClip, createHistory, snapBeatsFor, snapBeatFor, createNote, moveNote, resizeNote, setNoteVelocity, quantizeNotes, transposeNotes, toggleStep, setStepVelocity } from "../core/playlist-model.js";

const legacyDemoTracks = () => [
  {id:"track-kong",name:"KONG",type:"INSTRUMENT",color:"#8cae58",lanes:[{id:"lane-kong",name:"Notes",kind:"notes",clips:[{id:"clip-kong",name:"Drums 01",start:0,length:8,kind:"notes",notes:[{n:36,s:0,l:1},{n:42,s:1,l:1},{n:38,s:2,l:1},{n:42,s:3,l:1},{n:36,s:4,l:1},{n:42,s:5,l:1},{n:38,s:6,l:1},{n:42,s:7,l:1}]}]}]},
  {id:"track-thor",name:"THOR",type:"INSTRUMENT",color:"#6d9caf",lanes:[{id:"lane-thor",name:"Notes",kind:"notes",clips:[{id:"clip-thor",name:"Bass line",start:4,length:8,kind:"notes",notes:[{n:40,s:0,l:2},{n:43,s:2,l:2},{n:47,s:4,l:2},{n:45,s:6,l:2}]}]}]},
  {id:"track-audio",name:"AUDIO 1",type:"AUDIO",color:"#c18a55",lanes:[{id:"lane-audio",name:"Audio",kind:"audio",clips:[{id:"clip-audio",name:"Vocal take",start:0,length:6,kind:"audio"}]}]}
];
const initialTracks = () => [
  { id: "track-audio-1", name: "Audio 1", type: "AUDIO", color: "#c18a55", lanes: [{ id: "lane-audio-1", name: "Audio", kind: "audio", clips: [] }] }
];
const esc = s => String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export function renderSequencer(){
 const storage=(()=>{try{return window.localStorage;}catch{return null;}})();
 const tracks=loadSequencerTracks(storage,initialTracks);
 const isUntouchedDemo=JSON.stringify(tracks)===JSON.stringify(legacyDemoTracks());
 if(isUntouchedDemo){tracks.splice(0,tracks.length,...initialTracks());}
 const persist=()=>saveSequencerTracks(tracks,storage);let selectedTrack=tracks[0]?.id??null,selectedLane=tracks[0]?.lanes?.[0]?.id??null,selectedClip=null,tool="arrow",snap="1/16",zoom=1,next=1;const selectedClipIds=new Set(),selectedNoteIds=new Set();
 const root=document.createElement("div");root.className="r10-sequencer";
 root.innerHTML='<header class="r10-seq-head"><div class="r10-seq-title"><span class="r10-seq-mark">R</span><div><small>REASON 10 · SEQUENCER</small><h2>Sequencer</h2></div></div><div class="r10-seq-head-actions"><span data-seq-state>SONG VIEW</span><button data-action="add-track">＋ TRACK</button><button class="primary" data-action="edit">EDIT</button><button data-action="steps">STEPS</button><button data-action="inspector" aria-controls="r10-seq-inspector" aria-expanded="true">INSPECTOR</button></div></header><div class="r10-seq-toolbar"><div class="r10-seq-tools"><button data-tool="arrow" class="active" title="Selection">↖</button><button data-tool="pencil" title="Pencil">✎</button><button data-tool="eraser" title="Eraser">⌫</button><button data-tool="razor" title="Razor">╱</button><button data-tool="mute" title="Mute">◩</button><button data-tool="zoom" title="Magnifying Glass">⌕</button><button data-tool="hand" title="Hand">✋</button></div><label>SNAP <select data-snap><option>1/4</option><option>1/8</option><option selected>1/16</option><option>1/32</option><option>OFF</option></select></label><button data-action="undo">↶ UNDO</button><button data-action="redo">↷ REDO</button><span class="spacer"></span><button data-zoom="-">−</button><output data-zoom-value>100%</output><button data-zoom="+">＋</button></div><div class="r10-seq-main"><aside class="r10-seq-tracklist"><header>TRACK LIST <button data-action="add-track">＋</button></header><div data-track-list></div></aside><section class="r10-seq-arrangement"><div class="r10-seq-ruler" data-ruler></div><div class="r10-seq-lanes-scroll"><div data-lanes></div></div><footer class="r10-seq-navigator"><span>SONG NAVIGATOR</span><div data-song-nav></div><span>1—32</span></footer></section><aside class="r10-seq-inspector" id="r10-seq-inspector"><header>INSPECTOR</header><div data-inspector></div></aside></div><footer class="r10-seq-foot"><span data-selection></span><span>SONG VIEW · 4/4 · 120 BPM</span><span>REASON V1</span></footer><section class="r10-seq-edit" hidden><header><div><small>EDIT MODE</small><strong data-edit-title>Note Editor</strong></div><button data-action="close-edit">CLOSE ×</button></header><div class="r10-seq-edit-tools"><strong>KEY EDIT</strong><span>SNAP <b data-edit-snap>1/16</b></span><button data-edit-action="quantize">QUANTIZE</button><span class="r10-seq-edit-hint">Drag empty grid to draw · drag note to move · drag right edge to resize</span></div><div class="r10-seq-piano-scroll"><div class="r10-seq-piano" data-piano></div></div><div class="r10-seq-velocity"><span>VELOCITY</span><div data-velocity></div></div></section><section class="r10-step-editor" hidden><header><div><small>REASON 10 · PATTERN EDIT</small><strong data-step-title>Drum Pattern</strong></div><span data-step-summary>16 STEPS · 1 BAR</span><button data-action="close-steps">CLOSE ×</button></header><div class="r10-step-toolbar"><span>STEP GRID</span><label>LENGTH <select data-step-bars><option value="1">1 BAR</option><option value="2">2 BARS</option><option value="4">4 BARS</option><option value="8">8 BARS</option></select></label><span>1/16 · 4/4</span><span>ADD · SELECT · TAP SELECTED AGAIN TO REMOVE</span></div><div class="r10-step-grid-wrap"><div class="r10-step-grid" data-step-grid></div></div><footer><span data-step-count>0 ACTIVE STEPS</span><label>VELOCITY <input data-step-velocity type="range" min="1" max="127" value="100" disabled><output data-step-velocity-value>—</output></label><span>SHARED MIDI PATTERN</span></footer></section>';
 root.tabIndex=0;
 const $=s=>root.querySelector(s),getTrack=id=>tracks.find(t=>t.id===id),getClip=id=>tracks.flatMap(t=>t.lanes.flatMap(l=>l.clips.map(c=>({clip:c,lane:l,track:t})))).find(x=>x.clip.id===id),currentClip=()=>getClip(selectedClip),currentTrack=()=>getTrack(selectedTrack),barW=112;
 try{if(window.matchMedia?.("(max-width: 850px)").matches){$(".r10-seq-inspector")?.classList.add("collapsed");$("[data-action=inspector]")?.setAttribute("aria-expanded","false");}}catch{}
 function state(s){$("[data-seq-state]").textContent=s;}
 function renderRuler(){const el=$("[data-ruler]");el.style.width=(32*barW*zoom)+"px";el.innerHTML=Array.from({length:32},(_,i)=>'<div class="r10-seq-bar" style="width:'+(barW*zoom)+'px"><b>'+(i+1)+'</b><span class="r10-seq-beats"><i></i><i></i><i></i><i></i></span></div>').join("");}
 function render(){
  $("[data-track-list]").innerHTML=tracks.map(t=>'<div class="r10-seq-track '+(t.id===selectedTrack?"selected":"")+'" data-track="'+t.id+'" style="--track-color:'+t.color+'"><div class="r10-seq-track-main"><i></i><button data-action="select-track">'+esc(t.name)+'</button><small>'+t.type+'</small><span><button data-toggle="mute">M</button><button data-toggle="solo">S</button><button data-action="track-menu">⋯</button></span></div>'+t.lanes.map(l=>'<button class="r10-seq-lane '+(l.id===selectedLane?"selected":"")+'" data-lane="'+l.id+'">↳ '+esc(l.name)+'</button>').join("")+'</div>').join("");
  $("[data-lanes]").style.width=(32*barW*zoom)+"px";
  $("[data-lanes]").innerHTML=tracks.map(t=>t.lanes.map(l=>'<div class="r10-seq-lane-row" data-lane-row="'+l.id+'" style="width:'+(32*barW*zoom)+'px;--track-color:'+t.color+'"><div class="r10-seq-grid">'+Array.from({length:32},(_,i)=>'<i style="width:'+(barW*zoom)+'px"></i>').join("")+'</div>'+l.clips.map(c=>'<button class="r10-seq-clip '+c.kind+' '+(selectedClipIds.has(c.id)?"selected ":"")+(c.muted?"is-muted":"")+'" data-clip="'+c.id+'" style="left:'+(c.start*barW*zoom)+'px;width:'+(c.length*barW*zoom)+'px"><b>'+esc(c.name)+'</b>'+(c.kind==="audio"?'<span class="wave"></span>':'<span class="note-preview">'+(c.notes||[]).map(n=>'<i style="left:'+(n.s/Math.max(1,(c.length||1)*4)*100)+'%;width:'+(n.l/Math.max(1,(c.length||1)*4)*100)+'%"></i>').join("")+'</span>')+'<span class="r10-clip-resize-handle" aria-label="Resize clip"></span></button>').join("")+'</div>').join("")).join("");
  $("[data-song-nav]").innerHTML=tracks.map(t=>'<i style="--track-color:'+t.color+'"></i>').join("");
  const c=currentClip(),t=currentTrack();
  if(c){$("[data-inspector]").innerHTML='<h3>'+esc(c.clip.name)+'</h3><small>CLIP · '+c.clip.kind.toUpperCase()+'</small><label>Name<input data-field="name" value="'+esc(c.clip.name)+'"></label><label>Start (bar)<input type="number" min="1" data-field="start" value="'+(c.clip.start+1)+'"></label><label>Length (bars)<input type="number" min="1" data-field="length" value="'+c.clip.length+'"></label><button data-action="duplicate-clip">DUPLICATE CLIP</button><button data-action="delete-clip">DELETE CLIP</button><button data-action="open-clip">OPEN IN EDIT MODE</button>';}
  else if(t){$("[data-inspector]").innerHTML='<h3>'+esc(t.name)+'</h3><small>TRACK · '+t.type+'</small><label>Name<input data-field="track-name" value="'+esc(t.name)+'"></label><button data-action="add-lane">＋ ADD LANE</button><button data-action="delete-track">DELETE TRACK</button><p>'+t.lanes.length+' lane(s)</p>';}
  else {$("[data-inspector]").textContent="Select a track or clip.";}
  $("[data-selection]").textContent=c?c.track.name+" / "+c.clip.name:(t?t.name:"No selection");
  persist();
 }

 let selectedStep=null;
 const drumLabels={36:"KICK · C2",38:"SNARE · D2",40:"E2",42:"CLOSED HAT · F♯2",43:"G2",45:"A2",46:"OPEN HAT · A♯2",47:"B2"};
 const pitchLabel=p=>drumLabels[p]||(["C","C♯","D","D♯","E","F","F♯","G","G♯","A","A♯","B"][p%12]+(Math.floor(p/12)-1));
 function renderSteps(clip){
   const grid=$("[data-step-grid]");
   const bars=Math.max(1,Math.min(8,Number(clip.stepBars||clip.length||1)));
   const steps=bars*16;
   const pitches=[...new Set([36,38,42,46,...(clip.notes||[]).map(n=>n.n)])].filter(p=>Number.isInteger(p)&&p>=0&&p<=127).sort((a,b)=>b-a);
   grid.style.gridTemplateColumns="112px repeat("+steps+",30px)";
   grid.style.minWidth=(112+steps*33)+"px";
   grid.innerHTML='<div class="r10-step-corner">NOTE / DRUM</div>'+Array.from({length:steps},(_,i)=>'<div class="r10-step-number '+(i%4===0?"beat-start":"")+'">'+(i+1)+'</div>').join("")+
    pitches.map(pitch=>'<div class="r10-step-row-label"><i></i>'+pitchLabel(pitch)+'</div>'+Array.from({length:steps},(_,i)=>{
      const note=(clip.notes||[]).find(n=>n.n===pitch&&Math.abs(n.s-i/4)<0.0001);
      const active=!!note,selected=selectedStep?.pitch===pitch&&selectedStep?.step===i;
      return '<button class="r10-step-cell '+(active?"active ":"")+(selected?"selected ":"")+(i%4===0?"beat-start":"")+'" data-step-cell="'+i+'" data-step-pitch="'+pitch+'" aria-label="'+pitchLabel(pitch)+' step '+(i+1)+'" aria-pressed="'+active+'"><i></i></button>';
    }).join("")).join("");
   const count=(clip.notes||[]).filter(n=>pitches.includes(n.n)&&n.s>=0&&n.s<bars*4).length;
   const selected=(clip.notes||[]).find(n=>selectedStep&&n.n===selectedStep.pitch&&Math.abs(n.s-selectedStep.step/4)<0.0001);
   $("[data-step-count]").textContent=count+" ACTIVE STEPS";
   $("[data-step-title]").textContent=clip.name+" · STEP EDIT";
   $("[data-step-summary]").textContent=steps+" STEPS · "+bars+(bars===1?" BAR":" BARS");
   $("[data-step-bars]").value=String(bars);
   $("[data-step-velocity]").disabled=!selected;
   $("[data-step-velocity]").value=String(selected?.v||100);
   $("[data-step-velocity-value]").textContent=selected?String(selected.v||100):"—";
 }
 function openSteps(){
   const c=currentClip();
   if(!c||c.clip.kind!=="notes"){state("SELECT A MIDI NOTE CLIP");return;}
   selectedStep=null;
   $(".r10-seq-edit").hidden=true;
   $(".r10-step-editor").hidden=false;
   renderSteps(c.clip);
   state("STEP SEQUENCER");
 }
 function openEdit(){const c=currentClip();if(!c){state("SELECT A CLIP");return;}if(c.clip.kind!=="notes"){state(c.clip.kind.toUpperCase()+" EDITOR PENDING");return;}const edit=$(".r10-seq-edit");edit.hidden=false;$("[data-edit-title]").textContent=c.clip.name;$("[data-edit-snap]").textContent=snap;renderPiano(c.clip);state("EDIT MODE");}
 function renderPiano(c){
  const topPitch=83,rows=48,beatWidth=barW*zoom/4;
  const maxBeat=Math.max(16,(c.length||4)*4,...(c.notes||[]).map(n=>n.s+n.l));
  const width=Math.max(4,Math.ceil(maxBeat/4))*barW*zoom;
  const labels=Array.from({length:rows},(_,i)=>{const pitch=topPitch-i,name=["C","C♯","D","D♯","E","F","F♯","G","G♯","A","A♯","B"][pitch%12],octave=Math.floor(pitch/12)-1;return '<div class="'+(pitch%12===0?"octave":"")+'">'+name+(pitch%12===0?octave:"")+'</div>';}).join("");
  for(const [i,n] of (c.notes||[]).entries())if(!n.id)n.id=c.id+"-note-"+i;
  for(const id of [...selectedNoteIds])if(!(c.notes||[]).some(n=>n.id===id))selectedNoteIds.delete(id);
  const noteMarkup=(c.notes||[]).map(n=>'<button class="r10-midi-note '+(selectedNoteIds.has(n.id)?"selected":"")+'" data-note-id="'+esc(n.id)+'" aria-label="MIDI note '+n.n+'" style="left:'+(n.s*beatWidth)+'px;top:'+((topPitch-n.n)*15)+'px;width:'+Math.max(9,n.l*beatWidth-2)+'px"><span class="note-resize"></span></button>').join("");
  const grid=$("[data-piano]");
  grid.innerHTML='<div class="key-labels">'+labels+'</div><div class="note-grid" style="width:'+width+'px;height:'+(rows*15)+'px">'+noteMarkup+'</div>';
  const velocity=$("[data-velocity]");
  velocity.innerHTML=(c.notes||[]).map(n=>'<button class="r10-midi-velocity '+(selectedNoteIds.has(n.id)?"selected":"")+'" data-velocity-note="'+esc(n.id)+'" title="Velocity '+(n.v||86)+'"><i style="height:'+((n.v||86)/127*100)+'%"></i></button>').join("");
  persist();
 }
 root.addEventListener("pointerdown",e=>{if(!e.target.closest("input,select,textarea,button")){try{root.focus({preventScroll:true});}catch{root.focus();}}},{capture:true});
 root.addEventListener("click",e=>{
  const b=e.target.closest("button");if(!b)return;
  if(b.dataset.stepCell!==undefined){
    const c=currentClip();if(!c||c.clip.kind!=="notes")return;
    const pitch=Number(b.dataset.stepPitch),step=Number(b.dataset.stepCell);
    const existing=c.clip.notes.find(n=>n.n===pitch&&Math.abs(n.s-step/4)<0.0001);
    checkpoint();
    if(existing&&selectedStep?.pitch===pitch&&selectedStep?.step===step){toggleStep(c.clip,pitch,step);selectedStep=null;}
    else if(existing){selectedStep={pitch,step};}
    else {toggleStep(c.clip,pitch,step);selectedStep={pitch,step};}
    renderSteps(c.clip);renderPiano(c.clip);render();state("STEP UPDATED");return;
  }
  if(b.dataset.tool){tool=b.dataset.tool;root.querySelectorAll("[data-tool]").forEach(x=>x.classList.toggle("active",x===b));state(tool.toUpperCase()+" TOOL");return;}
  const action=b.dataset.action,te=b.closest("[data-track]");
  if(action==="steps"){openSteps();return;}
  if(action==="close-steps"){$(".r10-step-editor").hidden=true;state("SONG VIEW");return;}
  if(b.dataset.clip){
    const id=b.dataset.clip;
    if(e.shiftKey){
      if(selectedClipIds.has(id))selectedClipIds.delete(id);else selectedClipIds.add(id);
      selectedClip=selectedClipIds.has(id)?id:([...selectedClipIds][0]||null);
    }else if(!selectedClipIds.has(id)){selectedClipIds.clear();selectedClipIds.add(id);selectedClip=id;}
    const c=selectedClip?getClip(selectedClip):null;
    if(c){selectedTrack=c.track.id;selectedLane=c.lane.id;}
    render();state(selectedClipIds.size>1?selectedClipIds.size+" CLIPS SELECTED":"CLIP SELECTED");return;
  }
  if(b.dataset.lane){selectedLane=b.dataset.lane;selectedTrack=tracks.find(t=>t.lanes.some(l=>l.id===selectedLane)).id;selectedClip=null;selectedClipIds.clear();render();return;}
  if(action==="select-track"&&te){selectedTrack=te.dataset.track;selectedLane=currentTrack().lanes[0].id;selectedClip=null;selectedClipIds.clear();render();return;}
  if(b.dataset.toggle&&te){const t=getTrack(te.dataset.track);t[b.dataset.toggle]=!t[b.dataset.toggle];b.classList.toggle("on",t[b.dataset.toggle]);return;}
  if(b.dataset.editAction==="quantize"){const c=currentClip();if(c?.clip.kind==="notes"){checkpoint();quantizeNotes(c.clip.notes,snap,selectedNoteIds.size?[...selectedNoteIds]:null);renderPiano(c.clip);state("NOTES QUANTIZED");}return;}
  if(action==="edit"||action==="open-clip"){selectedNoteIds.clear();openEdit();return;}
  if(action==="close-edit"){$(".r10-seq-edit").hidden=true;state("SONG VIEW");return;}
  if(action==="add-track"){checkpoint();const type=(window.prompt("Track type: instrument, audio, automation","instrument")||"").toLowerCase();if(!["instrument","audio","automation"].includes(type)){state("TRACK NOT CREATED");return;}const id="track-"+next++,lane="lane-"+next++;const t={id,name:type.toUpperCase()+" "+(tracks.length+1),type:type.toUpperCase(),color:["#8cae58","#6d9caf","#c18a55","#a77cae"][tracks.length%4],lanes:[{id:lane,name:type==="audio"?"Audio":type==="automation"?"Volume":"Notes",clips:[]}]};tracks.push(t);selectedTrack=id;selectedLane=lane;selectedClip=null;render();state("TRACK CREATED");return;}
  if(action==="add-lane"){checkpoint();const t=currentTrack();if(!t)return;const id="lane-"+next++;t.lanes.push({id,name:"Lane "+(t.lanes.length+1),kind:t.type==="AUDIO"?"audio":t.type==="AUTOMATION"?"automation":"notes",clips:[]});selectedLane=id;render();return;}
  if(action==="delete-track"){checkpoint();if(tracks.length===1){state("KEEP AT LEAST ONE TRACK");return;}tracks.splice(tracks.findIndex(t=>t.id===selectedTrack),1);selectedTrack=tracks[0].id;selectedLane=tracks[0].lanes[0].id;selectedClip=null;render();return;}
  if(action==="duplicate-clip"){const ids=selectedClipIds.size?[...selectedClipIds]:[selectedClip];if(!ids.length||!ids[0])return;checkpoint();const copies=[];for(const id of ids){const item=getClip(id);if(item){const copy=duplicateClip(item.lane,id,"clip-"+next++);if(copy)copies.push({copy,item});}}if(copies.length){selectedClipIds.clear();copies.forEach(x=>selectedClipIds.add(x.copy.id));selectedClip=copies[0].copy.id;selectedTrack=copies[0].item.track.id;selectedLane=copies[0].item.lane.id;render();state(copies.length>1?copies.length+" CLIPS DUPLICATED":"CLIP DUPLICATED");}return;}
  if(action==="delete-clip"){const ids=selectedClipIds.size?[...selectedClipIds]:[selectedClip];checkpoint();for(const id of ids){const item=id&&getClip(id);if(item)eraseClip(item.lane,id);}selectedClipIds.clear();selectedClip=null;render();state("CLIPS DELETED");return;}
  if(action==="track-menu"){selectedTrack=te.dataset.track;selectedLane=currentTrack().lanes[0].id;selectedClip=null;render();return;}
  if(action==="inspector"){const panel=$(".r10-seq-inspector"),collapsed=panel.classList.toggle("collapsed");b.setAttribute("aria-expanded",String(!collapsed));return;}
  if(action==="undo"){restoreHistory("undo");return;} if(action==="redo"){restoreHistory("redo");return;}
  if(b.dataset.zoom){zoom=Math.max(.5,Math.min(2,zoom+(b.dataset.zoom==="+"?.125:-.125)));$("[data-zoom-value]").textContent=Math.round(zoom*100)+"%";renderRuler();render();return;}
 });
 root.addEventListener("change",e=>{
  if(e.target.matches("[data-step-bars]")){
    const c=currentClip();if(!c||c.clip.kind!=="notes")return;
    checkpoint();c.clip.stepBars=Number(e.target.value);c.clip.length=Number(e.target.value);selectedStep=null;
    renderSteps(c.clip);renderPiano(c.clip);render();state("PATTERN LENGTH UPDATED");return;
  }
  if(e.target.matches("[data-step-velocity]")){
    const c=currentClip();if(!c||!selectedStep)return;
    checkpoint();setStepVelocity(c.clip,selectedStep.pitch,selectedStep.step,e.target.value);
    renderSteps(c.clip);renderPiano(c.clip);state("STEP VELOCITY UPDATED");return;
  }
  if(e.target.matches("[data-snap]")){snap=e.target.value;state("SNAP "+snap);return;}const f=e.target.dataset.field,c=currentClip(),t=currentTrack();if(f==="name"&&c)c.clip.name=e.target.value;if(f==="start"&&c)c.clip.start=Math.max(0,Number(e.target.value)-1);if(f==="length"&&c)c.clip.length=Math.max(1,Number(e.target.value));if(f==="track-name"&&t)t.name=e.target.value;render();});
 // Creación de clips: gesto Pencil con arrastre, gestionado en pointerdown/pointermove.

 // --- MIDI Edit Mode: drawing, selection, move, resize, velocity and quantize ---
 const piano=$("[data-piano]");
 let noteGesture=null;
 const noteAtPointer=(event,grid)=>{
   const rect=grid.getBoundingClientRect(),beatWidth=barW*zoom/4;
   return {beat:Math.max(0,(event.clientX-rect.left)/beatWidth),pitch:Math.max(0,Math.min(127,83-Math.floor((event.clientY-rect.top)/15)))};
 };
 piano.addEventListener("pointerdown",event=>{
   const c=currentClip();if(!c||c.clip.kind!=="notes"||$(".r10-seq-edit").hidden)return;
   const grid=event.target.closest(".note-grid");if(!grid)return;
   const point=noteAtPointer(event,grid),noteEl=event.target.closest("[data-note-id]");
   if(noteEl){
     const note=c.clip.notes.find(n=>n.id===noteEl.dataset.noteId);if(!note)return;
     if(event.shiftKey){if(selectedNoteIds.has(note.id))selectedNoteIds.delete(note.id);else selectedNoteIds.add(note.id);renderPiano(c.clip);event.preventDefault();return;}
     if(!selectedNoteIds.has(note.id)){selectedNoteIds.clear();selectedNoteIds.add(note.id);}
     const mode=event.target.closest(".note-resize")?"resize":"move";
     const targets=mode==="move"?c.clip.notes.filter(n=>selectedNoteIds.has(n.id)):[note];
     checkpoint();
     noteGesture={mode,originX:event.clientX,originY:event.clientY,beat:point.beat,entries:targets.map(n=>({note:n,s:n.s,n:n.n,l:n.l})),clip:c.clip};
   }else{
     selectedNoteIds.clear();
     const step=snapBeatsFor(snap)||snapBeatsFor("1/32"),start=snapBeatFor(point.beat,snap);
     checkpoint();
     const note=createNote(c.clip,{n:point.pitch,s:start,l:step,v:86},c.clip.id+"-note-"+next++);
     selectedNoteIds.add(note.id);
     noteGesture={mode:"draw",originX:event.clientX,originY:event.clientY,beat:start,entries:[{note,s:note.s,n:note.n,l:note.l}],clip:c.clip};
   }
   piano.setPointerCapture?.(event.pointerId);event.preventDefault();renderPiano(c.clip);
 });
 piano.addEventListener("pointermove",event=>{
   if(!noteGesture)return;
   const c=noteGesture.clip,beatWidth=barW*zoom/4,dx=(event.clientX-noteGesture.originX)/beatWidth,dy=Math.round((noteGesture.originY-event.clientY)/15);
   for(const entry of noteGesture.entries){
     if(noteGesture.mode==="move")moveNote(entry.note,entry.s+dx,entry.n+dy,snap);
     else if(noteGesture.mode==="resize")resizeNote(entry.note,entry.l+dx,snap);
     else if(noteGesture.mode==="draw"){
       const raw=noteGesture.beat+dx;
       resizeNote(entry.note,Math.max(snapBeatsFor(snap)||snapBeatsFor("1/32"),snapBeatFor(raw,snap)-noteGesture.beat),snap);
     }
   }
   const grid=piano.querySelector(".note-grid");
   if(grid){
     for(const entry of noteGesture.entries){
       const el=grid.querySelector('[data-note-id="'+CSS.escape(entry.note.id)+'"]');
       if(el){el.style.left=(entry.note.s*beatWidth)+"px";el.style.top=((83-entry.note.n)*15)+"px";el.style.width=Math.max(9,entry.note.l*beatWidth-2)+"px";}
     }
   }
   event.preventDefault();
 });
 const finishNoteGesture=()=>{
   if(!noteGesture)return;
   const c=noteGesture.clip;noteGesture=null;renderPiano(c);render();state("MIDI NOTE EDITED");
 };
 piano.addEventListener("pointerup",finishNoteGesture);
 piano.addEventListener("pointercancel",finishNoteGesture);
 const velocityPane=$("[data-velocity]");
 let velocityGesture=null;
 const updateVelocity=(event)=>{
   if(!velocityGesture)return;
   const rect=velocityPane.getBoundingClientRect(),value=Math.max(1,Math.min(127,Math.round((1-(event.clientY-rect.top)/rect.height)*127)));
   for(const note of velocityGesture.notes)setNoteVelocity(note,value);
   for(const note of velocityGesture.notes){const el=velocityPane.querySelector('[data-velocity-note="'+CSS.escape(note.id)+'"] i');if(el)el.style.height=(note.v/127*100)+"%";}
 };
 velocityPane.addEventListener("pointerdown",event=>{
   const c=currentClip(),bar=event.target.closest("[data-velocity-note]");if(!c||!bar)return;
   const note=c.clip.notes.find(n=>n.id===bar.dataset.velocityNote);if(!note)return;
   if(!selectedNoteIds.has(note.id)){selectedNoteIds.clear();selectedNoteIds.add(note.id);}
   velocityGesture={notes:c.clip.notes.filter(n=>selectedNoteIds.has(n.id))};checkpoint();velocityPane.setPointerCapture?.(event.pointerId);updateVelocity(event);event.preventDefault();
 });
 velocityPane.addEventListener("pointermove",updateVelocity);
 const finishVelocity=()=>{if(!velocityGesture)return;velocityGesture=null;const c=currentClip();if(c)renderPiano(c.clip);state("VELOCITY EDITED");};
 velocityPane.addEventListener("pointerup",finishVelocity);
 velocityPane.addEventListener("pointercancel",finishVelocity);
 // --- INICIO DEL FIX: edición de clips y Undo/Redo ---
 const history=createHistory(()=>tracks,data=>tracks.splice(0,tracks.length,...data));
 function checkpoint(){history.checkpoint();}
 function restoreHistory(direction){
   if(!history[direction]()){state(direction==="undo"?"NOTHING TO UNDO":"NOTHING TO REDO");return;}
   selectedTrack=tracks[0]?.id||null;selectedLane=tracks[0]?.lanes[0]?.id||null;selectedClip=null;selectedClipIds.clear();render();state(direction.toUpperCase()+" · RESTORED");
 }
 const snapBars=()=>snapBarsFor(snap);
 const snapBar=value=>snapBarFor(value,snap);
 let clipDrag=null,drawDrag=null,clipResizeDrag=null;
 const lanesPane=$(".r10-seq-lanes-scroll");
 lanesPane.addEventListener("pointerdown",e=>{
   const clipEl=e.target.closest("[data-clip]"),row=e.target.closest("[data-lane-row]");
   if(clipEl){
     const found=getClip(clipEl.dataset.clip);if(!found)return;
     if(e.target.closest(".r10-clip-resize-handle")&&tool==="arrow"){
       selectedClip=found.clip.id;selectedTrack=found.track.id;selectedLane=found.lane.id;checkpoint();
       clipResizeDrag={clip:found.clip,originX:e.clientX,length:found.clip.length};
       lanesPane.setPointerCapture?.(e.pointerId);e.preventDefault();return;
     }
     if(tool==="mute"){checkpoint();const muted=toggleClipMute(found.clip);render();state(muted?"CLIP MUTED":"CLIP UNMUTED");return;}
     if(tool==="razor"){
       const rect=clipEl.getBoundingClientRect(),local=(e.clientX-rect.left)/(barW*zoom),cut=snapBar(found.clip.start+local);
       if(cut<=found.clip.start+.05||cut>=found.clip.start+found.clip.length-.05){state("CUT MUST BE INSIDE CLIP");return;}
       checkpoint();const right=splitClip(found.lane,found.clip.id,cut,"clip-"+next++);
       if(!right){state("CUT MUST BE INSIDE CLIP");return;}
       selectedClip=right.id;selectedClipIds.clear();selectedClipIds.add(right.id);render();state("CLIP SPLIT");return;
     }
     if(tool==="eraser"){checkpoint();eraseClip(found.lane,found.clip.id);selectedClip=null;render();state("CLIP DELETED");return;}
     if(tool==="arrow"){
       if(e.shiftKey)return;
       if(!selectedClipIds.has(found.clip.id)){selectedClipIds.clear();selectedClipIds.add(found.clip.id);}
       selectedClip=found.clip.id;selectedTrack=found.track.id;selectedLane=found.lane.id;render();
       const moving=[...selectedClipIds].map(id=>getClip(id)).filter(Boolean).map(item=>({clip:item.clip,start:item.clip.start}));
       checkpoint();clipDrag={clips:moving,originX:e.clientX,moved:false};
       lanesPane.setPointerCapture?.(e.pointerId);e.preventDefault();return;
     }
   }
   if(row&&tool==="pencil"&&!clipEl){
     const t=tracks.find(x=>x.lanes.some(l=>l.id===row.dataset.laneRow)),lane=t?.lanes.find(l=>l.id===row.dataset.laneRow);if(!lane)return;
     const rect=row.getBoundingClientRect(),x=laneBarFromPointer(e.clientX,rect.left,barW,zoom),start=snapBar(x);
     checkpoint();const c=createClip(lane,{id:"clip-"+next++,name:lane.name+" Clip",start,length:Math.max(snapBars()||1,snapBars()),kind:lane.kind||(t.type==="AUDIO"?"audio":t.type==="AUTOMATION"?"automation":"notes"),notes:[]});selectedTrack=t.id;selectedLane=lane.id;selectedClip=c.id;selectedClipIds.clear();selectedClipIds.add(c.id);drawDrag={clip:c,originX:e.clientX,start};render();lanesPane.setPointerCapture?.(e.pointerId);e.preventDefault();return;
   }
 });
 lanesPane.addEventListener("pointermove",e=>{
   if(clipResizeDrag){const dx=(e.clientX-clipResizeDrag.originX)/(barW*zoom);resizeClip(clipResizeDrag.clip,clipResizeDrag.length+dx,snap);const el=lanesPane.querySelector('[data-clip="'+clipResizeDrag.clip.id+'"]');if(el)el.style.width=(clipResizeDrag.clip.length*barW*zoom)+"px";}
   if(clipDrag){const dx=(e.clientX-clipDrag.originX)/(barW*zoom);if(Math.abs(dx)>.01)clipDrag.moved=true;for(const item of clipDrag.clips){moveClip(item.clip,item.start+dx,snap);const el=lanesPane.querySelector('[data-clip="'+item.clip.id+'"]');if(el)el.style.left=(item.clip.start*barW*zoom)+"px";}}
   if(drawDrag){const dx=(e.clientX-drawDrag.originX)/(barW*zoom),length=Math.max(snapBars()||1,snapBar(drawDrag.start+dx)-drawDrag.start);drawDrag.clip.length=length;const el=lanesPane.querySelector('[data-clip="'+drawDrag.clip.id+'"]');if(el)el.style.width=(length*barW*zoom)+"px";}
 });
 const finishPointer=()=>{
   if(clipDrag?.moved){render();state("CLIP MOVED");}
   if(clipResizeDrag){render();state("CLIP RESIZED");}
   if(drawDrag){render();state("CLIP DRAWN");}
   clipDrag=null;drawDrag=null;clipResizeDrag=null;
 };
 lanesPane.addEventListener("pointerup",finishPointer);lanesPane.addEventListener("pointercancel",finishPointer);
 // Persistir una instantánea antes de las modificaciones numéricas del Inspector.
 root.addEventListener("focusin",e=>{if(e.target.matches("[data-field]"))checkpoint();},{once:false});
 // Shortcuts de Reason 10 para herramientas y edición.
 root.addEventListener("keydown",e=>{
   if(e.target.matches("input,select,textarea"))return;
   const keys={q:"arrow",w:"pencil",e:"eraser",r:"razor",t:"mute",y:"zoom",u:"hand"};
   const key=e.key.toLowerCase();
   const editClip=currentClip();
   if(!$(".r10-seq-edit").hidden&&editClip?.clip.kind==="notes"){
     const notes=editClip.clip.notes,ids=selectedNoteIds.size?[...selectedNoteIds]:null;
     if((e.key==="Backspace"||e.key==="Delete")&&ids){e.preventDefault();checkpoint();editClip.clip.notes=notes.filter(n=>!selectedNoteIds.has(n.id));selectedNoteIds.clear();renderPiano(editClip.clip);render();state("NOTES DELETED");return;}
     if((e.ctrlKey||e.metaKey)&&key==="k"){e.preventDefault();checkpoint();quantizeNotes(notes,snap,ids);renderPiano(editClip.clip);state("NOTES QUANTIZED");return;}
     if(ids&&["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.key)){e.preventDefault();checkpoint();const selected=notes.filter(n=>selectedNoteIds.has(n.id));if(e.key==="ArrowUp")transposeNotes(selected,1);if(e.key==="ArrowDown")transposeNotes(selected,-1);if(e.key==="ArrowLeft"||e.key==="ArrowRight"){const delta=(e.key==="ArrowLeft"?-1:1)*(snapBeatsFor(snap)||.25);for(const n of selected)moveNote(n,n.s+delta,n.n,"OFF");}renderPiano(editClip.clip);render();state("NOTES MOVED");return;}
   }
   if((e.ctrlKey||e.metaKey)&&key==="z"){e.preventDefault();restoreHistory(e.shiftKey?"redo":"undo");return;}
   if((e.ctrlKey||e.metaKey)&&key==="y"){e.preventDefault();restoreHistory("redo");return;}
   if(key==="s"&&!e.ctrlKey&&!e.metaKey){e.preventDefault();snap=snap==="OFF"?"1/16":"OFF";$("[data-snap]").value=snap;$("[data-edit-snap]").textContent=snap;state("SNAP "+snap);return;}
   if(keys[key]){tool=keys[key];root.querySelectorAll("[data-tool]").forEach(x=>x.classList.toggle("active",x.dataset.tool===tool));state(tool.toUpperCase()+" TOOL");}
 });
 // --- FIN DEL FIX ---
 renderRuler();render();return root;
}