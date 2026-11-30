import test from "node:test";
import assert from "node:assert/strict";
import { ReasonAudioInput } from "../src/audio/audio-input.js";

class FakeSource {
  constructor() {
    this.buffer = null;
    this.onended = null;
    this.started = false;
    this.stopped = false;
    this.disconnected = false;
  }
  start() { this.started = true; }
  stop() { this.stopped = true; }
  disconnect() { this.disconnected = true; }
  finish() { this.onended?.(); }
}

class FakeContext {
  constructor() {
    this.sources = [];
    this.decodedBytes = null;
    this.decodeError = null;
  }
  async decodeAudioData(bytes) {
    if (this.decodeError) throw this.decodeError;
    this.decodedBytes = bytes;
    return { duration: 1, bytes };
  }
  createBufferSource() {
    const source = new FakeSource();
    this.sources.push(source);
    return source;
  }
  createMediaStreamSource(stream) {
    return {
      stream,
      disconnected: false,
      disconnect() { this.disconnected = true; }
    };
  }
}

function makeHarness({ mediaDevices = null } = {}) {
  const context = new FakeContext();
  const monitorCalls = [];
  const connections = [];
  const spectrum = {
    async ensureContext() { return context; },
    async connectSource(channelId, source) {
      connections.push({ channelId, source });
    },
    setMonitor(channelId, enabled) {
      monitorCalls.push({ channelId, enabled });
    }
  };
  const statuses = [];
  const input = new ReasonAudioInput({
    spectrum,
    mediaDevices,
    onStatus: status => statuses.push(status)
  });
  return { input, context, monitorCalls, connections, statuses };
}

function audioFile({ name = "loop.wav", type = "audio/wav", bytes = new Uint8Array([1, 2, 3]) } = {}) {
  return { name, type, async arrayBuffer() { return bytes.buffer; } };
}

test("rejects files that are not audio", async () => {
  const { input } = makeHarness();
  await assert.rejects(
    input.loadFile({ name: "notes.txt", type: "text/plain", async arrayBuffer() {} }),
    /archivo de audio válido/
  );
});

test("decodes an audio file and reports ready state", async () => {
  const { input, context, statuses } = makeHarness();
  const file = audioFile();
  const decoded = await input.loadFile(file);
  assert.equal(decoded.duration, 1);
  assert.ok(context.decodedBytes instanceof ArrayBuffer);
  assert.equal(input.fileName, "loop.wav");
  assert.equal(statuses.at(-1).state, "ready");
});

test("a decode failure preserves the currently running source", async () => {
  const { input, context } = makeHarness();
  await input.loadFile(audioFile());
  await input.playFile();
  const activeSource = input.source;
  context.decodeError = new Error("decode failed");
  await assert.rejects(input.loadFile(audioFile({ name: "broken.wav" })), /decode failed/);
  assert.equal(input.source, activeSource);
  assert.equal(activeSource.stopped, false);
});

test("plays a decoded file and STOP releases its source", async () => {
  const { input, context, monitorCalls, connections } = makeHarness();
  await input.loadFile(audioFile());
  assert.equal(await input.playFile(), true);
  const source = context.sources[0];
  assert.equal(source.started, true);
  assert.equal(connections[0].source, source);
  assert.deepEqual(monitorCalls.at(-1), { channelId: "channel-1", enabled: true });
  assert.equal(await input.stop(), true);
  assert.equal(source.stopped, true);
  assert.equal(source.disconnected, true);
  assert.equal(input.source, null);
  assert.equal(input.buffer.duration, 1);
});

test("natural file completion clears the active source but preserves the decoded buffer", async () => {
  const { input, context, statuses } = makeHarness();
  await input.loadFile(audioFile());
  await input.playFile();
  context.sources[0].finish();
  assert.equal(input.source, null);
  assert.equal(input.kind, null);
  assert.equal(input.buffer.duration, 1);
  assert.equal(statuses.at(-1).state, "ready");
});

test("microphone monitoring starts OFF and STOP releases every track", async () => {
  const tracks = [
    { stopped: false, stop() { this.stopped = true; } },
    { stopped: false, stop() { this.stopped = true; } }
  ];
  const stream = { getTracks: () => tracks };
  const mediaDevices = { async getUserMedia() { return stream; } };
  const { input, monitorCalls, connections } = makeHarness({ mediaDevices });

  assert.equal(await input.startMicrophone(), true);
  assert.equal(input.kind, "microphone");
  assert.equal(input.monitorEnabled, false);
  assert.deepEqual(monitorCalls.at(-1), { channelId: "channel-1", enabled: false });
  assert.equal(connections[0].source.stream, stream);

  assert.equal(input.setMonitor(true), true);
  assert.equal(input.monitorEnabled, true);
  assert.equal(await input.stop(), true);
  assert.ok(tracks.every(track => track.stopped));
  assert.equal(input.stream, null);
  assert.equal(input.sourceNode, null);
  assert.equal(input.kind, null);
});

test("denied microphone permission does not stop an active file", async () => {
  const mediaDevices = {
    async getUserMedia() { throw new Error("permission denied"); }
  };
  const { input } = makeHarness({ mediaDevices });
  await input.loadFile(audioFile());
  await input.playFile();
  const activeSource = input.source;

  await assert.rejects(input.startMicrophone(), /permission denied/);
  assert.equal(input.source, activeSource);
  assert.equal(activeSource.stopped, false);
});

test("missing microphone API returns a clear error", async () => {
  const { input } = makeHarness();
  await assert.rejects(input.startMicrophone(), /no permite capturar el micrófono/);
});

test("dispose stops the source without closing the shared AudioContext", async () => {
  const { input, context } = makeHarness();
  await input.loadFile(audioFile());
  await input.playFile();
  await input.dispose();
  assert.equal(context.closed, undefined);
  assert.equal(input.source, null);
});
