const WORKSPACE_MODES = new Set(["classic", "rack", "sequencer", "mixer", "adaptive"]);

export function bindWorkspaceNavigation() {
  const workspace = document.getElementById("workspace");
  const navigation = document.querySelector(".workspace-nav");
  if (!workspace || !navigation) {
    throw new Error("Workspace navigation is unavailable");
  }

  const buttons = [...navigation.querySelectorAll("[data-view]")];
  const activate = (mode) => {
    if (!WORKSPACE_MODES.has(mode)) return;
    workspace.dataset.view = mode;
    buttons.forEach((button) => {
      const active = button.dataset.view === mode;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    document.documentElement.dataset.workspaceMode = mode;
  };

  navigation.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-view]");
    if (!button || !navigation.contains(button)) return;
    activate(button.dataset.view);
  });

  activate(workspace.dataset.view || "classic");
}
