const escapeHtml = (value = "") => String(value).replace(/[&<>"']/g, char => ({
  "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
}[char]));

const param = (section, control, channelId = null) =>
  channelId === null ? `master-${section}-${control}` : `channel-${channelId}-${section}-${control}`;

const knob = (label, color = "orange", value = 50, key = "", options = {}) => {
  const min = options.min ?? 0;
  const max = options.max ?? 100;
  const step = options.step ?? 1;
  return `
    <label class="r10-knob-control" title="${escapeHtml(label)}">
      <input class="r10-knob-input" type="range" min="${min}" max="${max}" step="${step}" value="${value}" aria-label="${escapeHtml(label)}" data-param="${escapeHtml(key)}">
      <span class="r10-knob ${escapeHtml(color)}" style="--knob-value:${value}"></span>
      <small>${escapeHtml(label)}</small>
    </label>`;
};

const toggle = (label, key, active = false, className = "r10-mini-button") =>
  `<button type="button" class="${className}" data-toggle="${escapeHtml(key)}" data-default-pressed="${active}" aria-pressed="${active}">${escapeHtml(label)}</button>`;

const section = (id, title, body, open = false, extra = "") => `
  <details class="r10-section ${extra}" data-section="${id}" ${open ? "open" : ""}>
    <summary><span>${escapeHtml(title)}</span><i aria-hidden="true"></i></summary>
    <div class="r10-section-body">${body}</div>
  </details>`;

function renderBand(band, channelId) {
  const mid = band.id === "hmf" || band.id === "lmf";
  const key = (control) => param("eq-" + band.id, control, channelId);
  const ranges = {
    hf:{frequency:[1500,22000],value:11750,unit:"kHz"},
    hmf:{frequency:[600,7000],value:3800,unit:"kHz"},
    lmf:{frequency:[200,2000],value:1100,unit:"kHz"},
    lf:{frequency:[40,600],value:320,unit:"Hz"}
  };
  const range = ranges[band.id];
  const modeButton = mid ? "" : toggle("BELL", key("mode"), false, "r10-square");
  return `
    <div class="r10-eq-band">
      <b class="r10-band-name">${escapeHtml(band.label)}</b>
      <div class="r10-band-controls ${mid ? "is-parametric" : "is-shelf"}">
        ${knob("dB",band.color,0,key("gain"),{min:-20,max:20})}
        ${knob(range.unit,band.color,range.value,key("frequency"),{min:range.frequency[0],max:range.frequency[1]})}
        ${mid ? knob("Q",band.color,1.6,key("q"),{min:0.7,max:2.5,step:0.01}) : ""}
        ${modeButton}
      </div>
    </div>`;
}

function renderChannel(channelConfig, index) {
  const channelId = index;
  const key = (sectionName, control) => param(sectionName,control,channelId);
  const input = channelConfig.sections.input;
  const dynamics = channelConfig.sections.dynamics;
  const eq = channelConfig.sections.eq;
  const inserts = channelConfig.sections.inserts;
  const sends = channelConfig.sections.fxSends;
  const inputBody = `
    <div class="r10-input-grid">
      ${knob("GAIN","orange",0,key("input","gain"),{min:-18,max:18})}
      <div class="r10-input-toggles">${toggle("INV",key("input","phase"))}</div>
      <div class="r10-subsection-label">SIGNAL PATH</div>
      <div class="r10-signal-path-controls">${toggle("INSERT PRE",key("input","insert-pre"))}${toggle("DYN POST EQ",key("input","dyn-post-eq"))}</div>
      ${toggle("FILTERS TO DYN S/C",key("input","filters-sidechain"))}
    </div>`;
  const comp = dynamics.modules.find(module => module.id === "compressorLimiter");
  const gate = dynamics.modules.find(module => module.id === "gateExpander");
  const dynamicsBody = `
    <div class="r10-dynamics-unit r10-comp-unit">
      <b>COMPRESSOR / LIMITER</b>
      <div class="r10-dynamics-controls">
        ${toggle("ON",key("dynamics","comp-on"))}${toggle("PEAK",key("dynamics","comp-peak"))}
        ${knob("RATIO","orange",4,key("dynamics","comp-ratio"),{min:1,max:100})}
        ${knob("THRES","orange",-18,key("dynamics","comp-threshold"),{min:-52,max:0})}
        ${knob("REL","orange",250,key("dynamics","comp-release"),{min:100,max:1000})}
        ${toggle("FAST",key("dynamics","comp-fast"))}
        <span class="r10-gain-reduction">GR <b data-meter="comp-${index}">0</b> dB</span>
      </div>
    </div>
    <div class="r10-dynamics-unit r10-gate-unit">
      <b>GATE / EXPANDER</b>
      <div class="r10-dynamics-controls">
        ${toggle("ON",key("dynamics","gate-on"))}${toggle("EXP",key("dynamics","gate-exp"))}
        ${knob("RANGE","blue",-12,key("dynamics","gate-range"),{min:-40,max:0})}
        ${knob("THRES","blue",-24,key("dynamics","gate-threshold"),{min:-52,max:0})}
        ${knob("REL","blue",250,key("dynamics","gate-release"),{min:100,max:1000})}
        ${knob("HOLD","blue",200,key("dynamics","gate-hold"),{min:0,max:4000})}
        ${toggle("FAST",key("dynamics","gate-fast"))}
        <span class="r10-gain-reduction">GR <b data-meter="gate-${index}">0</b> dB</span>
      </div>
    </div>`;
  const filterBody = `
    <div class="r10-filter-row">
      <span>LPF</span>${toggle("ON",key("eq","lpf-on"))}
      ${knob("kHz","orange",10000,key("eq","lpf-frequency"),{min:100,max:20000})}
    </div>
    <div class="r10-filter-row">
      <span>HPF</span>${toggle("ON",key("eq","hpf-on"))}
      ${knob("Hz","orange",1000,key("eq","hpf-frequency"),{min:20,max:4000})}
    </div>
    <div class="r10-eq-global">${toggle("EQ ON",key("eq","on"),true)}${toggle("E",key("eq","e-mode"))}${toggle("FILTERS TO DYN S/C",key("eq","filters-sidechain"))}<button type="button" class="r10-square" data-action="spectrum-eq" aria-label="Spectrum EQ Window">SPECTRUM</button></div>
    <div class="r10-eq-bands">${eq.bands.map(band => renderBand(band,index)).join("")}</div>`;
  const insertBody = `
    <button type="button" class="r10-wide-button" data-toggle="${key("inserts","bypass")}">BYPASS</button>
    <div class="r10-assignable-grid">
      ${Array.from({length:4},(_,i)=>knob("ROTARY "+(i+1),"blue",38,key("inserts","rotary-"+(i+1))))}
      ${Array.from({length:4},(_,i)=>`<button type="button" class="r10-square" data-action="assign-insert-button" data-index="${i+1}">BUTTON ${i+1}</button>`).join("")}
    </div>
    <div class="r10-insert-actions"><button type="button" data-action="browse-insert">PATCH BROWSER</button><button type="button" data-action="browse-insert">EDIT INSERTS</button></div>`;
  const sendsBody = Array.from({length:sends.count},(_,i)=>`
    <div class="r10-channel-send">
      <b>${i+1}</b>${toggle("ON",key("send-"+(i+1),"on"))}
      ${knob("LEVEL","green",0,key("send-"+(i+1),"level"),{min:0,max:127})}
      ${toggle("PRE",key("send-"+(i+1),"pre"))}
    </div>`).join("");
  const faderBody = `
    <div class="r10-pan-width">
      ${knob("PAN L/R","black",50,key("fader","pan"),{min:-100,max:100})}
      ${knob("WIDTH","black",100,key("fader","width"),{min:0,max:127})}
    </div>
    <div class="r10-mute-row">${toggle("MUTE",key("fader","mute"),false,"r10-mute-button")}${toggle("SOLO",key("fader","solo"),false,"r10-solo-button")}</div>
    <div class="r10-meter-fader">
      <div class="r10-meter" aria-label="Channel level meter"><span>12</span><span>8</span><span>4</span><span>0</span><span>-6</span><span>-12</span><span>-20</span><span>-32</span><span>-48</span></div>
      <input class="r10-fader-input" type="range" min="-60" max="12" value="0" aria-label="Channel fader" data-param="${key("fader","level")}">
    </div>
    <button type="button" class="r10-output-select" data-action="output-select">OUTPUT: MASTER ▾</button>`;
  return `
    <section class="r10-channel-strip" data-channel-id="channel-${index}" aria-label="Channel ${index}">
      ${section("input",input.title,inputBody,input.visibleByDefault)}
      ${section("dynamics",dynamics.title,dynamicsBody,dynamics.visibleByDefault)}
      ${section("eq",eq.title,filterBody,eq.visibleByDefault)}
      ${section("inserts",inserts.title,insertBody,inserts.visibleByDefault)}
      ${section("fxSends",sends.title,sendsBody,sends.visibleByDefault)}
      <section class="r10-channel-fader" data-section="fader">
        <header class="r10-section-heading"><span>FADER</span><i></i></header>
        ${faderBody}
      </section>
      <footer class="r10-channel-header" data-channel-header>
        <span class="r10-edit-focus" aria-label="Edit Focus"></span>
        <span class="r10-remote-base" aria-label="Remote Base"></span>
        <strong data-channel-name>${escapeHtml(index === 1 ? channelConfig.defaultName : "Audio "+index)}</strong>\n        <button type="button" data-action="add-channel" aria-label="Añadir canal">＋</button>
        <button type="button" data-action="sequencer">SEQ</button>
        <button type="button" data-action="rack">RACK</button>
      </footer>
    </section>`;
}

function renderMasterCompressor(config) {
  const c = config.master.sections.masterCompressor.controls;
  const control = id => c.find(item => item.id === id);
  const options = id => control(id)?.options || [];
  return `
    <section class="r10-master-compressor" data-master-section="masterCompressor">
      <header class="r10-section-heading"><span>MASTER COMPRESSOR</span><i></i></header>
      <div class="r10-master-comp-controls">
        ${toggle("ON","master-comp-on")}
        ${knob("THRES","orange",-12,"master-comp-threshold",{min:-30,max:0})}
        <label class="r10-select-control">RATIO<select data-param="master-comp-ratio">${options("ratio").map(v=>`<option>${escapeHtml(v)}</option>`).join("")}</select></label>
        <label class="r10-select-control">ATTACK<select data-param="master-comp-attack">${options("attack").map(v=>`<option>${escapeHtml(v)}</option>`).join("")}</select></label>
        <label class="r10-select-control">RELEASE<select data-param="master-comp-release">${options("release").map(v=>`<option>${escapeHtml(v)}</option>`).join("")}</select></label>
        ${knob("MAKE-UP","orange",0,"master-comp-makeup",{min:-5,max:15})}
        ${toggle("KEY","master-comp-key")}
        <span class="r10-master-comp-meter">GR <b data-meter="master-comp">0</b> dB</span>
      </div>
    </section>`;
}

function renderMaster(config) {
  const master = config.master.sections;
  const sendCount = master.fxSends.count;
  const returnCount = master.fxReturns.count;
  const sends = Array.from({length:sendCount},(_,i)=>`
    <div class="r10-send-row">
      <b>${i+1}</b><span class="r10-led-stack"><i></i><i></i><i></i></span>
      <span class="r10-send-name" data-send-name="master-${i+1}">FX SEND ${i+1}</span>
      ${knob("LEVEL","green",i<2?50:0,"master-send-"+(i+1),{min:0,max:127})}
      <span class="r10-send-meter" data-meter="master-send-${i+1}"></span>
      <button type="button" data-action="edit-send" data-index="${i+1}">EDIT</button>
    </div>`).join("");
  const returns = Array.from({length:returnCount},(_,i)=>`
    <div class="r10-return-row">
      <b>${i+1}</b>
      <span class="r10-return-name" data-return-name="master-${i+1}">FX RETURN ${i+1}</span>
      ${knob("LEVEL","green",100,"fx-return-level-"+(i+1),{min:0,max:127})}
      ${knob("PAN","black",0,"fx-return-pan-"+(i+1),{min:-100,max:100})}
      <span class="r10-return-meter" data-meter="fx-return-${i + 1}"></span>
      <button type="button" data-action="edit-return" data-index="${i+1}">EDIT</button>
      ${toggle("M","fx-return-mute-"+(i+1))}
    </div>`).join("");
  const insert = `
    <button class="r10-wide-button" type="button" data-toggle="master-inserts-bypass">BYPASS</button>
    <div class="r10-assignable-grid r10-master-assignables">
      ${Array.from({length:4},(_,i)=>knob("ROTARY "+(i+1),"blue",40,"master-insert-rotary-"+(i+1)))}
      ${Array.from({length:4},(_,i)=>`<button type="button" class="r10-square" data-action="assign-master-button" data-index="${i+1}">BUTTON ${i+1}</button>`).join("")}
    </div>
    <div class="r10-insert-actions"><button type="button" data-action="browse-master-insert">PATCH BROWSER</button><button type="button" data-action="browse-master-insert">EDIT INSERTS</button></div>
    <label class="r10-inline-toggle">INSERTS PRE COMPRESSOR <input type="checkbox" data-param="master-inserts-pre-compressor"></label>`;
  const masterFader = `
    <div class="r10-master-meter">
      <div class="r10-meter tall"><span>12</span><span>8</span><span>4</span><span>0</span><span>-6</span><span>-12</span><span>-20</span><span>-32</span><span>-48</span></div>
      <button type="button" class="r10-meter-mode" data-action="cycle-meter-mode" data-mode="Peak" aria-label="Meter mode">PEAK</button>
      <button type="button" data-action="reset-master-meter">RESET</button>
      <button type="button" data-action="spectrum-eq" aria-label="Spectrum EQ">〰</button>
    </div>
    <div class="r10-master-fader"><input type="range" min="-60" max="12" value="0" aria-label="Master fader" data-param="master-fader-level"></div>`;
  const controlRoom = `
    <div class="r10-control-room">
      <strong>CONTROL<br>ROOM OUT</strong>
      <label class="r10-monitor-select">MONITOR<select data-param="control-room-monitor">${["Master",...Array.from({length:8},(_,i)=>"FX Send "+(i+1)),...Array.from({length:8},(_,i)=>"FX Return "+(i+1))].map(v=>`<option>${v}</option>`).join("")}</select></label>
      ${knob("LEVEL","black",50,"control-room-level")}
      <div class="r10-delay"><span>DELAY COMP</span>${toggle("ON","delay-comp",true)}<small><b data-total-delay>0</b> TOTAL DELAY</small></div>
    </div>`;
  return `
    <aside class="r10-master-strip" aria-label="Master Section">
      <section class="r10-master-empty-input ${config.channel.sections.input.visibleByDefault ? "" : "is-content-hidden"}" data-master-section="input" data-section="input"><header class="r10-section-heading"><span>INPUT</span><i></i></header><div class="r10-master-empty-body" aria-hidden="true"></div></section>
      ${renderMasterCompressor(config)}
      <section class="r10-master-sends is-collapsed" data-master-section="fxSends" data-section="eq">
        <header class="r10-section-heading r10-master-toggle" data-action="toggle-master-sends" role="button" tabindex="0" aria-expanded="false"><span>FX SENDS</span><i></i><b class="r10-master-disclosure">＋</b></header>
        <div class="r10-send-list">${sends}</div>
      </section>
      <section class="r10-master-inserts" data-master-section="masterInserts" data-section="inserts">
        <header class="r10-section-heading"><span>MASTER INSERTS</span><i></i></header>
        ${insert}
      </section>
      <section class="r10-master-returns" data-master-section="fxReturns" data-section="fxSends">
        <header class="r10-section-heading"><span>FX RETURNS</span><i></i></header>
        <div class="r10-return-list">${returns}</div>
      </section>
      <section class="r10-master-output" data-master-section="masterFader" data-section="fader">
        <header class="r10-section-heading"><span>MASTER FADER</span><i></i></header>
        <div class="r10-master-output-body">${masterFader}${controlRoom}</div>
      </section>
      <footer class="r10-master-footer" data-master-section="header">
        <button type="button" data-action="sequencer">SEQ</button>
        <button type="button" data-action="rack">RACK</button>
        <button type="button" data-action="mute-all">MUTE<br>ALL OFF</button>
        <button type="button" data-action="solo-all">SOLO<br>ALL OFF</button>
        ${toggle("DIM -20dB","dim")}
      </footer>
    </aside>`;
}

function renderMixer(config = {}) {
  const safeConfig = config?.id === "reason10-main-mixer" ? config : {
    id:"reason10-main-mixer",
    schemaVersion:"fallback",
    channel:{defaultName:"Audio 1",sections:{
      input:{title:"INPUT",visibleByDefault:false},
      dynamics:{title:"DYNAMICS",visibleByDefault:false,modules:[]},
      eq:{title:"EQ",visibleByDefault:true,bands:[
        {id:"hf",label:"HF",color:"red"},{id:"hmf",label:"HMF",color:"green"},
        {id:"lmf",label:"LMF",color:"blue"},{id:"lf",label:"LF",color:"charcoal"}]},
      inserts:{title:"INSERTS",visibleByDefault:true},
      fxSends:{title:"FX SENDS",visibleByDefault:false,count:8}}},
    master:{sections:{
      masterCompressor:{controls:[{id:"ratio",options:["2:1","4:1","10:1"]},{id:"attack",options:[0.1,0.3,1,3,10,30]},{id:"release",options:[0.1,0.3,0.6,1.2,"Auto"]}]},
      fxSends:{count:8},fxReturns:{count:8}}}
  };
  const initialChannels = safeConfig.layout?.channels?.initialCount || 1;
  const art = safeConfig.artwork || {};
  const surface = art.surface || {};
  const palette = art.knobs?.colors || {};
  const cssVars = [
    "--channel-width:" + (safeConfig.layout?.channels?.widthPercent || 61) + "%",
    "--master-width:" + (safeConfig.layout?.master?.widthPercent || 39) + "%",
    "--r10-surface:" + (surface.base || "#c8c9c8"),
    "--r10-panel:" + (surface.panel || "#c5c7c6"),
    "--r10-dark:" + (surface.sectionHeader || "#111314"),
    ...Object.entries(palette).flatMap(([name,colors]) => colors.map((color,i) => "--knob-" + name + "-" + i + ":" + color))
  ].join(";");
  return `
    <div class="r10-mixer-reference" style="${escapeHtml(cssVars)}" data-config-id="${safeConfig.id}" data-config-version="${safeConfig.schemaVersion}">
      <div class="r10-mixer-columns">
        <div class="r10-channel-list">${Array.from({length:initialChannels},(_,i)=>renderChannel(safeConfig.channel,i+1)).join("")}</div>
        ${renderMaster(safeConfig)}
      </div>
      <div class="r10-mixer-status" role="status" aria-live="polite">1 canal · Reason 10.3 Mixer</div>
    </div>`;
}

export {renderMixer, renderChannel};
