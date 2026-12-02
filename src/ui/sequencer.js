const uid = () => "trk-" + Math.random().toString(36).slice(2,9);
const seed = () => ({
  tracks:[
    {id:"track-drums",name:"KONG",type:"Instrument",color:"#8eb85b",lanes:[{id:"lane-d1",name:"Notes",clips:[{id:"clip-1",name:"Pattern 1",start:0,length:8,type:"note"}]}]},
    {id:"track-bass",name:"THOR",type:"Instrument",color:"#6398ad",lanes:[{id:"lane-b1",name:"Notes",clips:[{id:"clip-2",name:"Bassline",start:8,length:8,type:"note"}]}]},
    {id:"track-audio",name:"Audio 1",type:"Audio",color:"#b88959",lanes:[{id:"lane-a1",name:"Audio",clips:[{id:"clip-3",name:"Audio region",start:0,length:4,type:"audio"}]}]}
  ],selectedTrack:"track-drums",selectedClip:"clip-1",zoom:1,scroll:0
});
function loadState(){try{const raw=localStorage.getItem("reason-v1-song");if(raw){const value=JSON.parse(raw);if(Array.isArray(value.tracks)&&value.tracks.length)return value;}}catch(error){console.warn("Song state reset:",error);}return seed();}
let song=loadState();
const save=()=>{try{localStorage.setItem("reason-v1-song",JSON.stringify(song));}catch(error){console.warn("Song state could not be saved:",error);}};
const esc=value=>String(value).replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
export function renderSequencer(){
 const bars=Array.from({length:64},(_,i)=>i+1);
 return `<section class="r10-sequencer" aria-label="Reason 10 Sequencer Song View">
  <header class="r10-seq-titlebar"><div><span class="r10-seq-eyebrow">SONG VIEW · ARRANGEMENT</span><strong>Sequencer</strong></div><div class="r10-seq-title-actions"><span class="r10-seq-songname">Untitled Song</span><button data-seq="add-track">＋ Track</button><button data-seq="add-clip">＋ Clip</button><button data-seq="undo" title="Undo">↶</button><button data-seq="redo" title="Redo">↷</button></div></header>
  <div class="r10-seq-toolbar"><div class="r10-seq-tools" role="toolbar" aria-label="Sequencer tools"><button class="active" data-tool="pointer" title="Selection tool">↖</button><button data-tool="pencil" title="Pencil tool">✎</button><button data-tool="razor" title="Cut tool">⌁</button><button data-tool="mute" title="Mute tool">◩</button><i></i><button data-seq="snap" aria-pressed="true">SNAP ▾</button><button data-seq="quantize">1/16 ▾</button><button data-seq="edit-mode" aria-pressed="false">EDIT</button></div><div class="r10-seq-zoom"><button data-seq="zoom-out">−</button><input aria-label="Horizontal zoom" data-seq-zoom type="range" min=".5" max="3" step=".25" value="1"><button data-seq="zoom-in">＋</button><button data-seq="fit">FIT</button></div></div>
  <div class="r10-seq-main"><aside class="r10-seq-inspector"><div class="r10-seq-sidehead">INSPECTOR</div><div class="r10-seq-inspector-content" data-seq-inspector><span class="r10-seq-empty">Select a track or clip</span></div></aside>
   <div class="r10-seq-editor"><div class="r10-seq-ruler-wrap"><div class="r10-seq-trackcorner">TRACKS <button data-seq="collapse-all">⌄</button></div><div class="r10-seq-ruler" data-seq-ruler>${bars.map(n=>`<span data-bar="${n}">${n}</span>`).join("")}</div></div>
    <div class="r10-seq-scroll"><div class="r10-seq-tracklist" data-seq-tracklist></div><div class="r10-seq-arrangement-scroll" data-seq-arrangement-scroll><div class="r10-seq-arrangement" data-seq-arrangement></div></div></div>
    <div class="r10-seq-navigator"><span>SONG NAVIGATOR</span><div class="r10-seq-nav-track" data-seq-navigator></div><input aria-label="Song overview scroll" data-seq-nav type="range" min="0" max="100" value="0"></div>
   </div>
  </div><footer class="r10-seq-status"><span data-seq-status>Ready · Song View · Blocks disabled</span><span data-seq-position>1.1.1.0</span><span>${song.tracks.length} TRACKS</span></footer>
 </section>`;
}
export function bindSequencer(){
 const root=document.querySelector("#sequencer-panel .r10-sequencer");if(!root)return;
 const $=selector=>root.querySelector(selector),$$=selector=>[...root.querySelectorAll(selector)];
 let undoStack=[],redoStack=[],drag=null,playhead=0;
 const snapshot=()=>JSON.stringify(song),commit=()=>{undoStack.push(snapshot());if(undoStack.length>40)undoStack.shift();redoStack=[];save();render();};
 const status=message=>{$("[data-seq-status]").textContent=message;};
 const selectedTrack=()=>song.tracks.find(t=>t.id===song.selectedTrack)||song.tracks[0];
 const selectedClip=()=>song.tracks.flatMap(t=>t.lanes.flatMap(l=>l.clips.map(c=>({...c,track:t,lane:l})))).find(c=>c.id===song.selectedClip);
 function render(){
  const width=64*52*song.zoom;
  $("[data-seq-ruler]").style.width=width+"px";
  $("[data-seq-ruler]").innerHTML=Array.from({length:64},(_,i)=>`<span data-bar="${i+1}" style="width:${52*song.zoom}px">${i+1}</span>`).join("");
  $("[data-seq-tracklist]").innerHTML=song.tracks.map(t=>`<div class="r10-seq-trackhead ${t.id===song.selectedTrack?"selected":""}" data-track="${t.id}"><span class="r10-seq-track-color" style="--track-color:${t.color}"></span><div><strong>${esc(t.name)}</strong><small>${esc(t.type)}</small></div><button data-track-menu="${t.id}" title="Track options">⋯</button></div>`).join("");
  $("[data-seq-arrangement]").style.width=width+"px";
  $("[data-seq-arrangement]").innerHTML=song.tracks.map(t=>`<div class="r10-seq-tracklane" data-tracklane="${t.id}" style="width:${width}px">${t.lanes.map(l=>`<div class="r10-seq-lane" data-lane="${l.id}">${l.clips.map(c=>`<div class="r10-seq-clip ${c.type} ${c.id===song.selectedClip?"selected":""}" data-clip="${c.id}" style="--clip-color:${t.color};left:${c.start*52*song.zoom}px;width:${Math.max(18,c.length*52*song.zoom-3)}px"><b>${esc(c.name)}</b><small>${c.type==="audio"?"◖▥▥▥▥▥▥▥▥▥▥◗":"▰ ▰ ▰ ▰ ▰"}</small><i data-resize="${c.id}"></i></div>`).join("")}</div>`).join("")}</div>`).join("");
  $("[data-seq-navigator]").innerHTML=song.tracks.map(t=>`<div style="--track-color:${t.color}">${t.lanes.flatMap(l=>l.clips).map(c=>`<i style="left:${c.start/64*100}%;width:${c.length/64*100}%"></i>`).join("")}</div>`).join("");
  $("[data-seq-zoom]").value=song.zoom;
  $("[data-seq-tracklist]").style.minHeight=Math.max(240,song.tracks.length*68)+"px";
  const clip=selectedClip(),track=selectedTrack();
  $("[data-seq-inspector]").innerHTML=clip?`<h3>CLIP</h3><label>Name<input data-inspect="name" value="${esc(clip.name)}"></label><label>Position (bar)<input type="number" min="1" data-inspect="start" value="${clip.start+1}"></label><label>Length (bars)<input type="number" min=".25" step=".25" data-inspect="length" value="${clip.length}"></label><label>Type<input readonly value="${clip.type}"></label><button data-seq="delete-clip" class="danger">Delete Clip</button>`:track?`<h3>TRACK</h3><label>Name<input data-inspect-track="name" value="${esc(track.name)}"></label><label>Type<input readonly value="${esc(track.type)}"></label><label>Color<input type="color" data-inspect-track="color" value="${track.color}"></label><div class="r10-seq-inspector-actions"><button data-seq="duplicate-track">Duplicate</button><button data-seq="delete-track" class="danger">Delete</button></div>`:"<span class='r10-seq-empty'>No track selected</span>";
  $("[data-seq-position]").textContent=(Math.floor(playhead)+1)+".1.1.0";
 }
 function addTrack(type="Instrument"){const id=uid(),n=song.tracks.length+1;song.tracks.push({id,name:type==="Audio"?"Audio "+n:type+" "+n,type,color:["#8eb85b","#6398ad","#b88959","#a27aa8","#c1a34c"][n%5],lanes:[{id:uid(),name:type==="Audio"?"Audio":"Notes",clips:[]}]});song.selectedTrack=id;song.selectedClip=null;commit();status("Track created");}
 function addClip(trackId=song.selectedTrack){const track=song.tracks.find(t=>t.id===trackId);if(!track)return;const lane=track.lanes[0],end=lane.clips.reduce((v,c)=>Math.max(v,c.start+c.length),0);const c={id:uid(),name:track.type==="Audio"?"Audio Clip":"Note Clip",start:end,length:4,type:track.type==="Audio"?"audio":"note"};lane.clips.push(c);song.selectedClip=c.id;commit();status("Clip created");}
 function locateClip(id){for(const t of song.tracks)for(const l of t.lanes){const c=l.clips.find(x=>x.id===id);if(c)return{track:t,lane:l,clip:c};}return null;}
 root.addEventListener("click",e=>{
  const tool=e.target.closest("[data-tool]");if(tool){$$("[data-tool]").forEach(b=>b.classList.toggle("active",b===tool));return;}
  const trackHead=e.target.closest("[data-track]");if(trackHead&&!e.target.closest("[data-track-menu]")){song.selectedTrack=trackHead.dataset.track;song.selectedClip=null;render();return;}
  const clipEl=e.target.closest("[data-clip]");if(clipEl){song.selectedClip=clipEl.dataset.clip;song.selectedTrack=locateClip(song.selectedClip)?.track.id;render();return;}
  const menu=e.target.closest("[data-track-menu]");if(menu){const id=menu.dataset.trackMenu;const track=song.tracks.find(t=>t.id===id);const choice=prompt("Track: escribe rename, duplicate o delete","rename");if(choice==="rename"){const name=prompt("Nombre de pista",track.name);if(name?.trim()){track.name=name.trim().slice(0,48);commit();}}else if(choice==="duplicate"){song.selectedTrack=id;duplicateTrack();}else if(choice==="delete"){song.selectedTrack=id;deleteTrack();}return;}
  const action=e.target.closest("[data-seq]")?.dataset.seq;if(!action)return;
  if(action==="add-track")addTrack();if(action==="add-clip")addClip();
  if(action==="duplicate-track")duplicateTrack();if(action==="delete-track")deleteTrack();if(action==="delete-clip")deleteClip();
  if(action==="zoom-in"||action==="zoom-out"){song.zoom=Math.max(.5,Math.min(3,song.zoom+(action==="zoom-in"?.25:-.25)));commit();}
  if(action==="fit"){song.zoom=1;commit();}
  if(action==="undo"&&undoStack.length){redoStack.push(snapshot());song=JSON.parse(undoStack.pop());save();render();}
  if(action==="redo"&&redoStack.length){undoStack.push(snapshot());song=JSON.parse(redoStack.pop());save();render();}
  if(action==="snap"){const b=$("[data-seq='snap']");const on=b.getAttribute("aria-pressed")!=="true";b.setAttribute("aria-pressed",String(on));status("Snap "+(on?"ON":"OFF"));}
  if(action==="edit-mode"){const b=$("[data-seq='edit-mode']");const on=b.getAttribute("aria-pressed")!=="true";b.setAttribute("aria-pressed",String(on));status("Edit Mode "+(on?"ON":"OFF"));}
  if(action==="collapse-all")status("All tracks expanded · Song View");
 });
 function duplicateTrack(){const source=selectedTrack();if(!source)return;const copy=JSON.parse(JSON.stringify(source));copy.id=uid();copy.name=source.name+" copy";copy.lanes.forEach(l=>{l.id=uid();l.clips.forEach(c=>{c.id=uid();c.start+=4;});});song.tracks.splice(song.tracks.indexOf(source)+1,0,copy);song.selectedTrack=copy.id;song.selectedClip=null;commit();}
 function deleteTrack(){if(song.tracks.length<2){status("At least one track must remain");return;}const index=song.tracks.findIndex(t=>t.id===song.selectedTrack);song.tracks.splice(index,1);song.selectedTrack=song.tracks[Math.max(0,index-1)].id;song.selectedClip=null;commit();}
 function deleteClip(){const found=locateClip(song.selectedClip);if(!found)return;found.lane.clips=found.lane.clips.filter(c=>c.id!==song.selectedClip);song.selectedClip=null;commit();}
 root.addEventListener("change",e=>{
  const field=e.target.dataset.inspect,trackField=e.target.dataset.inspectTrack;
  if(field){const found=locateClip(song.selectedClip);if(!found)return;if(field==="name")found.clip.name=e.target.value.slice(0,48);else found.clip[field]=Math.max(field==="start"?0:.25,Number(e.target.value)-(field==="start"?1:0));commit();}
  if(trackField){const t=selectedTrack();if(!t)return;t[trackField]=e.target.value;commit();}
  if(e.target.matches("[data-seq-zoom]")){song.zoom=Number(e.target.value);commit();}
 });
 root.addEventListener("pointerdown",e=>{
  const resize=e.target.closest("[data-resize]"),clip=e.target.closest("[data-clip]");
  if(!clip)return;const found=locateClip(clip.dataset.clip);if(!found)return;
  song.selectedClip=found.clip.id;song.selectedTrack=found.track.id;
  drag={id:found.clip.id,mode:resize?"resize":"move",x:e.clientX,start:found.clip.start,length:found.clip.length,unit:52*song.zoom};clip.setPointerCapture?.(e.pointerId);
 });
 root.addEventListener("pointermove",e=>{
  if(!drag)return;const found=locateClip(drag.id);if(!found)return;const delta=(e.clientX-drag.x)/drag.unit;
  if(drag.mode==="resize")found.clip.length=Math.max(.25,Math.round((drag.length+delta)*4)/4);
  else found.clip.start=Math.max(0,Math.round((drag.start+delta)*4)/4);
  const el=$("[data-clip='"+drag.id+"']");if(el){el.style.left=found.clip.start*drag.unit+"px";el.style.width=Math.max(18,found.clip.length*drag.unit-3)+"px";}
 });
 const finish=()=>{if(drag){drag=null;commit();}};root.addEventListener("pointerup",finish);root.addEventListener("pointercancel",finish);
 const arrangementScroll=$("[data-seq-arrangement-scroll]");arrangementScroll.addEventListener("scroll",()=>{$("[data-seq-ruler]").scrollLeft=arrangementScroll.scrollLeft;});
 $("[data-seq-nav]").addEventListener("input",e=>{arrangementScroll.scrollLeft=Number(e.target.value)/100*Math.max(0,arrangementScroll.scrollWidth-arrangementScroll.clientWidth);});
 render();save();
}
