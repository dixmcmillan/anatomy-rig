// Render the before and after sheets in this folder from views.json. Each frame
// is drawn twice with the same clip, time, camera, theme and build: once from a
// build of the commit before the sculpt and once from the current build.
// Run from the repository root after `make build viewer-lib`:
//   node docs/figure-sculpt/sheets.mjs --before <dist of the earlier commit> [sheet names]
// `--after` defaults to dist. A view is a camera preset, or the camera position
// then its target in the viewer's metres (x to the figure's left, y up, z
// forward). With "at", both are measured from that joint at the frame's time.
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "../../viewer/node_modules/playwright/index.mjs";

const args = process.argv.slice(2);
const option = name => (args.includes(name) ? args.splice(args.indexOf(name), 2)[1] : undefined);
const before = option("--before"), after = option("--after") ?? "dist", out = option("--out");
if (!before) throw new Error("Pass --before <dist built from the commit before the sculpt>");
const { sheets } = JSON.parse(readFileSync(new URL("views.json", import.meta.url)));
const names = args.length ? args : Object.keys(sheets);
const roots = { before: resolve(before), after: resolve(after), lib: resolve("viewer/dist-lib"), three: resolve("viewer/node_modules/three") };
const bar = 44;

async function render(name) {
  const { width, height, scale = 2, columns = 2, frames } = sheets[name];
  const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
  try {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    // A virtual origin keeps captures offline.
    await page.route("**/*", route => {
      const { pathname } = new URL(route.request().url());
      if (pathname === "/") return route.fulfill({ contentType: "text/html", body:
        '<!doctype html><script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/":"/three/"}}</script>' +
        `<style>body{margin:0}main{width:${width}px;height:${height}px}</style><main></main>` });
      const [, mount, file] = pathname.match(/^\/(before|after|lib|three)\/(.*)$/) ?? [];
      return mount ? route.fulfill({ path: roots[mount] + "/" + file }) : route.abort();
    });
    await page.goto("http://sculpt.test");
    const image = await page.evaluate(async ({ frames, width, height, scale, columns, bar }) => {
      const { MovementViewer } = await import("/lib/index.js");
      const w = width * scale, h = height * scale, label = bar * scale;
      const shots = { before: [], after: [] };
      for (const root of ["before", "after"]) {
        const main = document.querySelector("main");
        main.replaceChildren();
        const v = new MovementViewer(main, { autoPlay: false, showGrid: true });
        await v.loadManifest(`/${root}/motions/manifest.json`, `/${root}`);
        for (const frame of frames) {
          if (v.getCurrentMotion()?.id !== frame.clip) await v.loadMotion(frame.clip);
          v.pause();
          v.setTheme(frame.theme ?? "light");
          if (frame.highlight) v.setHighlightedMuscles(frame.highlight);
          else { v.clearManualMuscles(); v.setAutoMuscleHighlight(false); }
          const build = frame.build ?? "original";
          if (v.getFigureBuild() !== build) {
            const { position } = v.currentRoot.getObjectByName("AnatomyFigure").geometry.attributes, { version } = position;
            if (!v.setFigureBuild(build)) throw new Error(`${frame.clip} refused ${build}`);
            for (let k = 0; build !== "original" && position.version === version; k++) {
              if (k > 2000) throw new Error(`${build} did not load for ${frame.clip}`);
              await new Promise(done => setTimeout(done, 5));
            }
          }
          v.seek(frame.t);
          await new Promise(requestAnimationFrame);
          if (typeof frame.view === "string") v.setCameraPreset(frame.view, true);
          else {
            // With `at`, the view is measured from that joint at this moment.
            const origin = frame.at ? v.currentRoot.getObjectByName(frame.at).getWorldPosition(v.camera.position.clone()).toArray() : [0, 0, 0];
            const view = frame.view.map((value, k) => value + origin[k % 3]);
            // Loading a movement resets how close the camera may come.
            v.controls.minDistance = 0.05;
            v.restoreCameraView({ preset: null, position: view.slice(0, 3), target: view.slice(3) }, true);
          }
          await new Promise(requestAnimationFrame);
          v.renderer.render(v.scene, v.camera);
          const shot = document.createElement("canvas");
          shot.width = w;
          shot.height = h;
          // The dark theme leaves the backdrop to the host page. Use the
          // colour the viewer's own JPEG export puts behind the figure.
          const ink = shot.getContext("2d");
          ink.fillStyle = "#0f131a";
          ink.fillRect(0, 0, w, h);
          ink.drawImage(v.renderer.domElement, 0, 0, w, h);
          shots[root].push(shot);
        }
        v.dispose();
      }
      const sheet = document.createElement("canvas"), ctx = sheet.getContext("2d");
      const rows = Math.ceil(frames.length / columns), gap = 6 * scale;
      sheet.width = columns * (2 * w + gap) - gap;
      sheet.height = rows * (h + label + gap) - gap;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, sheet.width, sheet.height);
      ctx.font = `${13 * scale}px sans-serif`;
      for (const [i, frame] of frames.entries()) {
        const x = (i % columns) * (2 * w + gap), y = Math.floor(i / columns) * (h + label + gap);
        for (const [k, root] of ["before", "after"].entries()) {
          ctx.drawImage(shots[root][i], x + k * w, y);
          ctx.fillStyle = k ? "#1d5c3f" : "#202c38";
          ctx.fillRect(x + k * w, y + h, w, label);
          ctx.fillStyle = "#ffffff";
          ctx.fillText(k ? "After" : "Before", x + k * w + 6 * scale, y + h + 17 * scale, w - 12 * scale);
          ctx.fillText(frame.label, x + k * w + 6 * scale, y + h + 35 * scale, w - 12 * scale);
        }
      }
      return sheet.toDataURL("image/jpeg", 0.86).split(",")[1];
    }, { frames, width, height, scale, columns, bar });
    if (errors.length) throw new Error(errors.join("\n"));
    const target = out ? resolve(out, name + ".jpg") : new URL(name + ".jpg", import.meta.url);
    writeFileSync(target, Buffer.from(image, "base64"));
    console.log(name, frames.length, "frames");
  } finally {
    await browser.close();
  }
}
// Two browsers at a time. Each renders in software.
const queue = [...names];
await Promise.all([0, 1].map(async () => { for (let next; (next = queue.shift());) await render(next); }));
