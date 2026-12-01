const initialTracks = () => [
  {id:"track-kong",name:"KONG",type:"INSTRUMENT",color:"#8cae58",lanes:[{id:"lane-kong",name:"Notes",kind:"notes",clips:[{id:"clip-kong",name:"Drums 01",start:0,length:8,kind:"notes",notes:[{n:36,s:0,l:1},{n:42,s:1,l:1},{n:38,s:2,l:1},{n:42,s:3,l:1},{n:36,s:4,l:1},{n:42,s:5,l:1},{n:38,s:6,l:1},{n:42,s:7,l:1}]}]}]},
  {id:"track-thor",name:"THOR",type:"INSTRUMENT",color:"#6d9caf",lanes:[{id:"lane-thor",name:"Notes",kind:"notes",clips:[{id:"clip-thor",name:"Bass line",start:4,length:8,kind:"notes",notes:[{n:40,s:0,l:2},{n:43,s:2,l:2},{n:47,s:4,l:2},{n:45,s:6,l:2}]}]}]},
  {id:"track-audio",name:"AUDIO 1",type:"AUDIO",color:"#c18a55",lanes:[{id:"lane-audio",name:"Audio",kind:"audio",clips:[{id:"clip-audio",name:"Vocal take",start:0,length:6,kind:"audio"}]}]}
];
const esc = s => String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export function renderSequencer(){
 const tracks=initialTracks();let selectedTrack=tracks[0].id,selectedLane=tracks[0].lanes[0].id,selectedClip="clip-kong",tool="arrow",snap="1/16",zoom=1,next=1;
 const root=document.createElement("div");root.className="r10-sequencer";
 root.innerHTML='<header class="r10-seq-head"><div class="r10-seq-title"><span class="r10-seq-mark">R</span><div><small>REASON 10 · SEQUENCER</small><h2>Sequencer</h2></div></div><div class="r10-seq-head-actions"><span data-seq-state>SONG VIEW</span><button data-action="add-track">＋ TRACK</button><button class="primary" data-action="edit">EDIT</button><button data-action="inspector">INSPECTOR</button></div></header><div class="r10-seq-toolbar"><div class="r10-seq-tools"><button data-tool="arrow" class="active" title="Selection">↖</button><button data-tool="pencil" title="Pencil">✎</button><button data-tool="eraser" title="Eraser">⌫</button><button data-tool="razor" title="Razor">╱</button><button data-tool="mute" title="Mute">◩</button><button data-tool="zoom" title="Magnifying Glass">⌕</button><button data-tool="hand" title="Hand">✋</button></div><label>SNAP <select data-snap><option>1/4</option><option>1/8</option><option selected>1/16</option><option>1/32</option><option>OFF</option></select></label><button data-action="undo">↶ UNDO</button><button data-action="redo">↷ REDO</button><span class="spacer"></span><button data-zoom="-">−</button><output data-zoom-value>100%</output><button data-zoom="+">＋</button></div><div class="r10-seq-main"><aside class="r10-seq-tracklist"><header>TRACK LIST <button data-action="add-track">＋</button></header><div data-track-list></div></aside><section class="r10-seq-arrangement"><div class="r10-seq-ruler" data-ruler></div><div class="r10-seq-lanes-scroll"><div data-lanes></div></div><footer class="r10-seq-navigator"><span>SONG NAVIGATOR</span><div data-song-nav></div><span>1—32</span></footer></section><aside class="r10-seq-inspector"><header>INSPECTOR</header><div data-inspector></div></aside></div><footer class="r10-seq-foot"><span data-selection></span><span>SONG VIEW · 4/4 · 120 BPM</span><span>REASON V1</span></footer><section class="r10-seq-edit" hidden><header><div><small>EDIT MODE</small><strong data-edit-title>Note Editor</strong></div><button data-action="close-edit">CLOSE ×</button></header><div class="r10-seq-edit-tools">KEY EDIT　 ·　 SNAP <b data-edit-snap>1/16</b>　 ·　 VELOCITY</div><div class="r10-seq-piano-scroll"><div class="r10-seq-piano" data-piano></div></div><div class="r10-seq-velocity"><span>VELOCITY</span><div data-velocity></div></div></section>';
 root.tabIndex=0;\n const $=s=>root.querySelector(s),getTrack=id=>tracks.find(t=>t.id===id),getClip=id=>tracks.flatMap(t=>t.lanes.flatMap(l=>l.clips.map(c=>({clip:c,lane:l,track:t})))).find(x=>x.clip.id===id),currentClip=()=>getClip(selectedClip),currentTrack=()=>getTrack(selectedTrack),barW=112;
 function state(s){$("[data-seq-state]").textContent=s;}
 function renderRuler(){const el=$("[data-ruler]");el.style.width=(32*barW*zoom)+"px";el.innerHTML=Array.from({length:32},(_,i)=>'<div style="width:'+(barW*zoom)+'px"><b>'+(i+1)+'</b><span>│　│　│</span></div>').join("");}
 function render(){
  $("[data-track-list]").innerHTML=tracks.map(t=>'<div class="r10-seq-track '+(t.id===selectedTrack?"selected":"")+'" data-track="'+t.id+'" style="--track-color:'+t.color+'"><div class="r10-seq-track-main"><i></i><button data-action="select-track">'+esc(t.name)+'</button><small>'+t.type+'</small><span><button data-toggle="mute">M</button><button data-toggle="solo">S</button><button data-action="track-menu">⋯</button></span></div>'+t.lanes.map(l=>'<button class="r10-seq-lane '+(l.id===selectedLane?"selected":"")+'" data-lane="'+l.id+'">↳ '+esc(l.name)+'</button>').join("")+'</div>').join("");
  $("[data-lanes]").style.width=(32*barW*zoom)+"px";
  $("[data-lanes]").innerHTML=tracks.map(t=>t.lanes.map(l=>'<div class="r10-seq-lane-row" data-lane-row="'+l.id+'" style="width:'+(32*barW*zoom)+'px;--track-color:'+t.color+'"><div class="r10-seq-grid">'+Array.from({length:32},(_,i)=>'<i style="width:'+(barW*zoom)+'px"></i>').join("")+'</div>'+l.clips.map(c=>'<button class="r10-seq-clip '+c.kind+' '+(c.id===selectedClip?"selected ":"")+(c.muted?"is-muted":"")+'" data-clip="'+c.id+'" style="left:'+(c.start*barW*zoom)+'px;width:'+(c.length*barW*zoom)+'px"><b>'+esc(c.name)+'</b>'+(c.kind==="audio"?'<span class="wave"></span>':'<span class="note-preview">'+(c.notes||[]).map(n=>'<i style="left:'+(n.s*12.5)+'%;width:'+(n.l*12.5)+'%"></i>').join("")+'</span>')+'</button>').join("")+'</div>').join("")).join("");
  $("[data-song-nav]").innerHTML=tracks.map(t=>'<i style="--track-color:'+t.color+'"></i>').join("");
  const c=currentClip(),t=currentTrack();
  if(c){$("[data-inspector]").innerHTML='<h3>'+esc(c.clip.name)+'</h3><small>CLIP · '+c.clip.kind.toUpperCase()+'</small><label>Name<input data-field="name" value="'+esc(c.clip.name)+'"></label><label>Start (bar)<input type="number" min="1" data-field="start" value="'+(c.clip.start+1)+'"></label><label>Length (bars)<input type="number" min="1" data-field="length" value="'+c.clip.length+'"></label><button data-action="delete-clip">DELETE CLIP</button><button data-action="open-clip">OPEN IN EDIT MODE</button>';}
  else if(t){$("[data-inspector]").innerHTML='<h3>'+esc(t.name)+'</h3><small>TRACK · '+t.type+'</small><label>Name<input data-field="track-name" value="'+esc(t.name)+'"></label><button data-action="add-lane">＋ ADD LANE</button><button data-action="delete-track">DELETE TRACK</button><p>'+t.lanes.length+' lane(s)</p>';}
  else {$("[data-inspector]").textContent="Select a track or clip.";}
  $("[data-selection]").textContent=c?c.track.name+" / "+c.clip.name:(t?t.name:"No selection");
 }
 function openEdit(){const c=currentClip();if(!c){state("SELECT A CLIP");return;}if(c.clip.kind!=="notes"){state(c.clip.kind.toUpperCase()+" EDITOR PENDING");return;}const edit=$(".r10-seq-edit");edit.hidden=false;$("[data-edit-title]").textContent=c.clip.name;$("[data-edit-snap]").textContent=snap;renderPiano(c.clip);state("EDIT MODE");}
 function renderPiano(c){const labels=Array.from({length:24},(_,i)=>'<div>'+(["C","C♯","D","D♯","E","F","F♯","G","G♯","A","A♯","B"][(47-i)%12])+'</div>').join("");$("[data-piano]").innerHTML='<div class="key-labels">'+labels+'</div><div class="note-grid" style="width:'+(32*barW*zoom)+'px">'+(c.notes||[]).map((n,i)=>'<button data-note="'+i+'" style="left:'+(n.s*barW*zoom/4)+'px;top:'+((47-n.n)*15)+'px;width:'+(n.l*barW*zoom/4-2)+'px"></button>').join("")+'</div>';$("[data-velocity]").innerHTML=(c.notes||[]).map(n=>'<i style="height:'+(n.v||86)+'%"></i>').join("");}
 root.addEventListener("pointerdown",e=>{if(!e.target.closest("input,select,textarea,button")){try{root.focus({preventScroll:true});}catch{root.focus();}}},{capture:true});\n root.addEventListener("click",e=>{
  const b=e.target.closest("button");if(!b)return;
  if(b.dataset.tool){tool=b.dataset.tool;root.querySelectorAll("[data-tool]").forEach(x=>x.classList.toggle("active",x===b));state(tool.toUpperCase()+" TOOL");return;}
  const action=b.dataset.action,te=b.closest("[data-track]");
  if(b.dataset.clip){selectedClip=b.dataset.clip;const c=currentClip();selectedTrack=c.track.id;selectedLane=c.lane.id;render();return;}
  if(b.dataset.lane){selectedLane=b.dataset.lane;selectedTrack=tracks.find(t=>t.lanes.some(l=>l.id===selectedLane)).id;selectedClip=null;render();return;}
  if(action==="select-track"&&te){selectedTrack=te.dataset.track;selectedLane=currentTrack().lanes[0].id;selectedClip=null;render();return;}
  if(b.dataset.toggle&&te){const t=getTrack(te.dataset.track);t[b.dataset.toggle]=!t[b.dataset.toggle];b.classList.toggle("on",t[b.dataset.toggle]);return;}
  if(action==="edit"||action==="open-clip"){openEdit();return;}
  if(action==="close-edit"){$(".r10-seq-edit").hidden=true;state("SONG VIEW");return;}
  if(action==="add-track"){checkpoint();const type=(window.prompt("Track type: instrument, audio, automation","instrument")||"").toLowerCase();if(!["instrument","audio","automation"].includes(type)){state("TRACK NOT CREATED");return;}const id="track-"+next++,lane="lane-"+next++;const t={id,name:type.toUpperCase()+" "+(tracks.length+1),type:type.toUpperCase(),color:["#8cae58","#6d9caf","#c18a55","#a77cae"][tracks.length%4],lanes:[{id:lane,name:type==="audio"?"Audio":type==="automation"?"Volume":"Notes",clips:[]}]};tracks.push(t);selectedTrack=id;selectedLane=lane;selectedClip=null;render();state("TRACK CREATED");return;}
  if(action==="add-lane"){checkpoint();const t=currentTrack();if(!t)return;const id="lane-"+next++;t.lanes.push({id,name:"Lane "+(t.lanes.length+1),kind:t.type==="AUDIO"?"audio":t.type==="AUTOMATION"?"automation":"notes",clips:[]});selectedLane=id;render();return;}
  if(action==="delete-track"){checkpoint();if(tracks.length===1){state("KEEP AT LEAST ONE TRACK");return;}tracks.splice(tracks.findIndex(t=>t.id===selectedTrack),1);selectedTrack=tracks[0].id;selectedLane=tracks[0].lanes[0].id;selectedClip=null;render();return;}
  if(action==="delete-clip"){checkpoint();const c=currentClip();if(c)c.lane.clips=c.lane.clips.filter(x=>x.id!==c.clip.id);selectedClip=null;render();return;}
  if(action==="track-menu"){selectedTrack=te.dataset.track;selectedLane=currentTrack().lanes[0].id;selectedClip=null;render();return;}
  if(action==="inspector"){$(".r10-seq-inspector").classList.toggle("collapsed");return;}
  if(action==="undo"){restoreHistory("undo");return;} if(action==="redo"){restoreHistory("redo");return;}
  if(b.dataset.zoom){zoom=Math.max(.5,Math.min(2,zoom+(b.dataset.zoom==="+"?.125:-.125)));$("[data-zoom-value]").textContent=Math.round(zoom*100)+"%";renderRuler();render();return;}
 });
 root.addEventListener("change",e=>{if(e.target.matches("[data-snap]")){snap=e.target.value;state("SNAP "+snap);return;}const f=e.target.dataset.field,c=currentClip(),t=currentTrack();if(f==="name"&&c)c.clip.name=e.target.value;if(f==="start"&&c)c.clip.start=Math.max(0,Number(e.target.value)-1);if(f==="length"&&c)c.clip.length=Math.max(1,Number(e.target.value));if(f==="track-name"&&t)t.name=e.target.value;render();});
 $(".r10-seq-lanes-scroll").addEventListener("dblclick",e=>{const row=e.target.closest("[data-lane-row]");if(!row||tool!=="pencil")return;const t=tracks.find(x=>x.lanes.some(l=>l.id===row.dataset.laneRow)),l=t.lanes.find(x=>x.id===row.dataset.laneRow),rect=row.getBoundingClientRect(),bar=Math.max(0,Math.floor((e.clientX-rect.left+e.currentTarget.scrollLeft)/(barW*zoom)));const c={id:"clip-"+next++,name:l.name+" Clip",start:bar,length:4,kind:l.kind||(t.type==="AUDIO"?"audio":t.type==="AUTOMATION"?"automation":"notes"),notes:[]};l.clips.push(c);selectedTrack=t.id;selectedLane=l.id;selectedClip=c.id;render();state("CLIP CREATED");});
 $("[data-piano]").addEventListener("dblclick",e=>{const c=currentClip(),grid=e.target.closest(".note-grid");if(!c||!grid)return;const r=grid.getBoundingClientRect(),x=(e.clientX-r.left)/(barW*zoom/4),y=(e.clientY-r.top)/15;checkpoint();c.clip.notes.push({n:Math.max(24,47-Math.floor(y)),s:Math.max(0,Math.floor(x)),l:1,v:86});renderPiano(c.clip);state("NOTE INSERTED");});

 // --- INICIO DEL FIX: edición de clips y Undo/Redo ---
 const undoStack=[],redoStack=[];
 const snapshot=()=>JSON.stringify(tracks);
 function checkpoint(){undoStack.push(snapshot());if(undoStack.length>80)undoStack.shift();redoStack.length=0;}
 function restoreHistory(direction){
   const from=direction==="undo"?undoStack:redoStack,to=direction==="undo"?redoStack:undoStack;
   if(!from.length){state(direction==="undo"?"NOTHING TO UNDO":"NOTHING TO REDO");return;}
   to.push(snapshot());const data=JSON.parse(from.pop());tracks.splice(0,tracks.length,...data);
   selectedTrack=tracks[0]?.id||null;selectedLane=tracks[0]?.lanes[0]?.id||null;selectedClip=null;render();state(direction.toUpperCase()+" · RESTORED");
 }
 const snapBars=()=>({ "1/4":1,"1/8":.5,"1/16":.25,"1/32":.125,"OFF":0 }[snap]??.25);
 const snapBar=value=>{const step=snapBars();return step?Math.max(0,Math.round(value/step)*step):Math.max(0,value);};
 let clipDrag=null,drawDrag=null;
 const lanesPane=$(".r10-seq-lanes-scroll");
 lanesPane.addEventListener("pointerdown",e=>{
   const clipEl=e.target.closest("[data-clip]"),row=e.target.closest("[data-lane-row]");
   if(clipEl){
     const found=getClip(clipEl.dataset.clip);if(!found)return;
     if(tool==="mute"){checkpoint();found.clip.muted=!found.clip.muted;render();state(found.clip.muted?"CLIP MUTED":"CLIP UNMUTED");return;}
     if(tool==="razor"){
       const rect=clipEl.getBoundingClientRect(),local=(e.clientX-rect.left)/(barW*zoom),cut=snapBar(found.clip.start+local);
       if(cut<=found.clip.start+.05||cut>=found.clip.start+found.clip.length-.05){state("CUT MUST BE INSIDE CLIP");return;}
       checkpoint();const right=JSON.parse(JSON.stringify(found.clip));right.id="clip-"+next++;right.name=found.clip.name+" (2)";right.start=cut;right.length=found.clip.start+found.clip.length-cut;
       found.clip.length=cut-found.clip.start;
       if(found.clip.notes){right.notes=found.clip.notes.filter(n=>n.s+n.l>local).map(n=>({...n,s:Math.max(0,n.s-local)}));found.clip.notes=found.clip.notes.filter(n=>n.s<local);}
       found.lane.clips.push(right);selectedClip=right.id;render();state("CLIP SPLIT");return;
     }
     if(tool==="eraser"){checkpoint();found.lane.clips=found.lane.clips.filter(c=>c.id!==found.clip.id);selectedClip=null;render();state("CLIP DELETED");return;}
     if(tool==="arrow"){
       selectedClip=found.clip.id;selectedTrack=found.track.id;selectedLane=found.lane.id;render();
       clipDrag={clip:found.clip,originX:e.clientX,start:found.clip.start,moved:false};
       lanesPane.setPointerCapture?.(e.pointerId);e.preventDefault();return;
     }
   }
   if(row&&tool==="pencil"){
     const t=tracks.find(x=>x.lanes.some(l=>l.id===row.dataset.laneRow)),lane=t?.lanes.find(l=>l.id===row.dataset.laneRow);if(!lane)return;
     const rect=row.getBoundingClientRect(),x=(e.clientX-rect.left+lanesPane.scrollLeft)/(barW*zoom),start=snapBar(x);
     checkpoint();const c={id:"clip-"+next++,name:lane.name+" Clip",start,length:Math.max(snapBars()||1,snapBars()),kind:lane.kind||(t.type==="AUDIO"?"audio":t.type==="AUTOMATION"?"automation":"notes"),notes:[]};
     lane.clips.push(c);selectedTrack=t.id;selectedLane=lane.id;selectedClip=c.id;drawDrag={clip:c,originX:e.clientX,start};render();lanesPane.setPointerCapture?.(e.pointerId);e.preventDefault();return;
   }
 });
 lanesPane.addEventListener("pointermove",e=>{
   if(clipDrag){const dx=(e.clientX-clipDrag.originX)/(barW*zoom);if(Math.abs(dx)>.01)clipDrag.moved=true;clipDrag.clip.start=snapBar(clipDrag.start+dx);const el=lanesPane.querySelector('[data-clip="'+clipDrag.clip.id+'"]');if(el)el.style.left=(clipDrag.clip.start*barW*zoom)+"px";}
   if(drawDrag){const dx=(e.clientX-drawDrag.originX)/(barW*zoom),length=Math.max(snapBars()||1,snapBar(drawDrag.start+dx)-drawDrag.start);drawDrag.clip.length=length;const el=lanesPane.querySelector('[data-clip="'+drawDrag.clip.id+'"]');if(el)el.style.width=(length*barW*zoom)+"px";}
 });
 const finishPointer=()=>{
   if(clipDrag?.moved){render();state("CLIP MOVED");}
   if(drawDrag){render();state("CLIP DRAWN");}
   clipDrag=null;drawDrag=null;
 };
 lanesPane.addEventListener("pointerup",finishPointer);lanesPane.addEventListener("pointercancel",finishPointer);
 // Persistir una instantánea antes de las modificaciones numéricas del Inspector.
 root.addEventListener("focusin",e=>{if(e.target.matches("[data-field]"))checkpoint();},{once:false});
 // Shortcuts de Reason 10 para herramientas y edición.
 root.addEventListener("keydown",e=>{
   if(e.target.matches("input,select,textarea"))return;
   const keys={q:"arrow",w:"pencil",e:"eraser",r:"razor",t:"mute",y:"zoom",u:"hand"};
   const key=e.key.toLowerCase();
   if((e.ctrlKey||e.metaKey)&&key==="z"){e.preventDefault();restoreHistory(e.shiftKey?"redo":"undo");return;}
   if((e.ctrlKey||e.metaKey)&&key==="y"){e.preventDefault();restoreHistory("redo");return;}
   if(key==="s"&&!e.ctrlKey&&!e.metaKey){e.preventDefault();snap=snap==="OFF"?"1/16":"OFF";$("[data-snap]").value=snap;$("[data-edit-snap]").textContent=snap;state("SNAP "+snap);return;}
   if(keys[key]){tool=keys[key];root.querySelectorAll("[data-tool]").forEach(x=>x.classList.toggle("active",x.dataset.tool===tool));state(tool.toUpperCase()+" TOOL");}
 });
 // --- FIN DEL FIX ---
 renderRuler();render();return root;
}