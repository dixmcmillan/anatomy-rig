import { isCameraPreset, type CameraPreset } from "./registry";

export type CameraView = {
  preset: CameraPreset | null;
  position: [number, number, number];
  target: [number, number, number];
};
export type SharedMoment = { id: string; time: number; view: CameraView | null; compare?: boolean; whatIf?: string; pairWith?: string; compensation?: string };

/** Build a link from the page address, leaving out its other parameters. */
export function shareUrl(page: string, { id, time, view, compare, whatIf, pairWith, compensation }: SharedMoment): string {
  const url = new URL(page);
  url.hash = "";
  url.search = new URLSearchParams({
    motion: id,
    t: String(+time.toFixed(3)),
    ...(compare && { compare: "1" }),
    ...(compare && whatIf && { whatif: whatIf }),
    ...(compare && pairWith && { with: pairWith }),
    // The value is the review status, so a draft says so in the link itself.
    ...(compare && compensation && { compensation }),
    ...(view && { view: view.preset ?? [...view.position, ...view.target].map(n => +n.toFixed(3)).join("_") }),
  }).toString();
  return url.href;
}

/** Read a shared link. A bad time or camera falls back to the start or the default view. */
export function readShare(search: string): SharedMoment | null {
  const params = new URLSearchParams(search);
  const id = params.get("motion");
  if (!id) return null;
  const time = Number(params.get("t"));
  const raw = params.get("view") ?? "";
  let view: CameraView | null = null;
  if (isCameraPreset(raw)) {
    view = { preset: raw, position: [0, 0, 0], target: [0, 0, 0] };
  } else {
    const n = raw.split("_").map(v => v ? Number(v) : NaN);
    // The model stays within a few meters of the origin.
    if (n.length === 6 && n.every(v => Math.abs(v) <= 20) && Math.hypot(n[0] - n[3], n[1] - n[4], n[2] - n[5]) > 0.1) {
      view = { preset: null, position: [n[0], n[1], n[2]], target: [n[3], n[4], n[5]] };
    }
  }
  const whatIf = params.get("whatif");
  const pairWith = params.get("with");
  const compensation = params.get("compensation");
  return {
    id, time: Number.isFinite(time) ? Math.max(0, time) : 0, view,
    ...(params.get("compare") === "1" && { compare: true, ...(whatIf && { whatIf }), ...(pairWith && { pairWith }), ...(compensation && { compensation }) }),
  };
}
