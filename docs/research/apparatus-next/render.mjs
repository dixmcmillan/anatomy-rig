// Shared renderer for the sheets on this page. It draws the built viewer
// library and adds throwaway mock equipment to its scene from outside.
import { chromium } from "../../../viewer/node_modules/playwright/index.mjs";
import { fileURLToPath } from "node:url";

const here = fileURLToPath(new URL(".", import.meta.url));
const roots = { dist: "dist", lib: "viewer/dist-lib", three: "viewer/node_modules/three", mock: "dist/mock", mocks: here };

// A tile is { clip, t, view, mock, hide, plain, label, note, src }. `hide` is "all" or a list
// of prop ids. `figure: false` shows the equipment alone. `view` is a preset name or six numbers, position then target.
export async function openRenderer(width = 340, height = 340) {
  const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
  const page = await browser.newPage({ viewport: { width, height } });
  page.on("pageerror", e => console.error(e.message));
  await page.route("**/*", route => {
    const { pathname } = new URL(route.request().url());
    if (pathname === "/") return route.fulfill({ contentType: "text/html", body:
      '<!doctype html><script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/":"/three/"}}</script>' +
      `<style>body{margin:0}main{width:${width}px;height:${height}px}</style><main></main>` });
    const [, mount, file] = pathname.match(/^\/(dist|lib|three|mock|mocks)\/(.*)$/) ?? [];
    return mount ? route.fulfill({ path: roots[mount] + "/" + file }) : route.abort();
  });
  await page.goto("http://study.test");
  await page.evaluate(async () => {
    const { MovementViewer } = await import("/lib/index.js");
    window.mocks = (await import("/mocks/mocks.mjs")).mocks;
    window.THREE = await import("three");
    window.open_ = {};
    window.use = async src => {
      if (window.open_[src]) return window.open_[src];
      const main = document.querySelector("main");
      for (const other of Object.values(window.open_)) other.renderer.domElement.style.display = "none";
      const v = new MovementViewer(main, { autoPlay: false, showGrid: true });
      await v.loadManifest("/" + src + "/motions/manifest.json", "/" + src);
      v.setTheme("light");
      v.setAutoMuscleHighlight(false);
      v.controls.minDistance = 0.05;
      v.controls.maxPolarAngle = Math.PI * 0.6;
      return window.open_[src] = v;
    };
  });
  return {
    close: () => browser.close(),
    async sheet({ columns, rows, left = 92, quality = 0.84, title }) {
      const data = await page.evaluate(async ({ columns, rows, left, quality, title, width, height }) => {
        const head = 34, top = title ? 40 : 0, foot = rows.some(r => r.tiles.some(t => t.note)) ? 38 : 0;
        const cols = Math.max(...rows.map(r => r.tiles.length));
        const canvas = document.createElement("canvas"), ctx = canvas.getContext("2d");
        canvas.width = left + cols * width;
        const offset = r => top + (columns ? head : 0) + rows.slice(0, r).reduce((y, row) => y + height + foot + (row.heading ? head : 0), 0) + (rows[r]?.heading ? head : 0);
        canvas.height = offset(rows.length);
        ctx.fillStyle = "#10151d";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = "#fff";
        if (title) { ctx.font = "bold 18px sans-serif"; ctx.fillText(title, 10, 27, canvas.width - 20); }
        ctx.font = "bold 15px sans-serif";
        columns?.forEach((c, i) => ctx.fillText(c, left + i * width + 8, top + 23, width - 12));
        for (const [r, row] of rows.entries()) {
          const y = offset(r);
          if (row.heading) { ctx.fillStyle = "#fff"; ctx.font = "bold 17px sans-serif"; ctx.fillText(row.heading, 8, y - 11); }
          ctx.fillStyle = "#fff";
          ctx.font = "bold 15px sans-serif";
          ctx.fillText(row.name ?? "", 8, y + height / 2, left - 12);
          ctx.font = "13px sans-serif";
          ctx.fillText(row.detail ?? "", 8, y + height / 2 + 20, left - 12);
          for (const [c, tile] of row.tiles.entries()) {
            if (!tile) continue;
            const v = await window.use(tile.src ?? "dist"), x = left + c * width;
            if (v.getCurrentMotion()?.id !== tile.clip) await v.loadMotion(tile.clip);
            v.pause();
            // `plain` draws a part as viewers that do not know its look do.
            const shown = structuredClone(v.getManifest().motions.find(m => m.id === tile.clip));
            if (tile.plain) for (const part of shown.apparatus ?? []) delete part.look;
            if (tile.plain) shown.equipment = shown.equipment?.filter(item => item !== "cable");
            v.setMotionProps(shown);
            v.setPropsVisible(true);
            const hide = tile.hide === "all" ? v.getProps().map(p => p.id) : tile.hide ?? [];
            for (const p of v.getProps()) v.setPropVisible(p.id, !hide.includes(p.id));
            v.seek(tile.t);
            v.scene.updateMatrixWorld(true);
            if (Array.isArray(tile.view))
              v.restoreCameraView({ preset: null, position: tile.view.slice(0, 3), target: tile.view.slice(3) }, true);
            else v.setCameraPreset(tile.view, true);
            const mock = tile.mock && window.mocks[tile.mock](window.THREE, v);
            if (mock) v.scene.add(mock.group);
            v.currentRoot.visible = tile.figure !== false;
            await new Promise(requestAnimationFrame);
            v.renderer.render(v.scene, v.camera);
            ctx.fillStyle = "#eef1f4";
            ctx.fillRect(x, y, width, height);
            ctx.drawImage(v.renderer.domElement, x, y, width, height);
            if (mock) v.scene.remove(mock.group);
            ctx.strokeStyle = "#10151d";
            ctx.strokeRect(x, y, width, height);
            if (tile.note) {
              ctx.fillStyle = "#fff";
              ctx.font = "13px sans-serif";
              tile.note.split("\n").forEach((line, i) => ctx.fillText(line, x + 6, y + height + 15 + 16 * i, width - 10));
            }
          }
        }
        return canvas.toDataURL("image/jpeg", quality).split(",")[1];
      }, { columns, rows, left, quality, title, width, height });
      return Buffer.from(data, "base64");
    },
  };
}
