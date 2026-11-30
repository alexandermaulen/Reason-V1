export function renderRack() {
  return `<div class="panel-heading rack-heading"><div><span class="eyebrow">DEVICE CHAIN</span><h2>Rack</h2></div><div class="rack-tools"><button class="small-button">+ Create</button><button class="icon-button" aria-label="Opciones de Rack">⋯</button></div></div>
    <div class="rack-scroll">
      <div class="rack-unit rack-master"><div class="rack-unit-top"><span>REASON V1</span><span>MASTER SECTION</span></div><div class="rack-master-body"><div class="meter-pair"><i></i><i></i></div><div class="master-label">MASTER OUT</div><div class="master-knob"></div><div class="master-value">0.0 dB</div></div><div class="rack-unit-bottom">STEREO OUTPUT</div></div>
      <div class="rack-cable"><span>••••••••••••••••••••••••••••••••••</span></div>
      <div class="rack-unit device-placeholder"><div class="device-title"><span class="device-led"></span> INSTRUMENT SLOT <small>01</small></div><div class="device-empty"><span class="plus-ring">+</span><strong>Drop a device here</strong><small>Instruments · Players · Utilities</small></div><div class="device-bottom">DEVICE CONNECTIONS <span>◉ ◉ ◉ ◉</span></div></div>
      <div class="rack-unit device-placeholder"><div class="device-title"><span class="device-led"></span> EFFECTS SLOT <small>01</small></div><div class="device-empty"><span class="plus-ring">+</span><strong>Drop an effect here</strong><small>Insert processing into the signal chain</small></div><div class="device-bottom">AUDIO IN <span>◉ ◉</span></div></div>
    </div>`;
}