import { renderBrowser } from "../ui/browser.js";
import { renderRack } from "../ui/rack.js";
import { renderMixer } from "../ui/mixer.js";
import { renderSequencer } from "../ui/sequencer.js";
import { renderTransport } from "../ui/transport.js";
import { bindWorkspaceNavigation } from "./workspace.js";

const mount = (id, renderer) => {
  const target = document.getElementById(id);
  if (!target) throw new Error(`Missing workspace region: #${id}`);
  target.innerHTML = renderer();
};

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
    const channel = control.closest(".r10-channel-strip, .reason-channel");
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
    const channel = button.closest(".r10-channel-strip, .reason-channel");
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
    if (action === "add-channel") {
      const list = mixer.querySelector(".r10-channel-list");
      if (list) {
        const next = list.querySelectorAll(".r10-channel-strip").length + 1;
        const template = list.querySelector(".r10-channel-strip");
        if (template) {
          const clone = template.cloneNode(true);
          clone.setAttribute("aria-label", `Canal ${next}`);
          const title = clone.querySelector(".r10-channel-name");
          if (title) title.textContent = `Channel ${next}`;
          clone.querySelectorAll("[data-param]").forEach((control) => {
            const key = control.dataset.param;
            control.dataset.param = key.startsWith("level-") ? `level-${next}` : key;
            if (control.type === "range") control.value = control.dataset.param.startsWith("level-") ? "0" : control.value;
          });
          clone.querySelectorAll("[data-toggle]").forEach((control) => {
            control.setAttribute("aria-pressed", "false");
            control.classList.remove("is-on");
          });
          list.appendChild(clone);
          const status = mixer.querySelector(".r10-mixer-status");
          if (status) status.textContent = `${next} canales · Reason 10 Mixer`;
        }
      }
    }
    if (action === "mute-all") mixer.querySelectorAll('[data-toggle="mute"]').forEach((item) => { item.setAttribute("aria-pressed","false"); item.closest(".reason-channel")?.classList.remove("is-muted"); });
    if (action === "solo-all") mixer.querySelectorAll('[data-toggle="solo"]').forEach((item) => { item.setAttribute("aria-pressed","false"); item.closest(".reason-channel")?.classList.remove("is-solo"); });
    if (action === "browse-insert" && feedback()) feedback().textContent = "Insert FX: el navegador de patches se conectará en la fase de dispositivos.";
    if (action === "rack" || action === "sequencer") {
      document.querySelector(`[data-view="${action}"]`)?.click();
    }
  });
}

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

try {
  boot();
} catch (error) {
  console.error("Reason V1 failed to initialize:", error);
  document.body.insertAdjacentHTML("beforeend",
    '<p class="fatal-error" role="alert">No se pudo iniciar la interfaz. Recarga la página.</p>');
}
