import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "vite";
import { MovementViewer } from "../dist-lib/index.js";

test("both figures keep the last valid finish and return independent values", async () => {
  const vite = await createServer({
    configFile: false, server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true },
  });
  const { SurfaceStyle } = await vite.ssrLoadModule("/src/appearance.ts").finally(() => vite.close());
  const figure = () => Object.assign(Object.create(MovementViewer.prototype), { surface: new SurfaceStyle() });
  const a = figure(), b = figure();
  assert.deepEqual(a.getFigureAppearance(), { finish: "clay" });
  a.comparison = { other: b };
  a.setFigureAppearance({ finish: "training" });
  const expected = { finish: "training", tone: "copper", kit: "ocean" };
  assert.deepEqual(b.getFigureAppearance(), expected);
  b.getFigureAppearance().tone = "sand";
  for (const invalid of [{ finish: "unknown" }, { tone: "toString" }, { kit: "unknown" }]) {
    assert.throws(() => a.setFigureAppearance({ ...expected, ...invalid }), RangeError);
    assert.deepEqual(a.getFigureAppearance(), expected);
    assert.deepEqual(b.getFigureAppearance(), expected);
  }
});
