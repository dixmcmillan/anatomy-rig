// Additional playback evidence for the second pass over the December 2026 queue.
import { mkdirSync, writeFileSync } from "node:fs";

const stanceL = [0.18, 0.17, 1.34, 0, 0.11, 0.02];
const backR = [-0.92, 0.13, -0.53, 0, 0.08, 0];
const backL = [0.92, 0.13, -0.53, 0, 0.08, 0];
const kneelR = [-1.12, 0.17, 0.38, -0.12, 0.12, 0.03];
const kneelL = [1.14, 0.16, 0.22, 0.14, 0.11, -0.08];
const sitR = [-1.12, 0.18, 0.48, -0.1, 0.13, 0.21];
const toe = [-0.86, 0.13, 0.17, -0.16, 0.08, 0.02];
const heel = [-0.86, 0.13, 0.25, -0.15, 0.085, 0.46];
const rear = [-1.06, 0.15, -0.34, -0.33, 0.09, -0.08];
const head = [-1.02, 0.83, -0.085, -0.68, 0.27, 0.015];
const stack = [0.67, 0.17, -0.635, 0.67, 0.12, 0.045];
const temple = [-0.51, 1.54, 0.52, -0.04, 1.32, 0.05];
const full = "side_right";
const front = "front";

// Each row fixes a movement, three times in playback order, a detail view and optional context view.
const sheets = {
  stance: [
    ["lateral-kickstand-squat", [2, 3.8, 0.8], stanceL],
    ["split-stance-horizontal-band-row", [3.3, 0, 1.2], backR],
    ["split-stance-row-to-high-abduction", [3.3, 0, 1.2], backR],
    ["banded-horizontal-abduction-rails", [3.7, 0, 1.7], backL],
    ["split-stance-lateral-band-row", [2.5, 0, 1.4], backL],
    ["standing-banded-shoulder-distraction", [3.7, 0, 1.7], backL],
  ],
  knees: [
    ["kneeling-ball-thoracic-cars", [7.8, 0, 1.6], sitR, "side_right"],
    ["quadruped-hip-cars", [0, 0.5, 3], kneelL],
    ["quadruped-hip-capsular-cars", [3, 0, 1], kneelL],
    ["prone-ball-hip-car", [6.1, 0, 1.3], [1.27, 0.16, 0.31, 0.22, 0.11, 0.05]],
    ["quadruped-rock-back", [0, 2, 3.7], kneelR],
    ["prone-ball-shoulder-car", [0, 0.816667, 3.07], kneelR],
    ["lumbar-locked-thoracic-segmentation", [5, 0, 2], sitR],
  ],
  bracing: [
    ["kneeling-downdog-roll-up", [5.9, 0, 1.3], kneelR],
    ["quadruped-wrist-extension-pails-rails", [8, 0, 2], sitR],
    ["bench-shoulder-flexion-pails-rails", [8, 0, 2], sitR],
    ["one-arm-kneeling-scapular-push-up", [0, 1.783333, 3.65], kneelR],
    ["supported-shoulder-er-pails-rails", [0, 2.216667, 5.4], kneelR],
    ["lumbar-cat-stretch", [0, 2.033333, 4.3], kneelR],
    ["cat-cow", [0, 1.5, 4.2], kneelR],
    ["quadruped-dumbbell-shoulder-extension", [1.42, 0, 0.9], kneelR],
    ["quadruped-overhead-band-row", [3, 0, 1.4], kneelR],
  ],
  depth: [
    ["suitcase-step-and-balance", [4.65, 0.1, 0.32], [-0.66, 0.09, 0.37, -0.2, 0.06, -0.13]],
    ["ankle-dorsiflexion-lift-off", [0, 1.5, 4.6], heel],
    ["kickstand-kettlebell-deadlift", [0, 1.616667, 3.2], toe],
    ["kickstand-hip-hinge", [0, 0.65, 1.5], toe],
    ["kneeling-downdog-roll-up", [0.48, 0.666667, 0.84], [1.03, 0.09, 0.71, 0.35, 0.06, 0.71]],
    ["kickstand-dumbbell-hinge", [2.67, 3.783333, 5.33], toe],
    ["tibial-internal-rotation-pails-rails", [0, 2, 8], heel],
    ["tibial-external-rotation-pails-rails", [8, 10, 2], heel],
  ],
  seated: [
    ["bear-sit-hip-abduction-pails-rails", [0, 2, 6], [0.61, 0.16, -0.69, 0, 0.1, 0]],
    ["90-90-hip-pails-rails", [3, 4.416667, 5.4], rear],
    ["long-sitting-block-hover", [6.55, 7, 0.41], [-0.87, 0.13, 0.76, -0.16, 0.1, 0.52]],
    ["90-90-front-hip-er-lift-off", [4.6, 0, 0.45], [0.64, 0.15, 0.97, 0.1, 0.09, 0.4]],
    ["90-90-rear-hip-ir-pails-rails", [8, 0, 2], rear],
  ],
  spans: [
    ["suspension-horse-squat", [0, 1.4, 3.8], full],
    ["suspension-overhead-push-up", [0, 2, 3.6], full],
    ["suspension-single-arm-lat-pull", [0, 2, 3.6], full],
    ["suspension-lat-pull", [0, 2, 3.6], full],
    ["suspension-hover-squat", [0, 1.4, 3.8], full],
  ],
  stack: [
    ["side-lying-clamshell", [4, 0, 2], stack, "front"],
    ["side-lying-external-rotation", [4, 0, 2], stack, "front"],
    ["sleeper-shoulder-ir-pails-rails", [8, 0, 2], [1.29, 0.165, -0.39, 0.79, 0.115, 0.14], "front"],
    ["kneeling-side-bridge", [0, 1.416667, 5], [0.51, 0.17, -1.08, 0.51, 0.12, -0.4], "front"],
    ["seated-cervical-lateral-flexion-pails-rails", [8, 0, 2], temple],
    ["seated-cervical-rotation-pails-rails", [8, 0, 2], temple],
  ],
  contact: [
    ["weighted-prone-shoulder-hover", [15.4, 0, 1.3], [0.55, 0.19, 1.26, 0, 0.11, 0.76]],
    ["kettlebell-swing", [1.61, 0, 0.19], [0, 0.72, -0.77, 0, 0.63, -0.09]],
    ["single-knee-to-chest", [0.6, 1.520833, 3.9], [0.57, 0.74, -0.59, -0.08, 0.43, -0.21]],
    ["floor-seated-tibial-rotation", [9.5, 10.4, 12.5], [0.5, 0.65, 0.8, -0.08, 0.4, 0.3]],
    ["seated-cervical-flexion-isometric", [1.4, 1.979167, 5.5], [-0.36, 1.56, 0.76, 0, 1.36, 0.11]],
  ],
  cradle: [
    ["side-lying-adduction-extension", [3.7, 0, 1.6], head],
    ["side-lying-bent-knee-abduction", [3, 0, 1.4], head],
    ["side-lying-hip-capsular-car", [4.7, 0, 1.7], head],
    ["side-lying-hip-internal-rotation", [3, 0, 1.4], head],
    ["side-lying-hip-ir-isometric", [3.8, 0, 1.4], head],
    ["side-lying-lateral-leg-raise", [3, 0, 1.4], head],
    ["side-supported-hip-extension-adduction", [3.8, 0, 2.6], head],
    ["side-supported-hip-flexion", [3.8, 0, 2.6], head],
  ],
  flight: [
    ["lateral-bound-to-single-leg-stick", [1.53, 1.57, 1.61], [-0.3, 0.62, 1.75, -0.25, 0.49, 0.08]],
    ["lateral-bound-to-single-leg-stick", [1.48, 1.72, 1.96], front],
    ["low-two-foot-jump-to-stick", [0.97, 1.125, 1.36], full],
    ["low-two-foot-jump-to-stick", [1.23, 1.270833, 1.31], full],
    ["low-two-foot-jump-to-stick", [1.354167, 1.395833, 1.4375], full],
    ["squat-jump-to-stick", [1.833333, 1.875, 1.916667], full],
    ["squat-jump-to-stick", [1.979167, 2.020833, 2.0625], full],
    ["squat-jump-to-stick", [1.97, 2.125, 2.36], full],
    ["low-pogo-hops", [0.02, 0.14, 0.31], [-1.35, 0.2, 0.35, 0, 0.23, 0.02]],
  ],
  speed: [
    ["timed-up-and-go", [10.06, 10.105, 10.15], [1.41, 0.61, 2.26, 0, 0.4, 1.62]],
    ["kneeling-overhead-lift-off", [5.183333, 5.2, 0.016667], [-0.98, 0.255, 1.12, -0.3, 0.2, 1.12]],
  ],
};

// Opt-in sheets for the equipment pass. Keep the original 70-event replay
// unchanged when no names are supplied.
const kneeGap = [0,0.51,-0.77,0,0.46,0.03];
const equipment = {
  "support-intent": [
    ["adductor-twist-squat", [0.85,1.7,2.4], [-0.75,0.14,1.35,-0.09,0.23,0.06], front],
    ["banded-twist-squat", [3.95,4.8,5.5], [0.75,0.14,1.35,0.09,0.23,0.06], front],
    ["balancing-hip-dip", [4.2,0,1.2], stanceL, front],
    ["balancing-hip-dip", [1.9,2.3,3.5], stanceL, front],
    ["hip-flexion-twist-bridge", [1.2,2.6,4], [1,0.1,0.91,0,0.13,0.53]],
    ["single-hip-step-bridge", [0,1.6,2.8], [1.05,0.16,-0.64,0,0.19,-0.38]],
    ["side-supported-hip-extension-adduction", [0,2.6,4.7], [1.26,0.275,0.59,0.83,0.23,-0.06], front],
    ["side-supported-hip-flexion", [1.2,3.8,5.6], [1.24,0.25,0.65,0.83,0.23,0.01], front],
  ],
  "support-checks": [
    ["side-lying-adduction-extension", [0,1.6,4.4], [1.26,0.275,0.59,0.83,0.23,-0.06], front],
    ["lumbar-roll-up", [3.5,0,0.7], [1.1,0.08,0.91,0,0.12,0.56]],
    ["long-lever-heel-bridge", [5,6.5,8], [1.1,0.085,1,0.12,0.12,0.82]],
    ["seated-tibialis-raise", [0,1.5,2.5], [1.04,0.09,0.71,0.12,0.09,0.5]],
    ["seated-ball-adduction", [0,1.4,6], [0,0.18,1.82,0,0.12,0.48], front],
    ["two-leg-snap-down-to-stick", [1,1.125,1.375], toe, full],
    ["banded-glute-bridge", [3.7,0,0.75], [1.1,0.08,0.91,0,0.12,0.56]],
    ["side-lying-hip-ir-isometric", [3.8,4.7,5.6], [1.4,0.18,0.58,0.49,0.22,0.21], front],
    ["seated-loaded-hip-flexion", [0,1.4,3.8], [-0.95,0.85,1.05,-0.18,0.7,0.33], front],
    ["bridge-march", [0,2,6], [1.6,0.29,1.45,0,0.34,0.55]],
    ["controlled-foot-rollover", [0,5,7.5], [-1.1,0.08,0.25,-0.12,0.1,0.05], full],
    ["glute-bridge", [0,2,6], [1.1,0.08,0.91,0,0.12,0.56]],
  ],
  "hip-ir-blocks": [
    ["seated-hip-ir-liftoff", [0,1,4.6], [0,1.09,0.27,0,0.475,0.39]],
    ["side-lying-hip-ir-isometric", [0,1.4,4.6], [-0.68,0.21,0.67,0.14,0.21,0.36]],
    ["seated-hip-ir-liftoff", [5.533,0,1.6], [-0.525,1.19,0.81,-0.03,1.17,0.51]],
  ],
  "equipment-gaps": [
    ["wall-sit-hamstring-tuck", [3,0,1.5], [0,1.39,0.18,0,0.47,0.01]],
    ["seated-block-calf-raise", [0,1.717,3.2], [0,1.42,0.6,0,0.5,0.42]],
    ["mini-wipers", [0,1.2,3.5], kneeGap],
    ["single-leg-heel-dig-bridge", [2,3.8,1.4], kneeGap],
    ["supine-hamstring-activation", [2,4.55,0.5], kneeGap],
    ["knees-up-cross-crunch", [3.5,0,1.2], kneeGap],
    ["heel-dig-with-block", [0,1.17,3.4], kneeGap],
  ],
  "equipment-hands": [
    ["seated-hip-ir-liftoff", [0,3.083,5.533], [-0.43,1.13,0.73,-0.03,1.17,0.49]],
    ["seated-scapular-depression", [0,2,3.5], [0.85,1.03,0.83,0.25,1,0.56]],
    ["prone-shoulder-abduction-pails", [0,5.05,5.6], [-1,0.11,0.91,-0.44,0.07,0.78]],
    ["prone-block-swimmer", [6.6,6.733,6.9], [-0.89,0.085,1.06,-0.3,0.06,1.05]],
    ["double-yoga-block-pike-fold", [1.5,2.333,3.7], [-0.6,0.25,0.74,-0.18,0.235,0.34]],
    ["two-pole-single-leg-hip-opener", [1.683,1.717,1.75], [0.12,1.27,1.72,0.12,1.26,0.42]],
  ],
  "equipment-balls": [
    ["kneeling-ball-thoracic-cars", [7.8,0,1.6], [1.81,0.92,0.03,0,0.81,0.35]],
    ["half-kneeling-ball-twist-press", [3.5,4.6,1.2], [-1.9,1.18,0.18,0,1.05,0.23]],
    ["prone-ball-shoulder-car", [21,0,3.07], [0.95,0.28,1.15,0.14,0.25,0.55]],
    ["seated-ball-adduction", [4.2,6,1.4], [0,1.87,0.71,0,0.46,0.37]],
    ["half-kneeling-ball-hip-flexor-stretch", [0,1.4,3.5], [-1.9,1.18,0.18,0,1.05,0.23]],
  ],
  "equipment-bands": [
    ["banded-v-steps", [1.3,2.5,3.6], [-0.19,0.72,1.61,-0.19,0.61,0]],
    ["seated-banded-ankle-eversion", [0,1.5,3.5], [0,0.27,1.32,0,0.12,0.6]],
    ["inferior-shoulder-self-mobilization", [0,2,4], [0.52,1.15,1.58,0.18,0.94,0.21]],
    ["spanish-squat", [0,1.5,3], "side_right"],
  ],
};

export async function captureTriage(page, names) {
  const out = "dist/audit/triage";
  mkdirSync(out, {recursive: true});
  for (const name of names.length ? names : Object.keys(sheets)) {
    const rows = sheets[name] ?? equipment[name];
    if (!Array.isArray(rows)) throw Error("Unknown sheet " + name);
    await page.evaluate(n => {
      window.sheet = document.createElement("canvas");
      window.sheet.width = 1008;
      window.sheet.height = n * 310;
      window.live = document.createElement("canvas");
      window.live.width = 7 * 144;
      window.live.height = n * 2 * 180;
      window.v.setTheme("light");
    }, rows.length);
    const proof = [];
    for (const [row, spec] of rows.entries()) {
      const result = await page.evaluate(async ({row, spec}) => {
        const [id, times, detail, context = "three_quarter"] = spec;
        const v = window.v, {duration_s: duration, loop} = await v.loadMotion(id);
        const center = times[1];
        if (!v.action || times.some(t => t < 0 || t > duration)) throw Error("Invalid clip or times for " + id);
        const ctx = window.sheet.getContext("2d"), strip = window.live.getContext("2d");
        strip.fillStyle = "#fff";
        strip.font = "13px sans-serif";
        const next = () => new Promise(requestAnimationFrame);
        const views = [];
        for (const [j, view] of [context, detail].entries()) {
          if (typeof view === "string") v.setCameraPreset(view, true);
          else v.restoreCameraView({preset:null, position:view.slice(0,3), target:view.slice(3)}, true);
          // Advance the actual viewer clock, including through the wrap at a loop endpoint.
          // Slow the two short reversals/steps to at most one half frame per tick.
          const step = id === "timed-up-and-go" ? 0.005 : id === "kneeling-overhead-lift-off" ? 1/60 : 0.025;
          const start = center - 4*step;
          v.seek(start < 0 && loop ? duration + start : start);
          v.setSpeed(step / 0.05);
          v.play();
          const frames = [];
          let col = 0;
          for (let i = 0; i < 90 && col < 7; i++) {
            await next();
            const t = v.getCurrentPlaybackTime();
            frames.push(t);
            const elapsed = t - center - (loop ? Math.round((t-center)/duration)*duration : 0);
            if (!i && elapsed >= 0) throw Error(id + " started too late");
            if (elapsed < (col-3)*step - 0.0001) continue;
            const x = col++*144, y = (row*2+j)*180;
            strip.drawImage(v.renderer.domElement,x,y,144,160);
            strip.fillText(t.toFixed(4),x+8,y+175);
          }
          v.pause();
          if (col !== 7 || frames.length < 7) throw Error(id + " failed playback at " + center);
          const camera = v.getCameraView();
          const angle = camera.preset ?? [...camera.position,...camera.target].map(n => +n.toFixed(3)).join("_");
          views.push({angle, frames});
          // Match exact samples independently of the machine's frame rate.
          const spans = [];
          for (const [i,t] of (j ? times : [center]).entries()) {
            v.seek(t);
            await next();
            if (v.currentMotion.prop === "trx") {
              spans.push([v.trxStrapL, v.trxStrapR].map(s => s.visible ? s.scale.y : null));
            }
            const x = (j ? i+1 : 0)*252, y = row*310;
            ctx.drawImage(v.renderer.domElement,x,y,252,280);
            ctx.fillStyle = j && i === 1 ? "#06645e" : "#182b3c";
            ctx.fillRect(x,y+280,252,30);
            ctx.fillStyle = "#fff";
            ctx.font = "13px sans-serif";
            ctx.fillText(j ? ["Before","Peak","After"][i]+"   "+t+" s" : id,x+8,y+300,236);
          }
          if (spans.length) views.at(-1).strapMetersLR = spans;
        }
        return {id, times, views};
      }, {row, spec});
      console.log(name, result.id, result.times[1], result.views.map(v => v.frames.length));
      proof.push(result);
    }
    const prefix = out + "/" + name;
    for (const canvas of ["sheet","live"]) {
      const data = await page.evaluate(k => window[k].toDataURL("image/jpeg",0.9).split(",")[1], canvas);
      writeFileSync(prefix + (canvas === "sheet" ? ".jpg" : "-live.jpg"), Buffer.from(data,"base64"));
    }
    writeFileSync(prefix + "-views.json", JSON.stringify(proof,null,2));
  }
}
