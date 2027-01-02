import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { chromium } from "playwright";
import { createServer } from "vite";

const clip = new URL("../public/assets/motions/kettlebell-goblet-squat.glb", import.meta.url);

test("the embeddable picker offers best matches, narrows with filters and returns the choice", {
  skip: (!existsSync(clip) || !existsSync(chromium.executablePath())) && "requires make build and Playwright Chromium",
}, async t => {
  const server = await createServer({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
  t.after(() => server.close());
  await server.listen();
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const url = server.resolvedUrls.local[0] + "picker.html?exercise=Goblet%20Squat";

  const page = await browser.newPage({ viewport: { width: 1280, height: 860 } });
  await page.goto(url);
  const picker = page.getByRole("region", { name: "Pick a 3D clip" });
  const best = picker.getByRole("list").first().getByRole("listitem");
  await best.first().waitFor();
  assert.equal(await best.count(), 3);
  assert.match(await best.first().innerText(), /Kettlebell Goblet Squat \(Banded\)\s+Closest name match/);
  // The first match is selected and previewed without a tap.
  assert.equal(await best.first().getByRole("button", { pressed: true }).count(), 1);
  await picker.getByRole("button", { name: "Pause" }).waitFor();

  // Filters are visible, carry counts and combine with the search text.
  const count = picker.getByRole("status");
  assert.match(await count.innerText(), /^All \d+ clips$/);
  const knee = picker.getByRole("button", { name: /^Body area: Knee, \d+ clips$/ });
  const expected = Number((await knee.getAttribute("aria-label")).match(/(\d+) clips/)[1]);
  await knee.click();
  assert.equal(await count.innerText(), `${expected} clips`);
  assert.equal(await knee.getAttribute("aria-pressed"), "true");
  await picker.getByRole("searchbox", { name: "Search clips" }).fill("step down");
  const results = picker.getByRole("list").nth(1).getByRole("listitem");
  assert.ok(await results.count() > 0 && await results.count() < expected);
  await picker.getByRole("button", { name: "Remove filter Knee" }).click();
  assert.equal(await knee.getAttribute("aria-pressed"), "false");

  // One tap on a row returns that clip with its own defaults.
  await results.filter({ hasText: "Forward Step Down" }).getByRole("button", { name: "Use Forward Step Down" }).click();
  assert.match(await page.locator("#choice").innerText(), /Chosen: Forward Step Down \(forward-step-down\), camera \w+, start phase 1 at 0 s, speed 1×/);

  // The collapsed options travel with the selected clip.
  await picker.getByText("Camera, start and speed").click();
  await picker.getByLabel("Camera").selectOption("back");
  await picker.getByLabel("Start at").selectOption("1");
  await picker.getByLabel("Speed").selectOption("0.5");
  await picker.getByRole("button", { name: "Use Kettlebell Goblet Squat (Banded)" }).first().click();
  assert.match(await page.locator("#choice").innerText(),
    /Chosen: Kettlebell Goblet Squat \(Banded\) \(kettlebell-goblet-squat\), camera back, start phase 2 at [\d.]+ s, speed 0\.5×/);

  // A phone gets a full-height sheet, two best matches and touch targets of at least 44 px.
  const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await phone.goto(url);
  const sheet = phone.getByRole("region", { name: "Pick a 3D clip" });
  const phoneBest = sheet.getByRole("list").first().getByRole("listitem");
  await phoneBest.first().waitFor();
  assert.equal(await phoneBest.count(), 2);
  const box = await sheet.boundingBox();
  assert.deepEqual([box.x, box.y, box.width, box.height], [0, 0, 390, 844]);
  const sizes = await sheet.locator("button, input, select, summary").evaluateAll(nodes =>
    nodes.filter(node => node.offsetParent).map(node => [node.textContent.trim().slice(0, 24), Math.round(node.getBoundingClientRect().height)]));
  assert.ok(sizes.length > 10);
  assert.deepEqual(sizes.filter(([, height]) => height < 44), []);
  // The chips of one filter stay on one line and scroll sideways.
  const area = sheet.getByRole("group", { name: "Body area" });
  assert.ok(await area.evaluate(node => node.scrollWidth > node.clientWidth && node.clientHeight < 70));
  await sheet.getByRole("button", { name: "Close", exact: true }).tap();
  await phone.getByRole("region", { name: "Pick a 3D clip" }).waitFor({ state: "detached" });
});
