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

try {
  boot();
} catch (error) {
  console.error("Reason V1 failed to initialize:", error);
  document.body.insertAdjacentHTML("beforeend",
    '<p class="fatal-error" role="alert">No se pudo iniciar la interfaz. Recarga la página.</p>');
}