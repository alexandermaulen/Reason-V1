const knob = (label, color = "orange", value = 50) => `
  <label class="r10-knob-control" title="${label}">
    <span class="r10-knob ${color}" style="--knob-value:${value}"></span>
    <small>${label}</small>
  </label>`;

const eqBand = (name, color, freq) => `
  <div class="r10-eq-band">
    <div class="r10-band-name">${name}</div>
    <div class="r10-band-controls">
      ${knob("dB", color, 48)}
      ${knob("kHz", color, freq)}
      ${knob("Q", color, 35)}
      <button class="r10-square" type="button" aria-label="Activar ${name}">E</button>
    </div>
  </div>`;

const eqStrip = (name, index) => `
  <section class="r10-channel-strip" aria-label="Canal ${name}">
    <header class="r10-eq-head"><strong>EQ</strong><span class="r10-eq-curve">〰</span></header>
    <div class="r10-eq-controls">
      <div class="r10-filter-row">
        <span>LPF</span><button type="button" class="r10-mini-button">ON</button>${knob("kHz","orange",70)}
      </div>
      <div class="r10-filter-row">
        ${knob("Hz","orange",30)}<span>HPF</span><button type="button" class="r10-mini-button">ON</button>
      </div>
      <div class="r10-filter-row r10-check-row"><span>FILTERS TO</span><label><input type="checkbox" checked> DYN S/C</label></div>
      ${eqBand("HF","red",65)}
      ${eqBand("HMF","green",55)}
      ${eqBand("LMF","blue",42)}
      ${eqBand("LF","charcoal",28)}
      <div class="r10-eq-bottom"><button class="r10-mini-button" type="button">BELL</button></div>
    </div>
    <section class="r10-inserts">
      <header>INSERTS</header>
      <button type="button" class="r10-wide-button" data-toggle="insert-bypass" aria-pressed="false">BYPASS</button>
      <div class="r10-rotary-row"><span>Rotary 1</span>${knob("Button 1","blue",38)}<button class="r10-square" type="button">Button 1</button></div>
    </section>
    <section class="r10-output">
      <div class="r10-mono-row"><span>MONO</span>${knob("L / R","black",50)}</div>
      <div class="r10-mute-row"><button type="button" data-toggle="mute" aria-pressed="false">MUTE</button><button type="button" data-toggle="solo" aria-pressed="false">SOLO</button></div>
      <div class="r10-meter-fader">
        <div class="r10-meter"><span>12</span><span>8</span><span>4</span><span>0</span><span>-6</span><span>-12</span><span>-20</span><span>-32</span><span>-48</span></div>
        <input aria-label="Nivel ${name}" type="range" min="-60" max="12" value="0" data-param="level-${index}">
      </div>
      <div class="r10-output-label">OUTPUT ▾</div>
      <footer><button type="button">SEQ</button><button type="button">RACK</button></footer>
      <div class="r10-channel-name">${name}</div>
    </section>
  </section>`;

const sends = Array.from({length:8},(_,i)=>`
  <div class="r10-send-row">
    <b>${i+1}</b><span class="r10-led-stack"><i></i><i></i><i></i></span>
    <label><input type="range" min="0" max="127" value="${i===0?50:0}" data-param="send-${i+1}"></label>
    <div class="r10-send-patch"><span>${i===0?"RV7000 2":i===1?"AMB Blue Room":""}</span><button type="button" data-action="edit-send">EDIT</button></div>
  </div>`).join("");

function renderMixer() {
  return `
  <div class="r10-mixer-reference">
    <div class="r10-mixer-toolbar">
      <strong>MAIN MIXER</strong>
      <button type="button" class="r10-add-channel" data-action="add-channel">＋ ADD CHANNEL</button>
    </div>
    <div class="r10-mixer-columns" style="--channel-count:1">
      <div class="r10-channel-list">${eqStrip("Hard Bells copy",1)}</div>
      <section class="r10-fx-column">
        <header class="r10-fx-head">FX SEND</header>
        <div class="r10-send-list">${sends}</div>
        <section class="r10-master-inserts">
          <header>MASTER INSERTS <i></i></header>
          <button class="r10-wide-button" type="button" data-toggle="master-bypass" aria-pressed="false">BYPASS</button>
          <div class="r10-master-rotary"><span>Rotary 1</span>${knob("Button 1","blue",40)}<button class="r10-square" type="button">Button 1</button></div>
        </section>
        <section class="r10-master-output">
          <div class="r10-master-meter"><div class="r10-meter tall"><span>12</span><span>8</span><span>4</span><span>0</span><span>-6</span><span>-12</span><span>-20</span><span>-32</span><span>-48</span></div><b>LEVEL<br>PEAK</b></div>
          <div class="r10-master-fader"><input type="range" min="-60" max="12" value="0" aria-label="Master level" data-param="master-level"></div>
          <div class="r10-control-room"><strong>CONTROL<br>ROOM OUT</strong><button type="button">Master</button>${knob("LEVEL","black",50)}<div class="r10-delay"><span>DELAY<br>COMP</span><button type="button" class="is-on">ON</button><small>0 TOTAL<br>DELAY</small></div></div>
        </section>
        <footer class="r10-master-footer"><button type="button">SEQ</button><button type="button">RACK</button><button type="button">MUTE<br>ALL OFF</button><button type="button">SOLO<br>ALL OFF</button><button type="button">DIM<br>-20dB</button></footer>
      </section>
    </div>
    <div class="r10-mixer-status" role="status" aria-live="polite">1 canal · Reason 10 Mixer</div>
  </div>`;
}

export { renderMixer };
