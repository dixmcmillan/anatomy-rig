import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { chromium } from "playwright";
import { test } from "node:test";
import { createServer } from "vite";

const vite = await createServer({
  configFile: false, server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true },
});
const { readBookmarks, restorePose } = await vite.ssrLoadModule("/src/bookmarks.ts");
await vite.close();

const view = { preset: null, position: [0.64312, 1.4, -2.8], target: [0, 1, 0] };
const pose = { time: 1.1702345, view, note: "" };

test("reject invalid bookmarks without losing valid neighbors or rounding the pose", () => {
  const end = { ...pose, time: 4.25 };
  const raw = JSON.stringify([
    null, pose, { ...pose, time: -1 }, { ...pose, time: 4.26 }, { ...pose, note: "a".repeat(161) },
    { ...pose, view: { ...view, preset: "unknown" } }, { ...pose, view: { ...view, position: view.target } },
    { ...pose, view: { ...view, target: [0, "1", 0] } }, { ...pose, view: { ...view, target: [0, 0] } }, end,
  ]);
  assert.deepEqual(readBookmarks(raw, 4.25), [pose, end]);
  assert.deepEqual(readBookmarks(null, 4.25), []);
  assert.throws(() => readBookmarks("{", 4.25));
  assert.throws(() => readBookmarks("{}", 4.25));
});

test("unknown annotations leave v1 poses and notes usable", () => {
  const saved = { ...pose, note: "Watch the elbow" };
  const marked = { ...saved, annotation: "blade-elbow" };
  const raw = JSON.stringify([pose, marked, ...["constructor", ["blade"], "other"].map(annotation => ({ ...saved, annotation }))]);
  assert.deepEqual(readBookmarks(raw, 4.25), [pose, marked, saved, saved, saved]);
});

test("jump outside a loop to the captured camera even if the preset now fits differently", () => {
  let camera;
  const calls = [];
  const viewer = {
    pause: () => calls.push("pause"),
    setLoopRange: loop => calls.push(loop),
    seek: time => calls.push(time),
    getCameraView: () => camera,
    restoreCameraView: (saved, extend) => {
      assert.equal(extend, true);
      camera = saved.preset ? { ...saved, position: [0, 1, -3] } : saved;
    },
  };
  restorePose(viewer, { ...pose, view: { ...view, preset: "back" } });
  assert.deepEqual(calls, ["pause", null, pose.time]);
  assert.deepEqual(camera, view);
});

const clip = new URL("../public/assets/motions/pull-up.glb", import.meta.url);

test("a local bookmark survives reload without becoming a review or part of a copied link", {
  skip: (!existsSync(clip) || !existsSync(chromium.executablePath())) && "requires make build and Playwright Chromium",
}, async t => {
  const server = await createServer({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
  t.after(() => server.close());
  await server.listen();
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage();
  let posts = 0;
  await page.route("**/api/reviews", route => {
    if (route.request().method() === "POST") posts++;
    return route.fulfill({ json: { comments: [], reviewed: [] } });
  });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", { value: { writeText: text => { window.copied = text; } } });
  });

  const url = server.resolvedUrls.local[0] + "?motion=pull-up";
  const open = page.locator("#btn-bookmarks");
  const note = randomUUID();
  await page.goto(url + "&t=1.4&view=back");
  await open.click();
  await page.locator("#bookmark-note").fill(note);
  await page.locator("#bookmark-mark").selectOption("blade-elbow");
  await page.mouse.click(2, 2);
  assert.ok(await page.locator("#bookmarks").isVisible());
  await page.locator("#save-bookmark").click();
  const overlay = page.locator("#bookmark-overlay");
  await overlay.getByRole("button", { name: /Hide mark.*Right blade tip to elbow/ }).click();
  assert.ok(await overlay.isHidden());
  await page.goto(url + "&t=3&view=front");
  assert.ok(await overlay.isHidden());
  await open.click();
  await page.locator("#bookmark-list button").filter({ hasText: note }).click();
  const line = overlay.locator("line");
  assert.ok(await line.isVisible());
  const elbowY = () => line.evaluate(el => el.y2.baseVal.value);
  const y = await elbowY();
  await page.locator("#btn-copy-link").click();
  assert.equal(await page.evaluate(() => window.copied), url + "&t=1.4&view=back");
  assert.equal(posts, 0);
  await open.click();
  await page.locator("#return-to-pose").click();
  assert.ok(await overlay.isHidden());
  await page.locator("#btn-copy-link").click();
  assert.equal(await page.evaluate(() => window.copied), url + "&t=3&view=front");

  // Open during the preset transition, then jump again after a manual seek.
  await page.evaluate(() => {
    document.querySelector('[data-preset="back"]').click();
    document.querySelector('#btn-bookmarks').click();
  });
  await page.locator("#save-bookmark").click();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("anatomy-rig.poses.v1.pull-up")));
  assert.deepEqual(saved[0].view, saved[1].view);
  const jump = () => page.locator("#bookmark-list button").filter({ hasText: note }).click();
  await open.click();
  await jump();
  await page.locator("#scrubber").evaluate(el => {
    el.value = "2.2";
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });
  // Frame-by-frame reprojection can round differently. Allow a hundredth of a CSS pixel.
  const tolerance = 0.01;
  assert.ok(Math.abs(await elbowY() - y) > tolerance);
  await open.click();
  await jump();
  assert.ok(Math.abs(await elbowY() - y) <= tolerance);
  await open.click();
  await page.locator("#return-to-pose").click();
  assert.equal(await page.locator("#scrubber").inputValue(), "2.2");
  assert.ok(await line.isVisible(), "return restores the original mark");

  const edit = async (index, mark) => {
    await open.click();
    await page.getByRole("button", { name: /Edit bookmark/ }).nth(index).click();
    await page.locator("#bookmark-mark").selectOption(mark);
    await page.locator("#save-bookmark").click();
  };
  await edit(0, "hand");
  assert.ok(await line.isVisible(), "editing another pose leaves the active mark alone");
  await edit(1, "elbow");
  assert.equal(await overlay.locator("circle:visible").count(), 1);
  assert.ok(await line.isHidden());
  await edit(1, "");
  assert.ok(await overlay.isHidden());
});
