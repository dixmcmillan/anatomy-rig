import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  buildUploadPlan,
  collectPublishBundle,
  parseArgs,
  publishR2Assets,
  validateCorsConfig,
} from "../../scripts/publish_r2_assets.mjs";

const VIEWER_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const REPO_ROOT = path.resolve(VIEWER_DIR, "..");
const REAL_CORS_FILE = path.join(REPO_ROOT, "config", "r2-cors.json");
const PUBLISH_SCRIPT = path.join(REPO_ROOT, "scripts", "publish_r2_assets.mjs");

function createSyntheticDistFixture({ withDofs = false, omitGlb = false } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "anatomy-rig-r2-"));
  fs.mkdirSync(path.join(dir, "motions"), { recursive: true });

  // Fake valid headers: glTF binary magic ("glTF") and PNG magic bytes
  fs.writeFileSync(path.join(dir, "base-figure.glb"), Buffer.from("glTF\x02\x00\x00\x00", "latin1"));
  fs.writeFileSync(path.join(dir, "base-figure.blend"), Buffer.from("BLENDER_SHOULD_NOT_UPLOAD"));
  fs.writeFileSync(path.join(dir, "rig-schema.json"), "{}");
  fs.writeFileSync(
    path.join(dir, "muscle-mask.png"),
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00])
  );
  if (!omitGlb) {
    fs.writeFileSync(path.join(dir, "motions", "bodyweight-squat.glb"), Buffer.from("glTF\x02\x00\x00\x00", "latin1"));
  }

  const phase = {
    t: 0,
    label: "Start",
    cue: "Stand tall.",
    best_view: "side_right",
    active_muscles: { primary: ["quadriceps_L"], secondary: [] },
  };
  if (withDofs) {
    phase.dofs = { knee_flexion_L: 10 };
  }

  const manifest = {
    schema_version: "2.0.0",
    base_figure: "base-figure.glb",
    muscle_mask: "muscle-mask.png",
    muscle_zones: [{ id: "quadriceps_L", label: "Quadriceps", bone: "thigh_L", material: "mat_quad" }],
    motions: [
      {
        id: "bodyweight-squat",
        name: "Bodyweight Squat",
        description: "Squat",
        glb: "motions/bodyweight-squat.glb",
        fps: 30,
        duration_s: 4.0,
        loop: true,
        recommended_views: ["three_quarter"],
        muscles: { primary: ["quadriceps_L"], secondary: [] },
        phases: [phase],
      },
    ],
  };
  fs.writeFileSync(path.join(dir, "motions", "manifest.json"), JSON.stringify(manifest, null, 2));
  return dir;
}

test("validates repository config/r2-cors.json and rejects invalid CORS configs", () => {
  const parsed = validateCorsConfig(REAL_CORS_FILE);
  assert.ok(Array.isArray(parsed.rules) && parsed.rules.length >= 1);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "anatomy-rig-cors-"));
  try {
    const noGetPath = path.join(tmpDir, "no-get.json");
    fs.writeFileSync(
      noGetPath,
      JSON.stringify({ rules: [{ allowed: { origins: ["*"], methods: ["HEAD"] } }] })
    );
    assert.throws(() => validateCorsConfig(noGetPath), /both GET and HEAD/);

    const pascalPath = path.join(tmpDir, "pascal.json");
    fs.writeFileSync(
      pascalPath,
      JSON.stringify({ rules: [{ AllowedOrigins: ["*"], AllowedMethods: ["GET", "HEAD"] }] })
    );
    assert.throws(() => validateCorsConfig(pascalPath), /PascalCase/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("collectPublishBundle & buildUploadPlan exclude .blend/.schema and order manifest last", async () => {
  const distDir = createSyntheticDistFixture();
  try {
    const bundle = collectPublishBundle(distDir);
    const rels = bundle.assets.map((a) => a.relativePath);
    assert.deepEqual(rels, [
      "base-figure.glb",
      "motions/bodyweight-squat.glb",
      "motions/manifest.json",
      "muscle-mask.png",
    ]);

    const opts = parseArgs([
      "--dist-dir",
      distDir,
      "--version",
      "v0.2.0",
      "--bucket",
      "test-r2-bucket",
      "--latest-prefix",
      "stable",
      "--dry-run",
    ]);
    const plan = buildUploadPlan(bundle, opts);
    assert.equal(plan.prefixes.length, 2);
    assert.equal(plan.prefixes[0].prefix, "v0.2.0");
    assert.equal(plan.prefixes[0].cacheControl, "public, max-age=31536000, immutable");
    assert.equal(plan.prefixes[1].prefix, "stable");
    assert.equal(plan.prefixes[1].cacheControl, "public, max-age=300, stale-while-revalidate=86400");

    for (const p of plan.prefixes) {
      const last = p.orderedUploads[p.orderedUploads.length - 1];
      assert.equal(last.relativePath, "motions/manifest.json");
      assert.ok(last.key.endsWith("/motions/manifest.json"));
    }

    const cli = spawnSync(
      process.execPath,
      [PUBLISH_SCRIPT, "--dist-dir", distDir, "--version", "0.2.0", "--bucket", "test-r2-bucket", "--dry-run"],
      { encoding: "utf-8" }
    );
    assert.equal(cli.status, 0, cli.stderr);
    assert.match(cli.stdout, /DRY RUN bucket=test-r2-bucket version=v0\.2\.0 files=4/);

    const noLatestOpts = parseArgs([
      "--dist-dir",
      distDir,
      "--version",
      "0.2.0",
      "--bucket",
      "test-r2-bucket",
      "--no-latest",
      "--dry-run",
    ]);
    const noLatestPlan = buildUploadPlan(bundle, noLatestOpts);
    assert.equal(noLatestPlan.prefixes.length, 1);

    const invoked = [];
    const liveOpts = parseArgs([
      "--dist-dir",
      distDir,
      "--version",
      "0.2.0",
      "--bucket",
      "test-r2-bucket",
      "--no-latest",
    ]);
    await publishR2Assets(liveOpts, {
      log: () => {},
      execWrangler: async (_bin, args) => {
        invoked.push(args);
        if (args[2] === "get") {
          throw new Error("The specified key does not exist.");
        }
        return { stdout: "", stderr: "" };
      },
    });
    assert.equal(invoked[0][0], "r2");
    assert.equal(invoked[0][1], "bucket");
    assert.equal(invoked[0][2], "info");
    assert.equal(invoked[1][2], "get");
    assert.equal(invoked[2][2], "cors");
    assert.equal(invoked[invoked.length - 1][3], "test-r2-bucket/v0.2.0/motions/manifest.json");
  } finally {
    fs.rmSync(distDir, { recursive: true, force: true });
  }
});

test("enforces immutable version protection, reserves version-shaped aliases, and blocks encoded traversal", async () => {
  assert.throws(
    () => parseArgs(["--version", "0.2.0", "--bucket", "b", "--latest-prefix", "v0.1.0"]),
    /version-shaped prefix/
  );

  const distDir = createSyntheticDistFixture();
  try {
    const manifestPath = path.join(distDir, "motions", "manifest.json");
    const baseManifest = JSON.parse(fs.readFileSync(manifestPath, "utf-8"));

    // Reject percent-encoded traversal in manifest glb path
    const encodedTraversal = structuredClone(baseManifest);
    encodedTraversal.motions[0].glb = "motions/%2e%2e/x.glb";
    fs.writeFileSync(manifestPath, JSON.stringify(encodedTraversal));
    assert.throws(() => collectPublishBundle(distDir), /invalid glb path/);
    fs.writeFileSync(manifestPath, JSON.stringify(baseManifest));

    const opts = parseArgs(["--dist-dir", distDir, "--version", "0.2.0", "--bucket", "test-r2-bucket", "--no-latest"]);

    // Reject live publish immediately if bucket verification fails (never proceed to get/put)
    const bucketCheckCalls = [];
    await assert.rejects(
      () =>
        publishR2Assets(opts, {
          log: () => {},
          execWrangler: async (_bin, args) => {
            bucketCheckCalls.push(args);
            if (args[1] === "bucket" && args[2] === "info") {
              throw new Error("The specified bucket does not exist.");
            }
            if (args[2] === "get") {
              throw new Error("The specified key does not exist.");
            }
            return { stdout: "", stderr: "" };
          },
        }),
      /Failed to verify R2 bucket/
    );
    assert.equal(bucketCheckCalls.length, 1);
    assert.equal(bucketCheckCalls[0][1], "bucket");
    assert.equal(bucketCheckCalls[0][2], "info");

    // Reject live publish if version already exists without --force
    await assert.rejects(
      () =>
        publishR2Assets(opts, {
          log: () => {},
          execWrangler: async () => ({ stdout: "{}", stderr: "" }),
        }),
      /immutable release/
    );

    // Propagate unexpected auth/network/non-key errors during immutability probe without uploading
    for (const errMsg of [
      "Authentication error: invalid API token",
      "account not found",
      "bucket not found",
      "The specified bucket does not exist",
      "wrangler: command not found",
      "404 Not Found",
    ]) {
      const uploadCalls = [];
      await assert.rejects(
        () =>
          publishR2Assets(opts, {
            log: () => {},
            execWrangler: async (_bin, args) => {
              if (args[1] === "bucket" && args[2] === "info") return { stdout: "{}", stderr: "" };
              if (args[2] === "get") throw new Error(errMsg);
              uploadCalls.push(args);
              return { stdout: "", stderr: "" };
            },
          }),
        /Failed to verify immutable prefix/
      );
      assert.equal(uploadCalls.length, 0, `expected zero uploads for error '${errMsg}'`);
    }

    // Accept specific missing-key messages during immutability probe
    for (const missingMsg of [
      "The specified key does not exist.",
      "NoSuchKey: The specified key does not exist.",
      "API error [code: 10007]",
    ]) {
      const calls = [];
      await publishR2Assets(opts, {
        log: () => {},
        execWrangler: async (_bin, args) => {
          calls.push(args);
          if (args[2] === "get") throw new Error(missingMsg);
          return { stdout: "", stderr: "" };
        },
      });
      assert.ok(calls.some((a) => a[2] === "put"), `expected uploads for '${missingMsg}'`);
    }

    // Allow overwrite when --force is passed
    const forceCalls = [];
    const forceOpts = parseArgs([
      "--dist-dir",
      distDir,
      "--version",
      "0.2.0",
      "--bucket",
      "test-r2-bucket",
      "--no-latest",
      "--force",
    ]);
    await publishR2Assets(forceOpts, {
      log: () => {},
      execWrangler: async (_bin, args) => {
        forceCalls.push(args);
        return { stdout: "", stderr: "" };
      },
    });
    assert.equal(forceCalls.some((a) => a[2] === "get"), false);
  } finally {
    fs.rmSync(distDir, { recursive: true, force: true });
  }
});

test("supports --alias-only retry by promoting committed R2 bytes directly without reading local dist/", async () => {
  assert.throws(
    () => parseArgs(["--version", "0.2.0", "--bucket", "b", "--alias-only", "--no-latest"]),
    /--alias-only cannot be combined with --no-latest/
  );

  const distDir = createSyntheticDistFixture();
  try {
    const manifestJson = fs.readFileSync(path.join(distDir, "motions", "manifest.json"), "utf-8");
    const committedGlb = Buffer.from("glTF\x02\x00\x00\x00COMMITTED_BASE_BYTES", "latin1");
    const committedMotionGlb = Buffer.from("glTF\x02\x00\x00\x00COMMITTED_SQUAT_BYTES", "latin1");
    const committedMaskPng = Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      Buffer.from("COMMITTED_PNG"),
    ]);

    const remoteObjects = new Map([
      ["v0.2.0/motions/manifest.json", Buffer.from(manifestJson, "utf-8")],
      ["v0.2.0/base-figure.glb", committedGlb],
      ["v0.2.0/muscle-mask.png", committedMaskPng],
      ["v0.2.0/motions/bodyweight-squat.glb", committedMotionGlb],
    ]);

    // Modify local dist/ assets and confirm --alias-only ignores local bytes & works with nonexistent --dist-dir
    fs.writeFileSync(path.join(distDir, "base-figure.glb"), Buffer.from("glTF\x02\x00\x00\x00STALE_LOCAL", "latin1"));
    const aliasOpts = parseArgs([
      "--dist-dir",
      path.join(distDir, "does-not-exist"),
      "--version",
      "0.2.0",
      "--bucket",
      "test-r2-bucket",
      "--alias-only",
    ]);

    const calls = [];
    const uploadedBytes = new Map();
    const stagedFilesSeen = [];
    const plan = await publishR2Assets(aliasOpts, {
      log: () => {},
      execWrangler: async (_bin, args) => {
        calls.push(args);
        if (args[1] === "bucket" && args[2] === "info") {
          return { stdout: "{}", stderr: "" };
        }
        if (args[1] === "object" && args[2] === "get") {
          const fullKey = args[3];
          const relKey = fullKey.replace(/^test-r2-bucket\//, "");
          const fileFlagIdx = args.indexOf("--file");
          assert.notEqual(fileFlagIdx, -1);
          const outFile = args[fileFlagIdx + 1];
          stagedFilesSeen.push(outFile);
          const data = remoteObjects.get(relKey);
          if (!data) {
            throw new Error("The specified key does not exist.");
          }
          fs.mkdirSync(path.dirname(outFile), { recursive: true });
          fs.writeFileSync(outFile, data);
          return { stdout: "", stderr: "" };
        }
        if (args[1] === "object" && args[2] === "put") {
          const relKey = args[3].replace(/^test-r2-bucket\//, "");
          const localFile = args[args.indexOf("--file") + 1];
          uploadedBytes.set(relKey, fs.readFileSync(localFile));
          return { stdout: "", stderr: "" };
        }
        return { stdout: "", stderr: "" };
      },
    });
    assert.equal(plan.aliasOnly, true);
    assert.equal(plan.prefixes.length, 1);
    assert.equal(plan.prefixes[0].prefix, "latest");

    assert.equal(calls[0][1], "bucket");
    assert.equal(calls[0][2], "info");
    const putKeys = calls.filter((a) => a[2] === "put").map((a) => a[3]);
    assert.ok(putKeys.every((k) => k.startsWith("test-r2-bucket/latest/")));
    assert.equal(putKeys.some((k) => k.startsWith("test-r2-bucket/v0.2.0/")), false);
    assert.equal(putKeys[putKeys.length - 1], "test-r2-bucket/latest/motions/manifest.json");

    // Promoted bytes match committed R2 objects rather than modified local dist/
    assert.equal(Buffer.compare(uploadedBytes.get("latest/base-figure.glb"), committedGlb), 0);
    assert.equal(Buffer.compare(uploadedBytes.get("latest/muscle-mask.png"), committedMaskPng), 0);
    assert.equal(Buffer.compare(uploadedBytes.get("latest/motions/bodyweight-squat.glb"), committedMotionGlb), 0);
    assert.equal(Buffer.compare(uploadedBytes.get("latest/motions/manifest.json"), Buffer.from(manifestJson, "utf-8")), 0);
    for (const stagedPath of stagedFilesSeen) {
      assert.equal(fs.existsSync(stagedPath), false, `expected staged path to be cleaned up: ${stagedPath}`);
    }

    // Rejects --alias-only when committed version manifest does not exist yet
    await assert.rejects(
      () =>
        publishR2Assets(aliasOpts, {
          log: () => {},
          execWrangler: async (_bin, args) => {
            if (args[1] === "bucket" && args[2] === "info") return { stdout: "{}", stderr: "" };
            if (args[2] === "get") throw new Error("NoSuchKey");
            return { stdout: "", stderr: "" };
          },
        }),
      /is not published in/
    );

    // Rejects --alias-only with zero uploads when a referenced committed asset in R2 is missing or corrupt, and cleans up stage dir
    const failedStagedPaths = [];
    const failedPutCalls = [];
    await assert.rejects(
      () =>
        publishR2Assets(aliasOpts, {
          log: () => {},
          execWrangler: async (_bin, args) => {
            if (args[1] === "bucket" && args[2] === "info") return { stdout: "{}", stderr: "" };
            if (args[2] === "get") {
              const relKey = args[3].replace(/^test-r2-bucket\//, "");
              const outFile = args[args.indexOf("--file") + 1];
              failedStagedPaths.push(outFile);
              if (relKey === "v0.2.0/motions/manifest.json") {
                fs.mkdirSync(path.dirname(outFile), { recursive: true });
                fs.writeFileSync(outFile, manifestJson);
                return { stdout: "", stderr: "" };
              }
              if (relKey === "v0.2.0/muscle-mask.png") {
                fs.mkdirSync(path.dirname(outFile), { recursive: true });
                fs.writeFileSync(outFile, Buffer.from("NOT_A_PNG"));
                return { stdout: "", stderr: "" };
              }
              throw new Error("NoSuchKey");
            }
            if (args[2] === "put" || (args[1] === "bucket" && args[2] === "cors")) {
              failedPutCalls.push(args);
            }
            return { stdout: "", stderr: "" };
          },
        }),
      /NoSuchKey|Invalid PNG/
    );
    assert.equal(failedPutCalls.length, 0);
    for (const stagedPath of failedStagedPaths) {
      assert.equal(fs.existsSync(stagedPath), false, `expected failed staged path to be cleaned up: ${stagedPath}`);
    }
  } finally {
    fs.rmSync(distDir, { recursive: true, force: true });
  }
});

test("--alias-only waits for in-flight downloads, stops queued work, and removes staging dir without races on error", async () => {
  const distDir = createSyntheticDistFixture();
  try {
    const manifestJson = fs.readFileSync(path.join(distDir, "motions", "manifest.json"), "utf-8");
    const opts = parseArgs([
      "--dist-dir",
      path.join(distDir, "does-not-exist"),
      "--version",
      "0.2.0",
      "--bucket",
      "test-r2-bucket",
      "--alias-only",
      "--concurrency",
      "2",
    ]);

    let resolveSlowDownload;
    let slowDownloadStarted = false;
    const slowDownloadGate = new Promise((resolve) => {
      resolveSlowDownload = resolve;
    });
    let notifySlowStarted;
    const slowStartedPromise = new Promise((resolve) => {
      notifySlowStarted = resolve;
    });

    const requestedAssetKeys = [];
    const writeCallsAfterFail = [];
    let stagedStageDir = null;
    let settled = false;

    const runPromise = publishR2Assets(opts, {
      log: () => {},
      execWrangler: async (_bin, args) => {
        if (args[1] === "bucket" && args[2] === "info") {
          return { stdout: "{}", stderr: "" };
        }
        if (args[1] === "object" && args[2] === "get") {
          const relKey = args[3].replace(/^test-r2-bucket\//, "");
          const outFile = args[args.indexOf("--file") + 1];
          if (relKey === "v0.2.0/motions/manifest.json") {
            stagedStageDir = path.dirname(path.dirname(outFile));
            fs.mkdirSync(path.dirname(outFile), { recursive: true });
            fs.writeFileSync(outFile, manifestJson);
            return { stdout: "", stderr: "" };
          }
          requestedAssetKeys.push(relKey);
          if (relKey === "v0.2.0/base-figure.glb") {
            throw new Error("simulated download failure");
          }
          if (relKey === "v0.2.0/motions/bodyweight-squat.glb") {
            slowDownloadStarted = true;
            notifySlowStarted();
            await slowDownloadGate;
            fs.mkdirSync(path.dirname(outFile), { recursive: true });
            fs.writeFileSync(outFile, Buffer.from("glTF\x02\x00\x00\x00", "latin1"));
            return { stdout: "", stderr: "" };
          }
          fs.mkdirSync(path.dirname(outFile), { recursive: true });
          fs.writeFileSync(outFile, Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
          return { stdout: "", stderr: "" };
        }
        writeCallsAfterFail.push(args);
        return { stdout: "", stderr: "" };
      },
    }).finally(() => {
      settled = true;
    });

    await slowStartedPromise;
    await new Promise((r) => setTimeout(r, 20));
    assert.equal(slowDownloadStarted, true);
    assert.equal(settled, false, "publishR2Assets must wait for in-flight worker before rejecting");
    assert.ok(stagedStageDir && fs.existsSync(stagedStageDir));

    resolveSlowDownload();
    await assert.rejects(() => runPromise, /simulated download failure/);

    await new Promise((r) => setTimeout(r, 20));
    assert.equal(fs.existsSync(stagedStageDir), false, "staging dir must be deleted after all workers settle");
    assert.equal(
      requestedAssetKeys.includes("v0.2.0/muscle-mask.png"),
      false,
      "queued asset #3 must not start after earlier worker failed"
    );
    assert.equal(writeCallsAfterFail.length, 0);
  } finally {
    fs.rmSync(distDir, { recursive: true, force: true });
  }
});

test("rejects bloated manifest with dofs and missing referenced GLB", () => {
  const withDofsDir = createSyntheticDistFixture({ withDofs: true });
  try {
    assert.throws(() => collectPublishBundle(withDofsDir), /authoring 'dofs'/);
  } finally {
    fs.rmSync(withDofsDir, { recursive: true, force: true });
  }

  const missingGlbDir = createSyntheticDistFixture({ omitGlb: true });
  try {
    assert.throws(() => collectPublishBundle(missingGlbDir), /Missing referenced runtime asset/);
  } finally {
    fs.rmSync(missingGlbDir, { recursive: true, force: true });
  }
});

function fixtureGlb(data, bufferViews, geometry = [0]) {
  const json = Buffer.from(JSON.stringify({
    asset: { version: "2.0" }, buffers: [{ byteLength: data.length }], bufferViews,
    accessors: bufferViews.map((_, bufferView) => ({ bufferView })),
    meshes: [{ primitives: [{ attributes: Object.fromEntries(geometry.map(i => ["A" + i, i])) }] }],
  }));
  const padded = Buffer.alloc(Math.ceil(json.length / 4) * 4, 0x20);
  json.copy(padded);
  const words = (values) => {
    const buffer = Buffer.alloc(values.length * 4);
    values.forEach((n, i) => buffer.writeUInt32LE(n, i * 4));
    return buffer;
  };
  return Buffer.concat([
    words([0x46546c67, 2, 28 + padded.length + data.length, padded.length, 0x4e4f534a]),
    padded, words([data.length, 0x004e4942]), Buffer.from(data),
  ]);
}

test("shared geometry publishes before clips, preserves buffer views and survives alias promotion", async (t) => {
  const dir = createSyntheticDistFixture();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const body = { buffer: 0, byteLength: 4 };
  // The clip lacks the unused "drop" shape, so "skin" sits at another offset.
  const clip = fixtureGlb("bodyskinanim", [body, { ...body, byteOffset: 4 }, { ...body, byteOffset: 8 }], [0, 1]);
  const glb = "motions/bodyweight-squat.glb";
  fs.writeFileSync(path.join(dir, "base-figure.glb"), fixtureGlb("bodydropskin",
    [body, { ...body, byteOffset: 4 }, { ...body, byteOffset: 8 }]));
  fs.writeFileSync(path.join(dir, glb), clip);

  const objects = new Map();
  const deps = {
    log: () => {},
    execWrangler: async (_, args) => {
      const file = args[args.indexOf("--file") + 1];
      const key = args[3].slice("bucket/".length);
      if (args[2] === "put") {
        if (key.endsWith(".bin")) assert.equal(args[args.indexOf("--content-type") + 1], "application/octet-stream");
        objects.set(key, fs.readFileSync(file));
      }
      if (args[2] === "get") {
        if (!objects.has(key)) throw new Error("The specified key does not exist.");
        fs.writeFileSync(file, objects.get(key));
      }
      return { stdout: "{}", stderr: "" };
    },
  };
  const options = ["--dist-dir", dir, "--bucket", "bucket", "--version", "1.0.0", "--skip-cors"];
  await publishR2Assets(parseArgs([...options, "--shared-geometry", "--no-latest", "--force"]), deps);
  assert.deepEqual(fs.readFileSync(path.join(dir, glb)), clip);
  const { shared_geometry } = JSON.parse(objects.get("v1.0.0/motions/manifest.json"));
  assert.match(shared_geometry, /^motions\/geometry-[a-f0-9]{64}\.bin$/);
  const packed = objects.get("v1.0.0/" + glb);
  const end = 20 + packed.readUInt32LE(12);
  assert.equal(packed.readUInt32LE(8), packed.length);
  const json = JSON.parse(packed.toString("utf8", 20, end));
  assert.deepEqual(json.buffers, [{ byteLength: 4 }, { byteLength: 12, uri: path.basename(shared_geometry) }]);
  const buffers = [packed.subarray(end + 8), objects.get("v1.0.0/" + shared_geometry)];
  assert.deepEqual(json.bufferViews.map(({ buffer, byteOffset = 0, byteLength }) =>
    buffers[buffer].toString("utf8", byteOffset, byteOffset + byteLength)), ["body", "skin", "anim"]);

  const promote = parseArgs([...options, "--alias-only"]);
  await publishR2Assets(promote, deps);
  for (const prefix of ["v1.0.0/", "latest/"]) {
    const keys = [...objects.keys()].filter(key => key.startsWith(prefix));
    assert.equal(keys[0], prefix + shared_geometry);
    assert.equal(keys.at(-1), prefix + "motions/manifest.json");
    assert.deepEqual(objects.get(prefix + shared_geometry), Buffer.from("bodydropskin"));
  }
  objects.set("v1.0.0/" + shared_geometry, Buffer.from("oops"));
  await assert.rejects(publishR2Assets(promote, deps), /digest mismatch/);
});

test("posters publish with their type, survive packing and promotion, and must be complete", async (t) => {
  const dir = createSyntheticDistFixture();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const body = { buffer: 0, byteLength: 4 };
  fs.writeFileSync(path.join(dir, "base-figure.glb"), fixtureGlb("body", [body]));
  fs.writeFileSync(path.join(dir, "motions/bodyweight-squat.glb"), fixtureGlb("bodyanim", [body, { ...body, byteOffset: 4 }]));
  fs.mkdirSync(path.join(dir, "posters"));
  assert.throws(() => collectPublishBundle(dir), /Missing referenced runtime asset/);
  const poster = path.join(dir, "posters", "bodyweight-squat.webp");
  fs.writeFileSync(poster, "not a picture");
  assert.throws(() => collectPublishBundle(dir), /Invalid WebP signature/);
  fs.writeFileSync(poster, "RIFF0000WEBP");

  const objects = new Map();
  const deps = {
    log: () => {},
    execWrangler: async (_, args) => {
      const file = args[args.indexOf("--file") + 1];
      const key = args[3].slice("bucket/".length);
      if (args[2] === "put") {
        if (key.endsWith(".webp")) assert.equal(args[args.indexOf("--content-type") + 1], "image/webp");
        objects.set(key, fs.readFileSync(file));
      }
      if (args[2] === "get") {
        if (!objects.has(key)) throw new Error("The specified key does not exist.");
        fs.writeFileSync(file, objects.get(key));
      }
      return { stdout: "{}", stderr: "" };
    },
  };
  const options = ["--dist-dir", dir, "--bucket", "bucket", "--version", "1.0.0", "--skip-cors"];
  await publishR2Assets(parseArgs([...options, "--shared-geometry", "--no-latest"]), deps);
  await publishR2Assets(parseArgs([...options, "--alias-only"]), deps);
  assert.equal(String(objects.get("latest/posters/bodyweight-squat.webp")), "RIFF0000WEBP");

  objects.delete("v1.0.0/posters/bodyweight-squat.webp");
  objects.delete("latest/posters/bodyweight-squat.webp");
  await publishR2Assets(parseArgs([...options, "--alias-only"]), deps);
  assert.equal(objects.has("latest/posters/bodyweight-squat.webp"), false);
});

test("shared geometry refuses mismatched or out-of-range data before any remote operation", async (t) => {
  const dir = createSyntheticDistFixture();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const options = parseArgs(["--shared-geometry", "--dist-dir", dir, "--bucket", "bucket"]);
  const body = { buffer: 0, byteLength: 4 };
  fs.writeFileSync(path.join(dir, "base-figure.glb"), fixtureGlb("body", [body]));
  const glb = path.join(dir, "motions", "bodyweight-squat.glb");
  const deps = { execWrangler: () => assert.fail("must validate before upload") };
  fs.writeFileSync(glb, fixtureGlb("diffanim", [body]));
  await assert.rejects(publishR2Assets(options, deps), /Cannot share base geometry/);
  fs.writeFileSync(glb, fixtureGlb("bodyanim", [{ ...body, byteLength: 12 }]));
  await assert.rejects(publishR2Assets(options, deps), /Invalid buffer view/);
});
