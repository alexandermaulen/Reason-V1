import { reasonSpectrum } from "./spectrum-engine.js";

const CHANNEL_ID = "channel-1";

export class ReasonAudioInput {
  constructor({ onStatus = () => {} } = {}) {
    this.onStatus = onStatus;
    this.context = null;
    this.buffer = null;
    this.source = null;
    this.stream = null;
    this.sourceNode = null;
    this.kind = null;
    this.fileName = "";
    this.monitorEnabled = false;
  }

  status(message, state = "idle") {
    this.onStatus({ message, state });
  }

  async contextReady() {
    const context = await reasonSpectrum.ensureContext();
    this.context = context;
    return context;
  }

  async loadFile(file) {
    if (!file || !file.type.startsWith("audio/")) {
      throw new Error("Selecciona un archivo de audio válido.");
    }
    const context = await this.contextReady();
    const bytes = await file.arrayBuffer();
    this.buffer = await context.decodeAudioData(bytes);
    this.fileName = file.name;
    this.kind = "file";
    this.status("ARCHIVO CARGADO · " + file.name, "ready");
    return this.buffer;
  }

  async playFile() {
    if (!this.buffer) {
      this.status("Selecciona primero un archivo de audio.", "warning");
      return;
    }
    await this.stop();
    const context = await this.contextReady();
    const source = context.createBufferSource();
    source.buffer = this.buffer;
    source.connect; // Keep source creation explicit before routing through the channel graph.
    this.source = source;
    this.sourceNode = source;
    this.kind = "file";
    this.monitorEnabled = true;
    await reasonSpectrum.connectSource(CHANNEL_ID, source);
    reasonSpectrum.setMonitor(CHANNEL_ID, true);
    source.onended = () => {
      if (this.source !== source) return;
      this.source = null;
      this.sourceNode = null;
      this.status("REPRODUCCIÓN FINALIZADA · " + this.fileName, "ready");
    };
    source.start();
    this.status("REPRODUCIENDO · " + this.fileName, "playing");
  }

  async startMicrophone() {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error("Este navegador no permite capturar el micrófono. Usa Safari/Chrome en HTTPS.");
    }
    await this.stop();
    const context = await this.contextReady();
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false
      },
      video: false
    });
    const source = context.createMediaStreamSource(this.stream);
    this.sourceNode = source;
    this.kind = "microphone";
    this.monitorEnabled = false;
    await reasonSpectrum.connectSource(CHANNEL_ID, source);
    reasonSpectrum.setMonitor(CHANNEL_ID, false);
    this.status("MICRÓFONO ACTIVO · MONITOREO DESACTIVADO", "capturing");
  }

  setMonitor(enabled) {
    if (this.kind !== "microphone") {
      this.status("El monitoreo directo solo se aplica al micrófono.", "warning");
      return;
    }
    this.monitorEnabled = Boolean(enabled);
    reasonSpectrum.setMonitor(CHANNEL_ID, this.monitorEnabled);
    this.status(
      this.monitorEnabled
        ? "MONITOREO ACTIVO · USA AURICULARES PARA EVITAR REALIMENTACIÓN"
        : "MICRÓFONO ACTIVO · MONITOREO DESACTIVADO",
      "capturing"
    );
  }

  async stop() {
    const source = this.source;
    const sourceNode = this.sourceNode;
    this.source = null;
    this.sourceNode = null;

    if (source) {
      source.onended = null;
      try { source.stop(); } catch {}
      try { source.disconnect(); } catch {}
    } else if (sourceNode) {
      try { sourceNode.disconnect(); } catch {}
    }

    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
    }

    if (this.kind) {
      reasonSpectrum.setMonitor(CHANNEL_ID, false);
      this.monitorEnabled = false;
      this.status("FUENTE DETENIDA", "idle");
    }
    this.kind = null;
  }

  async dispose() {
    await this.stop();
  }
}
