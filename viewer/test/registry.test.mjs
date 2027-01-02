import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

import {
  createMotionRegistry,
  heldByEnds,
  parseMotionManifest,
  parseMotionRegistry,
  resolveAssetUrl,
  resolveViewerThemePalette,
  validateMotionManifest,
} from "../dist-lib/registry.js";

const VIEWER_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const REPO_ROOT = path.resolve(VIEWER_DIR, "..");

function makeSampleManifest(overrides = {}) {
  return {
    schema_version: "2.0.0",
    base_figure: "base-figure.glb",
    muscle_mask: "muscle-mask.png",
    muscle_zones: [
      {
        id: "quadriceps_L",
        label: "Quadriceps (Left)",
        group: "Hips & Thighs",
        bone: "thigh_L",
        material: "mat_muscle_quadriceps_L",
      },
      {
        id: "gluteus_maximus_L",
        label: "Gluteus Maximus (Left)",
        group: "Hips & Thighs",
        bone: "pelvis",
        material: "mat_muscle_gluteus_maximus_L",
      },
    ],
    motions: [
      {
        id: "bodyweight-squat",
        name: "Bodyweight Squat",
        description: "Controlled bodyweight squat.",
        glb: "motions/bodyweight-squat.glb",
        fps: 30,
        duration_s: 4.0,
        loop: true,
        ground_contact: "both_feet",
        category: "strength",
        equipment: ["bodyweight"],
        focus: ["lower_body"],
        difficulty: "foundational",
        tags: ["squat"],
        prop: "none",
        recommended_views: ["three_quarter", "side_right"],
        muscles: {
          primary: ["quadriceps_L"],
          secondary: ["gluteus_maximus_L"],
        },
        phases: [
          {
            t: 0.0,
            label: "Setup",
            cue: "Stand tall.",
            active_muscles: { primary: ["quadriceps_L"], secondary: [] },
          },
          {
            t: 2.0,
            label: "Bottom",
            cue: "Sit between knees.",
            active_muscles: { primary: ["quadriceps_L"], secondary: ["gluteus_maximus_L"] },
          },
        ],
      },
    ],
    ...overrides,
  };
}

test("validates slim runtime manifest and legacy manifest with dofs", () => {
  const slim = makeSampleManifest();
  const resSlim = validateMotionManifest(slim);
  assert.equal(resSlim.ok, true);
  const reg = parseMotionRegistry(slim);
  assert.equal(reg.hasMotion("bodyweight-squat"), true);
  assert.equal(reg.hasMotion("missing"), false);
  assert.deepEqual(reg.listMotionIds(), ["bodyweight-squat"]);
  assert.equal(
    reg.resolveMotionGlbUrl("https://cdn.example.com/v0.1.0/", "bodyweight-squat"),
    "https://cdn.example.com/v0.1.0/motions/bodyweight-squat.glb"
  );
  assert.equal(
    reg.resolveMuscleMaskUrl("https://cdn.example.com/v0.1.0"),
    "https://cdn.example.com/v0.1.0/muscle-mask.png"
  );

  const withPoleAndSandbag = makeSampleManifest();
  withPoleAndSandbag.motions[0].apparatus = [
    { id: "support_pole", kind: "pole", position_m: [0.35, -0.5, 0], size_m: [0.028, 0.028, 1.5] },
  ];
  withPoleAndSandbag.motions[0].accessories = [{ kind: "sandbag", attach: "hip_L" }];
  assert.equal(validateMotionManifest(withPoleAndSandbag).ok, true);

  const legacy = makeSampleManifest();
  legacy.motions[0].phases[0].dofs = { hip_flexion_L: 15, knee_flexion_L: 30 };
  assert.equal(validateMotionManifest(legacy).ok, true);
  legacy.motions[0].phases[0].heading_deg = -540;
  assert.equal(validateMotionManifest(legacy).ok, true);
  legacy.motions[0].phases[0].heading_deg = "90";
  assert.equal(validateMotionManifest(legacy).ok, false);
});

test("accepts optional teaching and best_view and rejects malformed ones", () => {
  const doc = makeSampleManifest();
  const [motion] = doc.motions;
  motion.teaching = { status: "reviewed", reviewed_hash: "01234567", mistakes: [{ mistake: "Heels lift.", fix: "Sit back." }] };
  motion.phases[1].best_view = "side_right";
  const entry = parseMotionRegistry(doc).getMotion("bodyweight-squat");
  assert.equal(entry.teaching.mistakes[0].fix, "Sit back.");
  assert.equal(entry.phases[1].best_view, "side_right");

  for (const teaching of [null, {}, { status: "reviewed" }, { status: "draft", watch_for: "Heels" }, { status: "draft", mistakes: [{ mistake: "Heels lift." }] }]) {
    motion.teaching = teaching;
    assert.equal(validateMotionManifest(doc).ok, false, JSON.stringify(teaching));
  }
  delete motion.teaching;
  motion.phases[1].best_view = "under";
  assert.equal(validateMotionManifest(doc).ok, false);
});

test("rejects invalid manifests (duplicate id, bad slug, unknown muscle, out-of-order phases, path traversal)", () => {
  const base = makeSampleManifest();

  const dupMotion = structuredClone(base);
  dupMotion.motions.push(structuredClone(dupMotion.motions[0]));
  assert.equal(validateMotionManifest(dupMotion).ok, false);

  const badSlug = structuredClone(base);
  badSlug.motions[0].id = "Bad_Slug!";
  assert.equal(validateMotionManifest(badSlug).ok, false);

  const unknownMuscle = structuredClone(base);
  unknownMuscle.motions[0].phases[0].active_muscles.primary.push("nonexistent_muscle");
  assert.equal(validateMotionManifest(unknownMuscle).ok, false);

  const badTimes = structuredClone(base);
  badTimes.motions[0].phases[1].t = 0.0;
  assert.equal(validateMotionManifest(badTimes).ok, false);

  const traversal = structuredClone(base);
  traversal.motions[0].glb = "../secret.glb";
  assert.equal(validateMotionManifest(traversal).ok, false);

  for (const badPath of [
    "motions/%2e%2e/%2e%2e/x.glb",
    ".%2e/x.glb",
    "motions/%2fsecret.glb",
    "motions/x.glb\u0000",
    "motions/bad path.glb",
  ]) {
    const m = structuredClone(base);
    m.motions[0].glb = badPath;
    assert.equal(validateMotionManifest(m).ok, false, `Expected manifest rejection for '${badPath}'`);
    assert.throws(() => resolveAssetUrl("https://cdn.example.com/v0.1.0", badPath), /Invalid relative asset path/);
  }
  assert.throws(() => resolveAssetUrl("//evil.com/v0.1.0", "motions/x.glb"), /Protocol-relative/);

  const validApparatus = structuredClone(base);
  validApparatus.motions[0].apparatus = [
    { id: "bench_1", kind: "bench", position_m: [0, 0, 0], size_m: [0.32, 1.15, 0.45], yaw_deg: 0 },
    { id: "slant_1", kind: "slant_board", slope_deg: 20 },
    // An upright backrest for seated work.
    { id: "slant_2", kind: "slant_board", slope_deg: 85 },
  ];
  assert.equal(validateMotionManifest(validApparatus).ok, true);

  for (const badApparatus of [
    { id: "b", kind: "bench", size_m: {} },
    { id: "b", kind: "bench", size_m: [1, -1, 1] },
    { id: "b", kind: "bench", position_m: [1, 2] },
    { id: "b", kind: "bench", yaw_deg: 200 },
    { id: "b", kind: "slant_board", slope_deg: 86 },
  ]) {
    const m = structuredClone(base);
    m.motions[0].apparatus = [badApparatus];
    assert.equal(validateMotionManifest(m).ok, false, `Expected apparatus rejection for ${JSON.stringify(badApparatus)}`);
  }

  assert.throws(() => parseMotionManifest(traversal), /Invalid motion manifest/);
  assert.throws(() => resolveAssetUrl("https://cdn.example.com", "../escape.glb"), /Invalid relative asset path/);
  assert.throws(() => resolveAssetUrl("https://cdn.example.com", "https://evil.test/x.glb"), /Invalid relative asset path/);
  assert.throws(() => createMotionRegistry(base).resolveMotionGlbUrl("/assets", "unknown"), /Unknown motion id/);
});

test("resolveViewerThemePalette exposes Style A2 and dark tokens", () => {
  const a2 = resolveViewerThemePalette("style-a2");
  assert.equal(a2.id, "style-a2");
  assert.equal(a2.backdrop, "#f5f6f8");
  assert.equal(a2.bodyClay, "#beb6ac");
  assert.equal(a2.jointBand, "#2a313d");
  assert.equal(a2.primaryMuscle, "#2850c8");

  assert.equal(resolveViewerThemePalette("light").id, "style-a2");
  const dark = resolveViewerThemePalette("dark");
  assert.equal(dark.id, "dark");
  assert.equal(dark.backdrop, null);
  assert.equal(dark.primaryMuscle, "#f96348");
});

test("dist-lib/registry.js executes completely Three-free in isolated dir without node_modules", () => {
  const registryPath = path.join(VIEWER_DIR, "dist-lib", "registry.js");
  const src = fs.readFileSync(registryPath, "utf-8");
  assert.equal(/\bfrom\s+["']three/.test(src), false, "registry.js must not import three");
  assert.equal(/\bimport\s+["']three/.test(src), false, "registry.js must not import three");

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "anatomy-rig-ssr-"));
  try {
    for (const file of fs.readdirSync(path.join(VIEWER_DIR, "dist-lib"))) {
      if (file.endsWith(".js") && file !== "index.js") {
        fs.copyFileSync(path.join(VIEWER_DIR, "dist-lib", file), path.join(tmpDir, file));
      }
    }
    const copiedRegistryUrl = pathToFileURL(path.join(tmpDir, "registry.js")).href;
    const sampleJson = JSON.stringify(makeSampleManifest());
    const child = spawnSync(
      process.execPath,
      [
        "--input-type=module",
        "-e",
        `import { parseMotionRegistry, resolveViewerThemePalette } from ${JSON.stringify(copiedRegistryUrl)};
         const reg = parseMotionRegistry(${sampleJson});
         if (!reg.hasMotion("bodyweight-squat")) process.exit(2);
         if (resolveViewerThemePalette("style-a2").primaryMuscle !== "#2850c8") process.exit(3);
         console.log("SSR_OK");`,
      ],
      { cwd: tmpDir, encoding: "utf-8" }
    );
    assert.equal(child.status, 0, `Isolated SSR execution failed: ${child.stderr}`);
    assert.match(child.stdout, /SSR_OK/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("packaging & license metadata match release requirements", () => {
  const rootLicense = fs.readFileSync(path.join(REPO_ROOT, "LICENSE"), "utf-8");
  const viewerLicense = fs.readFileSync(path.join(VIEWER_DIR, "LICENSE"), "utf-8");
  assert.equal(viewerLicense, rootLicense);
  assert.match(rootLicense, /MIT License/);
  assert.match(rootLicense, /Dixon McMillan/);

  const pkg = JSON.parse(fs.readFileSync(path.join(VIEWER_DIR, "package.json"), "utf-8"));
  assert.equal(pkg.name, "anatomy-rig-viewer");
  assert.equal("private" in pkg, false);
  assert.equal("dependencies" in pkg, false);
  assert.equal(pkg.license, "MIT");
  assert.ok(pkg.peerDependencies?.three, "three must be in peerDependencies");
  assert.ok(pkg.peerDependencies?.["@types/three"], "@types/three must be in peerDependencies");
  assert.equal(pkg.scripts?.prepack, "npm run build:lib");
  assert.equal(pkg.exports?.["."]?.import, "./dist-lib/index.js");
  assert.equal(pkg.exports?.["./registry"]?.import, "./dist-lib/registry.js");
  assert.equal(pkg.exports?.["./registry"]?.types, "./dist-lib/registry.d.ts");

  const lock = JSON.parse(fs.readFileSync(path.join(VIEWER_DIR, "package-lock.json"), "utf-8"));
  assert.equal(lock.packages?.["node_modules/three"]?.version, "0.186.1");

  const distLibFiles = fs.readdirSync(path.join(VIEWER_DIR, "dist-lib"));
  assert.equal(distLibFiles.includes("assets"), false, "dist-lib must not bundle viewer/public/assets");
  assert.equal(
    distLibFiles.some((f) => f.endsWith(".glb") || f.endsWith(".blend") || f.endsWith(".png")),
    false,
    "dist-lib must contain only JS and .d.ts files"
  );
});

test("emitted .d.ts files type-check cleanly under TypeScript moduleResolution NodeNext", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "anatomy-nodenext-"));
  try {
    const pkgDir = path.join(tmpDir, "node_modules", "anatomy-rig-viewer");
    fs.mkdirSync(pkgDir, { recursive: true });
    fs.copyFileSync(path.join(VIEWER_DIR, "package.json"), path.join(pkgDir, "package.json"));
    fs.cpSync(path.join(VIEWER_DIR, "dist-lib"), path.join(pkgDir, "dist-lib"), { recursive: true });
    fs.symlinkSync(path.join(VIEWER_DIR, "node_modules", "three"), path.join(tmpDir, "node_modules", "three"), "dir");
    fs.mkdirSync(path.join(tmpDir, "node_modules", "@types"), { recursive: true });
    fs.symlinkSync(
      path.join(VIEWER_DIR, "node_modules", "@types", "three"),
      path.join(tmpDir, "node_modules", "@types", "three"),
      "dir"
    );

    fs.writeFileSync(
      path.join(tmpDir, "package.json"),
      JSON.stringify({ name: "nodenext-check", type: "module" })
    );
    fs.writeFileSync(
      path.join(tmpDir, "tsconfig.json"),
      JSON.stringify({
        compilerOptions: {
          strict: true,
          target: "ES2022",
          module: "NodeNext",
          moduleResolution: "NodeNext",
          noEmit: true,
        },
        include: ["consumer.ts"],
      })
    );
    fs.writeFileSync(
      path.join(tmpDir, "consumer.ts"),
      `import { MovementViewer, attachPostMessageBridge, type CaptureSnapshotOptions } from "anatomy-rig-viewer";
import { parseMotionRegistry, resolveViewerThemePalette, type MotionManifest } from "anatomy-rig-viewer/registry";
const opts: CaptureSnapshotOptions = { width: 650, height: 800 };
const palette = resolveViewerThemePalette("style-a2");
export { MovementViewer, attachPostMessageBridge, parseMotionRegistry, opts, palette, type MotionManifest };
`
    );

    const tscBin = path.join(VIEWER_DIR, "node_modules", ".bin", "tsc");
    const res = spawnSync(tscBin, ["-p", path.join(tmpDir, "tsconfig.json")], { encoding: "utf-8" });
    assert.equal(res.status, 0, `NodeNext tsc check failed:\n${res.stdout}\n${res.stderr}`);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("training props accept only compatible attachment points", () => {
  const sample = makeSampleManifest();
  const motion = sample.motions[0];
  motion.apparatus = ["stability_ball", "balance_dome", "balance_platform"].map(kind => ({ kind, id: kind }));
  motion.accessories = [
    { kind: "stability_ball", attach: "between_knees" },
    { kind: "resistance_band", attach: "between_toes" },
    { kind: "slider", attach: "both_feet" },
    { kind: "slider", attach: "both_heels" },
    { kind: "slider", attach: "heel_R" },
    { kind: "resistance_band", attach: "between_forefeet" },
    { kind: "resistance_band", attach: "forefoot_to_hands_L" },
  ];
  assert.deepEqual(parseMotionManifest(sample).motions[0].accessories, motion.accessories);
  for (const [kind, attach] of [
    ["slider", "hand_L"], ["resistance_band", "both_feet"], ["stability_ball", "thighs"],
    ["resistance_band", "heel_R"], ["slider", "between_forefeet"], ["dumbbell", "behind_shins"],
    ["dumbbell", "between_toes"], ["constructor", "hand_R"],
  ]) {
    motion.accessories = [{ kind, attach }];
    assert.equal(validateMotionManifest(sample).ok, false, kind + "/" + attach);
  }
});

test("a dumbbell held by its ends stays one accessory on both hands", () => {
  const sample = makeSampleManifest();
  const held = { kind: "dumbbell", attach: "both_hands", hold: "ends" };
  sample.motions[0].accessories = [held];
  assert.deepEqual(parseMotionManifest(sample).motions[0].accessories, [held]);
  assert.equal(heldByEnds(held), true);
  // Anything else on both hands is still a pair, as older viewers draw this entry.
  for (const other of [{ ...held, hold: undefined }, { ...held, attach: "hand_R" }, { ...held, kind: "kettlebell" }])
    assert.equal(heldByEnds(other), false);
});

test("anchored forefoot and shin straps need a pole", () => {
  for (const attach of ["forefoot_to_pole_L", "forefoot_to_pole_R", "behind_shins"]) {
    const sample = makeSampleManifest();
    const motion = sample.motions[0];
    motion.accessories = [{ kind: "resistance_band", attach }];
    motion.apparatus = [{ id: "seat", kind: "bench" }];
    assert.equal(validateMotionManifest(sample).ok, false);
    motion.apparatus.push({ id: "anchor", kind: "pole" });
    assert.equal(validateMotionManifest(sample).ok, true);
  }
});
