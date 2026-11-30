export function renderTransport() {
  return `<div class="transport-left">
      <button class="transport-button" data-transport="stop" aria-label="Stop">■</button>
      <button class="transport-button play-button" data-transport="play" aria-label="Play archivo" aria-pressed="false">▶</button>
      <button class="transport-button record-button" data-transport="record" aria-label="Record" aria-pressed="false">●</button>
      <button class="transport-button" data-audio-action="choose-file" aria-label="Cargar archivo de audio">FILE +</button>
      <button class="transport-button" data-audio-action="microphone" aria-label="Activar micrófono">MIC</button>
      <button class="transport-button" data-audio-action="monitor" aria-label="Monitoreo de micrófono" aria-pressed="false">MON</button>
      <input data-audio-file type="file" accept="audio/*" hidden>
    </div>
    <div class="transport-display"><div><small>TEMPO</small><strong>120.00</strong><em>BPM</em></div><div><small>TIME SIGNATURE</small><strong>4/4</strong></div><div><small>POSITION</small><strong>1.1.1.0</strong></div></div>
    <div class="transport-right"><span class="transport-status" data-audio-status role="status" aria-live="polite"><i></i> AUDIO ENGINE IDLE</span><button class="icon-button" aria-label="Transport settings">⚙</button></div>`;
}