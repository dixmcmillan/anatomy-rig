// Play the clip in the built site at a desktop and a phone size, and keep a
// frame at the top, the bottom and mid-switch while it plays. Writes
// playback-desktop.jpg and playback-phone.jpg. Run from the repository root
// after `make viewer-build`.
import { existsSync, writeFileSync } from "node:fs";
import { chromium } from "../../../viewer/node_modules/playwright/index.mjs";

const id = "alternating-loaded-hip-hinges", times = [0.4, 2.25, 4.8];
const sizes = {
  desktop: { width: 1280, height: 800, scale: 0.5, views: ["three_quarter", "side_right"] },
  phone: { width: 390, height: 844, scale: 0.6, views: ["front", "three_quarter"], isMobile: true, hasTouch: true },
};

const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
try {
  for (const [name, { width, height, scale, views, ...device }] of Object.entries(sizes)) {
    const context = await browser.newContext({ viewport: { width, height }, ...device });
    // A virtual origin serves the built site without a dev server.
    await context.route("**/*", route => {
      const url = new URL(route.request().url());
      if (url.origin !== "http://site.test") return route.abort();
      const file = "viewer/dist" + (url.pathname === "/" ? "/index.html" : decodeURIComponent(url.pathname));
      return existsSync(file) ? route.fulfill({ path: file }) : route.fulfill({ status: 404, body: "" });
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    const shots = [];
    for (const view of views) {
      await page.goto("http://site.test/?motion=" + id + "&t=0&view=" + view);
      const now = () => page.evaluate(() => parseFloat(document.querySelector("#time-readout").textContent));
      await page.waitForFunction(() => / \/ [1-9]/.test(document.querySelector("#time-readout").textContent));
      await page.waitForTimeout(1500);
      if (await page.textContent("#btn-play") === "Play") await page.click("#btn-play");
      // The clip loops. Wait for the playhead to come round to each moment.
      for (const t of times) {
        for (let tries = 0; ; tries++) {
          const at = await now();
          // A software-rendered screenshot lands about a quarter second later.
          if (at >= t - 0.29 && at < t - 0.13) break;
          if (tries > 6000) throw Error(view + " never played through " + t + " s at " + name);
          await page.waitForTimeout(15);
        }
        const image = await page.screenshot({ type: "jpeg", quality: 90 });
        shots.push({ label: view + ", playing, about " + t + " s", data: image.toString("base64") });
      }
      if (await page.textContent("#btn-play") !== "Pause") throw Error(view + " stopped playing at " + name);
    }
    if (errors.length) throw Error(errors.join("\n"));
    // One row per view on the desktop, one row for everything on the phone.
    const columns = name === "phone" ? shots.length : times.length;
    const sheet = await page.evaluate(async ({ shots, columns, w, h }) => {
      const canvas = document.createElement("canvas"), ctx = canvas.getContext("2d"), bar = 26;
      canvas.width = columns * w;
      canvas.height = Math.ceil(shots.length / columns) * (h + bar);
      for (const [i, shot] of shots.entries()) {
        const image = new Image();
        image.src = "data:image/jpeg;base64," + shot.data;
        await image.decode();
        const x = (i % columns) * w, y = Math.floor(i / columns) * (h + bar);
        ctx.drawImage(image, x, y, w, h);
        ctx.fillStyle = "#10151d";
        ctx.fillRect(x, y + h, w, bar);
        ctx.strokeStyle = "#10151d";
        ctx.strokeRect(x, y, w, h);
        ctx.fillStyle = "#fff";
        ctx.font = "13px sans-serif";
        ctx.fillText(shot.label, x + 6, y + h + 18, w - 12);
      }
      return canvas.toDataURL("image/jpeg", 0.86).split(",")[1];
    }, { shots, columns, w: Math.round(width * scale), h: Math.round(height * scale) });
    writeFileSync(new URL("playback-" + name + ".jpg", import.meta.url), Buffer.from(sheet, "base64"));
    console.log(name, shots.length, "frames");
    await context.close();
  }
} finally {
  await browser.close();
}
