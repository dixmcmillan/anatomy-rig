import { mountMovementPicker, type MountedMovementPicker, type MovementPickerChoice } from "./picker";

// The try-it page for the embeddable picker: what a host mounts, and what it gets back.
const params = new URLSearchParams(location.search);
const light = params.get("theme") === "light" || params.get("theme") === "style-a2";
document.documentElement.classList.toggle("light", light);

const input = document.getElementById("exercise") as HTMLInputElement;
const output = document.getElementById("choice")!;
const container = document.getElementById("picker")!;
input.value = params.get("exercise") ?? "Goblet Squat";

let picker: MountedMovementPicker | undefined;

function report(choice: MovementPickerChoice) {
  const link = document.createElement("a");
  link.className = "button";
  link.href = `./?motion=${choice.motionId}&t=${choice.startTime}&view=${choice.cameraPreset}${light ? "&theme=light" : ""}`;
  link.textContent = "Open in the viewer";
  output.replaceChildren(
    `Chosen: ${choice.motion.name} (${choice.motionId}), camera ${choice.cameraPreset}, ` +
    `start phase ${choice.startPhase + 1} at ${choice.startTime} s, speed ${choice.speed}×. `,
    link,
  );
}

async function open() {
  picker?.destroy();
  picker = undefined;
  try {
    picker = await mountMovementPicker(container, {
      manifestUrl: "/assets/motions/manifest.json",
      assetBaseUrl: "/assets",
      exercise: input.value.trim() || undefined,
      theme: light ? "light" : "dark",
      preview: params.get("preview") !== "off",
      onChoose: report,
      onClose: () => {
        picker?.destroy();
        picker = undefined;
      },
    });
  } catch {
    output.textContent = "Could not load the clip library.";
  }
}

document.getElementById("ask")!.addEventListener("submit", (event) => {
  event.preventDefault();
  if (picker) picker.setExercise(input.value.trim() || undefined);
  else void open();
});
void open();
