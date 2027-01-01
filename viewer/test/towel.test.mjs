import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { Box3, Group, Raycaster, Scene, Vector3 } from "three";
import { createServer } from "vite";
import { MovementViewer } from "../dist-lib/index.js";
import { validateMotionManifest } from "../dist-lib/registry.js";

const vite = await createServer({
  configFile: false, server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true },
});
const { MotionStudio, entryToMotionDocument, serializeMotionDocument, validateImportedMotion } = await vite.ssrLoadModule("/src/studio.ts");
await vite.close();

const root = new URL("../../", import.meta.url);
const read = path => JSON.parse(readFileSync(new URL(path, root)));
const schema = read("schemas/rig-schema.json");
const motions = readdirSync(new URL("motions/", root)).filter(f => f.endsWith(".json")).map(f => read("motions/" + f));
const raise = motions.find(m => m.id === "prone-y-raise");
const part = raise.apparatus.find(a => a.id === "head_towel");
const { look, ...plain } = part;

const viewer = Object.assign(Object.create(MovementViewer.prototype), {
  scene: new Scene(), showProps: true, propGroup: new Group(), apparatusGroup: new Group(),
  accessoryGroup: new Group(), accessoryBindings: [], attachBodySurfaceShader() {},
});
viewer.setupProps();
function draw(apparatus) {
  viewer.setMotionProps({ ...raise, apparatus });
  viewer.updateProps();
  viewer.propGroup.updateMatrixWorld(true);
  return viewer.apparatusGroup.children.map(group => group.children[0]);
}

test("a towel look draws a folded towel and the same part without it draws a block", () => {
  const [towel, block] = draw([part, { ...plain, id: "block" }]);
  assert.equal(towel.name, "folded-towel");
  assert.equal(block.geometry.type, "ExtrudeGeometry");
  assert.deepEqual(viewer.getProps().map(p => p.label), ["Folded towel", "Block (Yoga block)"]);
  // The Props control still works, and dropping the look brings the block back.
  viewer.setPropVisible("apparatus:head_towel", false);
  assert.deepEqual(viewer.apparatusGroup.children.map(g => g.visible), [false, true]);
  assert.equal(draw([plain])[0].geometry.type, "ExtrudeGeometry");
  assert.equal(draw([{ ...part, look: "later-look" }])[0].geometry.type, "ExtrudeGeometry");
});

test("the towel fills the block it stands for, with a flat top where the forehead rests", () => {
  for (const size_m of [part.size_m, [0.3, 0.2, 0.05], [0.2, 0.05, 0.12]]) {
    const [mesh] = draw([{ ...part, size_m }]), [w, d, h] = size_m, [x, y, z] = part.position_m;
    const box = new Box3().setFromObject(mesh, true);
    const block = new Box3(new Vector3(x - w / 2, z, -y - d / 2), new Vector3(x + w / 2, z + h, -y + d / 2));
    for (const end of ["min", "max"]) assert.ok(box[end].distanceTo(block[end]) < 0.0005, size_m + " " + end);
    if (size_m !== part.size_m) continue;
    // The brow meets the near edge of the towel, within 30 mm of the middle.
    for (const across of [-0.03, 0, 0.03]) for (const deep of [-0.049, 0, 0.03]) {
      const ray = new Raycaster(new Vector3(x + across, 1, -y + deep), new Vector3(0, -1, 0));
      const top = ray.intersectObject(mesh)[0].point.y;
      assert.ok(Math.abs(top - z - h) < 0.0005, `top ${top} at ${across}, ${deep}`);
    }
  }
});

test("every clip with its forehead on a folded towel draws one", () => {
  const drawn = motions.filter(m => m.apparatus?.some(a => a.look === "towel")).map(m => m.id);
  const said = motions.filter(m => /forehead on a folded towel/.test(m.teaching?.setup)).map(m => m.id);
  const named = motions.filter(m => m.apparatus?.some(a => a.id === "head_towel")).map(m => m.id);
  assert.ok(drawn.length);
  assert.deepEqual(drawn, named);
  assert.ok(said.every(id => drawn.includes(id)));
});

test("Studio keeps the look and rejects it on other parts, while the registry lets new looks through", () => {
  const entry = { ...raise, glb: "clip.glb", phases: raise.keyframes };
  const imported = validateImportedMotion(raise, schema);
  assert.ok(imported.ok, JSON.stringify(imported.errors));
  for (const doc of [imported.motion, entryToMotionDocument(entry)])
    assert.deepEqual(JSON.parse(serializeMotionDocument(doc)).apparatus, raise.apparatus);
  for (const bad of [{ ...part, look: "silk" }, { ...part, kind: "box" }])
    assert.equal(validateImportedMotion({ ...raise, apparatus: [bad] }, schema).ok, false);
  // One unknown look must never reject a whole library.
  const result = validateMotionManifest({ schema_version: schema.schema_version, base_figure: "base.glb",
    muscle_zones: schema.muscle_zones, motions: [{ ...entry, apparatus: [{ ...part, look: "later-look" }] }] });
  assert.ok(result.ok, JSON.stringify(result.errors));
});

test("Studio names the towel in its part menu and pin list, and a plain block by its own name", () => {
  // Just enough of a page to read the menus Studio builds.
  const element = tag => ({ tag, children: [], style: {}, classList: { add() {}, toggle() {} }, setAttribute() {}, addEventListener() {},
    append(...kids) { this.children.push(...kids); }, appendChild(kid) { this.children.push(kid); },
    set innerHTML(_) { this.children = []; } });
  const selects = node => node.tag === "select" ? [node] : node.children.flatMap(selects);
  const chosen = host => selects(host).map(menu => menu.children.find(option => option.value === menu.value)?.textContent);
  globalThis.document = { createElement: element, activeElement: null };
  try {
    const studio = Object.assign(Object.create(MotionStudio.prototype), { selectedKfIndex: 0, callbacks: {},
      apparatusSignature: "", surfacePinsSignature: "", apparatusCardRefs: [], surfacePinRowRefs: [],
      apparatusListHostEl: element("div"), surfacePinsListHostEl: element("div") });
    const surface_pins = [{ effector: "hand_L", surface: part.id, contact: "palm" }];
    for (const [shown, name] of [[part, "Folded towel"], [plain, "Yoga Block"], [part, "Folded towel"], [{ ...plain, kind: "box" }, "Box"]]) {
      studio.activeDraft = { ...raise, apparatus: [shown], surface_pins };
      studio.syncApparatusSection();
      studio.syncSurfacePinsSection();
      assert.equal(chosen(studio.apparatusListHostEl)[0], name);
      assert.equal(chosen(studio.surfacePinsListHostEl)[0], `head_towel (${name})`);
    }
  } finally {
    delete globalThis.document;
  }
});
