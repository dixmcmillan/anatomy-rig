import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { relative } from "node:path";
import test from "node:test";
import { BoxGeometry, Group, LatheGeometry, Mesh, SphereGeometry, Vector2, Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { bodyKg, exemption, loadReader, nominalKg, softSupports, untensioned } from "./balance.mjs";
import { drift } from "./drift.mjs";

const mm = x => Math.round(x*1000);

test("a carried weight moves the centre of mass and a weight on the floor does not", () => {
  const bell = new Mesh(new BoxGeometry(0.2, 0.2, 0.2));
  const gear = { accessoryBindings: [{ spec: { kind: "kettlebell", attach: "hand_R" }, objs: [bell] }] };
  const loads = loadReader({ prop: "none" }, gear), com = new Vector3(0, 1, 0);
  bell.position.set(-0.82, 0.8, 0);
  bell.updateMatrixWorld();
  assert.equal(loads.add(com, 0.015), nominalKg.kettlebell);
  assert.equal(mm(com.x), mm(-0.82*nominalKg.kettlebell/(bodyKg + nominalKg.kettlebell)));
  bell.position.set(-0.82, 0.1, 0);
  bell.updateMatrixWorld();
  assert.equal(loads.add(com.set(0, 1, 0), 0.015), 0);
  assert.equal(com.x, 0);
  // A band, ball, block or dowel is too light to count.
  assert.equal(loadReader({ prop: "none" }, { accessoryBindings: [{ spec: { kind: "dowel" }, objs: [bell] }] }).kg, 0);
});

test("a pull the scan cannot size exempts a clip, and a rail, ball or band does not", () => {
  const why = more => exemption({ prop: "none", ...more });
  assert.match(why({ prop: "trx" }), /straps/);
  assert.match(why({ prop: "landmine" }), /anchored/);
  assert.match(why({ accessories: [{ kind: "sled" }] }), /sled/);
  assert.match(why({ apparatus: [{ kind: "bar", position_m: [0, 0.4, 0.2] }] }), /holds the legs/);
  assert.equal(why({ apparatus: [{ kind: "bar", position_m: [0, -0.5, 1.1] }] }), undefined);
  for (const kind of ["wall", "pole", "bench", "stability_ball", "foam_roller", "balance_dome", "balance_platform", "slant_board"])
    assert.equal(why({ apparatus: [{ kind }] }), undefined, kind);
  for (const kind of ["dumbbell", "kettlebell", "cane", "thigh_band", "resistance_band", "slider"])
    assert.equal(why({ accessories: [{ kind }] }), undefined, kind);
  assert.equal(why({ prop: "barbell" }), undefined);
  const band = { accessories: [{ kind: "resistance_band" }] };
  assert.ok(untensioned({ ...band, apparatus: [{ kind: "pole" }] }));
  assert.ok(!untensioned(band));
});

test("skin on or inside a ball, and on a roller, counts as touching", () => {
  const ball = new Mesh(new SphereGeometry(0.3, 32, 16)), holder = new Group().add(ball);
  ball.position.set(0, 0.3, 0);
  const roll = new Mesh(new LatheGeometry([[0.54, -0.5], [1, -0.5], [1, 0.5], [0.54, 0.5]].map(([r, y]) => new Vector2(r, y)), 32));
  roll.rotation.z = Math.PI/2;
  roll.scale.set(0.075, 0.45, 0.075);
  roll.position.set(1, 0.075, 0);
  const rollHolder = new Group().add(roll);
  for (const group of [holder, rollHolder]) group.updateMatrixWorld(true);
  const entry = { apparatus: [{ id: "ball", kind: "stability_ball" }, { id: "roller", kind: "foam_roller" }] };
  const [onBall, onRoller] = softSupports(entry, { apparatusGroup: { children: [holder, rollHolder] } }).read(0.015);
  assert.ok(Math.abs(mm(onBall(new Vector3(0, 0.61, 0))) - 10) <= 1);
  assert.ok(onBall(new Vector3(0, 0.5, 0)) < 0);
  assert.equal(mm(onRoller(new Vector3(1.1, 0.16, 0))), 10);
  assert.equal(onRoller(new Vector3(1.3, 0.16, 0)), Infinity);
});

const built = { skip: !existsSync("dist/motions/stability-ball-hover-squat.glb") && "needs built clips" };
const { motions } = existsSync("dist/motions/manifest.json") ? JSON.parse(readFileSync("dist/motions/manifest.json")) : {};
// `bare` takes the apparatus away, with the pins that name it.
function scan(id, bare) {
  const entry = motions.find(m => m.id === id), source = JSON.parse(readFileSync("motions/" + id + ".json"));
  if (!bare) return drift(entry, source);
  const unpinned = { ...source, surface_pins: [], keyframes: source.keyframes.map(k => ({ ...k, surface_pins: [] })) };
  return drift({ ...entry, apparatus: [] }, unpinned);
}
const leads = r => r.events.filter(e => e.kind === "balance");

test("each clip says how its balance was judged", built, async () => {
  const judged = async id => {
    const { balance, rests, carries, caveat } = await scan(id);
    return [balance, rests?.join(" + "), carries?.kg, caveat].filter(x => x !== undefined).join(", ");
  };
  assert.equal(await judged("bodyweight-squat"), "checked, floor");
  assert.equal(await judged("dumbbell-lateral-raise"), "checked, floor, 16");
  assert.equal(await judged("conventional-barbell-deadlift"), "checked, floor, 40");
  assert.equal(await judged("gluteal-foam-roll"), "checked, floor + ball, roller, dome, platform or sloped pad");
  assert.equal(await judged("standing-hip-extension-anterior-pull"), "checked, floor + wall, pole or bar, band pull not counted");
  assert.equal(await judged("trx-suspension-row"), "exempt: suspension straps carry part of the weight");
  assert.equal(await judged("partial-nordic-hamstring-curl"), "exempt: a bar or pad holds the legs down");
  assert.equal(await judged("pull-up"), "exempt: hangs from a bar");
  assert.equal(await judged("spanish-squat"), "exempt: a strap behind the shins holds the sit back");
  assert.equal(await judged("barbell-bench-press"), "checked, floor, 40");
  assert.equal(await judged("low-pogo-hops"), "unknown: in the air whenever still");
});

// The same pose passes with its support and is flagged once the support goes.
test("a ball on a wall and a bench hold up the clips that rest on them", built, async () => {
  for (const [id, name] of [["stability-ball-hover-squat", "body"], ["seated-dumbbell-triceps-extension", "body and load"]]) {
    assert.deepEqual(leads(await scan(id)), [], id);
    const bare = leads(await scan(id, true));
    assert.ok(bare.some(e => e.name === name && e.value > 150), id + " " + JSON.stringify(bare));
  }
});

// Opt in with the clips as they were before #383 and #386, in a directory
// shaped like a checkout: motions/<id>.json and dist/motions/ built from them.
const old = process.env.BALANCE_BASELINE;
test("the weight beside the foot and behind the toes is flagged on the old clips", { skip: !old && "set BALANCE_BASELINE" }, async () => {
  const { motions } = JSON.parse(readFileSync(old + "/dist/motions/manifest.json"));
  const expected = {
    "hip-car": 175.9, "standing-block-hip-abduction": 170.8, "standing-elevated-hip-flexion-lift-off": 147.5,
    "knee-tibial-rotation": 131.5, "standing-ankle-inversion-eversion": 149.5,
    "bent-knee-single-leg-heel-lowering": 137.3, "bent-knee-soleus-raise": 109.8, "single-leg-calf-isometric": 72.1,
    "dumbbell-calf-raise": 76.4, "footwork-toe-articulation": 102.5, "supported-kettlebell-calf-raise": 89.1,
  };
  for (const [id, body] of Object.entries(expected)) {
    const entry = motions.find(m => m.id === id);
    const report = await drift({ ...entry, glb: relative("dist", old + "/dist/" + entry.glb) },
      JSON.parse(readFileSync(old + "/motions/" + id + ".json")));
    const worst = leads(report).reduce((a, b) => b.value > a.value ? b : a, { value: 0 });
    assert.ok(worst.value > 70, id + " reads " + worst.value);
    assert.ok(Math.abs(worst.body - body) < 3, id + " body alone reads " + worst.body + ", not " + body);
  }
});
