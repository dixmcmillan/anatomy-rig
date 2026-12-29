import type { FigureBuild } from "./figure-build";
import { finishes, kits, tones, type FigureAppearance } from "./appearance";
import type { MovementViewer } from "./viewer";

export function mountFigureControls(viewer: MovementViewer) {
  const button = document.getElementById("figure-button")!;
  const panel = document.getElementById("figure-options")!;
  const finish = document.querySelector<HTMLSelectElement>("#figure-finish")!;
  const clothing = document.getElementById("training-options")!;
  const note = document.getElementById("figure-note")!;

  const builds = document.getElementById("build-options")!;
  const select = document.querySelector<HTMLSelectElement>("#figure-build")!;
  const labels = { original: "Original", waist: "Fuller waist", legs: "Fuller legs" };
  let choices: readonly FigureBuild[] | undefined;
  function refreshBuilds() {
    const available = viewer.getFigureBuilds();
    if (choices !== available) {
      choices = available;
      builds.hidden = available.length < 2;
      select.replaceChildren(...available.map(id => new Option(labels[id], id)));
    }
    const build = viewer.getFigureBuild();
    if (select.value !== build) select.value = build;
  }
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
    panel.style.left = Math.max(8, Math.min(rect.left, innerWidth - 288)) + "px";
    panel.style.top = rect.bottom + 6 + "px";
    panel.style.maxHeight = Math.max(96, innerHeight - rect.bottom - 14) + "px";
  }
  // A clip or shoulder atlas can finish loading with the panel open.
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
}
