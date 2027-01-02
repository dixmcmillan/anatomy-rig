import { execFileSync, spawn } from "node:child_process";
import { copyFileSync, existsSync, linkSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";

const SLUG_RE = /^[a-z0-9-]+$/;
const MAX_BODY_BYTES = 2 * 1024 * 1024;

interface ProcessResult {
  code: number;
  stdout: string;
  stderr: string;
}

class HttpPayloadError extends Error {
  public readonly statusCode: number;
  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

function sendJson(res: any, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(payload));
}

function extractSlug(rawSegment: string): string | null {
  try {
    const decoded = decodeURIComponent(rawSegment);
    return SLUG_RE.test(decoded) ? decoded : null;
  } catch {
    return null;
  }
}

function readRequestBody(req: any, maxBytes = MAX_BODY_BYTES): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    req.on("data", (chunk: Buffer | string) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      total += buf.length;
      if (total > maxBytes) {
        reject(new HttpPayloadError(413, `Request body exceeds ${maxBytes} bytes`));
        req.destroy();
        return;
      }
      chunks.push(buf);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf-8")));
    req.on("error", (err: Error) => reject(err));
  });
}

function runProcess(
  cmd: string,
  args: string[],
  opts: { cwd: string; stdinText?: string }
): Promise<ProcessResult> {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, {
      cwd: opts.cwd,
      shell: false,
      stdio: ["pipe", "pipe", "pipe"],
    });
    const outChunks: Buffer[] = [];
    const errChunks: Buffer[] = [];
    child.stdout.on("data", (d: Buffer) => outChunks.push(d));
    child.stderr.on("data", (d: Buffer) => errChunks.push(d));
    child.on("error", (err: Error) => reject(err));
    child.on("close", (code: number | null) => {
      resolve({
        code: code ?? 1,
        stdout: Buffer.concat(outChunks).toString("utf-8"),
        stderr: Buffer.concat(errChunks).toString("utf-8"),
      });
    });
    if (opts.stdinText !== undefined) {
      child.stdin.write(opts.stdinText, "utf-8");
    }
    child.stdin.end();
  });
}

async function writeTextAtomic(destPath: string, text: string): Promise<void> {
  const dir = path.dirname(destPath);
  await mkdir(dir, { recursive: true });
  const tmp = path.join(dir, `.${path.basename(destPath)}.tmp.${process.pid}.${Date.now()}`);
  try {
    await writeFile(tmp, text, "utf-8");
    await rename(tmp, destPath);
  } catch (err) {
    await unlink(tmp).catch(() => undefined);
    throw err;
  }
}

async function copyFileAtomic(srcPath: string, destPath: string): Promise<void> {
  const data = await readFile(srcPath);
  const dir = path.dirname(destPath);
  await mkdir(dir, { recursive: true });
  const tmp = path.join(dir, `.${path.basename(destPath)}.tmp.${process.pid}.${Date.now()}`);
  try {
    await writeFile(tmp, data);
    await rename(tmp, destPath);
  } catch (err) {
    await unlink(tmp).catch(() => undefined);
    throw err;
  }
}

function studioDevApiPlugin(): Plugin {
  const viewerDir = path.dirname(fileURLToPath(import.meta.url));
  const repoRoot = path.resolve(viewerDir, "..");
  const motionsDir = path.join(repoRoot, "motions");
  const distDir = path.join(repoRoot, "dist");
  const distMotionsDir = path.join(distDir, "motions");
  const publicMotionsDir = path.join(viewerDir, "public", "assets", "motions");
  const publicMotionsSourceDir = path.join(viewerDir, "public", "assets", "motions-source");
  const rigBlendPath = path.join(distDir, "base-figure.blend");
  const schemaPath = path.join(repoRoot, "schemas", "rig-schema.json");
  const validatePy = path.join(repoRoot, "scripts", "validate.py");
  const compilePy = path.join(repoRoot, "scripts", "compile_motion.py");
  const pythonBin = process.env.PYTHON || "python3";
  const blenderBin = process.env.BLENDER || "blender";

  let bakeInProgress = false;

  return {
    name: "anatomy-rig-studio-dev-api",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use(async (req: any, res: any, next: () => void) => {
        const rawUrl: string = req.url || "/";
        const urlPath = rawUrl.split("?")[0];

        if (urlPath.startsWith("/assets/motions/")) {
          res.setHeader("Cache-Control", "no-store");
          next();
          return;
        }

        if (!urlPath.startsWith("/api/")) {
          next();
          return;
        }

        const method = (req.method || "GET").toUpperCase();

        if (urlPath === "/api/reviews") {
          // The dev server may be bound to a LAN interface. Only loopback may use the review bridge.
          const host = req.headers.host ?? "";
          const origin = req.headers.origin;
          const local = ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(req.socket.remoteAddress);
          if (!local || !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host)
            || (origin && origin !== `http://${host}` && origin !== `https://${host}`)
            || req.headers["x-movement-review"] !== "1") {
            sendJson(res, 403, { error: "Reviews are available only on localhost." });
            return;
          }
          if (method !== "GET" && method !== "POST") {
            sendJson(res, 405, { error: "Use GET or POST." });
            return;
          }
          try {
            const stdinText = method === "POST" ? await readRequestBody(req, 32768) : "null";
            const result = await runProcess(pythonBin, [path.join(repoRoot, "scripts/reviews.py"), "viewer"], {
              cwd: repoRoot, stdinText,
            });
            if (result.code !== 0) {
              sendJson(res, 400, { error: "Could not process review. Check the movement and try again." });
              return;
            }
            sendJson(res, 200, JSON.parse(result.stdout));
          } catch {
            sendJson(res, 500, { error: "Review storage unavailable." });
          }
          return;
        }

        if (method === "GET" && urlPath === "/api/studio/capabilities") {
          sendJson(res, 200, {
            devApi: true,
            canSave: true,
            canBake: true,
            hasBaseRig: existsSync(rigBlendPath),
          });
          return;
        }

        const bakeMatch = urlPath.match(/^\/api\/motions\/(.+?)\/bake$/);
        if (method === "POST" && bakeMatch) {
          const slug = extractSlug(bakeMatch[1]);
          if (!slug) {
            sendJson(res, 400, { ok: false, error: "Invalid motion slug (must match ^[a-z0-9-]+$)" });
            return;
          }
          const motionPath = path.join(motionsDir, `${slug}.json`);
          if (!existsSync(motionPath)) {
            sendJson(res, 404, { ok: false, error: `Motion file not found: motions/${slug}.json` });
            return;
          }
          if (!existsSync(rigBlendPath)) {
            sendJson(res, 400, {
              ok: false,
              error: "Missing dist/base-figure.blend — run 'make build-rig' first",
            });
            return;
          }
          if (bakeInProgress) {
            sendJson(res, 409, { ok: false, error: "Another bake is already in progress" });
            return;
          }

          bakeInProgress = true;
          const t0 = Date.now();
          try {
            const proc = await runProcess(
              blenderBin,
              [
                "--background",
                "--python-exit-code",
                "1",
                "--python",
                compilePy,
                "--",
                "--rig",
                rigBlendPath,
                "--schema",
                schemaPath,
                "--motions-dir",
                motionsDir,
                "--out-dir",
                distMotionsDir,
                "--only",
                slug,
              ],
              { cwd: repoRoot }
            );
            const durationMs = Date.now() - t0;
            const log = [proc.stdout.trim(), proc.stderr.trim()].filter(Boolean).join("\n");
            if (proc.code !== 0) {
              sendJson(res, 500, {
                ok: false,
                id: slug,
                durationMs,
                error: `Blender exited with code ${proc.code}`,
                log,
              });
              return;
            }

            const distGlb = path.join(distMotionsDir, `${slug}.glb`);
            const distManifest = path.join(distMotionsDir, "manifest.json");
            await copyFileAtomic(distGlb, path.join(publicMotionsDir, `${slug}.glb`));
            await copyFileAtomic(distManifest, path.join(publicMotionsDir, "manifest.json"));
            if (existsSync(publicMotionsSourceDir)) {
              await copyFileAtomic(motionPath, path.join(publicMotionsSourceDir, `${slug}.json`));
            }

            const manifestObj = JSON.parse(await readFile(distManifest, "utf-8")) as {
              motions?: Array<Record<string, unknown>>;
            };
            const motionsList = manifestObj.motions ?? [];
            const entry = motionsList.find((m) => m.id === slug) ?? null;

            sendJson(res, 200, {
              ok: true,
              id: slug,
              durationMs,
              entry,
              manifestCount: motionsList.length,
              log: proc.stdout.trim(),
            });
          } catch (err) {
            sendJson(res, 500, {
              ok: false,
              id: slug,
              durationMs: Date.now() - t0,
              error: String(err),
            });
          } finally {
            bakeInProgress = false;
          }
          return;
        }

        const motionMatch = urlPath.match(/^\/api\/motions\/(.+)$/);
        if (motionMatch && (method === "GET" || method === "PUT")) {
          const slug = extractSlug(motionMatch[1]);
          if (!slug) {
            sendJson(res, 400, {
              ok: false,
              errors: ["Invalid motion slug (must match ^[a-z0-9-]+$)"],
              error: "Invalid motion slug (must match ^[a-z0-9-]+$)",
            });
            return;
          }
          const motionPath = path.join(motionsDir, `${slug}.json`);

          if (method === "GET") {
            if (!existsSync(motionPath)) {
              sendJson(res, 404, { ok: false, error: `Motion not found: motions/${slug}.json` });
              return;
            }
            const rawText = await readFile(motionPath, "utf-8");
            res.statusCode = 200;
            res.setHeader("Content-Type", "application/json; charset=utf-8");
            res.setHeader("Cache-Control", "no-store");
            res.end(rawText);
            return;
          }

          if (method === "PUT") {
            let bodyText: string;
            try {
              bodyText = await readRequestBody(req);
            } catch (err) {
              if (err instanceof HttpPayloadError) {
                sendJson(res, err.statusCode, { ok: false, errors: [err.message], error: err.message });
                return;
              }
              sendJson(res, 400, { ok: false, errors: [String(err)], error: String(err) });
              return;
            }

            let parsed: unknown;
            try {
              parsed = JSON.parse(bodyText);
            } catch (err) {
              const msg = `Invalid JSON payload: ${String(err)}`;
              sendJson(res, 400, { ok: false, errors: [msg], error: msg });
              return;
            }

            if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
              const msg = "Motion payload must be a JSON object";
              sendJson(res, 400, { ok: false, errors: [msg], error: msg });
              return;
            }

            const docId = (parsed as Record<string, unknown>).id;
            if (docId !== slug) {
              const msg = `Payload id (${String(docId)}) does not match URL slug (${slug})`;
              sendJson(res, 400, { ok: false, errors: [msg], error: msg });
              return;
            }

            const canonical = JSON.stringify(parsed, null, 2) + "\n";
            try {
              const check = await runProcess(pythonBin, [validatePy, "--stdin", `${slug}.json`], {
                cwd: repoRoot,
                stdinText: canonical,
              });
              if (check.code !== 0) {
                let errors: string[] = [];
                try {
                  const resJson = JSON.parse(check.stdout) as { errors?: string[] };
                  if (Array.isArray(resJson.errors)) errors = resJson.errors;
                } catch {
                  // Ignore JSON parse failure on validator error output
                }
                if (errors.length === 0) {
                  errors = [check.stderr.trim() || check.stdout.trim() || "Validation failed"];
                }
                sendJson(res, 400, { ok: false, errors, error: errors[0] });
                return;
              }

              await writeTextAtomic(motionPath, canonical);
              if (existsSync(publicMotionsSourceDir)) {
                await writeTextAtomic(path.join(publicMotionsSourceDir, `${slug}.json`), canonical);
              }
              sendJson(res, 200, { ok: true, id: slug, path: `motions/${slug}.json` });
            } catch (err) {
              sendJson(res, 500, { ok: false, errors: [String(err)], error: String(err) });
            }
            return;
          }
        }

        sendJson(res, 404, { ok: false, error: `Unknown API route: ${method} ${urlPath}` });
      });
    },
  };
}

/** Replaces Vite's public copy: hard links the compiled clips, which are most of the build, and copies the rest. */
function linkPublicClipsPlugin(): Plugin {
  let publicDir = "";
  let outDir = "";

  function place(from: string, to: string): void {
    mkdirSync(to, { recursive: true });
    for (const entry of readdirSync(from, { withFileTypes: true })) {
      const src = path.join(from, entry.name);
      const dest = path.join(to, entry.name);
      if (entry.isDirectory()) {
        place(src, dest);
        continue;
      }
      if (entry.isFile() && entry.name.endsWith(".glb")) {
        try {
          linkSync(src, dest);
          continue;
        } catch {
          // The filesystem cannot link here, so copy instead.
        }
      }
      copyFileSync(src, dest);
    }
  }

  return {
    name: "anatomy-rig-link-public-clips",
    apply: "build",
    config: () => ({ build: { copyPublicDir: false } }),
    configResolved(config) {
      publicDir = config.publicDir;
      outDir = path.resolve(config.root, config.build.outDir);
    },
    writeBundle() {
      if (existsSync(publicDir)) place(publicDir, outDir);
    },
  };
}

/** What the app shows as its build: the package version and the commit it was built from. */
function appBuild(): Record<string, string> {
  const viewerDir = path.dirname(fileURLToPath(import.meta.url));
  const { version } = JSON.parse(readFileSync(path.join(viewerDir, "package.json"), "utf-8")) as { version: string };
  let commit = "dev";
  try {
    // No tag matches, so this prints the short commit, with "-dirty" when tracked files have changed.
    commit = execFileSync("git", ["describe", "--always", "--dirty", "--match=no-tag"], {
      cwd: viewerDir, encoding: "utf-8", stdio: ["ignore", "pipe", "ignore"],
    }).trim() || commit;
  } catch {
    // Built outside a git checkout, or without git.
  }
  return { __APP_VERSION__: JSON.stringify(version), __APP_COMMIT__: JSON.stringify(commit) };
}

export default defineConfig({
  plugins: [studioDevApiPlugin(), linkPublicClipsPlugin()],
  define: appBuild(),
  // picker.html is a try-it page for the embeddable clip picker that host apps mount.
  build: { rollupOptions: { input: { main: "index.html", picker: "picker.html" } } },
});
