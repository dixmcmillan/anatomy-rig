import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { chromium } from "playwright";
import { createServer } from "vite";

const clip = new URL("../public/assets/motions/bodyweight-squat.glb", import.meta.url);

test("the library opens on a guided start and two taps reach a short list", {
  skip: (!existsSync(clip) || !existsSync(chromium.executablePath())) && "requires make build and Playwright Chromium",
}, async t => {
  const server = await createServer({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
  t.after(() => server.close());
  await server.listen();
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const base = server.resolvedUrls.local[0];
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  const loaded = name => page.waitForFunction(title =>
    document.getElementById("active-motion-title").textContent === title && document.getElementById("motion-load-status").hidden, name);
  const cards = page.locator("#library-list .exercise-card");
  const pill = page.locator("#library-count");

  await page.goto(base);
  await loaded("30-Second Chair Stand");
  const start = page.locator("#library-list .guided-start");
  await start.waitFor();
  assert.equal(await cards.count(), 0);
  const total = Number(await pill.innerText());
  assert.ok(total > 600);
  assert.deepEqual(await start.locator("h3").allInnerTexts(), ["What are you working on?", "Or start from a goal"]);
  assert.equal(await start.getByRole("group", { name: "Body area" }).getByRole("button").count(), 8);
  await start.getByRole("button", { name: /^More areas/ }).click();
  assert.ok(await start.getByRole("group", { name: "Body area" }).getByRole("button").count() > 12);
  assert.equal(await page.evaluate(() => document.activeElement.textContent), "Fewer areas");

  // First tap: a body area. Its count is the length of the list it opens.
  const knee = start.getByRole("button", { name: /^Body area: Knee, \d+ clips$/ });
  const kneeCount = Number((await knee.getAttribute("aria-label")).match(/(\d+) clips/)[1]);
  await knee.click();
  assert.equal(await pill.innerText(), `${kneeCount}/${total}`);
  assert.equal(await cards.count(), kneeCount);
  assert.deepEqual(await page.locator("#active-filters button").allInnerTexts(), ["Knee ×"]);
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute("aria-label")), "Remove Knee");

  // Second tap: one of the choices offered above the list, each with the count it leaves.
  const more = page.getByRole("group", { name: "Narrow it down" });
  assert.equal(await more.getByRole("group", { name: "Body area" }).count(), 0);
  const balance = more.getByRole("group", { name: "Goal" }).getByRole("button", { name: /^Goal: Balance, \d+ clips$/ });
  const short = Number((await balance.getAttribute("aria-label")).match(/(\d+) clips/)[1]);
  assert.ok(short > 0 && short <= 12, String(short));
  await balance.click();
  assert.equal(await cards.count(), short);
  assert.deepEqual(await page.locator("#active-filters button").allInnerTexts(), ["Knee ×", "Balance ×"]);
  assert.equal(await page.locator("#open-filters").innerText(), "Filters (2)");
  // The list is short now, so no more choices are pushed.
  assert.equal(await more.count(), 0);

  // Then the figure, playing.
  const name = await cards.first().locator(".exercise-title").innerText();
  await cards.first().click();
  await loaded(name);
  const time = () => page.locator("#scrubber").evaluate(node => Number(node.value));
  const before = await time();
  await page.waitForFunction(was => Number(document.getElementById("scrubber").value) !== was, before);

  // Chips come off one at a time, and Clear all returns to the start with the clip remembered.
  await page.getByRole("button", { name: "Remove Knee" }).click();
  assert.deepEqual(await page.locator("#active-filters button").allInnerTexts(), ["Balance ×"]);
  await page.locator("#clear-filters").click();
  await start.waitFor();
  assert.deepEqual(await start.locator(".recent-row strong").allInnerTexts(), [name]);

  // The whole list is one tap away, and so is the way back.
  await start.getByRole("button", { name: `Browse all ${total} exercises` }).click();
  assert.equal(await cards.count(), total);
  assert.equal(await page.locator("#clear-filters").innerText(), "Back to start");
  await page.locator("#clear-filters").click();
  await start.waitFor();

  // Typing searches as before, over the whole library.
  await page.locator("#library-search").fill("goblet squat");
  assert.ok(await cards.count() > 0 && await cards.count() < 10);
  await page.locator("#library-search").fill("");
  await start.waitFor();

  // Studio keeps its full list, and View returns to the start.
  await page.locator("#mode-studio").click();
  await page.waitForFunction(() => document.getElementById("app").classList.contains("studio-mode"));
  await cards.first().waitFor();
  assert.ok(await cards.count() >= total);
  assert.equal(await start.count(), 0);
  await page.locator("#mode-view").click();
  await start.waitFor();

  // A shared link still opens its clip, time and view. Recents persist in this browser.
  await page.goto(base + "?motion=bodyweight-squat&t=1.5&view=front");
  await loaded("Bodyweight Squat");
  assert.equal(await page.locator("#scrubber").inputValue(), "1.5");
  assert.equal(await page.locator("#camera-select").inputValue(), "front");
  assert.deepEqual(await start.locator(".recent-row strong").allInnerTexts(), ["Bodyweight Squat", name]);
  await start.locator(".recent-row").nth(1).click();
  await loaded(name);

  // On a phone the start sits in the library drawer with search on top and thumb-sized tiles.
  const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await phone.goto(base);
  await phone.waitForFunction(() => document.getElementById("motion-load-status").hidden && !/Loading/.test(document.getElementById("active-motion-title").textContent));
  await phone.locator("#btn-toggle-library").tap();
  const tiles = phone.locator("#panel-drawer .area-tile");
  await tiles.first().waitFor();
  const search = await phone.locator("#library-search").boundingBox();
  const boxes = await tiles.evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().toJSON()));
  assert.ok(boxes.every(box => box.height >= 44 && box.width >= 150 && box.y > search.y), JSON.stringify(boxes[0]));
  const sizes = await phone.locator("#panel-drawer .guided-start button").evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().height));
  assert.ok(sizes.every(height => height >= 44), sizes.join(","));
  await tiles.filter({ hasText: "Knee" }).tap();
  const row = phone.getByRole("group", { name: "Narrow it down" }).getByRole("group", { name: "Goal" });
  assert.ok(await row.evaluate(node => node.scrollWidth > node.clientWidth), "goal choices scroll sideways");
  await row.getByRole("button", { name: /^Goal: Balance/ }).tap();
  await phone.locator("#panel-drawer .exercise-card").first().tap();
  await phone.waitForFunction(() => !document.getElementById("panel-drawer").open);
  const was = await phone.locator("#scrubber").evaluate(node => Number(node.value));
  await phone.waitForFunction(value => Number(document.getElementById("scrubber").value) !== value, was);
});
