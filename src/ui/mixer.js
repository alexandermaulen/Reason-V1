const knob = (label, color = "orange", value = 50, param = "") => `
  <label class="r10-knob-control" title="${label}">
    <input class="r10-knob-input" type="range" min="0" max="100" value="${value}" aria-label="${label}" ${param ? `data-param="${param}"` : ""}>
    <span class="r10-knob ${color}" style="--knob-value:${value}"></span><small>${label}</small>
  </label>`;

const band = (name,color,freq) => `
  <div class="r10-eq-band">
    <b class="r10-band-name">${name}</b>
    <div class="r10-band-controls">
      ${knob("dB",color,48,`eq-${name.toLowerCase()}-gain`)}
      ${knob("kHz",color,freq,`eq-${name.toLowerCase()}-freq`)}
      ${knob("Q",color,35,`eq-${name.toLowerCase()}-q`)}
      <button class="r10-square" type="button" data-toggle="eq-band" aria-pressed="false">${name === "HF" || name === "LF" ? "BELL" : "E"}</button>
    </div>
  </div>`;

const channel = (name,index) => `
<section class="r10-channel-strip" data-channel-id="channel-${index}" aria-label="Canal ${name}">
  <details class="r10-advanced-section"><summary>INPUT</summary><div class="r10-advanced-body">${knob("GAIN","orange",50,`input-gain-${index}`)}<button type="button" data-toggle="phase">INV</button><button type="button" data-toggle="filters-sc">FILTERS TO DYN S/C</button></div></details>
  <details class="r10-advanced-section"><summary>DYNAMICS</summary><div class="r10-advanced-body"><label>COMP <input type="checkbox" data-param="comp-on-${index}"></label>${knob("RATIO","orange",20,`comp-ratio-${index}`)}${knob("THRES","orange",60,`comp-thres-${index}`)}${knob("REL","orange",35,`comp-rel-${index}`)}<label>GATE <input type="checkbox" data-param="gate-on-${index}"></label>${knob("RANGE","blue",40,`gate-range-${index}`)}${knob("HOLD","blue",20,`gate-hold-${index}`)}</div></details>
  <header class="r10-eq-head"><strong>EQ</strong><span class="r10-eq-curve">〰</span><button type="button" class="r10-add-channel" data-action="add-channel" aria-label="Añadir canal">＋</button></header>
  <div class="r10-eq-controls">
    <div class="r10-filter-row"><span>LPF</span><button type="button" class="r10-mini-button" data-toggle="lpf" aria-pressed="false">ON</button>${knob("kHz","orange",70,`lpf-${index}`)}</div>
    <div class="r10-filter-row">${knob("Hz","orange",30,`hpf-freq-${index}`)}<span>HPF</span><button type="button" class="r10-mini-button" data-toggle="hpf" aria-pressed="false">ON</button></div>
    <div class="r10-filter-row r10-check-row"><span>FILTERS TO</span><label><input type="checkbox" data-param="filters-sidechain-${index}"> DYN S/C</label></div>
    ${band("HF","red",65)}${band("HMF","green",55)}${band("LMF","blue",42)}${band("LF","charcoal",28)}
  </div>
  <section class="r10-inserts"><header>INSERTS</header><button type="button" class="r10-wide-button" data-toggle="insert-bypass" aria-pressed="false">BYPASS</button><div class="r10-rotary-row"><span>Rotary 1</span>${knob("Button 1","blue",38,`insert-rotary-${index}`)}<button class="r10-square" type="button" data-action="browse-insert">EDIT</button></div></section>
  <section class="r10-channel-sends"><header>FX SENDS</header>${Array.from({length:8},(_,i)=>`<label class="r10-channel-send"><span>${i+1}</span><input type="range" min="0" max="127" value="0" data-param="channel-${index}-send-${i+1}" aria-label="FX Send ${i+1}"></label>`).join("")}</section>
  <section class="r10-output">
    <div class="r10-mono-row"><span>MONO</span>${knob("L / R","black",50,`pan-${index}`)}</div>
    <div class="r10-mute-row"><button type="button" data-toggle="mute" aria-pressed="false">MUTE</button><button type="button" data-toggle="solo" aria-pressed="false">SOLO</button></div>
    <div class="r10-meter-fader"><div class="r10-meter"><span>12</span><span>8</span><span>4</span><span>0</span><span>-6</span><span>-12</span><span>-20</span><span>-32</span><span>-48</span></div><input aria-label="Nivel ${name}" type="range" min="-60" max="12" value="0" data-param="level-${index}"></div>
    <div class="r10-output-label"><button type="button" data-action="output-select">OUTPUT ▾</button></div>
    <footer><button type="button" data-action="sequencer">SEQ</button><button type="button" data-action="rack">RACK</button><button type="button" data-action="rename-channel">NAME</button><button type="button" data-action="duplicate-channel">COPY</button><button type="button" data-action="delete-channel">×</button></footer>
    <div class="r10-channel-name" data-channel-name>${name}</div>
  </section>
</section>`;

const masterSends = Array.from({length:8},(_,i)=>`
<div class="r10-send-row"><b>${i+1}</b><span class="r10-led-stack"><i></i><i></i><i></i></span><label><input type="range" min="0" max="127" value="${i<2?50:0}" data-param="master-send-${i+1}" aria-label="Master FX Send ${i+1}"></label><div class="r10-send-patch"><span>${i===0?"RV7000 2":i===1?"AMB Blue Room":""}</span><button type="button" data-action="edit-send">EDIT</button></div></div>`).join("");
const masterReturns = Array.from({length:8},(_,i)=>`
<div class="r10-return-row"><b>${i+1}</b><span class="r10-return-name">${i===0?"RV7000 2":i===1?"AMB Blue Room":"FX Return"}</span><input type="range" min="0" max="127" value="100" data-param="fx-return-${i+1}" aria-label="FX Return ${i+1}"><button type="button" data-toggle="return-mute" aria-pressed="false">M</button></div>`).join("");

function renderMixer(){
return `<div class="r10-mixer-reference">
<div class="r10-mixer-columns">
<div class="r10-channel-list">${channel("Hard Bells copy",1)}</div>
<section class="r10-fx-column">
<header class="r10-fx-head">FX SEND <button type="button" data-action="add-send">＋</button></header>
<div class="r10-send-list">${masterSends}</div>
<section class="r10-master-returns"><header>FX RETURNS</header>${masterReturns}</section>
<section class="r10-master-inserts"><header>MASTER INSERTS <i></i></header><button class="r10-wide-button" type="button" data-toggle="master-bypass" aria-pressed="false">BYPASS</button><div class="r10-master-rotary"><span>Rotary 1</span>${knob("Button 1","blue",40,"master-insert-rotary")}<button class="r10-square" type="button" data-action="browse-master-insert">EDIT</button></div></section>

<section class="r10-master-output"><div class="r10-master-meter"><div class="r10-meter tall"><span>12</span><span>8</span><span>4</span><span>0</span><span>-6</span><span>-12</span><span>-20</span><span>-32</span><span>-48</span></div><b>LEVEL<br>PEAK</b></div><div class="r10-master-fader"><input type="range" min="-60" max="12" value="0" aria-label="Master level" data-param="master-level"></div><div class="r10-control-room"><strong>CONTROL<br>ROOM OUT</strong><button type="button">Master</button>${knob("LEVEL","black",50,"control-room-level")}<div class="r10-delay"><span>DELAY<br>COMP</span><button type="button" class="is-on" data-toggle="delay-comp" aria-pressed="true">ON</button><small>0 TOTAL<br>DELAY</small></div></div></section>
<footer class="r10-master-footer"><button type="button" data-action="sequencer">SEQ</button><button type="button" data-action="rack">RACK</button><button type="button" data-action="mute-all">MUTE<br>ALL OFF</button><button type="button" data-action="solo-all">SOLO<br>ALL OFF</button><button type="button" data-toggle="dim" aria-pressed="false">DIM<br>-20dB</button></footer>
</section></div><div class="r10-mixer-status" role="status" aria-live="polite">1 canal · Reason Mixer</div></div>`;
}
export {renderMixer};