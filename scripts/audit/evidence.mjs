// Render the reviewed poses in the same viewer that plays the exported clips.
// Only the small, selected sheets in docs are checked in.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { chromium } from "../../viewer/node_modules/playwright/index.mjs";

const roll = "modified-90-90-liftoff-rollover", stretch = "worlds-greatest-stretch";
const low = [2.15, 0.5, 1.58, 0, 0.38, 0.1];
const hands = [
  ["bilateral-shoulder-cars", [0.38,0.617,0.83], [0.73,0.73,1.24,0.14,0.53,0.28]],
  ["bent-arm-shoulder-car", [6.3,6.6,6.95], [-0.45,1.18,1.1,-0.07,1.07,0]],
  ["hollow-ankle-taps", [3.5,3.767,4.1], [1.27,0.67,0.74,0,0.36,0]],
];
const sheets = {
  "self-contact": [
    ["kettlebell-swing", [0,0.1,1.75], [0,0.64,-0.5,0,0.61,0.17]],
    ["kneeling-side-bridge", [0.75,1.416667,4.5], [0.38,0.12,-0.83,0.66,0.08,-0.2]],
    ["weighted-prone-shoulder-hover", [0,4.9,8.4], [-0.45,0.055,0.6,0.22,0.06,0.85]],
    ["seated-cervical-lateral-flexion-pails-rails", [0,2,9], [-0.15,1.47,0.48,0,1.21,-0.12]],
    ["seated-cervical-rotation-pails-rails", [0,2,9], [-0.36,1.54,-0.1,0.16,1.16,0.23]],
  ],
  "hand-clearance": [
    ...hands,
    ["hollow-ankle-taps", [8.3,8.583,8.9], [-1.27,0.67,0.74,0,0.36,0]],
    ["hollow-ankle-taps", [1.7,2,2.9], [0.85,0.35,0.5,0.12,0.5,0.38]],
    ["hollow-ankle-taps", [6.5,6.8,7.7], [-0.85,0.35,0.5,-0.12,0.5,0.38]],
    ["hollow-ankle-taps", [4.8,5.4,6.8], [1,0.5,-0.3,0.15,0.34,0]],
    ["bilateral-shoulder-cars", [11.2,11.517,11.85], [0,0.73,1.94,0,0.65,0.26]],
  ],
  "suspension-arcs": [
    ["suspension-snow-angels", [0,1.5,3.1], [2.8,1.34,2.6,0,1.02,-0.39]],
    ["suspension-alligator", [0,1.5,4.7], [3.14,1.36,2.94,0,1.02,0.32]],
    ["suspension-iron-angels", [0,1.5,3], [-2.68,1.56,3.28,0,1.1,0.22]],
    ["suspension-overhead-push-up", [0,0.7,1.4], [2.84,1.44,3.14,0,1.1,0.17]],
    ["kneeling-suspension-triceps-extension", [0,0.7,1.4], [-4.22,1.25,1.51,0,1.13,-0.23]],
  ],
  "suspension-pulls": [
    ["suspension-lat-pull", [0,0.7,1.4], [4.05,1.39,1.8,0,1.13,0.52]],
    ["suspension-single-arm-lat-pull", [0,0.7,1.4], [-4.29,1.48,1.3,0,1.13,0.49]],
    ["suspension-horse-squat", [0,0.7,1.4], [-3.69,1.54,2.88,0,1.13,0.47]],
    ["suspension-hover-squat", [0,0.7,1.4], [4.16,1.4,1.58,0,1.13,0.53]],
  ],
  "wall-contacts": [
    ["wall-bridge", [0,1.4,3.467], [-2.85,0.49,0,0,0.32,0]],
    ["wall-angels", [0,1.533,2.7], [-2.35,1.51,1.6,0,1.52,0]],
    ["sumo-wall-sit-hip-thrust", [0,1.833,3.1], [-2.88,1.04,0.46,0,0.85,0.18]],
    ["sumo-wall-sit-hip-thrust", [0,1.833,3.1], "front"],
    ["alternating-wall-march", [1.125,1.271,1.375], [-2.72,0.94,0.64,0,0.84,0.3]],
  ],
  "equipment-contacts": [
    ["half-kneeling-dowel-paddle", [0,0.7,1.4], "front"],
    ["standing-assisted-dowel-flexion", [0,0.7,1.4], "front"],
    ["bench-thoracic-rotation-pails-rails", [0,3.667,4.5], [-2.22,0.8,-0.16,0,0.70,0.12]],
    ["band-cross-body-to-overhead", [0,3.3,4.6], [0,0.96,3.45,0,0.92,0]],
    ["balance-platform-plank-tilt", [1.2,2.3,3.5], [0,0.28,2.12,0,0.22,0.55]],
  ],
  followup: [
    ["wall-bridge", [0,3.467,3.7], "side_right"],
    ["wall-angels", [0,1.533,2.7], "side_right"],
    ["two-pole-single-leg-hip-opener", [1.683,1.717,1.75], "front"],
    ["two-leg-snap-down-to-stick", [1.1,1.188,1.27], "side_right"],
    ["standing-assisted-dowel-flexion", [0,2.733,3.5], "front"],
    ["bench-thoracic-rotation-pails-rails", [0,4.5,5.1], "side_right"],
  ],
  controls: [
    [roll, [6.75, 7.067, 7.35], low],
    [roll, [6.75, 7.067, 7.35], [2.72,0.49,0.1, 0,0.37,0.1]],
    [stretch, [0.45, 0.583, 0.75], [0.44,0.13,1.38, 0.03,0.09,0.5]],
    [stretch, [2.9, 3.05, 3.25], [-0.06,0.16,1.04, 0.13,0.11,0.28]],
    ["floor-get-up", [2.6, 4.2, 10.7], low],
  ],
  support: [
    ["alternating-loaded-hip-hinges", [0,1.7,4.7], [0,0.45,2.96,0,0.85,0]],
    ["quadruped-bench-shoulder-stretch", [0,1.4,3.4], [1.34,0.32,1.69,0,0.27,0.5]],
    ["band-cross-body-to-overhead", [0,3.3,4.6], [0,0.96,3.45,0,0.92,0]],
    ["bench-prayer-stretch", [0,1.7,3.2], [-1.23,0.37,0.67,0,0.32,0.63]],
  ],
  contact: [
    ...hands,
    ["footwork-toe-articulation", [2.9,3.233,3.6], [0.55,0.1,0.78,0.2,0.055,0.1]],
  ],
  transfers: [
    ["a-skip", [1.2,1.4,1.6], "side_right"],
    ["controlled-foot-rollover", [0,3.4,5.4], [-1.54,0.24,0.09,0,0.16,0.09]],
    ["alternating-wall-march", [1.25,1.271,1.292], [1.9,0.57,0.36,0,0.47,0.36]],
  ],
  equipment: [
    ["loaded-bird-dog", [0,1.4,1.9], [-1.47,0.245,1.15,-0.3,0.18,0.82]],
    ["half-kneeling-dowel-paddle", [0,1.4,3.5], "front"],
    ["balance-platform-plank-tilt", [1.2,2.3,3.5], [0,0.28,2.12,0,0.22,0.55]],
  ],
  rollover: [
    [roll, [7.9,7.917,7.933], "front"],
    [roll, [8.05,8.167,8.3], low],
  ],
  floor: [
    ["seated-shin-grab-stretch", [2.2,2.233,2.267], [-0.12,0.32,1.44,-0.06,0.18,0.45]],
    ["seated-shin-grab-stretch", [4.2,4.533,4.9], [0.65,0.22,1.48,0.14,0.14,0.4]],
    ["quadruped-hip-sweep", [0,1.3,1.6], [-1.02,0.18,-1.06,-0.09,0.12,-0.64]],
  ],
  transitions: [
    ["shin-box-switch", [1.667,1.683,1.7], [0.2,0.51,2.45,0,0.35,0.2]],
    ["shin-box-switch", [5.1,5.117,5.133], low],
    ["slider-mountain-climbers", [0,0.4,0.8], [-3.0,0.49,0.13,0,0.37,0]],
    ["slider-mountain-climbers", [1.5,1.9,2.3], [3,0.49,0.13,0,0.37,0]],
  ],
  attachments: [
    ["standing-slider-adduction", [0,1.4,3.4], [-0.92,0.2,1.32,-0.27,0.15,0.01]],
    ["sumo-wall-sit-hip-thrust", [0,3.1,4.3], [-2.5,1.24,-0.22,0,0.94,-0.24]],
    ["suspension-snow-angels", [0,3.1,4.7], "three_quarter"],
    ["suspension-alligator", [0,1.5,4.7], "three_quarter"],
    ["suspension-iron-angels", [0,3,6.017], "side_right"],
  ],
  shoulder: [
    ["scapular-pull-up", [0,1.83,3], "back"],
    ["pull-up", [0,0.6,1.8], "back"],
    ["single-arm-dumbbell-row", [0,1.35,3], [-2.1,1.85,-1.48,0,0.72,0.34]],
    ["trx-suspension-row", [0,1.45,2.9], "side_right"],
    ["incline-push-up", [0,2.3,2.7], "top"],
    ["half-kneeling-landmine-press", [0,2,3], "side_right"],
    ["band-shoulder-external-rotation-at-shoulder-height", [0,2,3], "front"],
    ["standing-overhead-shelf-reach", [0,2.375,3.625], "side_right"],
  ],
  phone: [
    ["dumbbell-lateral-raise", [0,1.3,2.65], "back"],
    ["push-up", [0,1.65,3.05], "side_right"],
    ["floor-get-up", [2.6,4.2,5.2], "three_quarter"],
  ],
};

mkdirSync("dist/audit", {recursive: true});
const args = process.argv.slice(2);
const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 400 } });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  // A virtual origin keeps captures offline and independent of dev servers.
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin !== "http://audit.test") return route.abort();
    if (url.pathname === "/") return route.fulfill({ contentType: "text/html", body:
      '<!doctype html><script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/":"/three/"}}</script>' +
      '<style>body{margin:0}main{width:360px;height:400px}</style><main></main>' });
    const [, mount, file] = url.pathname.match(/^\/(dist|lib|three)\/(.*)$/) ?? [];
    const root = {dist:"dist", lib:"viewer/dist-lib", three:"viewer/node_modules/three"}[mount];
    if (!root) return route.abort();
    return route.fulfill({ path: root + "/" + file });
  });
  await page.goto("http://audit.test");
  await page.evaluate(async () => {
    const { MovementViewer } = await import("/lib/index.js");
    const v = window.v = new MovementViewer(document.querySelector("main"), { autoPlay: false, showGrid: false });
    await v.loadManifest("/dist/motions/manifest.json", "/dist");
    v.setAutoMuscleHighlight(false);
  });
  if (args[0] === "--triage") {
    const { captureTriage } = await import("./triage.mjs");
    await captureTriage(page, args.slice(1));
  } else if (args[0] === "--plan") {
    // Stills only, from a file of the same rows. Name a bone to aim at it.
    await captureStills(page, JSON.parse(readFileSync(args[1])), args.slice(2));
  } else {
    await captureBaseline(page, errors);
  }
  if (errors.length) throw Error(errors.join("\n"));
} finally {
  await browser.close();
}

async function captureBaseline(page, errors) {
  for (const [name, rows] of Object.entries(sheets)) {
    if (args.length && !args.includes(name)) continue;
    const themes = name === "phone" ? ["dark", "light"] : ["light"];
    await page.evaluate(n => {
      const sheet = window.sheet = document.createElement("canvas");
      sheet.width = 1080;
      sheet.height = n * 430;
    }, rows.length*themes.length);
    const proof = [];
    for (const [id, times, view] of rows) {
      const playback = await page.evaluate(async ({ id, times, view }) => {
        const v = window.v;
        await v.loadMotion(id);
        v.pause();
        if (typeof view === "string") v.setCameraPreset(view, true);
        else v.restoreCameraView({preset:null, position:view.slice(0,3), target:view.slice(3)}, true);
        // Play across the middle sample, then scrub back to it from both sides.
        const center = times[1];
        v.seek(Math.max(0,center-0.12));
        const frames = [];
        v.setSpeed(0.5);
        v.play();
        for (let i = 0; i < 90; i++) {
          await new Promise(requestAnimationFrame);
          frames.push(v.getCurrentPlaybackTime());
          if (frames.at(-1) > center + 0.08) break;
        }
        v.pause();
        if (frames[0] >= center || frames.at(-1) <= center) throw Error(id + " did not play through " + center);
        for (const t of [...times].reverse()) v.seek(t);
        return frames;
      }, { id, times, view });
      console.log(id, playback.length, "playback frames", playback[0], playback.at(-1));
      for (const theme of themes) {
        const row = proof.length;
        const poses = await page.evaluate(async ({ theme, times, row, id }) => {
          const v = window.v, ctx = window.sheet.getContext("2d");
          v.setTheme(theme);
          const poses = [];
          for (const [i,t] of times.entries()) {
            v.seek(t);
            await new Promise(requestAnimationFrame);
            v.renderer.render(v.scene, v.camera);
            const x = i*360, y = row*430;
            if (theme === "dark") {
              const bg = ctx.createRadialGradient(x+180,y+140,0,x+180,y+140,230);
              bg.addColorStop(0,"#1d2534");
              bg.addColorStop(1,"#0f131a");
              ctx.fillStyle = bg;
              ctx.fillRect(x,y,360,400);
            }
            ctx.drawImage(v.renderer.domElement,x,y);
            ctx.fillStyle = "#202c38";
            ctx.fillRect(x,y+400,360,30);
            ctx.font = "13px sans-serif";
            ctx.fillStyle = "#ffffff";
            ctx.fillText(id,x+8,y+420,270);
            ctx.fillText(t+" s",x+291,y+420);
            const camera = v.getCameraView();
            const angle = camera.preset ?? [...camera.position,...camera.target].map(n => +n.toFixed(3)).join("_");
            poses.push("?motion="+id+"&t="+t+"&view="+angle);
          }
          return {theme, poses};
        }, { theme, times, row, id });
        proof.push(poses);
      }
    }
    if (errors.length) throw Error(errors.join("\n"));
    const data = await page.evaluate(() => window.sheet.toDataURL("image/jpeg",0.91).split(",")[1]);
    writeFileSync("dist/audit/" + name + ".jpg", Buffer.from(data,"base64"));
    writeFileSync("dist/audit/" + name + "-views.json", JSON.stringify(proof,null,2));
  }
}

async function captureStills(page, plan, names) {
  for (const [name, rows] of Object.entries(plan)) {
    if (names.length && !names.includes(name)) continue;
    const size = 300, columns = Math.max(...rows.map(r => r[1].length));
    await page.evaluate(([w, h]) => {
      const sheet = window.sheet = document.createElement("canvas");
      sheet.width = w;
      sheet.height = h;
    }, [columns*size, rows.length*(size+24)]);
    for (const [row, [id, times, view]] of rows.entries()) {
      await page.evaluate(async ({ id, times, view, row, size }) => {
        const v = window.v, ctx = window.sheet.getContext("2d");
        await v.loadMotion(id);
        v.pause();
        const aim = view.bone && v.currentRoot.getObjectByName(view.bone);
        if (view.bone && !aim) throw Error("No bone " + view.bone);
        for (const [i, t] of times.entries()) {
          v.seek(t);
          if (aim) {
            if (!i) {
              v.currentRoot.updateMatrixWorld(true);
              const at = aim.getWorldPosition(v.camera.position.clone()).toArray();
              v.restoreCameraView({ preset: null, position: at.map((x, j) => x+view.from[j]), target: at }, true);
            }
          } else if (typeof view === "string") v.setCameraPreset(view, true);
          else v.restoreCameraView({ preset: null, position: view.slice(0, 3), target: view.slice(3) }, true);
          await new Promise(requestAnimationFrame);
          v.renderer.render(v.scene, v.camera);
          const x = i*size, y = row*(size+24);
          ctx.fillStyle = "#eef1f4";
          ctx.fillRect(x, y, size, size);
          const gl = v.renderer.domElement, side = Math.min(gl.width, gl.height);
          ctx.drawImage(gl, (gl.width-side)/2, (gl.height-side)/2, side, side, x, y, size, size);
          ctx.fillStyle = "#202c38";
          ctx.fillRect(x, y+size, size, 24);
          ctx.fillStyle = "#ffffff";
          ctx.font = "12px sans-serif";
          ctx.fillText(id, x+6, y+size+16, size-62);
          ctx.fillText(t + " s", x+size-52, y+size+16);
        }
      }, { id, times, view, row, size });
    }
    const data = await page.evaluate(() => window.sheet.toDataURL("image/jpeg", 0.82).split(",")[1]);
    writeFileSync("dist/audit/" + name + ".jpg", Buffer.from(data, "base64"));
    console.log(name, rows.length, "rows");
  }
}
