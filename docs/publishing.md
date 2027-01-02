# Packaging & Static Asset Publishing Runbook

`anatomy-rig` ships two versioned artifacts consumed by downstream applications (such as Coach OS):

1. **npm package (`anatomy-rig-viewer`)** — built from [`viewer/`](../viewer/package.json), exposing:
   - `anatomy-rig-viewer` (`MovementViewer`, `mountMovementViewer`, `attachPostMessageBridge`, `RigSolver`, and types) with `three` and `@types/three` (`>=0.175.0 <0.190.0`, tested on `0.186.x`) as optional peer dependencies. TypeScript consumers importing `anatomy-rig-viewer` should install `@types/three` alongside `three`; `"anatomy-rig-viewer/registry"` requires neither.
   - `anatomy-rig-viewer/registry` — a zero-`three`, browser-free ESM entry point (`validateMotionManifest`, `parseMotionManifest`, `createMotionRegistry`, `resolveAssetUrl`, `resolveViewerThemePalette`, and the [movement finder](movement-finder.md) `createMovementFinder`) safe for Cloudflare Worker / Node SSR.
2. **Static 3D asset bundle (`dist/`)** — compiled by Blender (`make build`):
   - `base-figure.glb`
   - `muscle-mask.png`
   - `motions/*.glb`
   - `motions/manifest.json` (slim runtime manifest retaining metadata, `recommended_views`, `muscles`, and `phases[].{t,label,cue,active_muscles}` while stripping authoring `dofs` and per-keyframe constraint specs).

## Which release a change needs

- **Motion-only additions** (new or updated `motions/*.json` using existing schema DOFs, props and viewer features) need an R2 release only. Bump `viewer/package.json` `"version"`, run `make build && make test && make test-parity`, upload the assets, then update the asset base URL downstream. No npm release or downstream code change is needed.
- **Engine, schema or prop additions** (changes to `viewer/`, `anatomy-rig-viewer/registry`, shaders, camera presets, or new accessory or apparatus types) also need a new `anatomy-rig-viewer` version on npm and a dependency bump downstream.

---

## Private viewer

Use these commands to put the interactive site on a private host. This
workflow is independent of npm and R2. Any branch works, including local
changes you have yet to commit. Check `git status --short` before deploying.

### One-time setup

Use the [build prerequisites](../README.md#quickstart). Configure the
publisher and viewer URL in the clone's local Git config. Linked worktrees
share these settings. Substitute your own values.

```sh
git config --local anatomyRig.deployProgram "/absolute/path/to/publish-viewer"
git config --local anatomyRig.viewerUrl "https://viewer.example"
```

The program must be an executable that takes the absolute path to
`viewer/dist` as its only argument, publishes the static site at the root of
the configured HTTPS origin, and exits successfully once the site is ready.
It owns authentication, host checks, release selection and rollback. Keep
the program and its credentials outside this public repository.

### Deploy on demand

- Run `make deploy-homelab` for the first deploy in each worktree and after
  editing motions, rig inputs, schemas or the compiler. It runs the full
  Blender and Vite build. The first run installs missing viewer dependencies
  with `npm ci`.
- Run `make deploy-homelab-quick` for viewer-only changes. It checks the
  inputs and cached runtime files against the last full deployment build,
  validates motions and reruns TypeScript and Vite without Blender. If the
  cache is missing or stale, run the full command.
- To delegate the choice, ask an agent to use
  [`$deploy-viewer`](../.agents/skills/deploy-viewer/SKILL.md) in this worktree.
  There is no deployment trigger on a push, merge or CI run.

Both commands check the hosted page, manifest and first animation against
the local build. A failed check after publishing can mean the new release
is already live. Inspect the current release before retrying and use your
publisher's rollback procedure if needed.

To see which build a browser is showing, open the help panel (**?**). Its
last line gives the package version, the commit the site was built from and
the number of movements in the manifest. A commit ending in `-dirty` was
built with uncommitted changes, and `dev` means Git was unavailable.

### Shared reviews

To share comments across devices, serve `scripts/review_api.py` as a WSGI
app (`review_api:application`) behind your private authenticated HTTPS proxy.
Only forward the exact path `/api/reviews`. Preserve Host and Origin, limit
requests to 32 KiB, and keep the upstream socket private. Access to this
endpoint grants read and write access to the entire queue.

Set these environment variables on the server.

- `REVIEW_ORIGIN` is the HTTPS origin without a trailing slash.
- `REVIEW_MOTIONS` points to the active build's read-only `assets/motions-source`.
- `REVIEW_STATE` is a persistent, writable directory outside the web root.
  Back up its `movement-reviews.sqlite3` with SQLite's backup command.

After configuring `anatomyRig.viewerUrl`, run
`git config --local anatomyRig.sharedReviews true` and redeploy. The deploy
command enables the existing review controls and checks the API. For a
manual Vite build, set `VITE_SHARED_REVIEWS=1`. Static builds default to
reviews off. Studio saving and baking still require the development server.

The same Git setting routes local review requests and agent commands to the
shared queue. Failures surface without switching databases. Set it to
`false` to resume using the local database. No notes are copied automatically.

---

## 1. Local Build & Pre-Release Verification

Run the full validation, Blender build, parity, library build, and dry-run checks before publishing:

```bash
make validate
python3 -m unittest discover -s scripts/tests -p 'test_*.py'
make build
make test
cd viewer && npm run build && npm run build:lib && npm test && cd ..
make test-parity
make publish-assets-dry-run
```

Inspect the npm tarball contents without publishing:

```bash
cd viewer && npm pack --dry-run
```

Confirm `package.json`, `LICENSE`, and `dist-lib/{index.js,index.d.ts,registry.js,registry.d.ts}` are present and `"private"` is absent.

---

## 2. Publishing `anatomy-rig-viewer` to npmjs.org

1. Bump `viewer/package.json` `"version"` (and commit + tag if releasing a new version). Skip any version already used for R2 assets.
2. Sign in with `npm login`, then check the account and version before announcing anything:
   ```bash
   npm --prefix viewer run release:check
   ```
3. Rebuild and test:
   ```bash
   cd viewer
   npm ci
   npm run build:lib
   npm test
   ```
4. Publish from an interactive terminal. It repeats the check, rebuilds the library, then opens a browser page to approve with a passkey:
   ```bash
   npm publish --access public
   ```
5. Wait for `npm view anatomy-rig-viewer version` to show the new version. npm can accept an upload a minute or more before listing it. Do not publish again while waiting.
6. Install the exact version in an empty project. Import `anatomy-rig-viewer/registry` in Node, then play a band or cuff motion with `mountMovementViewer`.

### When npm and R2 are out of step

R2 releases can be ahead of npm, because motion-only releases skip npm.

- **The package exists as a release file but not on npm:** compare its SHA-256 with the GitHub release notes, and its contents with a build from the tag. If both match, publish that file with `npm publish <file.tgz> --access public`. This keeps the integrity hash that existing lockfiles use.
- **They differ, or npm already has that version:** publish a new version. npm versions are permanent.
- Leave published `/v<version>/` files and release downloads in place. Consumers may install straight from those URLs.

---

## 3. Cloudflare R2 Provisioning & Versioned Asset Upload

### One-Time Bucket Setup

1. Create a public R2 bucket (for example `anatomy-rig-assets`):
   ```bash
   npx wrangler r2 bucket create anatomy-rig-assets
   ```
2. Enable public access on the bucket via either a custom domain (recommended, e.g. `https://assets.example.com`) or an `r2.dev` public URL in the Cloudflare dashboard.
3. Apply the CORS policy in [`config/r2-cors.json`](../config/r2-cors.json) (allows `GET` and `HEAD` for `.json`, `.glb`, and `.png` fetched by `fetch()`, `GLTFLoader`, and WebGL `TextureLoader`):
   ```bash
   npx wrangler r2 bucket cors set anatomy-rig-assets --file config/r2-cors.json
   npx wrangler r2 bucket cors list anatomy-rig-assets
   ```
   > **Note**: In `config/r2-cors.json`, `origins` defaults to `["*"]` for open public consumption. Restrict `allowed.origins` to specific host origins if hosting a private bucket.

### Motion posters

Run `make posters` after `make build` to render one transparent WebP per
motion into `dist/posters/<id>.webp`. Hosts use them where a list shows many
exercises and cannot run a 3D viewer in each row. The poster shows the pose
furthest from the start, from the motion's first `recommended_views` angle.
Publishing includes them when `dist/posters/` exists and stops if any motion
is missing one. The first run needs `cd viewer && npx playwright install chromium`.

### Single-Command Versioned Publish

After `make build` regenerates `dist/`:

```bash
# Dry run first (validates slim manifest, GLB/PNG headers, CORS JSON, and prints plan)
R2_BUCKET=anatomy-rig-assets make publish-assets-dry-run

# Live upload to /v<version>/... (immutable 1-year cache) + /latest/... (5-min cache)
R2_BUCKET=anatomy-rig-assets make publish-assets
```

Available flags on [`scripts/publish_r2_assets.mjs`](../scripts/publish_r2_assets.mjs):

- `--version <semver>` — override version prefix (defaults to `viewer/package.json` `version`).
- `--shared-geometry` stages smaller web clips in a temporary directory. Try `node scripts/publish_r2_assets.mjs --shared-geometry --dry-run` before publishing a new version. The original Blender files stay standalone.
- `--bucket <name>` — target R2 bucket (or `R2_BUCKET` env var).
- `--latest-prefix <name>` — alias prefix alongside `v<version>` (defaults to `latest` or `R2_LATEST_PREFIX`).
- `--no-latest` — upload only `/v<version>/...`.
- `--alias-only` — promote the committed `/v<version>/...` objects directly from R2 into `--latest-prefix` (verifying bucket existence, slim manifest, and GLB/PNG headers) without reading local `dist/` or modifying immutable `v<version>/` keys. Cannot be combined with `--no-latest`.
- `--cors-file <path>` / `--skip-cors` — customize or skip applying bucket CORS.
- `--concurrency <1..16>` — parallel object upload workers (default `4`).
- `--force` — allow overwriting an existing immutable `/v<version>/` release in R2 (normally blocked to protect 1-year `immutable` caches).
- `--dry-run` — validate everything and print the plan without uploading.

With shared geometry, every motion GLB references the same adjacent
`geometry-<sha256>.bin` file using a standard glTF external buffer. Keep that
file alongside the clips when mirroring them. The manifest's optional
`shared_geometry` path lets players request the body alongside the first
motion. Subsequent clips reuse the cached body. Packaging stops before upload
if any mesh or skin data in a clip differs from the base figure. Clips may omit
shapes they never use. An `--alias-only` retry copies the already published files and verifies
the geometry digest automatically. Omit `--shared-geometry` on retries.

Each prefix uploads the shared buffer first when present, then the GLBs and
PNG, and finally `motions/manifest.json`. This keeps the buffer available
even for readers that still have an older alias manifest. The bundle excludes
`.blend` and authoring `rig-schema.json` files.

> **Sequential publishing note**: Because `wrangler r2 object put` does not expose S3 `If-None-Match` conditional writes, run releases sequentially (or serialize automated release jobs under a single GitHub Actions `concurrency:` group). The pre-upload `motions/manifest.json` check guards against accidental re-publishes of an existing release rather than concurrent multi-writer races.

---

## 4. Downstream Host Integration (Coach OS)

Configure Coach OS with the versioned R2 base URL:

```env
ANATOMY_RIG_ASSET_BASE_URL=https://<your-r2-domain>/v0.1.0
```

- **SSR / Validation (no Three.js bundled in server chunks)**:
  ```ts
  import { createMotionRegistry, fetchMotionManifest, resolveAssetUrl } from "anatomy-rig-viewer/registry";
  ```
- **Client 3D Viewer (Style A2 light studio + poster snapshot)**:
  ```ts
  import { mountMovementViewer } from "anatomy-rig-viewer";

  const { viewer } = await mountMovementViewer(container, {
    manifestUrl: `${assetBaseUrl}/motions/manifest.json`,
    assetBaseUrl,
    initialMotion: "bodyweight-squat",
    theme: "style-a2",
  });

  // Safe even with preserveDrawingBuffer: false (requires CORS headers on R2)
  const posterBlob = await viewer.captureSnapshot({ width: 650, height: 800, mimeType: "image/png" });
  ```
- **Hardened iframe / WebView `postMessage` bridge**:
  ```ts
  import { attachPostMessageBridge } from "anatomy-rig-viewer";

  const detach = attachPostMessageBridge(viewer, {
    allowedOrigins: ["https://coach.example.com"],
    targetOrigin: "https://coach.example.com",
  });
  ```
  By default, `attachPostMessageBridge` restricts incoming messages to `targetOrigin` (if concrete) or `window.location.origin` (never `"*"` unless explicitly configured with `allowedOrigins: "*"`).

---

## 5. License & Surface-Mesh Attribution

All code, schemas, scripts, and `anatomy-rig-viewer` sources are MIT-licensed ([`LICENSE`](../LICENSE)). The bundled `base-figure.glb` mannequin derives from **MPFB2 / MakeHuman** (**CC0 1.0 Public Domain**). Any future upgrades incorporating **Z-Anatomy / BodyParts3D** meshes must retain **CC BY-SA 4.0** attribution on derivative 3D assets.
