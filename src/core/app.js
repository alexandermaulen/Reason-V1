import { renderBrowser } from "../ui/browser.js";
import { renderRack } from "../ui/rack.js";
import { renderMixer } from "../ui/mixer.js";
import { renderSequencer } from "../ui/sequencer.js";
import { renderTransport } from "../ui/transport.js";

const mount = (id, renderer) => {
  const target = document.getElementById(id);
  if (!target) throw new Error(`Missing workspace region: #${id}`);
  target.innerHTML = renderer();
};

function boot() {
  mount("browser-panel", renderBrowser);
  mount("rack-panel", renderRack);
  mount("mixer-panel", renderMixer);
  mount("sequencer-panel", renderSequencer);
  mount("transport-panel", renderTransport);
  bindWorkspaceNavigation();
  bindTransportDemo();
  bindMixerControls();
}

function bindWorkspaceNavigation() {
  const workspace = document.getElementById("workspace");
  document.querySelectorAll("[data-view]").forEach((button) => {
    button.addEventListener("click", () => {
      const view = button.dataset.view;
      workspace.dataset.view = view;
      document.querySelectorAll("[data-view]").forEach((item) => {
        const active = item === button;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-pressed", String(active));
      });
    });
  });
}

function bindTransportDemo() {
  const play = document.querySelector("[data-transport='play']");
  const stop = document.querySelector("[data-transport='stop']");
  const record = document.querySelector("[data-transport='record']");
  play?.addEventListener("click", () => {
    play.classList.toggle("is-running");
    play.setAttribute("aria-pressed", String(play.classList.contains("is-running")));
  });
  stop?.addEventListener("click", () => {
    play?.classList.remove("is-running");
    play?.setAttribute("aria-pressed", "false");
    record?.classList.remove("is-recording");
    record?.setAttribute("aria-pressed", "false");
  });
  record?.addEventListener("click", () => {
    record.classList.toggle("is-recording");
    record.setAttribute("aria-pressed", String(record.classList.contains("is-recording")));
  });
}

function bindMixerControls() {
  const mixer = document.getElementById("mixer-panel");
  if (!mixer) return;
  const feedback = () => mixer.querySelector(".mixer-feedback");
  mixer.addEventListener("input", (event) => {
    const control = event.target.closest("[data-param]");
    if (!control) return;
    const output = control.parentElement.querySelector("output");
    if (output) {
      const suffix = control.dataset.param === "level" ? " dB" :
        control.dataset.param.includes("gain") ? " dB" :
        control.dataset.param.includes("freq") ? " Hz" :
        control.dataset.param === "ratio" ? ":1" : "";
      output.value = `${control.value}${suffix}`;
      output.textContent = output.value;
    }
    const channel = control.closest(".reason-channel");
    const name = channel?.querySelector(".reason-channel-head strong")?.textContent ?? "Channel";
    if (feedback()) feedback().textContent = `${name} · ${control.dataset.param}: ${control.value}`;
  });
  mixer.addEventListener("change", (event) => {
    const control = event.target.closest("[data-param]");
    if (!control) return;
    const channel = control.closest(".reason-channel");
    const name = channel?.querySelector(".reason-channel-head strong")?.textContent ?? "Channel";
    if (feedback()) feedback().textContent = `${name} · ${control.dataset.param} actualizado`;
  });
  mixer.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    const channel = button.closest(".reason-channel");
    const toggle = button.dataset.toggle;
    if (toggle) {
      const active = button.getAttribute("aria-pressed") !== "true";
      button.setAttribute("aria-pressed", String(active));
      button.classList.toggle("is-on", active);
      if (toggle === "mute") channel?.classList.toggle("is-muted", active);
      if (toggle === "solo") channel?.classList.toggle("is-solo", active);
      if (toggle === "eq" || toggle === "dynamics" || toggle === "sends") {
        button.textContent = active ? "ON" : "OFF";
        const section = button.closest(".reason-section");
        section?.classList.toggle("is-disabled", !active);
      } else if (toggle === "hpf" || toggle === "lpf" || toggle === "eq-e") {
        button.textContent = active ? `${toggle.toUpperCase()} ON` : toggle.toUpperCase();
      }
      if (feedback()) feedback().textContent = `${channel?.querySelector("strong")?.textContent ?? "Mixer"} · ${toggle} ${active ? "ON" : "OFF"}`;
    }
    const action = button.dataset.action;
    if (action === "mute-all") mixer.querySelectorAll('[data-toggle="mute"]').forEach((item) => { item.setAttribute("aria-pressed","false"); item.closest(".reason-channel")?.classList.remove("is-muted"); });
    if (action === "solo-all") mixer.querySelectorAll('[data-toggle="solo"]').forEach((item) => { item.setAttribute("aria-pressed","false"); item.closest(".reason-channel")?.classList.remove("is-solo"); });
    if (action === "browse-insert") { if (feedback()) feedback().textContent = "Insert FX: el navegador de patches se conectará en la fase de dispositivos."; }
    if (action === "rack" || action === "sequencer") {
      const nav = document.querySelector(`[data-view="${action}"]`);
      nav?.click();
    }
  });
}

try {
  boot();
} catch (error) {
  console.error("Reason V1 failed to initialize:", error);
  document.body.insertAdjacentHTML("beforeend",
    '<p class="fatal-error" role="alert">No se pudo iniciar la interfaz. Recarga la página.</p>');
}
