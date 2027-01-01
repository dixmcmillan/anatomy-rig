// Draw the before and after sheets. Run from a directory whose dist/ holds both
// builds, with the old clips renamed old-<id>, as the README describes.
// node sheets.mjs <repo root> <output directory> [group]...
import { writeFileSync } from "node:fs";
import { chromium } from "../../../viewer/node_modules/playwright/index.mjs";

const [, , repo, out, ...only] = process.argv, W = 400, H = 190;
// Each clip with the time at the top of its movement.
const groups = {
  "arms-and-blocks": [["prone-abduction-hover", 1.7], ["prone-triceps-pulse-extension", 2.6], ["prone-block-swimmer", 3.3], ["prone-shoulder-abduction-pails", 2.9]],
  "hover-and-swimmers": [["weighted-prone-shoulder-hover", 4.9], ["prone-shoulder-er-lift-off", 2.2], ["prone-bilateral-swimmer", 8]],
  "raises": [["prone-y-raise", 2.5], ["prone-t-raise", 2.5], ["prone-w-raise", 2.5], ["prone-i-raise", 2.5]],
  "trunk-neck-leg": [["prone-chest-lift", 2.5], ["prone-neck-extension-to-neutral", 3], ["prone-femoral-nerve-glide", 2]],
};
const side = [-2.45, 0.12, 0.1, 0, 0.19, 0.1], face = [0.47, 0.06, 0.8, 0, 0.085, 0.69];
// Where a reaching arm hides the face, look from past the crown.
const crown = [0.1, 0.07, 1.22, 0, 0.1, 0.72];
const hidden = ["prone-block-swimmer", "prone-shoulder-er-lift-off", "prone-bilateral-swimmer", "prone-y-raise"];

const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
try {
  const page = await browser.newPage({ viewport: { width: W, height: 260 } });
  await page.route("**/*", route => {
    const { pathname } = new URL(route.request().url());
    if (pathname === "/") return route.fulfill({ contentType: "text/html", body:
      '<!doctype html><script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/":"/three/"}}</script>' +
      `<style>body{margin:0}main{width:${W}px;height:260px}</style><main></main>` });
    const [, mount, file] = pathname.match(/^\/(dist|lib|three)\/(.*)$/) ?? [];
    const root = { dist: "dist", lib: repo+"/viewer/dist-lib", three: repo+"/viewer/node_modules/three" }[mount];
    return root ? route.fulfill({ path: root+"/"+file }) : route.abort();
  });
  await page.goto("http://audit.test");
  for (const [group, clips] of Object.entries(groups)) {
    if (only.length && !only.includes(group)) continue;
    const data = await page.evaluate(async ({ clips, side, face, crown, hidden, W, H }) => {
      const { MovementViewer } = await import("/lib/index.js");
      if (!window.v) {
        window.v = new MovementViewer(document.querySelector("main"), { autoPlay: false, showGrid: false });
        await v.loadManifest("/dist/motions/manifest.json", "/dist");
        v.setAutoMuscleHighlight(false);
      }
      const sheet = document.createElement("canvas"), x = sheet.getContext("2d");
      sheet.width = 5*W;
      sheet.height = clips.length*(H+24);
      for (const [row, [id, top]] of clips.entries()) {
        const cells = [["old-"+id, 0, side, "Before, start", 0], ["old-"+id, top, side, "Before, top", 2],
          [id, 0, side, "After, start", 1], [id, top, side, "After, top", 3], [id, 0, hidden.includes(id) ? crown : face, "After, head at start", 4]];
        let loaded;
        for (const [clip, t, view, label, col] of cells) {
          if (loaded !== clip) { await v.loadMotion(clip); v.pause(); loaded = clip; }
          v.seek(t);
          v.restoreCameraView({ preset: null, position: view.slice(0, 3), target: view.slice(3) }, true);
          await new Promise(requestAnimationFrame);
          v.renderer.render(v.scene, v.camera);
          const gl = v.renderer.domElement, k = gl.height/260, y = row*(H+24);
          x.fillStyle = "#eef1f4";
          x.fillRect(col*W, y, W, H);
          x.drawImage(gl, 0, (130-H/2)*k, gl.width, H*k, col*W, y, W, H);
          x.fillStyle = "#202c38";
          x.fillRect(col*W, y+H, W, 24);
          x.fillStyle = "#ffffff";
          x.font = "13px sans-serif";
          x.fillText(col ? `${label} (${t} s)` : `${id}: ${label.toLowerCase()} (0 s)`, col*W+8, y+H+16, W-12);
        }
      }
      return sheet.toDataURL("image/jpeg", 0.85).split(",")[1];
    }, { clips, side, face, crown, hidden, W, H });
    writeFileSync(`${out}/${group}.jpg`, Buffer.from(data, "base64"));
  }
} finally {
  await browser.close();
}
