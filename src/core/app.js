import { renderBrowser } from "../ui/browser.js";
import { renderRack } from "../ui/rack.js";
import { renderMixer } from "../ui/mixer.js";
import { renderSequencer } from "../ui/sequencer.js";
import { renderTransport } from "../ui/transport.js";
import { bindWorkspaceNavigation } from "./workspace.js";
import { reasonSpectrum } from "../audio/spectrum-engine.js";
import { ReasonAudioInput } from "../audio/audio-input.js";

const mount = (id, renderer) => {
  const target = document.getElementById(id);
  if (!target) throw new Error(`Missing workspace region: #${id}`);
  target.innerHTML = renderer();
};

function bindTransportDemo() {
  const play = document.querySelector("[data-transport='play']");
  const stop = document.querySelector("[data-transport='stop']");
  const record = document.querySelector("[data-transport='record']");
  const fileInput = document.querySelector("[data-audio-file]");
  const status = document.querySelector("[data-audio-status]");
  const chooseFile = document.querySelector("[data-audio-action='choose-file']");
  const microphone = document.querySelector("[data-audio-action='microphone']");
  const monitor = document.querySelector("[data-audio-action='monitor']");
  const audioInput = new ReasonAudioInput({
    onStatus: ({ message, state }) => {
      if (status) status.textContent = message;
      if (status) status.dataset.state = state;
      const mixerStatus = document.querySelector("#mixer-panel .r10-mixer-status");
      if (mixerStatus) mixerStatus.textContent = message;
      const playing = state === "playing";
      play?.classList.toggle("is-running", playing);
      play?.setAttribute("aria-pressed", String(playing));
    }
  });

  const reportError = error => {
    console.error("Reason audio input:", error);
    audioInput.status(error?.message || "No se pudo iniciar la fuente de audio.", "error");
  };

  chooseFile?.addEventListener("click", () => fileInput?.click());
  fileInput?.addEventListener("change", async () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    try {
      await audioInput.loadFile(file);
      play?.setAttribute("aria-label", "Reproducir " + file.name);
    } catch (error) {
      reportError(error);
    }
  });

  play?.addEventListener("click", async () => {
    try {
      if (audioInput.kind === "microphone") {
        audioInput.status("El micrófono está capturando. Usa STOP para detenerlo.", "capturing");
        return;
      }
      await audioInput.playFile();
    } catch (error) {
      reportError(error);
    }
  });

  stop?.addEventListener("click", async () => {
    await audioInput.stop();
    play?.classList.remove("is-running");
    play?.setAttribute("aria-pressed", "false");
    record?.classList.remove("is-recording");
    record?.setAttribute("aria-pressed", "false");
    monitor?.setAttribute("aria-pressed", "false");
  });

  microphone?.addEventListener("click", async () => {
    try {
      await audioInput.startMicrophone();
      monitor?.setAttribute("aria-pressed", "false");
    } catch (error) {
      reportError(error);
    }
  });

  monitor?.addEventListener("click", () => {
    const enabled = monitor.getAttribute("aria-pressed") !== "true";
    audioInput.setMonitor(enabled);
    monitor.setAttribute("aria-pressed", String(enabled));
  });

  record?.addEventListener("click", () => {
    record.setAttribute("aria-pressed", "false");
    audioInput.status("REC todavía no está implementado; esta fase valida entrada y reproducción.", "warning");
  });

  window.addEventListener("pagehide", () => { audioInput.dispose(); }, { once: true });
}

function bindMixerControls() {
  const mixer = document.getElementById("mixer-panel");
  if (!mixer) return;
  const channelList = () => mixer.querySelector(".r10-channel-list");
  const channels = () => [...mixer.querySelectorAll(".r10-channel-strip")];
  const channelNumber = el => Number(el?.dataset.channelId?.split("-").pop()) || 0;
  const nextChannelId = () => Math.max(0,...channels().map(channelNumber)) + 1;
  const status = message => {
    const node = mixer.querySelector(".r10-mixer-status");
    if (node) node.textContent = message;
  };
  const refreshChannelNames = () => {
    const list = channelList();
    if (list) list.classList.toggle("has-multiple",channels().length > 1);
    status(channels().length + " canales · Reason 10.3 Mixer");
  };
  const selectChannel = channel => {
    channels().forEach(item => item.classList.toggle("is-selected",item === channel));
    const spectrum=document.getElementById("reason-spectrum-window");
    if(channel&&spectrum?.dataset.follow==="1"){const picker=spectrum.querySelector("[data-spectrum-channel]");if(picker){picker.value=channel.dataset.channelId;spectrum.dataset.channelId=channel.dataset.channelId;setupSpectrumChannel();syncSpectrumReadout();}}
    if (channel) status((channel.querySelector("[data-channel-name]")?.textContent || "Canal") + " · Edit Focus");
  };
  const createChannel = source => {
    const list = channelList();
    const template = source || list?.querySelector(".r10-channel-strip");
    if (!list || !template) return;
    const id = nextChannelId();
    const clone = template.cloneNode(true);
    clone.dataset.channelId = "channel-" + id;
    clone.setAttribute("aria-label","Channel " + id);
    const name = clone.querySelector("[data-channel-name]");
    if (name) name.textContent = "Audio " + id;
    clone.querySelectorAll("[data-param],[data-toggle]").forEach(control => {
      ["data-param","data-toggle"].forEach(attr => {
        const value = control.getAttribute(attr);
        if (value) control.setAttribute(attr,value.replace(/channel-\d+-/g,"channel-" + id + "-"));
      });
      if (!source && control.matches('input[type="range"]')) {
        control.value = control.defaultValue;
        const dial = control.nextElementSibling;
        if (dial?.classList.contains("r10-knob")) dial.style.setProperty("--knob-value",control.value);
      }
      if (!source && control.matches('input[type="checkbox"]')) control.checked = control.defaultChecked;
      if (!source && control.matches("button[data-toggle]")) {
        const defaultPressed = control.dataset.defaultPressed === "true";
        control.setAttribute("aria-pressed",String(defaultPressed));
        control.classList.toggle("is-on",defaultPressed);
      }
    });
    clone.querySelectorAll("details").forEach(detail => detail.open = source ? detail.open : detail.defaultOpen);
    clone.classList.remove("is-muted","is-solo","is-selected","is-solo-muted");
    list.appendChild(clone);
    refreshChannelNames();
    selectChannel(clone);
  };
  mixer.addEventListener("input", event => {
    const control = event.target.closest("[data-param]");
    if (!control) return;
    const dial = control.matches(".r10-knob-input") ? control.nextElementSibling : null;
    if (dial) dial.style.setProperty("--knob-value",control.value);
    const channel = control.closest(".r10-channel-strip");
    const label = channel?.querySelector("[data-channel-name]")?.textContent || "Master";
    const p=control.dataset.param||"",id=channel?.dataset.channelId;
    const bandMatch=p.match(/^channel-\d+-eq-(hf|hmf|lmf|lf)-(gain|frequency|q)$/);
    if(id&&bandMatch){const index={hf:0,hmf:1,lmf:2,lf:3}[bandMatch[1]],key=bandMatch[2],value=Number(control.value);reasonSpectrum.setBand(id,index,{[key]:value});if(spectrumBands[index])spectrumBands[index][key]=value;}
    if(id&&p===id+"-fader-level")reasonSpectrum.setFader(id,Number(control.value));
    if(p.includes("-lpf-frequency")&&id)reasonSpectrum.setFilter(id,"lpf",{enabled:channel.querySelector('[data-toggle="'+id+'-eq-lpf-on"]')?.getAttribute("aria-pressed")==="true",frequency:Number(control.value)});
    if(p.includes("-hpf-frequency")&&id)reasonSpectrum.setFilter(id,"hpf",{enabled:channel.querySelector('[data-toggle="'+id+'-eq-hpf-on"]')?.getAttribute("aria-pressed")==="true",frequency:Number(control.value)});
    status(label + " · " + control.dataset.param + ": " + control.value);
  });
  mixer.addEventListener("change", event => {
    const control = event.target.closest("[data-param]");
    if (!control) return;
    const channel = control.closest(".r10-channel-strip");
    status((channel?.querySelector("[data-channel-name]")?.textContent || "Master") + " · parámetro actualizado");
  });
  mixer.addEventListener("click", event => {
    const button = event.target.closest("button");
    const channel = event.target.closest(".r10-channel-strip");
    if (!button) {
      if (channel && !event.target.closest("input,select,summary,label")) selectChannel(channel);
      return;
    }
    if (channel && !button.dataset.action) selectChannel(channel);
    const toggle = button.dataset.toggle;
    if (toggle) {
      const active = button.getAttribute("aria-pressed") !== "true";
      button.setAttribute("aria-pressed",String(active));
      button.classList.toggle("is-on",active);
      if (toggle.endsWith("-mute") || toggle === "mute") channel?.classList.toggle("is-muted",active);
      if (toggle.endsWith("-solo") || toggle === "solo") {
        if (channel) {
          channel.classList.toggle("is-solo",active);
          const anySolo = channels().some(item => item.classList.contains("is-solo"));
          channels().forEach(item => item.classList.toggle("is-solo-muted",anySolo && !item.classList.contains("is-solo")));
          channels().filter(item => item.classList.contains("is-solo")).forEach(item => {
            const mute = item.querySelector('[data-toggle$="-mute"],[data-toggle="mute"]');
            if (mute?.getAttribute("aria-pressed") === "true") {
              mute.setAttribute("aria-pressed","false");
              item.classList.remove("is-muted");
            }
          });
        }
      }
      if (toggle.includes("lpf-on") || toggle.includes("hpf-on")) {
        button.textContent = active ? "ON" : "OFF";
        const key=toggle.includes("lpf-on")?"lpf":"hpf",channelId=channel?.dataset.channelId;
        const freq=channel?.querySelector('[data-param="'+channelId+"-eq-"+key+'-frequency"]');
        if(channelId)reasonSpectrum.setFilter(channelId,key,{enabled:active,frequency:Number(freq?.value|| (key==="lpf"?18000:1000))});
      }
      if(toggle.endsWith("-eq-on")){const channelId=channel?.dataset.channelId;if(channelId)reasonSpectrum.setFilter(channelId,"eq",{enabled:active});}
      if (toggle.endsWith("-mode")) button.textContent = active ? "BELL" : "SHELF";
      if (toggle.includes("bypass")) button.textContent = active ? "BYPASSED" : "BYPASS";
      if (toggle === "dim") mixer.classList.toggle("is-dimmed",active);
      if (toggle.startsWith("fx-return-mute-")) button.closest(".r10-return-row")?.classList.toggle("is-muted",active);
      if (toggle === "delay-comp") button.textContent = active ? "ON" : "OFF";
    }
    const action = button.dataset.action;
    if (action === "add-channel") createChannel();
    if (action === "duplicate-channel" && channel) createChannel(channel);
    if (action === "delete-channel" && channel) {
      if (channels().length > 1 && window.confirm("¿Eliminar este canal?")) {
        channel.remove();refreshChannelNames();
      } else if (channels().length === 1) status("Reason requiere al menos un canal.");
    }
    if (action === "rename-channel" && channel) {
      const label = channel.querySelector("[data-channel-name]");
      const next = window.prompt("Nombre del canal",label?.textContent || "");
      if (next?.trim() && label) label.textContent = next.trim().slice(0,40);
    }
    if (action === "mute-all") {
      mixer.querySelectorAll('.r10-channel-strip [data-toggle$="-mute"],.r10-channel-strip [data-toggle="mute"]').forEach(item => {
        item.setAttribute("aria-pressed","false");item.closest(".r10-channel-strip")?.classList.remove("is-muted");
      });
    }
    if (action === "solo-all") {
      mixer.querySelectorAll('.r10-channel-strip [data-toggle$="-solo"],.r10-channel-strip [data-toggle="solo"]').forEach(item => {
        item.setAttribute("aria-pressed","false");item.closest(".r10-channel-strip")?.classList.remove("is-solo","is-solo-muted");
      });
    }
    if (action === "spectrum-eq") openSpectrumWindow();
    if (["edit-send","edit-return","browse-insert","browse-master-insert","output-select","assign-insert-button","assign-master-button"].includes(action)) status("Control visual activo · routing y dispositivos FX requieren la siguiente fase de audio.");
    if (action === "reset-master-meter") {
      mixer.querySelectorAll("[data-meter]").forEach(meter => meter.textContent = "0");
      status("Master Meter reiniciado.");
    }
    if (action === "cycle-meter-mode") {
      const modes = ["VU","Peak","PPM"];
      const current = button.dataset.mode || "Peak";
      const next = modes[(modes.indexOf(current) + 1) % modes.length];
      button.dataset.mode = next;
      button.textContent = next.toUpperCase();
      status("Master Meter · " + next);
    }
    if (action === "rack" || action === "sequencer") document.querySelector('[data-view="' + action + '"]')?.click();
  });
  mixer.addEventListener("dblclick", event => {
    const summary = event.target.closest(".r10-section > summary,.r10-master-empty-input > .r10-section-heading");
    if (!summary) return;
    event.preventDefault();
    const source = summary.parentElement;
    const sectionName = source.dataset.section;
    const nextOpen = source.matches("details") ? !source.open : source.classList.contains("is-content-hidden");
    mixer.querySelectorAll('details[data-section="' + sectionName + '"]').forEach(item => item.open = nextOpen);
    const masterMap = {eq:"fxSends",fxSends:"fxReturns",inserts:"masterInserts",fader:"masterFader"};
    const masterId = masterMap[sectionName];
    if (sectionName === "input") {
      const blankInput = mixer.querySelector(".r10-master-empty-input");
      if (blankInput) blankInput.classList.toggle("is-content-hidden", !nextOpen);
    }
    if (masterId) {
      const masterSection = mixer.querySelector('[data-master-section="' + masterId + '"]');
      masterSection?.classList.toggle("is-content-hidden",!nextOpen);
    }
  });
  mixer.addEventListener("dblclick", event => {
    const name = event.target.closest("[data-channel-name]");
    if (!name) return;
    const channel = name.closest(".r10-channel-strip");
    const next = window.prompt("Nombre del canal",name.textContent);
    if (next?.trim()) {
      name.textContent = next.trim().slice(0,40);
      channel?.setAttribute("aria-label","Canal " + name.textContent);
    }
  });


  let spectrumFrame=0,spectrumDrag=null;
  const spectrumBands=[
    {id:"hf",label:"HF",frequency:11750,gain:0,q:.8,min:1500,max:22000,type:"highshelf"},
    {id:"hmf",label:"HMF",frequency:3800,gain:0,q:1.6,min:600,max:7000,type:"peaking"},
    {id:"lmf",label:"LMF",frequency:1100,gain:0,q:1.6,min:200,max:2000,type:"peaking"},
    {id:"lf",label:"LF",frequency:320,gain:0,q:.8,min:40,max:600,type:"lowshelf"}
  ];
  function openSpectrumWindow(){
    let m=document.getElementById("reason-spectrum-window");
    if(!m){
      m=document.createElement("section");m.id="reason-spectrum-window";m.className="reason-spectrum-window";
      m.innerHTML=`<div class="reason-spectrum-shell">
       <header class="reason-spectrum-head"><strong>SPECTRUM EQ</strong><button data-spectrum-close aria-label="Cerrar">×</button></header>
       <div class="reason-spectrum-toolbar"><label>CHANNEL <select data-spectrum-channel></select></label><label class="spectrum-follow"><input type="checkbox" data-spectrum-follow checked> FOLLOW SELECTION</label><button data-spectrum-eq aria-pressed="true">EQ ON</button><button data-spectrum-bypass aria-pressed="false">BYPASS</button></div>
       <canvas class="reason-spectrum-canvas" width="960" height="330" aria-label="Spectrum EQ gráfico editable"></canvas>
       <div class="reason-spectrum-filters"><div class="reason-spectrum-filter-controls"><label><input type="checkbox" data-filter="hpf"> HPF <input type="range" min="20" max="4000" value="1000" data-filter-freq="hpf"></label><label><input type="checkbox" data-filter="lpf"> LPF <input type="range" min="100" max="20000" value="18000" data-filter-freq="lpf"></label></div><label><input type="checkbox" data-spectrum-emode> E MODE</label><label><input type="checkbox" data-spectrum-hfbell> HF BELL</label><label><input type="checkbox" data-spectrum-lfbell> LF BELL</label><label><input type="checkbox" data-filters-sidechain> FILTERS TO DYN S/C</label></div>
       <div class="reason-spectrum-readout"><span data-spectrum-band-name>HF</span><label>FREQ <output data-read="frequency">11.75 kHz</output></label><label>GAIN <output data-read="gain">0.0 dB</output></label><label>Q <output data-read="q">0.80</output></label></div>
       <footer class="reason-spectrum-foot"><span data-spectrum-state>PRE-FADER ANALYZER · esperando fuente de audio</span><span>20 Hz — 22 kHz</span></footer>
      </div>`;
      document.body.appendChild(m);
      const canvas=m.querySelector("canvas");
      m.addEventListener("click",e=>{
        if(e.target.closest("[data-spectrum-close]")||e.target===m){m.hidden=true;cancelAnimationFrame(spectrumFrame);return;}
        const idx=Number(m.dataset.bandIndex||0);
        if(e.target.matches("[data-spectrum-eq]")){const on=e.target.getAttribute("aria-pressed")!=="true";e.target.setAttribute("aria-pressed",String(on));reasonSpectrum.setFilter(m.dataset.channelId,"eq",{enabled:on});}
        if(e.target.matches("[data-spectrum-bypass]")){const on=e.target.getAttribute("aria-pressed")!=="true";e.target.setAttribute("aria-pressed",String(on));reasonSpectrum.setBypass(m.dataset.channelId,on);}
      });
      m.addEventListener("change",e=>{
        if(e.target.matches("[data-spectrum-channel]")){m.dataset.channelId=e.target.value;const strip=channels().find(x=>x.dataset.channelId===m.dataset.channelId);spectrumBands.forEach(b=>["frequency","gain","q"].forEach(k=>{const input=strip?.querySelector('[data-param="'+m.dataset.channelId+"-eq-"+b.id+"-"+k+'"]');if(input)b[k]=Number(input.value);}));syncSpectrumReadout();setupSpectrumChannel();drawSpectrum();}
        if(e.target.matches("[data-spectrum-follow]"))m.dataset.follow=e.target.checked?"1":"0";
        if(e.target.matches("[data-filter]")){const key=e.target.dataset.filter,f=m.querySelector('[data-filter-freq="'+key+'"]');reasonSpectrum.setFilter(m.dataset.channelId,key,{enabled:e.target.checked,frequency:Number(f.value)});}
        if(e.target.matches("[data-spectrum-hfbell]"))updateSpectrumBand(0,{type:e.target.checked?"peaking":"highshelf"});
        if(e.target.matches("[data-spectrum-lfbell]"))updateSpectrumBand(3,{type:e.target.checked?"peaking":"lowshelf"});
        if(e.target.matches("[data-filters-sidechain]")){m.querySelector(".reason-spectrum-filter-controls")?.classList.toggle("is-unavailable",e.target.checked);reasonSpectrum.setFilter(m.dataset.channelId,"hpf",{enabled:m.querySelector('[data-filter="hpf"]').checked&&!e.target.checked,frequency:Number(m.querySelector('[data-filter-freq="hpf"]').value)});reasonSpectrum.setFilter(m.dataset.channelId,"lpf",{enabled:m.querySelector('[data-filter="lpf"]').checked&&!e.target.checked,frequency:Number(m.querySelector('[data-filter-freq="lpf"]').value)});}
      });
      m.addEventListener("input",e=>{
        if(e.target.matches("[data-filter-freq]")){const key=e.target.dataset.filter;reasonSpectrum.setFilter(m.dataset.channelId,key,{enabled:m.querySelector('[data-filter="'+key+'"]').checked,frequency:Number(e.target.value)});}
      });
      canvas.addEventListener("pointerdown",e=>{
        const rect=canvas.getBoundingClientRect(),x=(e.clientX-rect.left)/rect.width*canvas.width,y=(e.clientY-rect.top)/rect.height*canvas.height;
        let best=0,dist=Infinity;spectrumBands.forEach((b,i)=>{const p=bandPoint(b,canvas.width,canvas.height),d=Math.hypot(p.x-x,p.y-y);if(d<dist){dist=d;best=i;}});
        if(dist<42){spectrumDrag={index:best,startX:e.clientX,startY:e.clientY,shift:e.shiftKey,alt:e.altKey};m.dataset.bandIndex=String(best);canvas.setPointerCapture(e.pointerId);syncSpectrumReadout();}
      });
      canvas.addEventListener("pointermove",e=>{
        if(!spectrumDrag)return;const rect=canvas.getBoundingClientRect(),dx=(e.clientX-spectrumDrag.startX)/rect.width*canvas.width,dy=(e.clientY-spectrumDrag.startY)/rect.height*canvas.height,b=spectrumBands[spectrumDrag.index];
        const x=Math.max(0,Math.min(canvas.width,bandPoint(b,canvas.width,canvas.height).x+dx)),y=Math.max(0,Math.min(canvas.height,bandPoint(b,canvas.width,canvas.height).y+dy));
        if(e.shiftKey||spectrumDrag.shift){if(Math.abs(dx)>Math.abs(dy))spectrumDrag.startY=e.clientY;else spectrumDrag.startX=e.clientX;}
        if(e.altKey||spectrumDrag.alt)b.q=Math.max(.7,Math.min(2.5,b.q-dy*.01));
        else{b.frequency=20*Math.pow(1100,x/canvas.width);b.frequency=Math.max(b.min,Math.min(b.max,b.frequency));b.gain=Math.max(-20,Math.min(20,(canvas.height/2-y)/(canvas.height/2)*20));}
        spectrumDrag.startX=e.clientX;spectrumDrag.startY=e.clientY;updateSpectrumBand(spectrumDrag.index,{frequency:b.frequency,gain:b.gain,q:b.q});syncSpectrumReadout();drawSpectrum();
      });
      canvas.addEventListener("pointerup",()=>spectrumDrag=null);canvas.addEventListener("pointercancel",()=>spectrumDrag=null);
      canvas.addEventListener("contextmenu",e=>{e.preventDefault();const rect=canvas.getBoundingClientRect(),x=(e.clientX-rect.left)/rect.width*canvas.width;let best=0,dist=Infinity;spectrumBands.forEach((b,i)=>{const d=Math.abs(bandPoint(b,canvas.width,canvas.height).x-x);if(d<dist){dist=d;best=i;}});spectrumBands[best].gain=0;updateSpectrumBand(best,{gain:0});syncSpectrumReadout();drawSpectrum();});
    }
    const selected=channels().find(x=>x.classList.contains("is-selected"))||channels()[0],sel=m.querySelector("[data-spectrum-channel]");
    sel.innerHTML=channels().map((x,i)=>`<option value="${x.dataset.channelId}">${x.querySelector("[data-channel-name]")?.textContent||"Channel "+(i+1)}</option>`).join("");
    m.dataset.channelId=selected?.dataset.channelId||"channel-1";m.dataset.follow=m.querySelector("[data-spectrum-follow]").checked?"1":"0";sel.value=m.dataset.channelId;const strip=channels().find(x=>x.dataset.channelId===m.dataset.channelId);spectrumBands.forEach(b=>{["frequency","gain","q"].forEach(k=>{const input=strip?.querySelector('[data-param="'+m.dataset.channelId+"-eq-"+b.id+"-"+k+'"]');if(input)b[k]=Number(input.value);});});const side=strip?.querySelector('[data-toggle="'+m.dataset.channelId+'-eq-filters-sidechain"]')?.getAttribute("aria-pressed")==="true";m.querySelector("[data-filters-sidechain]").checked=side;m.querySelector(".reason-spectrum-filter-controls").classList.toggle("is-unavailable",side);m.hidden=false;setupSpectrumChannel();syncSpectrumReadout();drawSpectrum();
  }
  function bandPoint(b,w,h){return{x:Math.max(0,Math.min(w,w*Math.log(b.frequency/20)/Math.log(1100))),y:h/2-b.gain/20*(h/2-20)};}
  function updateSpectrumBand(i,v){const b=spectrumBands[i];Object.assign(b,v);const m=document.getElementById("reason-spectrum-window"),id=m.dataset.channelId;reasonSpectrum.setBand(id,i,v);const strip=channels().find(x=>x.dataset.channelId===id);Object.entries(v).forEach(([key,value])=>{const input=strip?.querySelector('[data-param="'+id+"-eq-"+b.id+"-"+key+'"]');if(input)input.value=value;});syncSpectrumReadout();}
  function syncSpectrumReadout(){const m=document.getElementById("reason-spectrum-window");if(!m)return;const i=Number(m.dataset.bandIndex||0),b=spectrumBands[i];m.querySelector("[data-spectrum-band-name]").textContent=b.label;m.querySelector('[data-read="frequency"]').textContent=b.frequency>=1000?(b.frequency/1000).toFixed(2)+" kHz":Math.round(b.frequency)+" Hz";m.querySelector('[data-read="gain"]').textContent=b.gain.toFixed(1)+" dB";m.querySelector('[data-read="q"]').textContent=b.q.toFixed(2);}
  async function setupSpectrumChannel(){const m=document.getElementById("reason-spectrum-window");try{await reasonSpectrum.createChannel(m.dataset.channelId);m.querySelector("[data-spectrum-state]").textContent="ANALYZER PRE-FADER · "+m.dataset.channelId+" · esperando fuente conectada";}catch(e){m.querySelector("[data-spectrum-state]").textContent="Audio no disponible: "+e.message;}}
  function drawSpectrum(){
    const m=document.getElementById("reason-spectrum-window");if(!m||m.hidden)return;const c=m.querySelector("canvas"),ctx=c.getContext("2d"),w=c.width,h=c.height,an=reasonSpectrum.getAnalyser(m.dataset.channelId);
    ctx.fillStyle="#252a2b";ctx.fillRect(0,0,w,h);ctx.strokeStyle="#555d5d";ctx.lineWidth=1;
    for(let i=0;i<=10;i++){const x=i*w/10;ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();}
    for(let i=0;i<=8;i++){const y=i*h/8;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
    if(an){const d=new Uint8Array(an.frequencyBinCount);an.getByteFrequencyData(d);ctx.beginPath();ctx.strokeStyle="#aeb4b2";ctx.lineWidth=2;for(let x=0;x<w;x++){const hz=20*Math.pow(1100,x/w),bin=Math.min(d.length-1,Math.max(0,Math.round(hz/(reasonSpectrum.getContext().sampleRate/2)*d.length))),y=h-d[bin]/255*(h-16);x?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.stroke();}
    ctx.beginPath();ctx.strokeStyle="#f2f2ef";ctx.lineWidth=2;
    for(let x=0;x<w;x++){const hz=20*Math.pow(1100,x/w);let gain=0;spectrumBands.forEach(b=>{const oct=Math.log2(hz/Math.max(20,b.frequency));if(b.type==="peaking")gain+=b.gain*Math.exp(-Math.pow(oct*Math.max(.5,b.q)*1.35,2));else if(b.type==="highshelf")gain+=b.gain/(1+Math.exp(-oct*5));else gain+=b.gain/(1+Math.exp(oct*5));});const y=h/2-gain/40*(h-24);x?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.stroke();
    spectrumBands.forEach((b,i)=>{const p=bandPoint(b,w,h);ctx.beginPath();ctx.arc(p.x,p.y,i===Number(m.dataset.bandIndex||0)?10:7,0,Math.PI*2);ctx.fillStyle=i===Number(m.dataset.bandIndex||0)?"#f2f2ef":"#c5cac8";ctx.fill();ctx.strokeStyle="#202525";ctx.stroke();});
    spectrumFrame=requestAnimationFrame(drawSpectrum);
  }
  window.reasonV1Audio={connectChannel:(id,source,options)=>reasonSpectrum.connectSource(id,source,options),setFader:(id,db)=>reasonSpectrum.setFader(id,db),engine:reasonSpectrum};
  refreshChannelNames();
}
async function boot() {
  mount("browser-panel", renderBrowser);
  mount("rack-panel", renderRack);
  try {
    const response = await fetch("./src/config/reason10-mixer.json", { cache: "no-cache" });
    if (!response.ok) throw new Error("Mixer config HTTP " + response.status);
    const mixerConfig = await response.json();
    if (mixerConfig.id !== "reason10-main-mixer" || !mixerConfig.channel || !mixerConfig.master) {
      throw new Error("Invalid Reason 10 Mixer configuration");
    }
    mount("mixer-panel", () => renderMixer(mixerConfig));
  } catch (error) {
    console.error("Reason 10 Mixer JSON could not be loaded; using fallback:", error);
    mount("mixer-panel", renderMixer);
    const status = document.querySelector("#mixer-panel .r10-mixer-status");
    if (status) status.textContent = "Mixer config fallback · JSON no disponible";
  }
  mount("sequencer-panel", renderSequencer);
  mount("transport-panel", renderTransport);
  bindWorkspaceNavigation();
  bindTransportDemo();
  bindMixerControls();
}

boot().catch(error => {
  console.error("Reason V1 failed to initialize:", error);
  document.body.insertAdjacentHTML("beforeend",
    '<p class="fatal-error" role="alert">No se pudo iniciar la interfaz. Recarga la página.</p>');
});
