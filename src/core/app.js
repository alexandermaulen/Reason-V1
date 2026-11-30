import { renderBrowser } from "../ui/browser.js";
import { renderRack } from "../ui/rack.js";
import { renderMixer } from "../ui/mixer.js";
import { renderSequencer } from "../ui/sequencer.js";
import { renderTransport } from "../ui/transport.js";
import { bindWorkspaceNavigation } from "./workspace.js";
import { reasonSpectrum } from "../audio/spectrum-engine.js";

const mount = (id, renderer) => {
  const target = document.getElementById(id);
  if (!target) throw new Error(`Missing workspace region: #${id}`);
  target.innerHTML = renderer();
};

function bindTransportDemo() {
  const play = document.querySelector("[data-transport='play']");
  const stop = document.querySelector("[data-transport='stop']");
  const record = document.querySelector("[data-transport='record']");
  play?.addEventListener("click", () => {
    play.classList.toggle("is-running");
    play.setAttribute("aria-pressed", String(play.classList.contains("is-running")));
  });
  stop?.addEventListener("click", () => {
    play?.classList.remove("is-running");
    play?.setAttribute("aria-pressed", "false");
    record?.classList.remove("is-recording");
    record?.setAttribute("aria-pressed", "false");
  });
  record?.addEventListener("click", () => {
    record.classList.toggle("is-recording");
    record.setAttribute("aria-pressed", String(record.classList.contains("is-recording")));
  });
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
      if (toggle.includes("lpf-on") || toggle.includes("hpf-on")) button.textContent = active ? "ON" : "OFF";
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

  let spectrumFrame=0;
  function openSpectrumWindow(){
    let m=document.getElementById("reason-spectrum-window");
    if(!m){
      m=document.createElement("section");m.id="reason-spectrum-window";m.className="reason-spectrum-window";
      m.innerHTML=`<div class="reason-spectrum-shell">
      <header class="reason-spectrum-head"><div><small>REASON V1 · CHANNEL PROCESSOR</small><strong>SPECTRUM / DYNAMIC EQ</strong></div><button data-spectrum-close>×</button></header>
      <div class="reason-spectrum-toolbar"><label>CHANNEL <select data-spectrum-channel></select></label><label>POSITION <select data-spectrum-position><option>PRE</option><option>POST</option></select></label><button data-spectrum-bypass aria-pressed="false">BYPASS</button></div>
      <canvas class="reason-spectrum-canvas" width="1000" height="360"></canvas>
      <div class="reason-spectrum-band-tabs">${["LOW","LOW MID","HIGH MID","HIGH"].map((x,i)=>`<button data-spectrum-band="${i}" class="${i===0?"active":""}>${x}</button>`).join("")}</div>
      <div class="reason-spectrum-controls">${[["freq","FREQ",20,20000,120,1],["gain","GAIN",-18,18,0,.1],["q","Q",.3,10,.8,.05],["threshold","THRESHOLD",-60,0,-24,.5],["range","DYNAMIC RANGE",-18,0,-6,.5],["attack","ATTACK",1,200,15,1],["release","RELEASE",10,1000,180,1]].map(([key,label,min,max,val,step])=>`<label>${label}<input data-band-param="${key}" type="range" min="${min}" max="${max}" value="${val}" step="${step}"><output data-out="${key}">${val}</output></label>`).join("")}</div>
      <footer class="reason-spectrum-foot"><span data-spectrum-state>Preparado · esperando señal de audio</span><span>FFT 4096 · 20 Hz—20 kHz</span></footer></div>`;
      document.body.appendChild(m);
      m.addEventListener("click",e=>{
        if(e.target.closest("[data-spectrum-close]")||e.target===m){m.hidden=true;cancelAnimationFrame(spectrumFrame);return;}
        const tab=e.target.closest("[data-spectrum-band]");
        if(tab){m.querySelectorAll("[data-spectrum-band]").forEach(x=>x.classList.toggle("active",x===tab));}
        if(e.target.closest("[data-spectrum-bypass]")){const b=m.querySelector("[data-spectrum-bypass]"),v=b.getAttribute("aria-pressed")!=="true";b.setAttribute("aria-pressed",String(v));reasonSpectrum.setBypass(m.dataset.channelId,v);}
      });
      m.addEventListener("change",e=>{
        if(e.target.matches("[data-spectrum-channel]")){m.dataset.channelId=e.target.value;setupSpectrumChannel();}
        if(e.target.matches("[data-spectrum-position]")){reasonSpectrum.setPosition(m.dataset.channelId,e.target.value);m.querySelector("[data-spectrum-state]").textContent="Procesamiento "+e.target.value+" FADER";}
      });
      m.addEventListener("input",e=>{
        const el=e.target.closest("[data-band-param]");if(!el)return;
        const index=Number(m.querySelector("[data-spectrum-band].active")?.dataset.spectrumBand||0),key=el.dataset.bandParam,val=Number(el.value);
        reasonSpectrum.setBand(m.dataset.channelId,index,{[key]:val});
        m.querySelector('[data-out="'+key+'"]').textContent=key==="freq"?(val>=1000?(val/1000).toFixed(2)+" kHz":val+" Hz"):val+(["attack","release"].includes(key)?" ms":key==="q"?"":" dB");
      });
    }
    const sel=m.querySelector("[data-spectrum-channel]"),selected=channels().find(x=>x.classList.contains("is-selected"))||channels()[0];
    sel.innerHTML=channels().map((x,i)=>`<option value="${x.dataset.channelId}">${x.querySelector("[data-channel-name]")?.textContent||"Channel "+(i+1)}</option>`).join("");
    m.dataset.channelId=selected?.dataset.channelId||"channel-1";sel.value=m.dataset.channelId;m.hidden=false;setupSpectrumChannel();drawSpectrum();
  }
  async function setupSpectrumChannel(){const m=document.getElementById("reason-spectrum-window");try{await reasonSpectrum.createChannel(m.dataset.channelId);m.querySelector("[data-spectrum-state]").textContent="Motor listo · esperando fuente conectada";}catch(e){m.querySelector("[data-spectrum-state]").textContent="Audio no disponible: "+e.message;}}
  function drawSpectrum(){
    const m=document.getElementById("reason-spectrum-window");if(!m||m.hidden)return;
    const canvas=m.querySelector("canvas"),ctx=canvas.getContext("2d"),w=canvas.width,h=canvas.height,an=reasonSpectrum.getAnalyser(m.dataset.channelId);
    ctx.fillStyle="#101719";ctx.fillRect(0,0,w,h);ctx.strokeStyle="#29403c";
    for(let i=0;i<=10;i++){ctx.beginPath();ctx.moveTo(i*w/10,0);ctx.lineTo(i*w/10,h);ctx.stroke();}
    for(let i=0;i<=6;i++){ctx.beginPath();ctx.moveTo(0,i*h/6);ctx.lineTo(w,i*h/6);ctx.stroke();}
    if(an){const d=new Uint8Array(an.frequencyBinCount);an.getByteFrequencyData(d);ctx.beginPath();ctx.strokeStyle="#73e3a1";ctx.lineWidth=3;for(let x=0;x<w;x++){const hz=20*Math.pow(1000,x/w),bin=Math.min(d.length-1,Math.round(hz/(reasonSpectrum.getContext().sampleRate/2)*d.length)),y=h-d[bin]/255*(h-20);x?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.stroke();}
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
