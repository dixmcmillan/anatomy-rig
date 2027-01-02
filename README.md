# anatomy-rig

An open-source, biomechanics-first 3D anatomical rig, semantic movement compiler, and interactive viewer designed for movement coaching and education.

## Architecture

This repository separates **anatomy**, **motion**, and **presentation** along strict JSON and glTF 2.0 (`.glb`) contracts so outputs work identically in web/Fable apps (via Three.js) and native apps (via Godot):

```
schemas/rig-schema.json     ──► scripts/build_rig.py (Blender)     ──► dist/base-figure.glb
motions/*.json (semantic)   ──► scripts/compile_motion.py (Blender) ──► dist/motions/*.glb + manifest.json
dist/motions/*              ──► viewer/ (Three.js / Fable interop) or Godot
```

### Why Semantic Anatomical DOFs?
Instead of authoring raw 3D quaternions, movements are expressed in clinical joint angles (`hip_flexion_L: 105`, `shoulder_flexion_R: 165`, `ankle_dorsiflexion_L: 24`) validated against physiological ROM limits in `schemas/rig-schema.json`. Coupled joint mechanics—like scapulohumeral rhythm during overhead arm elevation and automatic ground-contact pelvis positioning—are applied during compilation. This enables:
1. **Agent-authored animations** from natural-language movement descriptions.
2. **Clean mocap/LiDAR retargeting** onto the same canonical skeleton.
3. **Dynamic muscle-zone highlighting** at runtime without re-rendering videos.

## Quickstart

Requirements: **Blender** (`blender` on PATH), **Python 3.10+**, **Node 20+**.

```bash
make viewer-install
make build          # validate schemas -> build rig in Blender -> compile sample motions
make test           # run Blender and compiled movement regression checks
make audit          # scan the full library and write a review queue to dist/audit/
make viewer-dev     # launch interactive 3D viewer at http://localhost:5173
make viewer-lib     # build embeddable ESM Three.js library + TypeScript declarations
```

See the [movement audit guide](scripts/audit/README.md) for playback links, measurement limits and instructions for checking a few clips.

## Explore a movement

Open **Library**. Under **What are you working on?**, pick a body area, or pick a goal under **Or start from a goal**. Each choice shows how many clips it holds. **Narrow it down** offers further choices, and each filter you picked stays on screen as a chip you can remove. **Recently opened** lists the last clips you picked in this browser, and **Browse all** shows the full list. See [the guided start](docs/movement-finder.md#the-librarys-guided-start).

You can also try **Examples** or enter a goal like “improve my squat”. Choose a refinement such as **Depth** or **Add weight**. Search runs locally using the exercise catalog and phrase matching. The viewer does not send your query to a search service or save it in your review notes.

- Use **Filters** to combine body area, primary muscle, training goal, movement pattern, method, technique, starting position, difficulty, equipment and category. Remove individual filters or choose **Clear all**.
- Under **All builds & tools**, choose **Fuller legs** and open **Bodyweight Squat**. The viewer switches to one figure with the build selected. Try **Fuller waist** in the same menu. **Find builds & tools** returns to the library. Choose **All builds & tools** again to keep your search and other filters.
- Counts show matching movements. **Paired comparison** opens two exercises, **Illustrated variation** changes the trunk position in a reach, and **What if?** shows an earlier stop in the same exercise. **See a compensation** opens [draft examples](docs/motion-comparisons.md#see-a-compensation) of one enlarged change in body position. The backward reach and reverse lunge open as two labeled stills. **Shoulder anatomy** works on every figure. Choose **Show shoulder movements** to narrow the list by body area.
- Tap a muscle on the model or choose **Find** beside a muscle in the inspector. “Glute med” finds gluteus medius on either side. Use **Include secondary matches** to add supporting roles. Search uses whole-exercise targets, independent of the phase playing.
- **Related** shows variations of the current exercise. Try “easier than a hip airplane” or “what comes after a glute bridge?”. Each progression explains what changes. If a direction has no curated link, choose **All connections** to see other options.
- Leave equipment out with phrases such as “no bench”, “row without a bench” or “glutes, no bands or dumbbells”. **Related** keeps the exclusion. “No equipment” shows bodyweight and floor exercises.
- Choose **Hip anatomy** on Hip CAR, Hip-Led Squat or Bodyweight Squat. [Compare the two squats](docs/hip-cutaway.md#compare-the-two-squats) to see how far the blue pelvis tips as the gold thigh turns in its socket. Switch sides or reveal the glutes and deep rotators.
- Choose **Knee anatomy** on Forward Step Down, Long Arc Knee Extension, Bodyweight Squat or Reverse Lunge. [Compare the front and rear knees](docs/knee-cutaway.md#follow-the-kneecap-in-a-reverse-lunge) at 2.4 s, then look inside at the menisci and cruciate ligaments.
- Choose **Ankle anatomy** on Ankle Pump, Knee-to-Wall Ankle Rock, either heel drop off a step, [Standing Calf Raise](docs/ankle-cutaway.md#rise-onto-the-ball) or [Seated Ankle CARs](docs/ankle-cutaway.md#follow-the-reversal). In the calf raise, watch the heel rise around the ball of the foot as the shin holds still. In the circles, follow the right sole as it turns in, points and turns out, then reverses at 5 s. Trace the Achilles tendon, plantar fascia and individual ankle ligaments in [matched close-ups](docs/ankle-cutaway.md#follow-the-soft-tissues).
- Choose **Spine anatomy** on Cat-Cow, Lumbar Roll-Up, Barbell Romanian Deadlift, [Prone Press-Up](docs/spine-cutaway.md#lift-the-chest) or [Wall-Reach Hip Hinge](docs/spine-cutaway.md#reach-the-wall). In the press-up, watch the pelvis stay down as the spine arches. At the wall, watch the pelvis tip forward as the lower back keeps its curve. Compare the long **Erector spinae** columns with the short, deep **Multifidus** bundles. Pick either side to see the attachments. Switch to **Discs → L5–S1** for the front and back gaps or **Ligaments** to follow the bands. See [matched muscle views](docs/spine-cutaway.md#compare-the-back-muscles) and the [roll-up correction](docs/spine-cutaway.md#does-the-roll-up-stay-curled).
- Open **Shoulder anatomy** to look inside either shoulder at the current moment. Choose **Muscles** to follow the cuff tendons as the upper arm turns. Toggle **Lat** over either layer to see the connection to the lower back. Tap a structure or pick it from the list to isolate it. See the [cutaway guide](docs/shoulder-cutaway.md) for the model, controls and limits.
- On [47 supported demonstrations](docs/figure-builds.md), use **Figure appearance** to compare a fuller figure, a female frame, a softer torso and different waist and leg shapes at the same moment. Each movement lists only the shapes that fit it. Select **Original** to reset the build.
- Choose **Motion guides** under **All builds & tools** and open **Pull-Up**. Follow the blade tip **Relative to chest**, then switch to **In room** at the same instant. Try the elbow, turn on **Start pose** or **Fade**, and compare with the hand on the bar. On **Hand-Supported Mini Squat**, a single steady marker shows the wrist staying level on the pole. See the [landmarks and phases](docs/motion-guides.md) for other examples.
- Choose **Compare** on [selected shoulder movements, squats, push-ups, step-ups, heel drops and ankle rocks](docs/motion-comparisons.md) to play two figures side by side. Try **See reach** on Shoulder CAR or **See lift-off** on Forearm Wall Slide. Drag either figure to orbit both.
- **Learn** appears for movements with teaching text. It starts with the goal of the exercise and why it is done that way, then shows the setup and plays one step at a time. It ends with signs you are on track and what to try next. Text that no coach has reviewed is labeled as a draft.
- **Easier**, **Harder** and **Swap** beside the player follow the curated links. A number means there are several to compare. A control is hidden when the movement has no link of that type.
- Choose **What if?** on Knee-to-Wall Ankle Rock, Wall-Reach Hip Hinge or Mini Squat to see [an illustrative limit on travel](docs/illustrative-limits.md). The example shows the effect of an earlier stop without inferring a cause. On the hinge, move the **Knee limit** and choose **Find another way** to watch B reach the wall with its knees held at that bend.
- **Copy link** saves the movement, time, camera view and any open comparison. Opening the link shows that moment paused.
- In **View** on Scapular Pull-Up or Pull-Up, open **Bookmarks** to save the current pose and camera with an optional note and mark. Choose a point on the right blade tip, elbow or bar hand, or a line between two of them. Marks follow the model through playback and can be seen through the figure. Editing the active bookmark updates its mark in place. **Hide mark** clears the overlay. Select a saved pose to pause there and show its mark again. Reopen **Bookmarks** to **Return to original view** with its previous mark, or choose **Edit** to change the note or mark, or remove the bookmark. Consecutive jumps share one return point. Seeking or changing the camera before the next jump sets a new return point. Bookmarks stay in this browser profile on this site. Anyone using the same profile can see them. Links, exports and shared reviews exclude notes and marks.
- “FRS hips” includes related CARs and PAILs/RAILs techniques. “FRC”, “PNF”, “DNS”, “Pilates”, “Yoga” and “Feldenkrais” select explicitly tagged exercises. Search “yoga block” for the equipment.
- Try “McGill Big Three”, “Otago walking”, “ATG” for knees over toes, or “McKenzie” and “MDT” for repeated spinal movements. The [method collections](viewer/src/methods.ts) distinguish tagged exercises, related movements and adaptations. These individual demos imply no clinical assessment, complete program or endorsement.

Recognized symptom phrases open guidance before exercise results. This is a library of demonstrations. Its keyword checks cannot assess symptoms, rule out urgent problems or determine which movements are safe for you. See the NHS guidance on [joint pain](https://www.nhs.uk/symptoms/joint-pain/), [back pain](https://www.nhs.uk/conditions/back-pain/) and [chest pain](https://www.nhs.uk/symptoms/chest-pain/).

The model starts paused and camera presets change at once when your system asks for reduced motion. Embedding hosts can override the start with `autoPlay`.

On small screens, the library and inspector open over the viewer. Choose an exercise or close the panel to return to the model.

- Choose **Props** to hide or show individual items, including supports. A matched pair shares one control. With one item, the button toggles it directly. Press **P** to hide everything or restore all items. A different exercise starts with its equipment visible. The movement, cues and muscle highlights stay the same, even when the support under the figure is hidden.
- Select a phase or use the arrows beside the timeline to jump between phases. **Loop Phase** repeats the entire named phase, including consecutive poses with the same label.
- Use the shirt button for **Figure appearance**. Choose neutral or graphite clay, training clothes with a skin tone and shirt color, or an anatomical zone map. Green marks approximate surface regions. Exercise highlights appear over them. Anatomy cutaways temporarily use the neutral shell. The choice stays local and applies to both panes in Compare.
- Select a muscle to highlight it manually. **Resume by phase** restores the exercise’s highlights. Selecting a new exercise also restores them.
- Choose **Reset view** to return to the suggested camera angle. Focus the model to orbit with the arrow keys, pan with Shift and arrows, zoom with + or −, or reset with Home. Open **?** to see or disable single-key shortcuts.
- In **Studio**, the inspector shows which keyframe receives edits. Scrubbing previews the movement independently. Use **Jump** to return to the selected keyframe. Closely spaced keyframes appear in a time picker.

Embedding hosts can call `viewer.getProps()` for the current motion’s `{ id, label, visible }` items, then `viewer.setPropVisible(id, false)` to hide one. The bridge accepts `getProps` (items in the acknowledgment payload) and `setPropVisible` with `{ id, visible }`. Use `setPropsVisible` for everything. The constructor’s `showProps` option sets the initial visibility for each exercise. Wait for the `loadMotion` acknowledgment before changing visibility for the new exercise. Hiding individual items affects only those items. Use the all-props command to start additional items hidden in Studio or Compare.

### Maintaining discovery data

Before adapting an exercise, check the [motion feasibility reviews](docs/motion-feasibility.md) for tested contacts, equipment limits and procedures that need a distinct setup.

Embedding hosts can pass `appearance` at construction, call `viewer.setFigureAppearance({ finish: "training", tone: "umber", kit: "ocean" })`, or send that object as the `setFigureAppearance` command payload. Use `viewer.getFigureAppearance()` to read the selection. The other finishes are `clay` (default), `graphite` and `anatomy`. Clothing is drawn on the surface and does not alter body dimensions.

When adding a library movement, use its ID in [the catalog](viewer/src/catalog.ts) and add a meaningful connection in [the relationships file](viewer/src/relationships.ts). Use `alternatives` for a shared focus, `progress` for a change with a reason in both directions, `prepare` for a component skill or `pair` for complementary work. Keep the authored muscle roles, equipment, difficulty and method tags in the motion itself. Studio drafts can be searched before classification.

Run `npm --prefix viewer test` after building the viewer library. The discovery tests check coverage against the source motions, every connection and its reverse, exact names, filter combinations and everyday queries.

## Deploy a private viewer

After [one-time setup](docs/publishing.md#private-viewer), run either command
from the branch you want to share. Both include uncommitted edits.

```sh
make deploy-homelab        # Rebuild the rig, motions and viewer, then publish
make deploy-homelab-quick  # Rebuild the viewer using matching cached motions
```

You can also ask an agent to `$deploy-viewer`. Deployments are manual.
Pushing a branch or merging a PR leaves the hosted viewer alone.

## Review movements

Open **View** on a [private viewer with shared reviews enabled](docs/publishing.md#shared-reviews).
Your devices and agents use one queue. For a local viewer, run `make viewer-dev` and open
the localhost URL. With assets already built, `npm --prefix viewer run dev` skips the rebuild.

### Work through a batch

Select **Review** in the top bar. Choose a batch or use **Continue reviewing** to pick up where
you left off. The viewer groups the loaded demos into batches of 5 to 10 by movement pattern
and, where possible, difficulty. The library shows the whole batch, including demos you
already checked.

| Key | In a review batch |
| --- | --- |
| **R** | Mark the demo reviewed and advance. |
| **C** | Pause and pin a comment to this time and camera angle. |
| **⌘/Ctrl + Enter** | Save the comment and advance. |
| **N** | Skip without marking. The viewer returns to skipped demos before the batch is complete. |
| **B** | Go back to the previous demo without changing its status. |

The counters show first-pass progress. Saving a comment counts the demo once, even while the
comment is open or awaiting verification. The viewer stops at the end of each batch.
Use **End review** to stop earlier or select the batch name to switch. This browser remembers
the last demo you opened in Review. The review queue stores the decisions.

### Review individual demos and verify fixes

Select **Comments** in View. On small screens, open **Muscles & Notes** or **Notes** first.
Open **Comments** or tap **Refresh** to see the latest changes. Outside a batch, saving a
comment or marking a demo reviewed keeps the current demo on screen.

- Tap **Pin current time** or press **C** to pause and pin a comment to the current time, phase and camera angle. Select **Whole demo** for a general change or a new variation. Choose a priority and save.
- Click a numbered timeline marker or a timestamp in **Comments** to replay that view. Use **Re-pin here** to move an unsaved note. Drafts stay with their demo until you leave the page.
- Use **Mark reviewed** for a demo that looks good. **Next demo** skips ahead without marking it. Filter the library by review status, combine it with search or equipment filters, and turn on **Priority first** to see urgent requests first.

An agent in any worktree of this clone can read the queue with the viewer closed.

```bash
python3 scripts/reviews.py list                  # Open comments as JSON, high priority first
python3 scripts/reviews.py ready 12 15           # Example comment IDs after verifying changes
python3 scripts/reviews.py list --status verify  # Fixes awaiting a second look
```

Use **Refresh** after an agent finishes. **Resolve** closes a comment and **Reopen** returns it to the agent queue. A demo counts as reviewed once all its comments are resolved.

By default, the development viewer and agent commands use `movement-reviews.sqlite3`
in the shared Git directory. Enabling shared reviews points both at the private
server. Existing local reviews stay in place and remain accessible with
`python3 scripts/reviews.py --local list`. Reviews stay out of Git, static
assets and npm packages. Studio hides the review controls.

## Host Integrations

- **Three.js / Browser / WebView Library (`anatomy-rig-viewer`)**: [`viewer/src/index.ts`](viewer/src/index.ts) exports `MovementViewer`, `mountMovementViewer`, `attachPostMessageBridge`, and `RigSolver` (built to `viewer/dist-lib/index.js` + `index.d.ts` via `make viewer-lib`, with `three` as a peer dependency). Supports the Style A2 light theme preset (`theme: "style-a2"` / `"light"`) alongside the default dark studio preset, safe frame snapshots (`captureSnapshot()` / `captureSnapshotDataUrl()` even with `preserveDrawingBuffer: false`), and explicit `allowedOrigins` filtering on `attachPostMessageBridge`.
- **Three-Free SSR Registry (`anatomy-rig-viewer/registry`)**: [`viewer/src/registry.ts`](viewer/src/registry.ts) exports pure manifest types, schema validators, theme palettes, and asset URL helpers with zero `three` or browser globals for server-side rendering and route validation.
- **Movement finder and clip picker**: `createMovementFinder` in `anatomy-rig-viewer/registry` ranks the best clips for an exercise name and combines search with filters that carry counts. `mountMovementPicker` in `anatomy-rig-viewer` is the picker a host embeds. See [the finder guide](docs/movement-finder.md).
- **Fable 4**: [`integrations/fable/README.md`](integrations/fable/README.md) (`AnatomyRigViewer.fs` bindings).
- **Godot 4**: [`integrations/godot/README.md`](integrations/godot/README.md) (`GLTFDocument` loader + lossless `muscle_highlight.gdshader`).

## Packaging & Static Asset Publishing

Compiled runtime assets (`dist/base-figure.glb`, `dist/muscle-mask.png`, `dist/motions/*.glb`, and slim runtime `dist/motions/manifest.json` without authoring `dofs`) can be published under versioned prefixes (`/v<version>/...` plus configurable latest alias) to a public Cloudflare R2 bucket with CORS headers via `make publish-assets` (or `make publish-assets-dry-run`). See [`docs/publishing.md`](docs/publishing.md) for npm package release and Cloudflare R2 setup instructions.

## License & Attribution

Code, schemas, scripts, and the `anatomy-rig-viewer` library in this repository are licensed under the **MIT License** ([`LICENSE`](LICENSE)).

Surface-mesh provenance and attribution notes:
- **MPFB2 / MakeHuman** base meshes (used to build the bundled procedural mannequin in [`rig/mpfb_body_cc0.json.gz`](rig/mpfb_body_cc0.json.gz)) are **CC0 1.0 Universal** (public domain).
- The [shoulder](docs/shoulder-cutaway.md), [hip](docs/hip-cutaway.md), [knee](docs/knee-cutaway.md), [ankle](docs/ankle-cutaway.md) and [spine](docs/spine-cutaway.md) cutaways use simplified, fitted, mirrored and animated meshes from the [BodyParts3D archive](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html). BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International.
- **Z-Anatomy** meshes (for optional high-detail visual surface upgrades) are **CC BY-SA 4.0** (commercial use allowed; keep derivative 3D assets under CC BY-SA 4.0 with attribution).
- Avoid bundling **SMPL / SMPL-X** meshes directly in commercial-use open-source distributions (their default license is non-commercial research only); retarget joint rotations onto your own CC0/CC BY-SA rig instead.
