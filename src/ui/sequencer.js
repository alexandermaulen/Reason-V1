const initialTracks = [
  {id:"track-transport",name:"Transport",type:"transport",color:"#858d91",height:30,clips:[]},
  {id:"track-audio-1",name:"Audio Track 1",type:"audio",color:"#9ba76a",height:58,clips:[{id:"clip-a1",name:"Audio 1",start:0,length:16}]},
  {id:"track-audio-2",name:"Audio Track 2",type:"audio",color:"#c4a16a",height:58,clips:[{id:"clip-a2",name:"Audio 2",start:8,length:8}]},
  {id:"track-kong",name:"Kong",type:"notes",color:"#7194bd",height:58,clips:[{id:"clip-kong",name:"Pattern 1",start:0,length:8}]},
  {id:"track-thor",name:"Thor",type:"notes",color:"#d18c57",height:58,clips:[{id:"clip-thor",name:"Verse",start:8,length:8}]},
  {id:"track-automation",name:"Mixer Automation",type:"automation",color:"#b27fba",height:58,clips:[{id:"clip-auto",name:"Volume",start:0,length:16}]}
];
const esc = value => String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
let tracks = initialTracks.map(track => ({...track,clips:track.clips.map(clip=>({...clip}))}));
let selectedTrack = tracks[1].id;
let selectedClip = null;
let activeTool = "pointer";
let snap = true;
let snapValue = 1;
let zoom = 1;
let scrollBar = 0;
let songMode = "song";
let editMode = false;
let playing = false;
let cursor = 0;
let undoStack = [];
let redoStack = [];
let clipboard = null;
let bars = 64;
const snapPosition = value => snap ? Math.max(0,Math.round(value/snapValue)*snapValue) : Math.max(0,value);
const trackById = id => tracks.find(track=>track.id===id);
function saveUndo(){undoStack.push(JSON.stringify({tracks,selectedTrack,selectedClip,bars}));if(undoStack.length>80)undoStack.shift();redoStack=[];}
function restore(snapshot){const data=JSON.parse(snapshot);tracks=data.tracks;selectedTrack=data.selectedTrack;selectedClip=data.selectedClip;bars=data.bars;render();}
function undo(){if(!undoStack.length)return;redoStack.push(JSON.stringify({tracks,selectedTrack,selectedClip,bars}));restore(undoStack.pop());}
function redo(){if(!redoStack.length)return;undoStack.push(JSON.stringify({tracks,selectedTrack,selectedClip,bars}));restore(redoStack.pop());}
function clipMarkup(clip,track){
 const left=clip.start/bars*100,width=clip.length/bars*100;
 const selected=selectedClip===clip.id;
 return `<div class="r10-song-clip ${track.type} ${selected?"is-selected":""}" data-clip-id="${clip.id}" style="left:${left}%;width:${Math.max(width,.6)}%;--clip-color:${track.color}" tabindex="0"><span class="clip-label">${esc(clip.name)}</span><span class="clip-body">${track.type==="audio"?'<i class="waveform-bars"></i>':track.type==="notes"?'<i class="midi-preview"></i>':track.type==="automation"?'<i class="automation-preview"></i>':""}</span><span class="clip-edge clip-edge-left"></span><span class="clip-edge clip-edge-right"></span></div>`;
}
function render(){
 const ruler=Array.from({length:bars},(_,i)=>`<span class="r10-bar-number">${i+1}</span>`).join("");
 const rows=tracks.map(track=>`<div class="r10-song-track ${selectedTrack===track.id?"is-selected":""}" data-track-id="${track.id}" style="--track-color:${track.color};min-height:${track.height}px">
 <div class="r10-track-label"><span class="r10-track-grip">⠿</span><span class="r10-track-type">${track.type==="audio"?"◧":track.type==="notes"?"♫":track.type==="automation"?"⌁":"◷"}</span><button class="r10-track-name" data-action="select-track">${esc(track.name)}</button><button data-action="mute-track" class="r10-track-toggle" aria-label="Mute">M</button><button data-action="solo-track" class="r10-track-toggle" aria-label="Solo">S</button><button data-action="arm-track" class="r10-track-toggle" aria-label="Record enable">●</button><button data-action="track-menu" class="r10-track-menu">▾</button></div>
 <div class="r10-track-lanes"><div class="r10-lane-grid">${track.clips.map(clip=>clipMarkup(clip,track)).join("")}</div></div></div>`).join("");
 const el=document.getElementById("sequencer-panel");
 el.innerHTML=`<section class="r10-sequencer">
 <header class="r10-seq-title"><div><span class="r10-seq-eyebrow">REASON 10 · SEQUENCER</span><strong>Sequencer</strong></div><div class="r10-seq-header-actions"><button data-action="toggle-edit" class="${editMode?"active":""}">EDIT MODE</button><button data-action="toggle-blocks" class="${songMode==="blocks"?"active":""}">BLOCKS</button><button data-action="add-track">＋ ADD TRACK</button><button data-action="seq-menu">⋯</button></div></header>
 <div class="r10-seq-toolbar"><div class="r10-tools">${[["pointer","↖","Pointer"],["pencil","✎","Pencil"],["eraser","⌫","Eraser"],["razor","╱","Razor"],["mute","M","Mute"],["zoom","⌕","Magnifier"],["hand","✋","Hand"]].map(([tool,glyph,label])=>`<button title="${label}" aria-label="${label}" data-tool="${tool}" class="${activeTool===tool?"active":""}">${glyph}</button>`).join("")}</div><div class="r10-edit-modes"><button data-action="slice-edit">SLICE EDIT</button><button data-action="pitch-edit">PITCH EDIT</button><button data-action="comp-edit">COMP EDIT</button></div><div class="r10-snap"><button data-action="snap" class="${snap?"active":""}">SNAP</button><select data-setting="snap"><option value="1" ${snapValue===1?"selected":""}>1/16</option><option value="2" ${snapValue===2?"selected":""}>1/8</option><option value="4" ${snapValue===4?"selected":""}>1/4</option><option value="4.0">Bar</option></select></div></div>
 <div class="r10-arrange-scroll"><div class="r10-arrange-canvas" style="--bars:${bars};--zoom:${zoom}">
 <div class="r10-arrange-ruler"><div class="r10-track-head-spacer"><span>TRACK LIST</span><button data-action="fold-tracks">⌄</button></div><div class="r10-ruler-grid">${ruler}</div></div>
 <div class="r10-song-body"><div class="r10-track-list">${rows}</div><div class="r10-arrange-pane"><div class="r10-arrange-grid">${tracks.map(track=>`<div class="r10-arrange-lane" data-lane-track="${track.id}"></div>`).join("")}</div><div class="r10-playhead" style="left:${cursor/bars*100}%"></div></div></div>
 </div></div>
 <div class="r10-song-navigator"><span>SONG NAVIGATOR</span><input aria-label="Song navigator" type="range" min="0" max="100" value="${scrollBar}" data-setting="navigator"><span>${cursor+1}.1.1.0</span><button data-action="zoom-out">−</button><button data-action="zoom-in">＋</button></div>
 <div class="r10-inspector"><strong>INSPECTOR</strong><label>POSITION <input value="${selectedClip?trackById(selectedTrack)?.clips.find(c=>c.id===selectedClip)?.start+1||1:1}" data-inspector="position"></label><label>LENGTH <input value="${selectedClip?trackById(selectedTrack)?.clips.find(c=>c.id===selectedClip)?.length||1:1}" data-inspector="length"></label><label>FADE IN <input type="number" value="0" min="0"></label><label>FADE OUT <input type="number" value="0" min="0"></label><label>LEVEL <input type="number" value="0" step=".1"></label><span class="r10-inspector-hint">${selectedClip?"CLIP SELECTED":"NO CLIP SELECTED"}</span></div>
 <div class="r10-seq-status"><span>${tracks.length} TRACKS</span><span>${songMode.toUpperCase()} VIEW</span><span>${activeTool.toUpperCase()} TOOL</span><span>${snap?"SNAP ON":"SNAP OFF"}</span></div>
 </section>`;
}
function addTrack(type="notes"){saveUndo();const count=tracks.filter(t=>t.type===type).length+1;const names={notes:"Instrument",audio:"Audio Track",automation:"Automation"};const id="track-"+Date.now();tracks.push({id,name:names[type]+" "+count,type,color:type==="audio"?"#a6a36e":type==="automation"?"#b27fba":"#7194bd",height:58,clips:[]});selectedTrack=id;render();}
function addClip(trackId,start=0){const track=trackById(trackId);if(!track||track.type==="transport")return;saveUndo();const id="clip-"+Date.now();track.clips.push({id,name:track.type==="audio"?"Audio Clip":track.type==="automation"?"Automation": "Note Clip",start:snapPosition(start),length:4});selectedClip=id;selectedTrack=trackId;render();}
function deleteSelected(){const track=trackById(selectedTrack);if(!track)return;if(selectedClip){saveUndo();track.clips=track.clips.filter(c=>c.id!==selectedClip);selectedClip=null;}else if(tracks.length>1){saveUndo();tracks=tracks.filter(t=>t.id!==selectedTrack);selectedTrack=tracks[0].id;}render();}
function selectTool(tool){activeTool=tool;render();}
function handleAction(action,el){
 const row=el.closest("[data-track-id]"),track=row?trackById(row.dataset.trackId):null;
 if(action==="select-track"&&track){selectedTrack=track.id;selectedClip=null;render();}
 if(action==="add-track")addTrack();
 if(action==="toggle-edit"){editMode=!editMode;render();}
 if(action==="toggle-blocks"){songMode=songMode==="song"?"blocks":"song";render();}
 if(action==="snap"){snap=!snap;render();}
 if(action==="zoom-in"){zoom=Math.min(4,zoom*1.25);render();}
 if(action==="zoom-out"){zoom=Math.max(.5,zoom/1.25);render();}
 if(action==="fold-tracks"){document.querySelector(".r10-track-list")?.classList.toggle("is-folded");}
 if(action==="mute-track"||action==="solo-track"||action==="arm-track")el.classList.toggle("active");
 if(action==="track-menu"&&track){const name=prompt("Nombre de pista",track.name);if(name?.trim()){saveUndo();track.name=name.trim();render();}}
 if(action==="slice-edit"||action==="pitch-edit"||action==="comp-edit"){el.classList.toggle("active");el.setAttribute("aria-pressed",String(el.classList.contains("active")));}
 if(action==="seq-menu"){const choice=prompt("Acciones: add audio / add automation / undo / redo / delete");if(choice==="add audio")addTrack("audio");else if(choice==="add automation")addTrack("automation");else if(choice==="undo")undo();else if(choice==="redo")redo();else if(choice==="delete")deleteSelected();}
}
export function renderSequencer(){render();return document.getElementById("sequencer-panel")?.innerHTML||"";}
export function bindSequencerControls(){
 const root=document.getElementById("sequencer-panel");if(!root||root.dataset.bound)return;root.dataset.bound="1";
 root.addEventListener("click",event=>{
  const tool=event.target.closest("[data-tool]");if(tool){selectTool(tool.dataset.tool);return;}
  const action=event.target.closest("[data-action]");if(action){handleAction(action.dataset.action,action);return;}
  const clip=event.target.closest("[data-clip-id]");if(clip){selectedClip=clip.dataset.clipId;selectedTrack=clip.closest("[data-track-id]")?.dataset.trackId||selectedTrack;render();return;}
  const lane=event.target.closest("[data-lane-track]");if(lane&&activeTool==="pencil"){const rect=lane.getBoundingClientRect();const bar=Math.floor((event.clientX-rect.left)/rect.width*bars);addClip(lane.dataset.laneTrack,bar);}
 });
 root.addEventListener("change",event=>{
  if(event.target.dataset.setting==="snap"){snapValue=Number(event.target.value);return;}
  if(event.target.dataset.setting==="navigator"){scrollBar=Number(event.target.value);const scroller=root.querySelector(".r10-arrange-scroll");if(scroller)scroller.scrollLeft=(scroller.scrollWidth-scroller.clientWidth)*scrollBar/100;}
  if(event.target.dataset.inspector&&selectedClip){const track=trackById(selectedTrack),clip=track?.clips.find(c=>c.id===selectedClip);if(!clip)return;saveUndo();if(event.target.dataset.inspector==="position")clip.start=snapPosition(Number(event.target.value)-1);if(event.target.dataset.inspector==="length")clip.length=Math.max(1,Number(event.target.value));render();}
 });
 root.addEventListener("dblclick",event=>{const clip=event.target.closest("[data-clip-id]");if(clip){editMode=true;alert("Edit Mode: abre aquí el editor de notas, audio o automatización asociado al clip.");render();}});
 root.addEventListener("contextmenu",event=>{const clipEl=event.target.closest("[data-clip-id]");if(!clipEl)return;event.preventDefault();const track=trackById(selectedTrack);const clip=track?.clips.find(c=>c.id===clipEl.dataset.clipId);if(!clip)return;const action=prompt("Clip: copy / duplicate / split / mute / delete");if(action==="copy")clipboard={...clip};if(action==="duplicate"){saveUndo();track.clips.push({...clip,id:"clip-"+Date.now(),start:clip.start+clip.length});render();}if(action==="split"){saveUndo();const half=Math.max(1,Math.floor(clip.length/2));clip.length=half;track.clips.push({...clip,id:"clip-"+Date.now(),name:clip.name,start:clip.start+half,length:half});render();}if(action==="mute"){saveUndo();clip.muted=!clip.muted;render();}if(action==="delete"){saveUndo();track.clips=track.clips.filter(c=>c.id!==clip.id);selectedClip=null;render();}});
 document.addEventListener("keydown",event=>{if(!root.isConnected)return;if(event.target.matches("input,select,textarea"))return;const keys={q:"pointer",w:"pencil",e:"eraser",r:"razor",t:"mute",y:"zoom",u:"hand"};if(keys[event.key.toLowerCase()]){event.preventDefault();selectTool(keys[event.key.toLowerCase()]);}if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="z"){event.preventDefault();undo();}if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="y"){event.preventDefault();redo();}if(event.key==="Delete"||event.key==="Backspace")deleteSelected();});
 render();
}
