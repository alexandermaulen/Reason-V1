const channels = [
  { id:"audio-1", name:"AUDIO 1", kind:"AUDIO" },
  { id:"instrument-1", name:"INSTR 1", kind:"INSTRUMENT" },
  { id:"bus-a", name:"BUS A", kind:"BUS" },
  { id:"master", name:"MASTER", kind:"MASTER" }
];

const knob = (label, key, value, min=0, max=127, unit="") => `
  <label class="reason-control">
    <span>${label}</span>
    <input type="range" min="${min}" max="${max}" value="${value}" data-param="${key}" aria-label="${label}">
    <output>${value}${unit}</output>
  </label>`;

function renderChannel(channel) {
  const master = channel.kind === "MASTER";
  return `
  <article class="reason-channel" data-channel="${channel.id}">
    <header class="reason-channel-head">
      <span class="channel-focus"></span>
      <strong contenteditable="true" spellcheck="false" aria-label="Nombre del canal">${channel.name}</strong>
      <small>${channel.kind}</small>
      <button class="channel-menu" type="button" aria-label="Opciones del canal">⋯</button>
    </header>
    <section class="reason-section input-section">
      <h3>INPUT</h3>
      <div class="reason-inline">
        <label>Input<select data-param="input-source"><option>Hardware 1</option><option>Hardware 2</option><option>Internal</option></select></label>
        <label>Mode<select data-param="input-mode"><option>Stereo</option><option>Mono</option></select></label>
      </div>
      <label class="reason-check"><input type="checkbox" data-param="input-enable" checked> Input Enabled</label>
    </section>
    <section class="reason-section dynamics-section">
      <h3>DYNAMICS <button type="button" class="section-power is-on" data-toggle="dynamics" aria-pressed="true">ON</button></h3>
      <div class="reason-knob-grid">
        ${knob("THRESHOLD","threshold",-12,-60,0," dB")}
        ${knob("RATIO","ratio",4,1,20,":1")}
        ${knob("ATTACK","attack",10,0,100," ms")}
        ${knob("RELEASE","release",120,10,1000," ms")}
      </div>
      <div class="reason-inline"><label>Gate<select data-param="gate"><option>Off</option><option>Soft</option><option>Hard</option></select></label><label>Make-Up<select data-param="makeup"><option>0 dB</option><option>+3 dB</option><option>+6 dB</option></select></label></div>
    </section>
    <section class="reason-section eq-section">
      <h3>FILTERS &amp; EQ <button type="button" class="section-power is-on" data-toggle="eq" aria-pressed="true">ON</button></h3>
      <div class="eq-filter-row"><button type="button" data-toggle="hpf">HPF</button><button type="button" data-toggle="lpf">LPF</button><button type="button" data-toggle="eq-e">E</button></div>
      <div class="reason-knob-grid">
        ${knob("HF GAIN","hf-gain",0,-20,20," dB")}
        ${knob("HF FREQ","hf-freq",8000,1500,22000," Hz")}
        ${knob("HMF GAIN","hmf-gain",0,-20,20," dB")}
        ${knob("HMF FREQ","hmf-freq",2500,600,7000," Hz")}
        ${knob("HMF Q","hmf-q",1,0.7,2.5,"")}
        ${knob("LMF GAIN","lmf-gain",0,-20,20," dB")}
        ${knob("LMF FREQ","lmf-freq",800,200,2000," Hz")}
        ${knob("LMF Q","lmf-q",1,0.7,2.5,"")}
        ${knob("LF GAIN","lf-gain",0,-20,20," dB")}
        ${knob("LF FREQ","lf-freq",120,40,600," Hz")}
      </div>
    </section>
    <section class="reason-section insert-section">
      <h3>INSERT FX</h3>
      <div class="insert-slot"><span>Effect Combi Patch</span><button type="button" data-action="browse-insert">BROWSE</button></div>
      <div class="reason-knob-grid compact">
        ${knob("ROTARY 1","insert-1",0)}
        ${knob("ROTARY 2","insert-2",0)}
        ${knob("ROTARY 3","insert-3",0)}
        ${knob("ROTARY 4","insert-4",0)}
      </div>
      <label class="reason-check"><input type="checkbox" data-param="insert-bypass"> Bypass</label>
    </section>
    <section class="reason-section sends-section">
      <h3>FX SENDS <button type="button" class="section-power" data-toggle="sends" aria-pressed="false">OFF</button></h3>
      <div class="send-grid">
        ${Array.from({length:8},(_,i)=>`<label><input type="checkbox" data-param="send-${i+1}-on"> S${i+1}<input type="range" min="0" max="127" value="0" data-param="send-${i+1}-level" aria-label="Send ${i+1} level"></label>`).join("")}
      </div>
      <label class="reason-check"><input type="checkbox" data-param="send-pre"> PRE</label>
    </section>
    <section class="reason-section fader-section">
      <h3>FADER</h3>
      <div class="pan-width">
        ${knob("PAN L/R","pan",0,-64,63,"")}
        ${knob("WIDTH","width",127,0,127,"")}
      </div>
      <div class="fader-console">
        <div class="level-meter" aria-label="Medidor de nivel"><i></i><i></i></div>
        <label class="level-fader"><span>LEVEL</span><input type="range" min="-60" max="12" value="0" step="0.1" data-param="level" aria-label="Channel level"><output>0.0 dB</output></label>
      </div>
      <div class="channel-switches">
        <button type="button" data-toggle="mute" aria-pressed="false">MUTE</button>
        <button type="button" data-toggle="solo" aria-pressed="false">SOLO</button>
      </div>
    </section>
    <footer class="reason-channel-footer"><button type="button" data-action="rack">RACK</button><button type="button" data-action="sequencer">SEQ</button><span>EDIT FOCUS</span></footer>
  </article>`;
}

export function renderMixer() {
  return `<div class="panel-heading"><div><span class="eyebrow">REASON 10 · CHANNEL STRIPS</span><h2>Main Mixer</h2></div><div class="mixer-master-actions"><button type="button" data-action="mute-all">MUTE ALL OFF</button><button type="button" data-action="solo-all">SOLO ALL OFF</button></div></div>
    <div class="mixer-scroll reason-mixer-scroll"><div class="reason-mixer-console">${channels.map(renderChannel).join("")}</div></div>
    <div class="mixer-feedback" role="status" aria-live="polite">Selecciona un control para editar sus parámetros.</div>`;
}
