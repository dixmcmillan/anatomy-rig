// Render the comparison sheets in this folder from views.json. Each one shows a
// build beside Original at the same camera, floor and pose, at the start, the
// middle and the end of the rep. A movement that does not offer the build is
// left out. Run from the repository root after the build, and name builds to
// limit it:
//   node docs/figure-builds/sheets.mjs [fuller female soft_torso waist legs]
// A view is the camera position then its target, in metres. An entry in "marks"
// outlines a frame in red and says what shows, as [build, task, moment, text].
import { readFileSync, writeFileSync } from "node:fs";
import { chromium } from "../../viewer/node_modules/playwright/index.mjs";

const width = 250, height = 300, bar = 40;
const labels = { fuller: "Fuller figure", female: "Female frame", soft_torso: "Softer torso", waist: "Fuller waist", legs: "Fuller legs" };
const builds = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(labels);
const { tasks, marks } = JSON.parse(readFileSync(new URL("views.json", import.meta.url)));
const roots = { dist: "dist", lib: "viewer/dist-lib", three: "viewer/node_modules/three" };

async function render(build) {
  const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
  try {
    const page = await browser.newPage({ viewport: { width, height } });
    // A virtual origin keeps captures offline.
    await page.route("**/*", route => {
      const { pathname } = new URL(route.request().url());
      if (pathname === "/") return route.fulfill({ contentType: "text/html", body:
        '<!doctype html><script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/":"/three/"}}</script>' +
        `<style>body{margin:0}main{width:${width}px;height:${height}px}</style><main></main>` });
      const [, mount, file] = pathname.match(/^\/(dist|lib|three)\/(.*)$/) ?? [];
      return mount ? route.fulfill({ path: roots[mount] + "/" + file }) : route.abort();
    });
    await page.goto("http://audit.test");
    const { image, shown } = await page.evaluate(async ({ build, label, tasks, marks, width, height, bar }) => {
      const { MovementViewer } = await import("/lib/index.js");
      const v = new MovementViewer(document.querySelector("main"), { autoPlay: false, showGrid: true });
      await v.loadManifest("/dist/motions/manifest.json", "/dist");
      v.setTheme("light");
      v.setAutoMuscleHighlight(false);
      v.controls.minDistance = 0.05;
      const sheet = document.createElement("canvas"), ctx = sheet.getContext("2d");
      const rows = [];
      for (const task of tasks) {
        if (v.getCurrentMotion()?.id !== task.clip) await v.loadMotion(task.clip);
        v.pause();
        if (!v.getFigureBuilds().includes(build)) continue;
        const row = [];
        // Draw Original first. Switching builds keeps the clip and its floor.
        for (const name of ["original", build]) {
          const { position } = v.currentRoot.getObjectByName("AnatomyFigure").geometry.attributes, { version } = position;
          if (!v.setFigureBuild(name)) throw new Error(`${task.clip} refused ${name}`);
          for (let k = 0; name !== "original" && position.version === version; k++) {
            if (k > 2000) throw new Error(`${name} did not load for ${task.clip}`);
            await new Promise(resolve => setTimeout(resolve, 5));
          }
          for (const [c, t] of task.times.entries()) {
            v.seek(t);
            v.restoreCameraView({ preset: null, position: task.view.slice(0, 3), target: task.view.slice(3) }, true);
            await new Promise(requestAnimationFrame);
            v.renderer.render(v.scene, v.camera);
            const frame = document.createElement("canvas");
            frame.width = width;
            frame.height = height;
            frame.getContext("2d").drawImage(v.renderer.domElement, 0, 0, width, height);
            const moment = (task.moments ?? ["start", "middle", "end"])[c];
            row[c * 2 + (name !== "original")] = { frame, title: `${task.task}, ${moment}`, text: `${name === "original" ? "Original" : label}, ${t} s`,
              mark: name !== "original" && marks.find(m => m[0] === build && m[1] === task.task && m[2] === moment)?.[3] };
          }
        }
        rows.push(row);
      }
      sheet.width = 6 * width;
      sheet.height = rows.length * (height + bar);
      for (const [r, row] of rows.entries()) for (const [c, { frame, title, text, mark }] of row.entries()) {
        const x = c * width, y = r * (height + bar);
        ctx.fillStyle = "#eef1f4";
        ctx.fillRect(x, y, width, height);
        ctx.drawImage(frame, x, y);
        ctx.fillStyle = mark ? "#a3201b" : "#202c38";
        ctx.fillRect(x, y + height, width, bar);
        ctx.fillStyle = "#ffffff";
        ctx.font = "13px sans-serif";
        ctx.fillText(title, x + 6, y + height + 16, width - 12);
        ctx.fillText(mark ? `${text}: ${mark}` : text, x + 6, y + height + 33, width - 12);
        if (mark) {
          ctx.lineWidth = 4;
          ctx.strokeStyle = "#e0322b";
          ctx.strokeRect(x + 2, y + 2, width - 4, height + bar - 4);
        }
      }
      return { image: sheet.toDataURL("image/jpeg", 0.85).split(",")[1], shown: rows.length };
    }, { build, label: labels[build], tasks, marks, width, height, bar });
    writeFileSync(new URL(build + ".jpg", import.meta.url), Buffer.from(image, "base64"));
    console.log(build, shown, "movements");
  } finally {
    await browser.close();
  }
}
// Two browsers at a time. Each renders in software.
const queue = [...builds];
await Promise.all([0, 1].map(async () => { for (let next; (next = queue.shift());) await render(next); }));
