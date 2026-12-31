import { buildsFor, type FigureBuild } from "./figure-build";
import { buildLabels } from "./features";
import { finishes, kits, tones, type FigureAppearance } from "./appearance";
import type { MovementViewer } from "./viewer";

export function mountFigureControls(viewer: MovementViewer, singleFigure: () => void, findFeatures: () => void) {
  const button = document.getElementById("figure-button")!;
  const panel = document.getElementById("figure-options")!;
  const finish = document.querySelector<HTMLSelectElement>("#figure-finish")!;
  const clothing = document.getElementById("training-options")!;
  const note = document.getElementById("figure-note")!;

  const buildNote = document.getElementById("build-note")!;
  const single = document.getElementById("single-figure")!;
  const find = document.getElementById("find-features")!;
  const select = document.querySelector<HTMLSelectElement>("#figure-build")!;
  let choices: readonly FigureBuild[] | undefined;
  let movement: readonly FigureBuild[] | undefined;
  function refreshBuilds() {
    const available = viewer.getFigureBuilds();
    const supported = buildsFor(viewer.getCurrentMotion()?.id);
    if (choices !== available || movement !== supported) {
      choices = available;
      movement = supported;
      select.disabled = available.length < 2;
      select.replaceChildren(...available.map(id => new Option(buildLabels[id], id)));
      single.hidden = supported.length === available.length;
      const alternates = new Intl.ListFormat("en").format(supported.slice(1).map(id => buildLabels[id]));
      buildNote.textContent = !alternates ? "Only Original is available for this movement."
        : single.hidden ? "Compare, Studio and cutaways use Original."
        : `Switch to a single figure in View for ${alternates}.`;
    }
    const build = viewer.getFigureBuild();
    if (select.value !== build) select.value = build;
  }
  single.onclick = singleFigure;
  find.onclick = () => {
    panel.hidePopover();
    findFeatures();
  };
  select.addEventListener("change", event => {
    event.stopPropagation();
    if (!viewer.setFigureBuild(select.value as FigureBuild)) refreshBuilds();
  });

  for (const [key, label] of Object.entries(finishes)) finish.add(new Option(label, key));

  function colors<T extends string>(name: string, palette: Record<T, string>, initial: T) {
    const choices = document.getElementById(name)!;
    for (const key of Object.keys(palette) as T[]) {
      const label = document.createElement("label");
      label.title = key[0].toUpperCase() + key.slice(1);
      const input = document.createElement("input");
      input.type = "radio";
      input.name = name;
      input.value = key;
      input.checked = key === initial;
      input.setAttribute("aria-label", label.title);
      input.style.backgroundColor = palette[key];
      label.append(input);
      choices.append(label);
    }
    return () => choices.querySelector<HTMLInputElement>("input:checked")!.value as T;
  }

  const tone = colors("skin-tones", tones, "copper");
  const kit = colors("shirt-colors", kits, "ocean");
  panel.addEventListener("change", () => {
    const style = finish.value as FigureAppearance["finish"];
    clothing.hidden = style !== "training";
    note.hidden = style !== "anatomy";
    viewer.setFigureAppearance({ finish: style, tone: tone(), kit: kit() });
  });

  function position() {
    const rect = button.getBoundingClientRect();
    // Keep the figure visible while changing builds on a phone.
    const phone = innerWidth <= 600;
    panel.style.left = phone ? "50%" : Math.max(8, Math.min(rect.left, innerWidth - 288)) + "px";
    panel.style.top = phone ? "auto" : rect.bottom + 6 + "px";
    panel.style.maxHeight = Math.max(96, innerHeight - rect.bottom - 14) + "px";
  }
  // A clip or anatomy atlas can finish loading with the panel open.
  let unsubscribe: (() => void) | undefined;
  panel.addEventListener("beforetoggle", event => {
    if (event.newState === "open") {
      position();
      refreshBuilds();
      unsubscribe = viewer.onFrame(refreshBuilds);
    } else {
      unsubscribe?.();
    }
  });
  window.addEventListener("resize", position);
  return {
    open() {
      if (!panel.matches(":popover-open")) {
        button.focus();
        panel.showPopover();
      }
      refreshBuilds();
      select.focus();
    },
  };
}
