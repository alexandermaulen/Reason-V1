import { reasonSpectrum } from "./spectrum-engine.js";

const DEFAULT_CHANNEL_ID = "channel-1";
const AUDIO_EXTENSION = /\.(wav|mp3|m4a|aac|aiff|aif|ogg|flac|opus)$/i;

function isAudioFile(file) {
  if (!file || typeof file.arrayBuffer !== "function") return false;
  return Boolean(file.type?.startsWith("audio/") || AUDIO_EXTENSION.test(file.name || ""));
}

function stopTracks(stream) {
  for (const track of stream?.getTracks?.() || []) {
    try {
      track.stop();
    } catch {
      // Continue releasing the remaining tracks.
    }
  }
}

export class ReasonAudioInput {
  constructor({
    onStatus = () => {},
    spectrum = reasonSpectrum,
    channelId = DEFAULT_CHANNEL_ID,
    mediaDevices = null
  } = {}) {
    this.onStatus = onStatus;
    this.spectrum = spectrum;
    this.channelId = channelId;
    this.mediaDevices = mediaDevices;
    this.context = null;
    this.buffer = null;
    this.source = null;
    this.sourceNode = null;
    this.stream = null;
    this.kind = null;
    this.fileName = "";
    this.monitorEnabled = false;
  }

  status(message, state = "idle") {
    this.onStatus({ message, state });
  }

  getMediaDevices() {
    return this.mediaDevices || globalThis.navigator?.mediaDevices || null;
  }

  async contextReady() {
    const context = await this.spectrum.ensureContext();
    this.context = context;
    return context;
  }

  async loadFile(file) {
    if (!isAudioFile(file)) {
      throw new Error("Selecciona un archivo de audio válido.");
    }

    const context = await this.contextReady();
    const bytes = await file.arrayBuffer();
    const decoded = await context.decodeAudioData(bytes);

    // Keep the current source alive until the replacement has decoded successfully.
    await this.stop();
    this.buffer = decoded;
    this.fileName = file.name || "Audio importado";
    this.status("ARCHIVO CARGADO · " + this.fileName, "ready");
    return decoded;
  }

  async playFile() {
    if (!this.buffer) {
      this.status("Selecciona primero un archivo de audio.", "warning");
      return false;
    }

    await this.stop();
    const context = await this.contextReady();
    const source = context.createBufferSource();
    source.buffer = this.buffer;
    this.source = source;
    this.sourceNode = source;
    this.kind = "file";

    try {
      await this.spectrum.connectSource(this.channelId, source);
      this.spectrum.setMonitor(this.channelId, true);
      this.monitorEnabled = true;
      source.onended = () => {
        if (this.source !== source) return;
        this.source = null;
        this.sourceNode = null;
        this.kind = null;
        this.monitorEnabled = false;
        this.spectrum.setMonitor(this.channelId, false);
        this.status("REPRODUCCIÓN FINALIZADA · " + this.fileName, "ready");
      };
      source.start();
      this.status("REPRODUCIENDO · " + this.fileName, "playing");
      return true;
    } catch (error) {
      source.onended = null;
      try { source.disconnect(); } catch {}
      this.source = null;
      this.sourceNode = null;
      this.kind = null;
      this.spectrum.setMonitor(this.channelId, false);
      this.monitorEnabled = false;
      throw error;
    }
  }

  async startMicrophone() {
    const mediaDevices = this.getMediaDevices();
    if (!mediaDevices?.getUserMedia) {
      throw new Error("Este navegador no permite capturar el micrófono. Usa Safari/Chrome en HTTPS.");
    }

    // Request permission before stopping the current source. A denied permission
    // must not interrupt an already-running file source.
    const stream = await mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false
      },
      video: false
    });

    let sourceNode = null;
    try {
      const context = await this.contextReady();
      sourceNode = context.createMediaStreamSource(stream);
      await this.stop();

      this.stream = stream;
      this.sourceNode = sourceNode;
      this.kind = "microphone";
      this.monitorEnabled = false;

      await this.spectrum.connectSource(this.channelId, sourceNode);
      this.spectrum.setMonitor(this.channelId, false);
      this.status("MICRÓFONO ACTIVO · MONITOREO DESACTIVADO", "capturing");
      return true;
    } catch (error) {
      try { sourceNode?.disconnect(); } catch {}
      stopTracks(stream);
      if (this.stream === stream) this.stream = null;
      if (this.sourceNode === sourceNode) this.sourceNode = null;
      if (this.kind === "microphone") this.kind = null;
      this.monitorEnabled = false;
      this.spectrum.setMonitor(this.channelId, false);
      throw error;
    }
  }

  setMonitor(enabled) {
    if (this.kind !== "microphone") {
      this.status("El monitoreo directo solo se aplica al micrófono.", "warning");
      return false;
    }

    this.monitorEnabled = Boolean(enabled);
    this.spectrum.setMonitor(this.channelId, this.monitorEnabled);
    this.status(
      this.monitorEnabled
        ? "MONITOREO ACTIVO · USA AURICULARES PARA EVITAR REALIMENTACIÓN"
        : "MICRÓFONO ACTIVO · MONITOREO DESACTIVADO",
      "capturing"
    );
    return true;
  }

  async stop() {
    const source = this.source;
    const sourceNode = this.sourceNode;
    const stream = this.stream;
    const hadActiveSource = Boolean(this.kind || source || sourceNode || stream);

    this.source = null;
    this.sourceNode = null;
    this.stream = null;
    this.kind = null;
    this.monitorEnabled = false;

    if (source) {
      source.onended = null;
      try { source.stop(); } catch {}
      try { source.disconnect(); } catch {}
    } else if (sourceNode) {
      try { sourceNode.disconnect(); } catch {}
    }

    stopTracks(stream);
    this.spectrum.setMonitor(this.channelId, false);

    if (hadActiveSource) this.status("FUENTE DETENIDA", "idle");
    return hadActiveSource;
  }

  async dispose() {
    await this.stop();
    // AudioContext belongs to the shared engine; never close it here.
  }
}
