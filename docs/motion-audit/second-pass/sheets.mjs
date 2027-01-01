// Render the sheets on this page from views.json. Run from the repository root
// after the build, and name sheets to limit it:
//   node docs/motion-audit/second-pass/sheets.mjs [1-curl-on-the-seat ...]
// Set SHEETS to another folder with a views.json to render that page instead:
//   SHEETS=docs/motion-audit/third-pass node docs/motion-audit/second-pass/sheets.mjs
// Sizes are mm. Blue outlines what touches a support. The red line drops from
// the estimated centre of mass.
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { chromium } from "../../../viewer/node_modules/playwright/index.mjs";

const folder = process.env.SHEETS ? pathToFileURL(process.env.SHEETS + "/") : import.meta.url;
const size = 340, bar = 40, names = process.argv.slice(2);
const plan = JSON.parse(readFileSync(new URL("views.json", folder)));
const roots = { dist: "dist", lib: "viewer/dist-lib", three: "viewer/node_modules/three" };
const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
try {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  // A virtual origin keeps captures offline.
  await page.route("**/*", route => {
    const { pathname } = new URL(route.request().url());
    if (pathname === "/") return route.fulfill({ contentType: "text/html", body:
      '<!doctype html><script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/":"/three/"}}</script>' +
      `<style>body{margin:0}main{width:${size}px;height:${size}px}</style><main></main>` });
    const [, mount, file] = pathname.match(/^\/(dist|lib|three)\/(.*)$/) ?? [];
    return mount ? route.fulfill({ path: roots[mount] + "/" + file }) : route.abort();
  });
  await page.goto("http://audit.test");
  await page.evaluate(async () => {
    const { MovementViewer } = await import("/lib/index.js");
    const v = window.v = new MovementViewer(document.querySelector("main"), { autoPlay: false, showGrid: true });
    await v.loadManifest("/dist/motions/manifest.json", "/dist");
    v.setTheme("light");
    v.setAutoMuscleHighlight(false);
    v.controls.minDistance = 0.05;
    v.controls.maxPolarAngle = Math.PI*0.6;
  });
  for (const [name, rows] of Object.entries(plan)) {
    if (names.length && !names.includes(name)) continue;
    const data = await page.evaluate(async ({ rows, size, bar }) => {
      const v = window.v, sheet = document.createElement("canvas"), ctx = sheet.getContext("2d");
      sheet.width = Math.max(...rows.map(r => r.length))*size;
      sheet.height = rows.length*(size+bar);
      for (const [r, tiles] of rows.entries()) {
        for (const [c, tile] of tiles.entries()) {
          if (tile.clip !== tiles[c-1]?.clip) {
            await v.loadMotion(tile.clip);
            v.pause();
          }
          v.seek(tile.t);
          v.restoreCameraView({ preset: null, position: tile.view.slice(0, 3), target: tile.view.slice(3) }, true);
          await new Promise(requestAnimationFrame);
          v.renderer.render(v.scene, v.camera);
          const x = c*size, y = r*(size+bar);
          const at = p => {
            const q = v.camera.position.clone().set(...p).project(v.camera);
            return [x+(q.x+1)/2*size, y+(1-q.y)/2*size];
          };
          ctx.save();
          ctx.beginPath();
          ctx.rect(x, y, size, size);
          ctx.clip();
          ctx.fillStyle = "#eef1f4";
          ctx.fillRect(x, y, size, size);
          ctx.drawImage(v.renderer.domElement, x, y, size, size);
          if (tile.mass) {
            ctx.lineWidth = 2;
            ctx.strokeStyle = "#1f6fe5";
            ctx.beginPath();
            for (const [px, pz] of tile.support) ctx.lineTo(...at([px, 0.003, pz]));
            ctx.closePath();
            ctx.stroke();
            const ends = [at(tile.mass), at([tile.mass[0], 0, tile.mass[2]])];
            ctx.strokeStyle = ctx.fillStyle = "#e0322b";
            ctx.beginPath();
            for (const p of ends) ctx.lineTo(...p);
            ctx.stroke();
            for (const p of ends) {
              ctx.beginPath();
              ctx.arc(...p, 4, 0, 7);
              ctx.fill();
            }
          }
          ctx.restore();
          ctx.fillStyle = "#202c38";
          ctx.fillRect(x, y+size, size, bar);
          ctx.fillStyle = "#ffffff";
          ctx.font = "13px sans-serif";
          ctx.fillText(tile.clip, x+6, y+size+16, size-12);
          ctx.fillText(+tile.t.toFixed(2) + " s, " + tile.size, x+6, y+size+33, size-12);
        }
      }
      return sheet.toDataURL("image/jpeg", 0.82).split(",")[1];
    }, { rows, size, bar });
    writeFileSync(new URL(name + ".jpg", folder), Buffer.from(data, "base64"));
    console.log(name, rows.length, "rows");
  }
} finally {
  await browser.close();
}
