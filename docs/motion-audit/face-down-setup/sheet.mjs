// Draw the option sheet. Run from the scratch directory in the README, with
// the repo root as the first argument and the output JPEG as the second.
import { readFileSync, writeFileSync } from "node:fs";
import { chromium } from "../../../viewer/node_modules/playwright/index.mjs";

const [, , repo, out] = process.argv, W = 480;
const hover = "prone-abduction-hover", y = "prone-y-raise";
const options = ["", "-a-forehead-down", "-b-forehead-on-towel", "-c-head-turned"];
const columns = ["Current: hips and legs float", "A: forehead on the floor", "B: forehead on a folded towel (30 mm)", "C: head turned to one side"];
const side = [1.72, 0.1, -0.13, 0, 0.16, -0.13], long = [2.45, 0.12, 0.1, 0, 0.2, 0.1];
const face = [0.47, 0.07, 0.79, 0, 0.075, 0.67], top = [0.02, 0.95, 0.78, 0, 0.1, 0.62];
const legs = [1.0, 0.1, -0.62, 0, 0.1, -0.62];
const row = (clip, t, view, height, label) => ({ height, label, cells: options.map(o => [clip+o, t, view]) });
const rows = [
  row(hover, 0, side, 170, "Abduction hover, start"),
  row(hover, 1.7, side, 170, "Abduction hover, arms wide"),
  row(y, 0, long, 170, "Y raise, start"),
  row(y, 2.5, long, 170, "Y raise, top"),
  row(hover, 0, face, 270, "Head and neck, from floor level"),
  row(hover, 0, top, 270, "Head and neck, from above"),
  { height: 200, label: "Feet, separate choice", cells: [
    [hover, 0, legs, "Current"], [hover+"-a-forehead-down", 0, legs, "A, B and C: tops of the feet down"],
    [hover+"-toes-tucked", 0, legs, "Alternative: toes tucked"]] },
];

const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
try {
  const page = await browser.newPage({ viewport: { width: W, height: 300 } });
  await page.route("**/*", route => {
    const { pathname } = new URL(route.request().url());
    if (pathname === "/") return route.fulfill({ contentType: "text/html", body:
      '<!doctype html><script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/":"/three/"}}</script>' +
      `<style>body{margin:0}main{width:${W}px;height:300px}</style><main></main>` });
    const [, mount, file] = pathname.match(/^\/(dist|lib|three)\/(.*)$/) ?? [];
    const root = { dist: "dist", lib: repo+"/viewer/dist-lib", three: repo+"/viewer/node_modules/three" }[mount];
    return root ? route.fulfill({ path: root+"/"+file }) : route.abort();
  });
  await page.goto("http://audit.test");
  const data = await page.evaluate(async ({ rows, columns, W }) => {
    const { MovementViewer } = await import("/lib/index.js");
    const main = document.querySelector("main"), v = new MovementViewer(main, { autoPlay: false, showGrid: false });
    await v.loadManifest("/dist/motions/manifest.json", "/dist");
    v.setAutoMuscleHighlight(false);
    const sheet = document.createElement("canvas"), x = sheet.getContext("2d");
    sheet.width = W*columns.length;
    sheet.height = 34 + rows.reduce((n, r) => n+r.height+24, 0);
    const text = (s, at, y, size, color) => { x.font = size+"px sans-serif"; x.fillStyle = color; x.fillText(s, at, y); };
    x.fillStyle = "#ffffff";
    x.fillRect(0, 0, sheet.width, sheet.height);
    columns.forEach((c, i) => text(c, i*W+10, 23, 19, "#202c38"));
    // One column at a time, so each clip loads once.
    for (let j = 0; j < columns.length; j++) {
      let y = 34, loaded;
      for (const { height, label, cells } of rows) {
        const cell = cells[j];
        if (cell) {
          const [id, t, view, note] = cell;
          if (loaded !== id) { await v.loadMotion(id); v.pause(); loaded = id; }
          v.seek(t);
          v.restoreCameraView({ preset: null, position: view.slice(0, 3), target: view.slice(3) }, true);
          await new Promise(requestAnimationFrame);
          v.renderer.render(v.scene, v.camera);
          const gl = v.renderer.domElement, k = gl.height/300;
          x.fillStyle = "#eef1f4";
          x.fillRect(j*W, y, W, height);
          x.drawImage(gl, 0, (150-height/2)*k, gl.width, height*k, j*W, y, W, height);
          x.fillStyle = "#202c38";
          x.fillRect(j*W, y+height, W, 24);
          text((note ?? label) + (note ? "" : ` (${t} s)`), j*W+10, y+height+17, 14, "#ffffff");
        }
        y += height+24;
      }
    }
    return sheet.toDataURL("image/jpeg", 0.85).split(",")[1];
  }, { rows, columns, W });
  writeFileSync(out, Buffer.from(data, "base64"));
} finally {
  await browser.close();
}
