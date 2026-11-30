export function renderSequencer() {
  const tracks = ["KONG", "THOR", "AUDIO"];
  return `<div class="panel-heading"><div><span class="eyebrow">ARRANGEMENT</span><h2>Sequencer</h2></div><div class="sequencer-tools"><button class="small-button">＋ Track</button><button class="icon-button" aria-label="Opciones de Sequencer">⋯</button></div></div>
    <div class="timeline"><div class="timeline-spacer"></div>${[1,2,3,4,5,6,7,8].map(n => `<span>${n}</span>`).join("")}</div>
    <div class="track-list">${tracks.map((name, index) => `<div class="track-row"><div class="track-header"><span class="track-color color-${index}"></span><strong>${name}</strong><small>${index === 0 ? "DRUMS" : index === 1 ? "INSTRUMENT" : "AUDIO"}</small><button aria-label="Track options">⋯</button></div><div class="track-lane"><div class="clip clip-${index}">${index === 0 ? "Pattern 1" : index === 1 ? "Init Patch" : "Audio region"}</div></div></div>`).join("")}</div>`;
}