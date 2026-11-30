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
  const channelNumber = el => Number(el?.dataset.channelId?.split("-").pop()) || 0;
  const nextChannelId = () => Math.max(0,...channels().map(channelNumber)) + 1;
  const status = message => {
    const node = mixer.querySelector(".r10-mixer-status");
    if (node) node.textContent = message;
  };
  const refreshChannelNames = () => {
    const list = channelList();
    if (list) list.classList.toggle("has-multiple",channels().length > 1);
    status(channels().length + " canales · Reason 10.3 Mixer");
  };
  const selectChannel = channel => {
    channels().forEach(item => item.classList.toggle("is-selected",item === channel));
    if (channel) status((channel.querySelector("[data-channel-name]")?.textContent || "Canal") + " · Edit Focus");
  };
  const createChannel = source => {
    const list = channelList();
    const template = source || list?.querySelector(".r10-channel-strip");
    if (!list || !template) return;
    const id = nextChannelId();
    const clone = template.cloneNode(true);
    clone.dataset.channelId = "channel-" + id;
    clone.setAttribute("aria-label","Channel " + id);
    const name = clone.querySelector("[data-channel-name]");
    if (name) name.textContent = "Audio " + id;
    clone.querySelectorAll("[data-param],[data-toggle]").forEach(control => {
      ["data-param","data-toggle"].forEach(attr => {
        const value = control.getAttribute(attr);
        if (value) control.setAttribute(attr,value.replace(/channel-\d+-/g,"channel-" + id + "-"));
      });
      if (!source && control.matches('input[type="range"]')) {
        control.value = control.defaultValue;
        const dial = control.nextElementSibling;
        if (dial?.classList.contains("r10-knob")) dial.style.setProperty("--knob-value",control.value);
      }
      if (!source && control.matches('input[type="checkbox"]')) control.checked = control.defaultChecked;
      if (!source && control.matches("button[data-toggle]")) {
        const defaultPressed = control.dataset.defaultPressed === "true";
        control.setAttribute("aria-pressed",String(defaultPressed));
        control.classList.toggle("is-on",defaultPressed);
      }
    });
    clone.querySelectorAll("details").forEach(detail => detail.open = source ? detail.open : detail.defaultOpen);
    clone.classList.remove("is-muted","is-solo","is-selected","is-solo-muted");
    list.appendChild(clone);
    refreshChannelNames();
    selectChannel(clone);
  };
  mixer.addEventListener("input", event => {
    const control = event.target.closest("[data-param]");
    if (!control) return;
    const dial = control.matches(".r10-knob-input") ? control.nextElementSibling : null;
    if (dial) dial.style.setProperty("--knob-value",control.value);
    const channel = control.closest(".r10-channel-strip");
    const label = channel?.querySelector("[data-channel-name]")?.textContent || "Master";
    status(label + " · " + control.dataset.param + ": " + control.value);
  });
  mixer.addEventListener("change", event => {
    const control = event.target.closest("[data-param]");
    if (!control) return;
    const channel = control.closest(".r10-channel-strip");
    status((channel?.querySelector("[data-channel-name]")?.textContent || "Master") + " · parámetro actualizado");
  });
  mixer.addEventListener("click", event => {
    const button = event.target.closest("button");
    const channel = event.target.closest(".r10-channel-strip");
    if (!button) {
      if (channel && !event.target.closest("input,select,summary,label")) selectChannel(channel);
      return;
    }
    if (channel && !button.dataset.action) selectChannel(channel);
    const toggle = button.dataset.toggle;
    if (toggle) {
      const active = button.getAttribute("aria-pressed") !== "true";
      button.setAttribute("aria-pressed",String(active));
      button.classList.toggle("is-on",active);
      if (toggle.endsWith("-mute") || toggle === "mute") channel?.classList.toggle("is-muted",active);
      if (toggle.endsWith("-solo") || toggle === "solo") {
        if (channel) {
          channel.classList.toggle("is-solo",active);
          const anySolo = channels().some(item => item.classList.contains("is-solo"));
          channels().forEach(item => item.classList.toggle("is-solo-muted",anySolo && !item.classList.contains("is-solo")));
          channels().filter(item => item.classList.contains("is-solo")).forEach(item => {
            const mute = item.querySelector('[data-toggle$="-mute"],[data-toggle="mute"]');
            if (mute?.getAttribute("aria-pressed") === "true") {
              mute.setAttribute("aria-pressed","false");
              item.classList.remove("is-muted");
            }
          });
        }
      }
      if (toggle.includes("lpf-on") || toggle.includes("hpf-on")) button.textContent = active ? "ON" : "OFF";
      if (toggle.endsWith("-mode")) button.textContent = active ? "BELL" : "SHELF";
      if (toggle.includes("bypass")) button.textContent = active ? "BYPASSED" : "BYPASS";
      if (toggle === "dim") mixer.classList.toggle("is-dimmed",active);
      if (toggle.startsWith("fx-return-mute-")) button.closest(".r10-return-row")?.classList.toggle("is-muted",active);
      if (toggle === "delay-comp") button.textContent = active ? "ON" : "OFF";
    }
    const action = button.dataset.action;
    if (action === "toggle-master-sends") {
      const panel = button.closest(".r10-master-sends");
      const expanded = panel?.classList.toggle("is-expanded");
      panel?.classList.toggle("is-collapsed", !expanded);
      button.setAttribute("aria-expanded",String(Boolean(expanded)));
      const disclosure = button.querySelector(".r10-master-disclosure");
      if (disclosure) disclosure.textContent = expanded ? "−" : "＋";
      status(expanded ? "FX Sends Master · desplegado" : "FX Sends Master · compacto");
    }
    if (action === "add-channel") createChannel();
    if (action === "duplicate-channel" && channel) createChannel(channel);
    if (action === "delete-channel" && channel) {
      if (channels().length > 1 && window.confirm("¿Eliminar este canal?")) {
        channel.remove();refreshChannelNames();
      } else if (channels().length === 1) status("Reason requiere al menos un canal.");
    }
    if (action === "rename-channel" && channel) {
      const label = channel.querySelector("[data-channel-name]");
      const next = window.prompt("Nombre del canal",label?.textContent || "");
      if (next?.trim() && label) label.textContent = next.trim().slice(0,40);
    }
    if (action === "mute-all") {
      mixer.querySelectorAll('.r10-channel-strip [data-toggle$="-mute"],.r10-channel-strip [data-toggle="mute"]').forEach(item => {
        item.setAttribute("aria-pressed","false");item.closest(".r10-channel-strip")?.classList.remove("is-muted");
      });
    }
    if (action === "solo-all") {
      mixer.querySelectorAll('.r10-channel-strip [data-toggle$="-solo"],.r10-channel-strip [data-toggle="solo"]').forEach(item => {
        item.setAttribute("aria-pressed","false");item.closest(".r10-channel-strip")?.classList.remove("is-solo","is-solo-muted");
      });
    }
    if (["edit-send","edit-return","browse-insert","browse-master-insert","output-select","spectrum-eq","assign-insert-button","assign-master-button"].includes(action)) {
      status("Control visual activo · routing y dispositivos FX requieren la siguiente fase de audio.");
    }
    if (action === "reset-master-meter") {
      mixer.querySelectorAll("[data-meter]").forEach(meter => meter.textContent = "0");
      status("Master Meter reiniciado.");
    }
    if (action === "cycle-meter-mode") {
      const modes = ["VU","Peak","PPM"];
      const current = button.dataset.mode || "Peak";
      const next = modes[(modes.indexOf(current) + 1) % modes.length];
      button.dataset.mode = next;
      button.textContent = next.toUpperCase();
      status("Master Meter · " + next);
    }
    if (action === "rack" || action === "sequencer") document.querySelector('[data-view="' + action + '"]')?.click();
  });
  mixer.addEventListener("keydown", event => {
    const header = event.target.closest('[data-action="toggle-master-sends"]');
    if (header && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();header.click();
    }
  });
  mixer.addEventListener("dblclick", event => {
    const summary = event.target.closest(".r10-section > summary,.r10-master-empty-input > .r10-section-heading");
    if (!summary) return;
    event.preventDefault();
    const source = summary.parentElement;
    const sectionName = source.dataset.section;
    const nextOpen = source.matches("details") ? !source.open : source.classList.contains("is-content-hidden");
    mixer.querySelectorAll('details[data-section="' + sectionName + '"]').forEach(item => item.open = nextOpen);
    const masterMap = {eq:"fxSends",fxSends:"fxReturns",inserts:"masterInserts",fader:"masterFader"};
    const masterId = masterMap[sectionName];
    if (sectionName === "input") {
      const blankInput = mixer.querySelector(".r10-master-empty-input");
      if (blankInput) blankInput.classList.toggle("is-content-hidden", !nextOpen);
    }
    if (masterId) {
      const masterSection = mixer.querySelector('[data-master-section="' + masterId + '"]');
      masterSection?.classList.toggle("is-content-hidden",!nextOpen);
    }
  });
  mixer.addEventListener("dblclick", event => {
    const name = event.target.closest("[data-channel-name]");
    if (!name) return;
    const channel = name.closest(".r10-channel-strip");
    const next = window.prompt("Nombre del canal",name.textContent);
    if (next?.trim()) {
      name.textContent = next.trim().slice(0,40);
      channel?.setAttribute("aria-label","Canal " + name.textContent);
    }
  });
  refreshChannelNames();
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
