import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { chromium } from "playwright";
import { createServer } from "vite";

const vite = await createServer({
  configFile: false, server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true },
});
const { learnSteps } = await vite.ssrLoadModule("/src/learn.ts");
const { motionGuideFor } = await vite.ssrLoadModule("/src/motion-guides.ts");
await vite.close();

const steps = (phases, loop = true) => learnSteps({
  loop, duration_s: 3, phases: phases.map(([t, label, cue, best_view]) => ({ t, label, cue, best_view })),
}).map(({ label, cues, start, end, view }) => [label, cues.join(" / "), start, end, ...(view ? [view] : [])]);

test("neighbors with the same label become one step that keeps each cue once", () => {
  assert.deepEqual(steps([[0, "Walk out", "Right foot."], [1, "Walk out", "Right foot."], [1.5, "Walk out", "Left foot.", "front"],
    [2, "Hold", "Pause."], [3, "Walk out", "Right foot."]]), [
    ["Walk out", "Right foot. / Left foot.", 0, 2, "front"],
    ["Hold", "Pause.", 2, 3],
  ]);
});

test("a loop's final keyframe is a step only when its text appears nowhere else", () => {
  const curl = [[0, "Curl", "Bend."], [1, "Lower", "Lower slowly."]];
  assert.deepEqual(steps([...curl, [3, "Curl", "Bend."]]).map(s => s[0]), ["Curl", "Lower"]);
  assert.deepEqual(steps([...curl, [3, "Reset", "Stand tall."]]).at(-1), ["Reset", "Stand tall.", 3, 3]);
  // New text under the previous label joins that step.
  assert.deepEqual(steps([...curl, [3, "Lower", "Stand tall."]]).at(-1), ["Lower", "Lower slowly. / Stand tall.", 1, 3]);
  // Without a loop the final text stays on screen.
  assert.deepEqual(steps([...curl, [3, "Curl", "Bend."]], false).at(-1), ["Curl", "Bend.", 3, 3]);
});

test("pull-up explanations follow the authored steps and select the figure's right-side guides", () => {
  function lesson(id) {
    const motion = JSON.parse(readFileSync(new URL(`../../motions/${id}.json`, import.meta.url)));
    const steps = learnSteps({ ...motion, phases: motion.keyframes });
    assert.deepEqual(steps.filter(step => step.detail?.lat).map(step => step.label), [id === "pull-up" ? "Pull" : "Draw down"]);
    const guide = motionGuideFor(id);
    const names = new Map([guide, ...guide.alternatives].map(point => [point.moving, point.path]));
    return steps.map(({ start, end, cues, detail }) => [start, end, cues.join(" "), names.get(detail?.landmark)]);
  }
  assert.deepEqual(lesson("scapular-pull-up"), [
    [0, 0.5, "Arms long.", "Right elbow"],
    [0.5, 1.83, "Draw your shoulder blades down.", "Right blade tip"],
    [1.83, 2.67, "Keep still.", "Right blade tip"],
    [2.67, 4.25, "Let your shoulders rise slowly.", "Right blade tip"],
  ]);
  assert.deepEqual(lesson("pull-up"), [
    [0, 0.6, "Shoulders down.", "Right blade tip"],
    [0.6, 1.8, "Drive your elbows down.", "Right elbow"],
    [1.8, 2.5, "Pause.", "Right elbow"],
    [2.5, 4.4, "Straighten your arms. Let your shoulders rise.", "Right elbow"],
  ]);
  const [other] = learnSteps({ id: "push-up", duration_s: 2, phases: [{ t: 0, label: "Lower" }] });
  assert.equal(other.detail, undefined);
});

const clip = new URL("../public/assets/motions/pull-up.glb", import.meta.url);

const needsPlayback = {
  skip: (!existsSync(clip) || !existsSync(chromium.executablePath())) && "requires make build and Playwright Chromium",
};

async function lessonPage(t) {
  const server = await createServer({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
  t.after(() => server.close());
  await server.listen();
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.route("**/api/reviews**", route => route.fulfill({ json: { comments: [], reviewed: [] } }));
  return { page, url: server.resolvedUrls.local[0] };
}

test("phase arrows step through key times that fall between scrubber steps", needsPlayback, async t => {
  const { page, url } = await lessonPage(t);
  await page.addInitScript(() => { WebGL2RenderingContext.prototype.drawElements = () => {}; });
  await page.goto(url + "?motion=backward-crab-walk&t=0");
  const active = page.locator('#phase-markers button[aria-current="step"]');
  const buttons = page.locator("#phase-markers button");
  await active.waitFor();
  const last = await buttons.count() - 1;
  const at = i => page.waitForFunction(i => document.querySelectorAll("#phase-markers button")[i].ariaCurrent === "step", i);
  for (let i = 1; i <= last; i++) { await page.locator("#next-phase").click(); await at(i); }
  for (let i = last - 1; i >= 0; i--) { await page.locator("#previous-phase").click(); await at(i); }
});

test("pull-up lessons restore the original loop on Escape and keep the visible pose for comments", needsPlayback, async t => {
  const { page, url } = await lessonPage(t);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", { value: { writeText: url => { window.copied = url; } } });
  });
  await page.goto(url + "?motion=pull-up&t=1.4&view=front");
  await page.waitForFunction(() => document.querySelector("#scrubber").value === "1.4");
  const loop = page.locator("#btn-loop-phase");
  await loop.click();
  await page.locator("#btn-play").click();
  const time = await page.locator("#scrubber").inputValue();
  await page.locator("#btn-learn").click();
  await page.locator('[data-part="Step"]').click();
  await page.locator("#learn-steps button").nth(1).click();
  const notice = page.getByText("What to notice", { exact: true });
  const guide = page.locator("#learn-guide");
  assert.ok(await guide.isHidden());
  await notice.press("Enter");
  await guide.press("Space");
  assert.equal(await guide.textContent(), "Hide guide");
  await page.getByRole("button", { name: "Replay step" }).click();
  await page.waitForFunction(() => document.querySelector("#learn-replay").textContent === "Pause");
  await page.waitForFunction(() => document.querySelector("#learn-replay").textContent === "Replay");
  assert.equal(await page.locator("#scrubber").inputValue(), "1.8");
  assert.equal(await page.locator("#cue-phase").textContent(), "Pull");
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => document.querySelector("#camera-select").value === "front");
  assert.equal(await page.locator("#scrubber").inputValue(), time);
  assert.equal(await loop.getAttribute("aria-pressed"), "true");
  assert.equal(await page.locator("#btn-play").textContent(), "Play");
  assert.ok(await page.locator("#open-guides").isVisible());

  // A cutaway opened before Learn should still follow the moving shoulder on return.
  await page.locator("#open-shoulder").click();
  await page.locator("#close-anatomy").waitFor();
  await page.locator("#btn-learn").click();
  await page.locator("#learn-close").click();
  async function targetAt(t) {
    return page.evaluate(async time => {
      const slider = document.querySelector("#scrubber");
      slider.value = String(time);
      slider.dispatchEvent(new Event("input", { bubbles: true }));
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      document.querySelector("#btn-copy-link").click();
      return new URL(window.copied).searchParams.get("view").split("_").slice(3);
    }, t);
  }
  const hang = await targetAt(0.15);
  const hold = await targetAt(2);
  assert.ok(Number(hold[1]) > Number(hang[1]) + 0.3, "camera follows the shoulder above standing height");
  assert.deepEqual(await targetAt(0.15), hang, "no drift after seeking back");
  await targetAt(2);
  await page.locator("#canvas-host").press("ArrowRight");
  assert.deepEqual(await targetAt(2), hold, "keyboard orbit keeps the high shoulder centered");
  await page.locator("#close-anatomy").click();

  // A comment should pin the visible step, even if the lesson interrupted playback.
  await page.setViewportSize({ width: 600, height: 800 });
  await page.locator("#open-guides").click();
  const focus = page.locator("#frame-guides");
  assert.equal(await focus.getAttribute("aria-pressed"), "true");
  await page.locator("#btn-play").click();
  await page.locator("#btn-learn").click();
  await page.locator('[data-part="Step"]').click();
  await page.locator("#learn-steps button").nth(1).click();
  await notice.click();
  await guide.click();
  await page.locator("#learn-lat summary").press("Enter");
  const help = page.locator(".lat-help");
  assert.ok(await page.locator("#close-guides").isHidden());
  assert.ok(await help.isVisible());
  assert.match(await help.innerText(), /Hide guide.*What to notice.*Motion guides/);
  await guide.press("Enter");
  assert.ok(await page.locator("#close-guides").isVisible());
  assert.doesNotMatch(await help.innerText(), /Hide guide/);
  await guide.press("Enter");
  await page.waitForFunction(() => document.querySelector("#learn-replay").textContent === "Replay");
  const share = () => page.evaluate(() => {
    document.querySelector("#btn-copy-link").click();
    return window.copied;
  });
  const pose = await share();
  await page.keyboard.press("c");
  await page.locator("#review-text").waitFor();
  assert.equal(await page.locator("#review-context").textContent(), "1.80s · Pull · custom view");
  assert.equal(await page.locator("#btn-play").textContent(), "Play");
  // Restoring the manual blade guide must not reframe the elbow after Learn resizes.
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  assert.equal(await share(), pose);
  assert.equal(await focus.getAttribute("aria-pressed"), "false");
  assert.equal(await page.locator("#guide-landmark").inputValue(), "inferior_angle_R");
});

test("the lat close-up switches sides, yields to the step guide and returns to the saved pose", needsPlayback, async t => {
  const { page, url } = await lessonPage(t);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(url + "?motion=pull-up&t=2.3&view=front");
  const time = page.locator("#scrubber");
  await page.waitForFunction(() => document.querySelector("#scrubber").value === "2.3");
  await page.locator("#btn-learn").click();
  await page.locator('[data-part="Step"]').click();
  assert.equal(await page.locator("#learn-lat").count(), 0);
  await page.locator("#learn-steps button").nth(1).click();
  await page.waitForFunction(() => document.querySelector("#learn-replay").textContent === "Replay");
  const lat = page.locator("#learn-lat");
  assert.equal(await lat.count(), 1);
  await lat.locator("summary").press("Enter");
  const right = lat.getByRole("button", { name: "Right lat" });
  const left = lat.getByRole("button", { name: "Left lat" });
  await right.press("Space");
  await lat.locator('[aria-pressed="true"]').waitFor();
  assert.equal(await right.getAttribute("aria-pressed"), "true");
  const header = await page.locator(".learn-head").boundingBox();
  assert.ok((await page.locator("#learn-heading").boundingBox()).y >= header.y + header.height);
  const replay = await lat.getByRole("button", { name: /Replay step/ }).boundingBox();
  assert.ok(replay.y + replay.height <= (await page.locator(".learn-controls").boundingBox()).y);
  const link = lat.getByRole("link", { name: "Scapular pull-up at 0.5 s (new tab)" });
  assert.equal(await link.count(), 1);
  assert.ok((await link.boundingBox()).height >= 44);
  await left.press("Enter");
  await page.waitForFunction(() => document.querySelector("#learn-lat [aria-pressed=true]")?.textContent === "Left lat");
  assert.equal(await right.getAttribute("aria-pressed"), "false");
  assert.equal(await time.inputValue(), "1.8");
  await page.getByText("What to notice", { exact: true }).click();
  await page.locator("#learn-guide").click();
  assert.equal(await left.getAttribute("aria-pressed"), "false");
  assert.ok(await page.locator(".learn-key").isVisible());
  await left.click();
  await lat.locator('[aria-pressed="true"]').waitFor();
  assert.ok(await page.locator(".learn-key").isHidden());
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => document.querySelector("#camera-select").value === "front");
  assert.equal(await time.inputValue(), "2.3");
  assert.ok(await page.locator("#open-shoulder").isVisible());
});
