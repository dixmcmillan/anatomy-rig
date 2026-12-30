import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { chromium } from "playwright";
import { createServer } from "vite";

const clip = new URL("../public/assets/motions/single-arm-overhead-balance.glb", import.meta.url);

test("shoulder-only controls leave the narrow overhead view unobstructed", {
  skip: (!existsSync(clip) || !existsSync(chromium.executablePath())) && "requires make build and Playwright Chromium",
}, async t => {
  const server = await createServer({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
  t.after(() => server.close());
  await server.listen();
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ hasTouch: true, isMobile: true });
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(server.resolvedUrls.local[0] + "?motion=single-arm-overhead-balance&t=3&view=front");
    await page.waitForFunction(() => document.getElementById("scrubber").value === "3");
    const shoulder = page.locator("#open-shoulder");
    await shoulder.waitFor();
    const model = await page.locator("#canvas-host canvas").first().boundingBox();
    const entry = await page.locator("#anatomy-entry").boundingBox();
    assert.ok(model.height > 0 && entry.y >= model.y + model.height, "anatomy over canvas at " + width);
    await shoulder.tap();
    await page.locator("#close-anatomy").tap();
    await shoulder.waitFor();
    assert.equal(await page.locator("#scrubber").inputValue(), "3");
  }
});
