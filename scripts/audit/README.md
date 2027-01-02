# Audit compiled movement

The [reviewed findings](../../docs/motion-audit/README.md) are a snapshot. Use Node 24 and Python 3. Run the following from the repository root to inspect another export. A flag requests inspection. A clean result covers only the contacts and times measured.

## Run

```sh
# Source inventory only, without Blender, viewer dependencies or any GLBs
node scripts/audit/run.mjs --inventory

# Build once, check known regressions and generate the full review queue
npm --prefix viewer ci
make test audit

# Optional playback evidence
(cd viewer && npx playwright install chromium)
node scripts/audit/evidence.mjs
```

CI inventories every source and runs the detector tests without Blender or exported assets. Locally, `make test` runs Blender checks and all `scripts/audit/*.test.mjs` tests against a fresh build. A regression in a tested contact fails the target. `make audit` writes a review queue and succeeds even when it finds candidates. Inspect playback before deciding whether to change a movement.

With matching exports and viewer library already built, run `node --test scripts/audit/*.test.mjs` to repeat just the tests or `node scripts/audit/run.mjs` for a new queue. Limit the scan by appending exact IDs, for example `node scripts/audit/run.mjs push-up pull-up`. This replaces the aggregate files with the selected subset. Run without IDs for the complete library. The scanner starts two Node processes by default and recycles them after twelve clips each. Set `AUDIT_JOBS=1` for less concurrency or up to 4 on a larger machine. A missing clip, different schema, changed runtime manifest or mismatched duration fails the run. A change to joint angles alone can leave the slim manifest unchanged. Rebuild after source edits.

After this check, run `node scripts/audit/support-intent.mjs` to compare a subset of explicit support instructions with the baked skin. Optional motion IDs narrow the run. It replaces `dist/audit/support-intent.json` with per-side intervals, skipped claims, samples, peaks and travel. Rows marked `review` use manually chosen windows for the [first seven repairs](../../docs/research/support-intent.md) and the [two follow-ups](../../docs/research/support-follow-up.md). Other rows are text matches. Inspect the wording and adjacent phases before acting on either. Recreate the playback sheets with `node scripts/audit/evidence.mjs --triage support-intent support-checks`.

Run `node scripts/audit/arm-depth.mjs` to list how deep each clip's hands and arms sit inside the rest of the body. It prints one JSON line per clip with the deepest contact, and exact IDs narrow the run. Review anything over 10 mm.

- By default it leaves out the upper arm against the trunk, because every arm folds into the chest at the armpit.
- `--distal-trunk` adds the upper arm past 60% of the way from shoulder to elbow, measured in the rest pose.
- With that flag, a line gains a `look` field when the skipped mid-arm skin is more than 30 mm inside the trunk. It can be an ordinary fold, so look at the pose before changing it. Between 10 and 30 mm it prints nothing.
- In a test for a pose that should clear the whole arm, call `scan(entry, { distalTrunk: true, midArm: true })` to count the mid-arm skin in the peak.

The [survey](../../docs/motion-audit/self-contact.md#library-survey-of-arm-and-hand-penetration) and [triage](../../docs/motion-audit/arm-trunk-triage.md) hold reviewed results.

Run `node scripts/audit/drift.mjs` to find slip on equipment, a body balanced on nothing, parts that hang just off the floor, and short pops. It complements the main scan and replaces none of it. It writes `dist/audit/drift.json`. Each clip has a `balance` field: `checked`, `exempt` with the reason the static check does not apply, or `unknown` when no still pose was found. A checked clip lists what it `rests` on and the weight it `carries`, counted at a [nominal mass](balance.mjs). A pass that needs a wall, pole, bar, ball or roller is weaker evidence than a pass on the floor. See the [library report](../../docs/motion-audit/library-coverage.md) for its classes, limits and reviewed results, and [balance with equipment](../../docs/motion-audit/equipment-balance/README.md) for what each item does to the reading. To render stills of any lead, list them in a JSON file and run `node scripts/audit/evidence.mjs --plan <file>`.

On a memory-limited machine, a slower equivalent in a clean checkout is `make validate build-rig`, then for each input invoke the compiler with `--only` so Blender exits between clips. Keep existing exports out of the output directory when doing this.

```sh
set -e
for source in motions/*.json; do
  id=$(basename "$source" .json)
  blender -t 2 --background --python-exit-code 1 --python scripts/compile_motion.py -- \
    --rig dist/base-figure.blend --schema schemas/rig-schema.json \
    --motions-dir motions --out-dir dist/motions --only "$id"
done
make sync-viewer-assets
```

For the historical controls, use the GLBs built at `633adc6` or `9dc46d3` with the audit scripts and run `AUDIT_BASELINE=1 node --test scripts/audit/audit.test.mjs`. Only this opt-in check expects the defects in #219 and #220. The ordinary tests check the repaired seat in #115, pin overrides, roll versus slip, timing, box geometry and alignment with Three.js.

## Read the output

All output stays under `dist/audit/`. A full rerun replaces the CSVs, summary and per-motion traces. Only selected evidence and the reviewed snapshot belong in Git.

| File | Contents |
| --- | --- |
| `inventory.csv` | Compact source review, one row per motion. Merge adjacent identical phase labels or support sets. `?` means unclear, `-` means a release and `+` an acquisition somewhere in the interval. |
| `phases.csv` | One row per source key with bounds in seconds, including the terminal key. Full floor and surface plants, acquires and releases, partial surface and self contacts at the key, equipment and uncertainty. Surface fields use effector / object / contact / weight. |
| `coverage.csv` | Per clip, measured classes, flagged classes, unsupported equipment checks, unclear interval count, observed floor contact windows and GLB SHA-256. A window means a group's lowest vertex stayed within ±6 mm. No force or load is inferred. |
| `flags.csv` | Individual threshold excursions sorted by class and magnitude, with first and last sample, peak, phase, contact context, units and a viewer query. The phase at the peak follows the authored start time. |
| `candidates.csv` | Strongest excursion for each flagged motion and class, sorted by class and magnitude. Inspect the full flags for the opposite side, recurrences or smaller events. |
| `summary.json` | Distinct clip counts per class. The export fingerprint hashes one line per clip in source filename order, formatted as ID, space, GLB SHA-256 and LF. |
| `<id>.json` | Key intervals, per-contact peaks, events, equipment coverage and full signed heights. Read `trace` using `columns`, with seconds first and millimetres above the floor thereafter. |
| `*.jpg`, `*-views.json` | Selected, time-matched 360 × 400 viewer captures and the exact queries to replay them. Pass a sheet name to the evidence command to render just that sheet. |

Start the viewer with `npm --prefix viewer run dev` after syncing the assets. Append a query from the output to the viewer origin, turn highlights off and scrub before and after the indicated time. Camera presets refit the viewport. The six-number views specify position and target, in that order. The capture script uses the built library offline in Playwright Chromium. It advances the animation clock at half speed through the middle time of each triplet, verifies progress, scrubs backwards and renders the exact poses.

## Second pass playback

Use the same matching export, built viewer library and Playwright Chromium as above. The [second review](../../docs/motion-audit/triage/README.md) has a fixed [capture plan](triage.mjs) independent of the scanner. Run either command from the repository root.

```sh
node scripts/audit/evidence.mjs --triage
node scripts/audit/evidence.mjs --triage cradle speed
```

The first command plays all 70 events. The second selects two sheets by name. Other names are `knees`, `bracing`, `stance`, `stack`, `depth`, `seated`, `contact`, `spans` and `flight`. Outputs go under `dist/audit/triage/`, separate from the first pass.

- `<name>.jpg` shows the peak in context, then three exact seeks in one fixed view. For peaks at the start or end of a loop, read across the wrap.
- `<name>-live.jpg` shows seven frames copied from the running viewer in each view, context above detail. The clock runs at half speed, or at one tenth speed for the timed turn and one third for the block touchdown. Timestamps can vary with rendering speed.
- `<name>-views.json` records ID, three seek times, both camera angles, playback times and, for suspension drills, visible strap lengths at each seek in metres (left then right, null if hidden). Use the second angle for the detail sequence. For example, append `?motion=cat-cow&t=1.5&view=-1.12_0.17_0.38_-0.12_0.12_0.03` to the viewer origin.

For a new export, check the event times and views against the new queue before reusing a sheet. The capture plan does not discover new peaks.

The [equipment review](../../docs/motion-audit/equipment/README.md) uses the same player and output directory. Select those sheets explicitly.

```sh
node scripts/audit/evidence.mjs --triage equipment-balls equipment-hands
node scripts/audit/evidence.mjs --triage equipment-gaps equipment-bands
```

## Interpretation and limits

The inventory resolves each per-key array over the motion default, including an explicit empty array. A name present at both ends is a candidate plant. A changed pin is a release or acquisition. Surface distances require full weight at both ends. Changing offsets, partial constraints and no named support warrant manual review. Without floor or surface pins the stance modes provide candidate feet or palms. The generic floor mode specifies the lowest point only. Hints from tags and names help choose a view and never enter a measurement. Self pins, offsets and other metadata remain available for interpreting contact.

The scan reads the first compiled animation, including its true end before wrapping, at baked frames, half frames and authored times. For a duration rounded off the frame grid the final sample is at the declared end. Motion deltas use only the regular grid. The default body uses all position morphs and skin weights in world space. Vertex labels follow the first exported skin influence. The seat includes pelvis and proximal thighs. The shin group includes patella and distal thigh. Elbow includes forearm and distal upper arm. Hands and feet include digits. A nearby finger, knee or thigh can therefore mask loss of the particular contact intended.

| Class | Review condition |
| --- | --- |
| floor, hover, support | Any group's low point >4 mm below world Y = 0, whole figure >30 mm up during floor mode, a named ground plant or an unsupported scene without apparatus, or a planted group's low point >20 mm up. Flight and deliberate lifts need context. |
| palm | For at least 250 ms of expected floor support, the lowest palm vertex stays >8 mm up, the lowest fingertip stays within ±2 mm and all non-distal finger segments stay >2 mm up. A break restarts the interval. |
| slide | The least-travelled of at least three identical vertices that remain within ±6 mm moves >25 mm horizontally after at least 150 ms of plant. Reset on release or turnover. A fixed pivot suppresses a flag. Individual heel pins and sliding along apparatus are outside this test. |
| jump, velocity, seam | Any skin vertex moves >100 mm in a half frame, changes velocity by >2,000 mm/s between half steps, or ends a looping clip >20 mm from its start. Fast drills can cross the speed thresholds. A pose-continuous loop can still change speed. |
| body | More than eight hand vertices inside a foot, shin, trunk or head, or foot vertices inside the opposite foot. The nearest triangle on each side along world X must face outwards with >1 mm clearance. Only triangles wholly in the target group count. Seams, folds and open boundaries make this a proxy. Counts measure neither penetration depth nor unique anatomical points. |
| box, surface, equipmentFloor | Skin >12 mm inside an unscaled oriented box or bevelled yoga block, a named support gap >20 mm, or a rendered equipment vertex >5 mm below the floor. A bench side, leg or frame can mask a missing top contact. |
| shaft, grip, axial, barTravel | A non-hand vertex >5 mm inside a pole, dowel (shaft, caps or padding), modelled barbell shaft, landmine shaft or suspension strap. For supported grips, >12 mm clearance from the nearest hand skin to the pole, handle capsule, kettlebell tube or band grasp. Also check >25 mm palm travel along a straight moving grip or in world space at a fixed pull-up bar. A single touching finger can hide a poor grasp. |
| strap, attachment | Suspension strap length differs from its initial length by >50 mm, or a slider, wrap, band end, tube joint, carried block or ball is >30 mm from its assigned contact. |
| ball | Skin >30 mm inside a spherical stability ball. This uses the attachment distance as a review scale for a soft prop. A squeeze or cradle can legitimately compress the ball. |

### Palm grounding

In `flags.csv`, filter for `palm`. Each row gives the hand, lowest fingertip bone, peak **palm gap** in mm, time and interval. The review hint gives the signed tip height at the peak and distinguishes [flat-palm stance](../../docs/authoring-motions.md) or palm wording from a hand pin with unspecified contact area. The hand must be pinned at both ends of the interval. For an unpinned “supporting hand” the scan requires a continuous foot plant, exactly one wrist extended at least 45° throughout and no equipment. The review hint marks this case as inferred. Check the intended contact before changing a pose.

The scan skips surface and self contacts, held props, closed grips and likely fist or fingertip instructions. Wording is a heuristic and unpinned transfers can go unclassified. Even for unclassified hands, clip traces include `palm_L/R` (hand and palm bones) and `tip_L/R` (distal digits, including thumb). Skin heights cannot establish contact area or load. See the [original measurements](../../docs/research/residual-contact-triage.md#palms-and-fingertips).

### Equipment contacts

Read `checked`, `peaks` and `unknown` together in the clip JSON. A negative signed gap means overlap. Depth events report positive millimetres. A clip can have measured attachments and untested solids on the same prop.

- **Dowels.** The audit checks non-hand skin vertices against the world-space faces of the stretched shaft, both flat-ended caps and the optional sleeve. Each supported piece appears under `shaft:dowel0/<piece>` in `checked`. Unsupported meshes leave `solid:dowel0` in `unknown` even if other pieces were measured. See the [six-clip scan](#dowel-contact-scan) and [passthrough repair](../../docs/motion-audit/dowel-passthrough.md).
- **Poles and blocks.** Measure the actual unscaled cylinder and extrusion triangles in local space. Inside each convex piece, depth is the distance to its closest face plane. Named block supports use just the flat top. A palm on a pole uses the top cap. A grip uses the nearest part of the named pole, including the tapered shaft, sleeve and caps, and gets both surface and grip tests. A stacked upper palm can sit above the cap intentionally. No fixed grip height is assumed. Penetration checks run even outside pinned phases.
- **Dumbbells.** A hand round the handle is compared with the handle. With `"hold": "ends"` each hand is compared with the head on its own side, and the [end hold test](dumbbell-end-hold.test.mjs) checks the palm, thumb and every finger.
- **Carried blocks and balls.** Check each assigned hand or knee region independently. Two carried blocks use separate meshes. A shared block or ball can roll or turn as the closest vertices change. The ball test uses the current world centre and scaled shell radius, including fixed spherical apparatus. Seams and nonuniform shells remain outside the solid test. No support is inferred from an unpinned apparatus.
- **Bands.** Use the visible binding after the viewer updates it. Compare each half of a thigh loop to its own distal thigh, toe ends to big toes, wrist cuffs to distal forearms, and foot or shin wraps to the corresponding side. Sample up to 48 vertices per rigid cuff, loop or slider mesh. For deforming strips use the generated vertices of each contact patch, excluding ties, loose tails and arrows. Check both forefoot loops, both shin wraps, tube ends against their cuffs, and each pole tie against the first pole's top or the base of its cap. For a shoulder route, check the underfoot rows and opposite grasp. Full routing, slack, tension, pressure and intervening collisions remain unknown. An accessory follows its binding for the whole clip, even when a cue describes releasing effort.

Equipment transforms come from the viewer's prop builders and updates on the baked skeleton. The adapter bypasses WebGL for measurements and depends on internal viewer methods. It does not simulate an examiner, clothing, alternate builds, camera occlusion, friction or joint forces. Curved surfaces outside the listed approximations, contact between props, unlisted body pairs, mid-triangle crossings and sub-sample events can escape detection. Verify a suspected defect in playback before changing a pose.

## Dowel contact scan

The viewer builds a 13.5 mm radius shaft and centers a 24 mm long cap of radius 15 mm on each end. The `padded-bar` tag adds a 480 mm sleeve of radius 41 mm. The old rounded shaft proxy missed the sleeve and approximated the ends. The audit now keeps the deepest positive penetration per body region per sample. The peak's `landmark` names the piece. Overlapping cylinders contribute once. Depth in a single piece can underestimate the distance to the outside of the union. Vertex sampling can miss a triangle crossing or contact between samples. Grip and axial checks still use the shaft.

On local exports from `f093a8a`, run the following after building the viewer library and compiling these six clips.

```sh
mkdir -p dist/audit
node scripts/audit/scan.mjs dowel-shoulder-passthrough half-kneeling-dowel-paddle \
  padded-bar-box-squat seated-dowel-extension seated-dowel-front-raise standing-assisted-dowel-flexion
```

The count of clips with `solid:dowel0` under `unknown` fell from six to zero. The scan covered 1,584 poses at 1/60 s intervals including both endpoints. Only the squat crossed the 5 mm threshold. No cap or shaft penetration was found.

| Clip | Window (s) | Samples |
| --- | --- | ---: |
| dowel-shoulder-passthrough | 0–5.2 | 313 |
| half-kneeling-dowel-paddle | 0–3.8 | 229 |
| padded-bar-box-squat | 0–4.3 | 259 |
| seated-dowel-extension | 0–5.4 | 325 |
| seated-dowel-front-raise | 0–3.8 | 229 |
| standing-assisted-dowel-flexion | 0–3.8 | 229 |

The squat's sleeve overlapped the trunk throughout 0–4.3 s, peaking at 6.37 mm at 0 s. Side and rear oblique views at 0, 1.6 and 4.3 s show the sleeve resting across the upper back as described. Treat this as intended support. The rigid mesh cannot model padding compression.
