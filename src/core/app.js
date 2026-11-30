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
  const channelList = () => mixer.querySelector(".r10-channel-list");
  const channels = () => [...mixer.querySelectorAll(".r10-channel-strip")];
  const nextChannelId = () => Math.max(0,...channels().map(el => Number(el.dataset.channelId?.split("-").pop()) || 0)) + 1;
  const refreshChannelNames = () => {
    const status = mixer.querySelector(".r10-mixer-status");
    if (status) status.textContent = `${channels().length} canales · Reason Mixer`;
  };
  const createChannel = (source = null) => {
    const list = channelList();
    const template = source || list?.querySelector(".r10-channel-strip");
    if (!list || !template) return;
    const id = nextChannelId();
    const clone = template.cloneNode(true);
    clone.dataset.channelId = `channel-${id}`;
    clone.setAttribute("aria-label", `Canal Channel ${id}`);
    clone.querySelector("[data-channel-name]").textContent = `Channel ${id}`;
    clone.querySelectorAll("[data-param]").forEach(control => {
      control.dataset.param = control.dataset.param.replace(/-\d+$/, `-${id}`).replace(/channel-\d+-send-/,`channel-${id}-send-`);
      if (control.type === "range") control.value = control.dataset.param.startsWith("level-") ? "0" : "0";
      if (control.type === "checkbox") control.checked = false;
    });
    clone.querySelectorAll("[data-toggle]").forEach(button => {
      button.setAttribute("aria-pressed","false");
      button.classList.remove("is-on");
    });
    clone.querySelectorAll("details").forEach(detail => detail.open = false);
    clone.classList.remove("is-muted","is-solo");
    list.appendChild(clone);
    refreshChannelNames();
    clone.scrollIntoView({behavior:"smooth",block:"nearest",inline:"end"});
    return clone;
  };
  mixer.addEventListener("input", event => {
    const control = event.target.closest("[data-param]");
    if (!control) return;
    const knob = control.matches(".r10-knob-input") ? control.nextElementSibling : null;
    if (knob) knob.style.setProperty("--knob-value", control.value);
    const channel = control.closest(".r10-channel-strip");
    const name = channel?.querySelector("[data-channel-name]")?.textContent || "Master";
    const status = mixer.querySelector(".r10-mixer-status");
    if (status) status.textContent = `${name} · ${control.dataset.param}: ${control.value}`;
  });
  mixer.addEventListener("change", event => {
    const control = event.target.closest("[data-param]");
    if (!control) return;
    const channel = control.closest(".r10-channel-strip");
    const status = mixer.querySelector(".r10-mixer-status");
    if (status) status.textContent = `${channel?.querySelector("[data-channel-name]")?.textContent || "Master"} · parámetro actualizado`;
  });
  mixer.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    const channel = button.closest(".r10-channel-strip");
    const toggle = button.dataset.toggle;
    if (toggle) {
      const active = button.getAttribute("aria-pressed") !== "true";
      button.setAttribute("aria-pressed",String(active));
      button.classList.toggle("is-on",active);
      if (toggle === "mute") channel?.classList.toggle("is-muted",active);
      if (toggle === "solo") channel?.classList.toggle("is-solo",active);
      if (toggle === "lpf" || toggle === "hpf") button.textContent = active ? "ON" : "OFF";
      if (toggle === "insert-bypass" || toggle === "master-bypass") button.textContent = active ? "BYPASSED" : "BYPASS";
      if (toggle === "return-mute") button.closest(".r10-return-row")?.classList.toggle("is-muted",active);
      if (toggle === "dim") button.classList.toggle("is-dimmed",active);
    }
    const action = button.dataset.action;
    if (action === "add-channel") createChannel();
    if (action === "duplicate-channel" && channel) createChannel(channel);
    if (action === "delete-channel" && channel) {
      if (channels().length > 1 && window.confirm("¿Eliminar este canal?")) {
        channel.remove();
        refreshChannelNames();
      } else if (channels().length === 1) {
        const status = mixer.querySelector(".r10-mixer-status");
        if (status) status.textContent = "Reason requiere al menos un canal.";
      }
    }
    if (action === "rename-channel" && channel) {
      const label = channel.querySelector("[data-channel-name]");
      const next = window.prompt("Nombre del canal",label.textContent);
      if (next?.trim()) {
        label.textContent = next.trim().slice(0,40);
        channel.setAttribute("aria-label",`Canal ${next.trim()}`);
      }
    }
    if (action === "mute-all") mixer.querySelectorAll('.r10-channel-strip [data-toggle="mute"]').forEach(item => {
      item.setAttribute("aria-pressed","false"); item.classList.remove("is-on"); item.closest(".r10-channel-strip")?.classList.remove("is-muted");
    });
    if (action === "solo-all") mixer.querySelectorAll('.r10-channel-strip [data-toggle="solo"]').forEach(item => {
      item.setAttribute("aria-pressed","false"); item.classList.remove("is-on"); item.closest(".r10-channel-strip")?.classList.remove("is-solo");
    });
    if (action === "browse-insert" || action === "browse-master-insert" || action === "edit-send" || action === "add-send") {
      const status = mixer.querySelector(".r10-mixer-status");
      if (status) status.textContent = "El navegador de dispositivos FX se conecta en la siguiente fase.";
    }
    if (action === "rack" || action === "sequencer") document.querySelector(`[data-view="${action}"]`)?.click();
  });
}
async function boot() {
  mount("browser-panel", renderBrowser);
  mount("rack-panel", renderRack);
  try {
    const response = await fetch("./src/config/reason10-mixer.json", { cache: "no-cache" });
    if (!response.ok) throw new Error("Mixer config HTTP " + response.status);
    const mixerConfig = await response.json();
    if (mixerConfig.id !== "reason10-main-mixer" || !mixerConfig.channel || !mixerConfig.master) {
      throw new Error("Invalid Reason 10 Mixer configuration");
    }
    mount("mixer-panel", () => renderMixer(mixerConfig));
  } catch (error) {
    console.error("Reason 10 Mixer JSON could not be loaded; using fallback:", error);
    mount("mixer-panel", renderMixer);
    const status = document.querySelector("#mixer-panel .r10-mixer-status");
    if (status) status.textContent = "Mixer config fallback · JSON no disponible";
  }
  mount("sequencer-panel", renderSequencer);
  mount("transport-panel", renderTransport);
  bindWorkspaceNavigation();
  bindTransportDemo();
  bindMixerControls();
}

boot().catch(error => {
  console.error("Reason V1 failed to initialize:", error);
  document.body.insertAdjacentHTML("beforeend",
    '<p class="fatal-error" role="alert">No se pudo iniciar la interfaz. Recarga la página.</p>');
});
