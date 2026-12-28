#!/usr/bin/env node
import { spawn } from "node:child_process";
import fs from "node:fs";
import { createHash } from "node:crypto";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { packWebAssets } from "./pack_web_assets.mjs";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DEFAULT_DIST_DIR = path.join(REPO_ROOT, "dist");
const DEFAULT_VIEWER_PKG = path.join(REPO_ROOT, "viewer", "package.json");
const DEFAULT_CORS_FILE = path.join(REPO_ROOT, "config", "r2-cors.json");

const SEMVER_RE = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;
const PREFIX_RE = /^[a-z0-9._-]+$/;
const RESERVED_VERSION_PREFIX_RE = /^v\d/i;
const SLUG_RE = /^[a-z0-9-]+$/;
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const GLB_MAGIC = Buffer.from("glTF", "ascii");

const RUNTIME_PHASE_KEYS = new Set(["t", "label", "cue", "active_muscles"]);
const OPTIONAL_PHASE_KEYS = new Set(["best_view"]);
const FORBIDDEN_ENTRY_KEYS = new Set(["floor_pins", "self_pins", "surface_pins"]);

const CONTENT_TYPES = {
  ".json": "application/json; charset=utf-8",
  ".glb": "model/gltf-binary",
  ".bin": "application/octet-stream",
  ".png": "image/png",
  ".webp": "image/webp",
};

function hasControlChars(str) {
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

function isSafeRelativeAssetPath(relPath) {
  if (typeof relPath !== "string" || relPath.length === 0 || relPath.trim() !== relPath) {
    return false;
  }
  if (/\s/.test(relPath) || hasControlChars(relPath)) {
    return false;
  }
  if (relPath.includes("%") || relPath.startsWith("/") || relPath.startsWith("\\") || relPath.includes("\\")) {
    return false;
  }
  if (relPath.includes("?") || relPath.includes("#") || /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(relPath)) {
    return false;
  }
  const segments = relPath.split("/");
  return segments.every((seg) => seg.length > 0 && seg !== "." && seg !== "..");
}

function isMissingObjectKeyError(msg) {
  return (
    /\b(?:the\s+)?specified key does not exist\b/i.test(msg) ||
    /\bNoSuchKey\b/i.test(msg) ||
    /(?:\[code:\s*10007\]|"code"\s*:\s*10007\b)/i.test(msg)
  );
}

async function verifyBucketExists(execWrangler, wranglerBin, bucket) {
  try {
    await execWrangler(wranglerBin, ["r2", "bucket", "info", bucket]);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`Failed to verify R2 bucket '${bucket}': ${msg}`);
  }
}

async function applyCorsAndUploadPlan(plan, opts, execWrangler, log) {
  if (!opts.skipCors) {
    log(`Applying CORS policy from ${opts.corsFile} to bucket ${plan.bucket}...`);
    await execWrangler(opts.wranglerBin, ["r2", "bucket", "cors", "set", plan.bucket, "--file", opts.corsFile]);
  }

  const uploadObject = async (item) => {
    await execWrangler(opts.wranglerBin, [
      "r2",
      "object",
      "put",
      `${item.bucket}/${item.key}`,
      "--file",
      item.localPath,
      "--content-type",
      item.contentType,
      "--cache-control",
      item.cacheControl,
      "--remote",
    ]);
  };

  for (const prefixPlan of plan.prefixes) {
    log(`Uploading ${prefixPlan.nonManifestUploads.length} assets to ${prefixPlan.prefix}/...`);
    // Existing alias readers can request a motion before the new manifest lands.
    const uploads = prefixPlan.nonManifestUploads;
    const shared = uploads[0].relativePath.endsWith(".bin");
    if (shared) await uploadObject(uploads[0]);
    await runPool(shared ? uploads.slice(1) : uploads, opts.concurrency, uploadObject);
    log(`Publishing manifest last -> ${prefixPlan.manifestUpload.key}...`);
    await uploadObject(prefixPlan.manifestUpload);
  }

  log(`Done: uploaded ${plan.uploads.length} object(s) to r2://${plan.bucket}`);
}

function readDefaultVersion(viewerPkgPath = DEFAULT_VIEWER_PKG) {
  const raw = JSON.parse(fs.readFileSync(viewerPkgPath, "utf-8"));
  if (typeof raw?.version !== "string") {
    throw new Error(`Missing version in ${viewerPkgPath}`);
  }
  return raw.version;
}

export function normalizeVersion(rawVersion) {
  const stripped = String(rawVersion ?? "").trim().replace(/^v/, "");
  if (!SEMVER_RE.test(stripped)) {
    throw new Error(`Invalid semver version '${rawVersion}' (expected e.g. 0.1.0 or v0.1.0)`);
  }
  return stripped;
}

export function parseArgs(argv, env = process.env) {
  const opts = {
    distDir: DEFAULT_DIST_DIR,
    version: null,
    bucket: env.R2_BUCKET || "",
    latestPrefix: env.R2_LATEST_PREFIX ?? "latest",
    noLatest: false,
    aliasOnly: false,
    sharedGeometry: false,
    corsFile: DEFAULT_CORS_FILE,
    skipCors: false,
    concurrency: 4,
    wranglerBin: env.WRANGLER_BIN || "npx",
    force: false,
    dryRun: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const nextValue = () => {
      if (i + 1 >= argv.length) {
        throw new Error(`Missing value for ${arg}`);
      }
      i += 1;
      return argv[i];
    };

    switch (arg) {
      case "--dist-dir":
        opts.distDir = path.resolve(nextValue());
        break;
      case "--version":
        opts.version = nextValue();
        break;
      case "--bucket":
        opts.bucket = nextValue();
        break;
      case "--latest-prefix":
        opts.latestPrefix = nextValue();
        break;
      case "--no-latest":
        opts.noLatest = true;
        break;
      case "--alias-only":
        opts.aliasOnly = true;
        break;
      case "--shared-geometry":
        opts.sharedGeometry = true;
        break;
      case "--cors-file":
        opts.corsFile = path.resolve(nextValue());
        break;
      case "--skip-cors":
        opts.skipCors = true;
        break;
      case "--concurrency": {
        const rawN = nextValue();
        const parsed = Number(rawN);
        if (!Number.isInteger(parsed) || parsed < 1 || parsed > 16) {
          throw new Error(`--concurrency must be an integer between 1 and 16 (got '${rawN}')`);
        }
        opts.concurrency = parsed;
        break;
      }
      case "--wrangler-bin":
        opts.wranglerBin = nextValue();
        break;
      case "--force":
        opts.force = true;
        break;
      case "--dry-run":
        opts.dryRun = true;
        break;
      case "-h":
      case "--help":
        opts.help = true;
        break;
      default:
        throw new Error(`Unknown CLI argument: ${arg}`);
    }
  }

  if (opts.help) {
    return opts;
  }

  opts.version = normalizeVersion(opts.version ?? readDefaultVersion());

  if (opts.aliasOnly && opts.noLatest) {
    throw new Error("--alias-only cannot be combined with --no-latest");
  }
  if (opts.aliasOnly && opts.sharedGeometry) {
    throw new Error("--alias-only preserves published bytes and cannot be combined with --shared-geometry");
  }

  if (!opts.noLatest) {
    if (!PREFIX_RE.test(opts.latestPrefix) || opts.latestPrefix === "." || opts.latestPrefix === "..") {
      throw new Error(`Invalid --latest-prefix '${opts.latestPrefix}' (expected ^[a-z0-9._-]+$)`);
    }
    if (RESERVED_VERSION_PREFIX_RE.test(opts.latestPrefix)) {
      throw new Error(
        `--latest-prefix '${opts.latestPrefix}' cannot use a version-shaped prefix (v<digit>...)`
      );
    }
  }

  if (!opts.bucket) {
    if (opts.dryRun) {
      opts.bucket = "anatomy-rig-assets";
    } else {
      throw new Error("Missing R2 bucket name: pass --bucket <name> or set R2_BUCKET");
    }
  }

  return opts;
}

export function validateCorsConfig(corsPath) {
  if (!fs.existsSync(corsPath)) {
    throw new Error(`CORS config file not found: ${corsPath}`);
  }
  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(corsPath, "utf-8"));
  } catch (err) {
    throw new Error(`Invalid JSON in CORS config ${corsPath}: ${err.message}`);
  }

  if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.rules) || parsed.rules.length === 0) {
    throw new Error(`CORS config ${corsPath} must contain a non-empty 'rules' array`);
  }

  let hasPublicAssetReadRule = false;
  for (let i = 0; i < parsed.rules.length; i++) {
    const rule = parsed.rules[i];
    if (!rule || typeof rule !== "object") {
      throw new Error(`CORS rule[${i}] must be an object`);
    }
    if ("AllowedMethods" in rule || "AllowedOrigins" in rule) {
      throw new Error(
        `CORS rule[${i}] uses S3 PascalCase keys; Wrangler R2 requires lowercase 'allowed: { origins, methods }'`
      );
    }
    const allowed = rule.allowed;
    if (!allowed || typeof allowed !== "object") {
      throw new Error(`CORS rule[${i}] missing 'allowed' object`);
    }
    if (!Array.isArray(allowed.origins) || allowed.origins.length === 0) {
      throw new Error(`CORS rule[${i}].allowed.origins must be a non-empty array`);
    }
    if (!Array.isArray(allowed.methods) || allowed.methods.length === 0) {
      throw new Error(`CORS rule[${i}].allowed.methods must be a non-empty array`);
    }
    const methodsUpper = new Set(allowed.methods.map((m) => String(m).toUpperCase()));
    if (methodsUpper.has("GET") && methodsUpper.has("HEAD")) {
      hasPublicAssetReadRule = true;
    }
  }

  if (!hasPublicAssetReadRule) {
    throw new Error(`CORS config ${corsPath} must allow both GET and HEAD methods`);
  }

  return parsed;
}

function validateSlimRuntimeManifest(manifest) {
  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) {
    throw new Error("motions/manifest.json root must be a JSON object");
  }
  if (!isSafeRelativeAssetPath(manifest.base_figure) || !manifest.base_figure.endsWith(".glb")) {
    throw new Error(`Invalid manifest.base_figure '${manifest.base_figure}'`);
  }
  if (manifest.muscle_mask !== undefined) {
    if (!isSafeRelativeAssetPath(manifest.muscle_mask) || !manifest.muscle_mask.endsWith(".png")) {
      throw new Error(`Invalid manifest.muscle_mask '${manifest.muscle_mask}'`);
    }
  }
  if (manifest.shared_geometry !== undefined &&
      (typeof manifest.shared_geometry !== "string" || !/^motions\/geometry-[a-f0-9]{64}\.bin$/.test(manifest.shared_geometry))) {
    throw new Error("Invalid manifest.shared_geometry");
  }
  if (!Array.isArray(manifest.motions) || manifest.motions.length === 0) {
    throw new Error("manifest.motions must be a non-empty array");
  }

  const seenIds = new Set();
  for (let i = 0; i < manifest.motions.length; i++) {
    const entry = manifest.motions[i];
    if (!entry || typeof entry !== "object") {
      throw new Error(`manifest.motions[${i}] must be an object`);
    }
    if (typeof entry.id !== "string" || !SLUG_RE.test(entry.id)) {
      throw new Error(`Invalid motion id in manifest.motions[${i}]: '${entry.id}'`);
    }
    if (seenIds.has(entry.id)) {
      throw new Error(`Duplicate motion id '${entry.id}' in manifest.json`);
    }
    seenIds.add(entry.id);

    for (const forbiddenKey of FORBIDDEN_ENTRY_KEYS) {
      if (forbiddenKey in entry) {
        throw new Error(`Manifest entry '${entry.id}' contains authoring-only field '${forbiddenKey}'`);
      }
    }
    if (!isSafeRelativeAssetPath(entry.glb) || !entry.glb.endsWith(".glb")) {
      throw new Error(`Manifest entry '${entry.id}' has invalid glb path '${entry.glb}'`);
    }
    if (!Array.isArray(entry.phases) || entry.phases.length === 0) {
      throw new Error(`Manifest entry '${entry.id}' must have non-empty phases[]`);
    }
    for (let pIdx = 0; pIdx < entry.phases.length; pIdx++) {
      const phase = entry.phases[pIdx];
      if (!phase || typeof phase !== "object") {
        throw new Error(`${entry.id}.phases[${pIdx}] must be an object`);
      }
      if ("dofs" in phase) {
        throw new Error(`Manifest entry '${entry.id}'.phases[${pIdx}] contains authoring 'dofs' (run 'make compile-motions' to emit slim manifest)`);
      }
      const keys = Object.keys(phase);
      for (const k of keys) {
        if (!RUNTIME_PHASE_KEYS.has(k) && !OPTIONAL_PHASE_KEYS.has(k)) {
          throw new Error(`Manifest entry '${entry.id}'.phases[${pIdx}] contains unexpected key '${k}'`);
        }
      }
      for (const req of RUNTIME_PHASE_KEYS) {
        if (!(req in phase)) {
          throw new Error(`Manifest entry '${entry.id}'.phases[${pIdx}] missing required key '${req}'`);
        }
      }
    }
  }
}

function validateFileBytes(filePath, ext) {
  const stat = fs.statSync(filePath);
  if (!stat.isFile() || stat.size <= 0) {
    throw new Error(`Asset file missing or empty: ${filePath}`);
  }
  const fd = fs.openSync(filePath, "r");
  try {
    const header = Buffer.alloc(8);
    const bytesRead = fs.readSync(fd, header, 0, 8, 0);
    if (ext === ".glb") {
      if (bytesRead < 4 || !header.subarray(0, 4).equals(GLB_MAGIC)) {
        throw new Error(`Invalid glTF binary header in ${filePath}`);
      }
    } else if (ext === ".png") {
      if (bytesRead < 8 || !header.subarray(0, 8).equals(PNG_MAGIC)) {
        throw new Error(`Invalid PNG signature in ${filePath}`);
      }
    } else if (ext === ".webp" && header.toString("latin1", 0, 4) !== "RIFF") {
      throw new Error(`Invalid WebP signature in ${filePath}`);
    }
  } finally {
    fs.closeSync(fd);
  }
  return stat.size;
}

// Posters are all or nothing: a release either has one per motion or none, so a
// host never has to guess which motions are missing theirs.
function posterPaths(manifest) {
  return manifest.motions.map((entry) => `posters/${entry.id}.webp`);
}

export function collectPublishBundle(distDir) {
  if (!fs.existsSync(distDir) || !fs.statSync(distDir).isDirectory()) {
    throw new Error(`Built dist directory not found: ${distDir}`);
  }

  const manifestRel = "motions/manifest.json";
  const manifestPath = path.join(distDir, manifestRel);
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`Missing runtime manifest: ${manifestPath}`);
  }

  let manifest;
  try {
    manifest = JSON.parse(fs.readFileSync(manifestPath, "utf-8"));
  } catch (err) {
    throw new Error(`Failed to parse ${manifestPath}: ${err.message}`);
  }

  validateSlimRuntimeManifest(manifest);

  const relPaths = new Set([
    manifest.base_figure,
    manifest.muscle_mask ?? "muscle-mask.png",
    manifestRel,
  ]);
  if (manifest.shared_geometry) relPaths.add(manifest.shared_geometry);
  for (const entry of manifest.motions) {
    relPaths.add(entry.glb);
  }
  const hasPosters = fs.existsSync(path.join(distDir, "posters"));
  if (hasPosters) posterPaths(manifest).forEach((relPath) => relPaths.add(relPath));

  const resolvedDist = fs.realpathSync(distDir);
  const assets = [];
  let totalBytes = 0;

  for (const relPath of Array.from(relPaths).sort()) {
    const ext = path.posix.extname(relPath);
    const contentType = CONTENT_TYPES[ext];
    if (!contentType) {
      throw new Error(`Unsupported asset extension for '${relPath}'`);
    }
    const localPath = path.resolve(distDir, relPath);
    if (!fs.existsSync(localPath)) {
      throw new Error(`Missing referenced runtime asset: ${localPath}`);
    }
    const realLocal = fs.realpathSync(localPath);
    if (!realLocal.startsWith(`${resolvedDist}${path.sep}`)) {
      throw new Error(`Asset escapes distDir: ${localPath}`);
    }
    const size = validateFileBytes(localPath, ext);
    if (ext === ".bin") {
      const digest = createHash("sha256").update(fs.readFileSync(localPath)).digest("hex");
      if (relPath !== `motions/geometry-${digest}.bin`) throw new Error("Shared geometry digest mismatch");
    }
    totalBytes += size;
    assets.push({
      relativePath: relPath,
      localPath,
      contentType,
      size,
      isManifest: relPath === manifestRel,
    });
  }

  return {
    distDir,
    manifest,
    assets,
    hasPosters,
    totalBytes,
  };
}

export function buildUploadPlan(bundle, opts) {
  const versionPrefix = `v${opts.version}`;
  const prefixSpecs = [];
  if (!opts.aliasOnly) {
    prefixSpecs.push({
      prefix: versionPrefix,
      cacheControl: "public, max-age=31536000, immutable",
    });
  }
  if (!opts.noLatest && opts.latestPrefix) {
    prefixSpecs.push({
      prefix: opts.latestPrefix,
      cacheControl: "public, max-age=300, stale-while-revalidate=86400",
    });
  }

  const nonManifestAssets = bundle.assets
    .filter((a) => !a.isManifest)
    .sort((a, b) => Number(b.relativePath === bundle.manifest.shared_geometry)
      - Number(a.relativePath === bundle.manifest.shared_geometry) || a.relativePath.localeCompare(b.relativePath));
  const manifestAsset = bundle.assets.find((a) => a.isManifest);
  if (!manifestAsset) {
    throw new Error("Publish bundle missing motions/manifest.json");
  }

  const prefixes = prefixSpecs.map((spec) => {
    const toUploadItem = (asset) => ({
      bucket: opts.bucket,
      key: `${spec.prefix}/${asset.relativePath}`,
      relativePath: asset.relativePath,
      localPath: asset.localPath,
      contentType: asset.contentType,
      cacheControl: spec.cacheControl,
      size: asset.size,
      isManifest: asset.isManifest,
    });
    const nonManifestUploads = nonManifestAssets.map(toUploadItem);
    const manifestUpload = toUploadItem(manifestAsset);
    return {
      prefix: spec.prefix,
      cacheControl: spec.cacheControl,
      nonManifestUploads,
      manifestUpload,
      orderedUploads: [...nonManifestUploads, manifestUpload],
    };
  });

  const uploads = prefixes.flatMap((p) => p.orderedUploads);

  return {
    bucket: opts.bucket,
    version: opts.version,
    versionPrefix,
    latestPrefix: opts.noLatest ? null : opts.latestPrefix,
    aliasOnly: Boolean(opts.aliasOnly),
    corsFile: opts.corsFile,
    skipCors: opts.skipCors,
    uniqueFileCount: bundle.assets.length,
    motionCount: bundle.manifest.motions.length,
    totalBytes: bundle.totalBytes,
    prefixes,
    uploads,
  };
}

function defaultExecWrangler(wranglerBin, args) {
  const isNpx = path.basename(wranglerBin) === "npx";
  const finalArgs = isNpx ? ["wrangler", ...args] : args;
  return new Promise((resolve, reject) => {
    const child = spawn(wranglerBin, finalArgs, {
      cwd: REPO_ROOT,
      shell: false,
      stdio: ["ignore", "pipe", "pipe"],
    });
    const out = [];
    const err = [];
    child.stdout.on("data", (chunk) => out.push(chunk));
    child.stderr.on("data", (chunk) => err.push(chunk));
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) {
        resolve({ stdout: Buffer.concat(out).toString("utf-8"), stderr: Buffer.concat(err).toString("utf-8") });
      } else {
        const msg = [Buffer.concat(err).toString("utf-8").trim(), Buffer.concat(out).toString("utf-8").trim()]
          .filter(Boolean)
          .join("\n");
        reject(new Error(`wrangler exited with code ${code}: ${msg}`));
      }
    });
  });
}

async function runPool(items, concurrency, worker) {
  if (items.length === 0) return;
  let cursor = 0;
  let hasError = false;
  let firstError;
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (!hasError && cursor < items.length) {
      const idx = cursor++;
      try {
        await worker(items[idx], idx);
      } catch (err) {
        if (!hasError) {
          hasError = true;
          firstError = err;
        }
        return;
      }
    }
  });
  await Promise.all(workers);
  if (hasError) {
    throw firstError;
  }
}

export async function publishR2Assets(opts, deps = {}) {
  const log = deps.log ?? ((line) => console.log(line));
  const execWrangler = deps.execWrangler ?? defaultExecWrangler;

  if (!opts.skipCors) {
    validateCorsConfig(opts.corsFile);
  }

  if (opts.aliasOnly) {
    if (opts.noLatest || !opts.latestPrefix) {
      throw new Error("--alias-only requires a valid alias prefix");
    }
    const versionPrefix = `v${opts.version}`;
    const aliasCacheControl = "public, max-age=300, stale-while-revalidate=86400";
    if (opts.dryRun) {
      log(
        `[anatomy-rig R2] DRY RUN (alias-only) bucket=${opts.bucket} source=/${versionPrefix}/ target=/${opts.latestPrefix}/`
      );
      if (!opts.skipCors) {
        log(`  CORS verified: ${path.relative(REPO_ROOT, opts.corsFile) || opts.corsFile}`);
        log(`  [dry-run] wrangler r2 bucket cors set ${opts.bucket} --file ${opts.corsFile}`);
      }
      log(`  [dry-run] bucket check: wrangler r2 bucket info ${opts.bucket}`);
      log(
        `  [dry-run] stage committed release: wrangler r2 object get ${opts.bucket}/${versionPrefix}/motions/manifest.json --file <tmp>/motions/manifest.json --remote (+ all referenced assets from ${versionPrefix}/)`
      );
      log(
        `  [dry-run] promote staged assets to /${opts.latestPrefix}/ (assets first, ${opts.latestPrefix}/motions/manifest.json last, Cache-Control: "${aliasCacheControl}")`
      );
      log(`  Consumer config: ANATOMY_RIG_ASSET_BASE_URL=https://<your-r2-domain>/${versionPrefix}`);
      return {
        bucket: opts.bucket,
        version: opts.version,
        versionPrefix,
        latestPrefix: opts.latestPrefix,
        aliasOnly: true,
        corsFile: opts.corsFile,
        skipCors: opts.skipCors,
        uniqueFileCount: 0,
        motionCount: 0,
        totalBytes: 0,
        prefixes: [
          {
            prefix: opts.latestPrefix,
            cacheControl: aliasCacheControl,
            nonManifestUploads: [],
            manifestUpload: null,
            orderedUploads: [],
          },
        ],
        uploads: [],
      };
    }

    await verifyBucketExists(execWrangler, opts.wranglerBin, opts.bucket);
    const stageDir = fs.mkdtempSync(path.join(os.tmpdir(), "anatomy-rig-r2-alias-"));
    try {
      const resolvedStageDir = fs.realpathSync(stageDir);
      const manifestRel = "motions/manifest.json";
      const stagedManifestPath = path.join(resolvedStageDir, manifestRel);
      fs.mkdirSync(path.dirname(stagedManifestPath), { recursive: true });
      try {
        await execWrangler(opts.wranglerBin, [
          "r2",
          "object",
          "get",
          `${opts.bucket}/${versionPrefix}/${manifestRel}`,
          "--file",
          stagedManifestPath,
          "--remote",
        ]);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (isMissingObjectKeyError(msg)) {
          throw new Error(
            `Version ${versionPrefix} is not published in r2://${opts.bucket}; publish it before running --alias-only.`
          );
        }
        throw new Error(`Failed to fetch committed manifest ${versionPrefix}/${manifestRel}: ${msg}`);
      }

      let remoteManifest;
      try {
        remoteManifest = JSON.parse(fs.readFileSync(stagedManifestPath, "utf-8"));
      } catch (err) {
        throw new Error(`Failed to parse committed ${versionPrefix}/${manifestRel}: ${err.message}`);
      }
      validateSlimRuntimeManifest(remoteManifest);

      const assetRels = new Set([
        remoteManifest.base_figure,
        remoteManifest.muscle_mask ?? "muscle-mask.png",
      ]);
      if (remoteManifest.shared_geometry) assetRels.add(remoteManifest.shared_geometry);
      for (const entry of remoteManifest.motions) {
        assetRels.add(entry.glb);
      }

      await runPool(Array.from(assetRels).sort(), opts.concurrency, async (relPath) => {
        const destPath = path.resolve(resolvedStageDir, relPath);
        if (!destPath.startsWith(`${resolvedStageDir}${path.sep}`)) {
          throw new Error(`Committed asset path escapes staging dir: ${relPath}`);
        }
        fs.mkdirSync(path.dirname(destPath), { recursive: true });
        await execWrangler(opts.wranglerBin, [
          "r2",
          "object",
          "get",
          `${opts.bucket}/${versionPrefix}/${relPath}`,
          "--file",
          destPath,
          "--remote",
        ]);
      });

      // Releases from before posters existed have none; one present means all are.
      const posters = posterPaths(remoteManifest);
      const fetchPoster = async (relPath) => {
        const destPath = path.join(resolvedStageDir, relPath);
        fs.mkdirSync(path.dirname(destPath), { recursive: true });
        await execWrangler(opts.wranglerBin, [
          "r2", "object", "get", `${opts.bucket}/${versionPrefix}/${relPath}`, "--file", destPath, "--remote",
        ]);
      };
      try {
        await fetchPoster(posters[0]);
        await runPool(posters.slice(1), opts.concurrency, fetchPoster);
      } catch (err) {
        if (!isMissingObjectKeyError(err instanceof Error ? err.message : String(err)) ||
            fs.existsSync(path.join(resolvedStageDir, posters[0]))) throw err;
        fs.rmSync(path.join(resolvedStageDir, "posters"), { recursive: true, force: true });
      }

      const committedBundle = collectPublishBundle(resolvedStageDir);
      const plan = buildUploadPlan(committedBundle, opts);
      const mb = (plan.totalBytes / (1024 * 1024)).toFixed(2);
      log(
        `[anatomy-rig R2] PUBLISH (alias-only) bucket=${plan.bucket} source=${versionPrefix} ` +
          `files=${plan.uniqueFileCount} (${plan.motionCount} motions, ${mb} MiB) ` +
          `prefixes=${plan.prefixes.map((p) => p.prefix).join(", ")}`
      );

      await applyCorsAndUploadPlan(plan, opts, execWrangler, log);
      return plan;
    } finally {
      fs.rmSync(stageDir, { recursive: true, force: true });
    }
  }

  const bundle = collectPublishBundle(opts.distDir);
  if (!opts.sharedGeometry) return publishBundle(bundle, opts, execWrangler, log);

  const stageDir = fs.mkdtempSync(path.join(os.tmpdir(), "anatomy-rig-web-"));
  try {
    packWebAssets(bundle, stageDir);
    return await publishBundle(collectPublishBundle(stageDir), opts, execWrangler, log);
  } finally {
    fs.rmSync(stageDir, { recursive: true, force: true });
  }
}

async function publishBundle(bundle, opts, execWrangler, log) {
  const plan = buildUploadPlan(bundle, opts);

  const mb = (plan.totalBytes / (1024 * 1024)).toFixed(2);
  log(
    `[anatomy-rig R2] ${opts.dryRun ? "DRY RUN" : "PUBLISH"} bucket=${plan.bucket} version=v${plan.version} ` +
      `files=${plan.uniqueFileCount} (${plan.motionCount} motions, ${mb} MiB) ` +
      `prefixes=${plan.prefixes.map((p) => p.prefix).join(", ")}`
  );

  if (!bundle.hasPosters) log("  No posters: run `make posters` first if hosts show motions in lists.");

  if (opts.dryRun) {
    if (!opts.skipCors) {
      log(`  CORS verified: ${path.relative(REPO_ROOT, opts.corsFile) || opts.corsFile}`);
      log(`  [dry-run] wrangler r2 bucket cors set ${plan.bucket} --file ${opts.corsFile}`);
    }
    log(`  [dry-run] bucket check: wrangler r2 bucket info ${plan.bucket}`);
    if (!opts.force) {
      log(
        `  [dry-run] immutability check: wrangler r2 object get ${plan.bucket}/${plan.versionPrefix}/motions/manifest.json --remote --pipe (must not exist)`
      );
    } else {
      log(`  [dry-run] immutability check bypassed (--force)`);
    }
    for (const p of plan.prefixes) {
      log(`  Prefix /${p.prefix}/ (${p.orderedUploads.length} objects, Cache-Control: "${p.cacheControl}")`);
      const sample = p.orderedUploads[0];
      log(
        `    [dry-run] wrangler r2 object put ${sample.bucket}/${sample.key} --file ${sample.localPath} ` +
          `--content-type ${sample.contentType} --cache-control "${sample.cacheControl}" --remote`
      );
      log(
        `    [dry-run] ... (${p.nonManifestUploads.length} assets first, then ${p.manifestUpload.key} last)`
      );
    }
    log(`  Consumer config: ANATOMY_RIG_ASSET_BASE_URL=https://<your-r2-domain>/${plan.versionPrefix}`);
    return plan;
  }

  await verifyBucketExists(execWrangler, opts.wranglerBin, plan.bucket);

  const manifestKey = `${plan.versionPrefix}/motions/manifest.json`;
  if (!opts.force) {
    let alreadyExists = false;
    try {
      await execWrangler(opts.wranglerBin, [
        "r2",
        "object",
        "get",
        `${plan.bucket}/${manifestKey}`,
        "--remote",
        "--pipe",
      ]);
      alreadyExists = true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!isMissingObjectKeyError(msg)) {
        throw new Error(`Failed to verify immutable prefix ${plan.versionPrefix}: ${msg}`);
      }
    }
    if (alreadyExists) {
      throw new Error(
        `Version ${plan.versionPrefix} already exists in r2://${plan.bucket} (immutable release). Bump version, retry only the alias with --alias-only, or pass --force to overwrite.`
      );
    }
  }

  await applyCorsAndUploadPlan(plan, opts, execWrangler, log);
  return plan;
}

function printHelp() {
  console.log(`Usage: node scripts/publish_r2_assets.mjs [options]

Options:
  --dist-dir <dir>         Compiled dist directory (default: dist)
  --shared-geometry        Stage web clips with one cacheable body buffer (keeps dist/ standalone)
  --version <semver>       Release semver version (default: viewer/package.json version)
  --bucket <name>          Cloudflare R2 bucket name (or env R2_BUCKET)
  --latest-prefix <name>   Alias prefix alongside v<version> (default: latest; or R2_LATEST_PREFIX)
  --no-latest              Skip uploading the latest alias prefix
  --alias-only             Promote already-committed v<version> R2 assets directly into the alias prefix
  --cors-file <path>       Wrangler R2 CORS JSON file (default: config/r2-cors.json)
  --skip-cors              Do not apply bucket CORS policy
  --concurrency <n>        Parallel object uploads 1..16 (default: 4)
  --wrangler-bin <cmd>     Wrangler executable or npx (default: npx)
  --force                  Allow overwriting an already-published immutable v<version> prefix
  --dry-run                Validate bundle, CORS, and print upload plan without writing to R2
  -h, --help               Show this help text`);
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    printHelp();
    return;
  }
  await publishR2Assets(opts);
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  main().catch((err) => {
    console.error(`[anatomy-rig R2] ERROR: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  });
}
