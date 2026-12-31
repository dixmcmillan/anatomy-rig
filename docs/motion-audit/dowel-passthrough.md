# Dowel clearance in both directions

On [b4e2fd5](https://github.com/dixmcmillan/anatomy-rig/tree/b4e2fd5), the [passthrough](../../motions/dowel-shoulder-passthrough.json) came down in front and crossed the waist twice. At frame 60, Blender found 16 lower and four upper lumbar faces. Four larger grip groups filled the diagnostic list. Removing hands then left an empty list. The [check](../../scripts/verify_rig.py) now counts every non-exempt face and limits only the message. The [audit](../../scripts/audit/equipment.mjs) also checks dowel shafts between grips and out to the ends.

![Matched viewer frames. The old shaft disappears into the waist at 2 and 2.8 seconds. Below, the dowel clears the head and moves behind the back.](dowel-passthrough.jpg)

Use the [local viewer](../../scripts/audit/README.md) with props on and highlights off. Each column uses the linked camera on both builds. Distances are millimetres.

| Time and view | Before | After |
| --- | --- | --- |
| [1.1 s, front oblique](http://localhost:5173/?motion=dowel-shoulder-passthrough&t=1.1&view=2_1.6_1.95_0_1.45_0) | Shaft 205 forward of the origin | 12 forward, 1,919 high |
| [2 s, waist](http://localhost:5173/?motion=dowel-shoulder-passthrough&t=2&view=0.65_1.23_1.25_0_1.05_0) | 277 between torso crossings | 296 clear of trunk |
| [2.4 s, rear oblique](http://localhost:5173/?motion=dowel-shoulder-passthrough&t=2.4&view=-2.05_1.52_-1.52_0_1.36_0) | 207 behind | Reverses 298 behind, 1,089 high |
| [2.8 s, back](http://localhost:5173/?motion=dowel-shoulder-passthrough&t=2.8&view=-0.67_1.2_-1.21_0_1.05_0) | 278 between torso crossings | 287 clear of trunk |
| [3.8 s, right oblique](http://localhost:5173/?motion=dowel-shoulder-passthrough&t=3.8&view=-2.3_1.62_1.15_0_1.46_0) | Same high pose as 1.1 | Overhead again, then down in front |

The elbow targets use offsets from the chest to guide a continuous arc. The elbows stay clear of the chest. Fitting each 30 fps frame reduced the maximum Studio versus baked bone position difference at half frames from 10.9 to 0.24 mm or less. The four cues still start at 0, 1.1, 2.4 and 3.8 s.

## What was checked

- **313 poses per build.** Intersecting the line between palms with torso triangles gives the two crossing widths. Clipping skin triangles against the viewer shaft and caps, allowing hand grips, found 24 affected poses at 1.933–2.117 and 2.717–2.900 s before and zero after. The grip spans 949.8–951.1 and the shaft stays at 1,320, previously 1,470–1,493. Minimum vertex gaps to the shaft axis less its 13.5 radius were 159 for the head, 44 for the trunk and 38 for the arms. Both feet stayed within 1 of the floor with zero measured slide. The loop seam moved less than 0.001.
- **89 clips, 30,247 poses.** Six two-hand dowels, 53 poles, 20 fixed blocks, ten knee blocks and one carried block. One clip uses both a pole and a knee block. Only the passthrough failed the corrected Blender check on the original exports, including a temporary frame and half-frame pass. On the padded squat, four mixed hand and forearm triangles touched the rendered shaft at hand vertices. The nearest forearm vertex stayed 12 mm clear. The [four prior flags](post-repair/README.md) remain a hand stack, a knee pad and two shallow floor overlaps. [Separate shoulder support questions](../research/cue-timing-shoulder-mobility.md#physical-questions-for-221) remain open.
- **Playback.** Headless Chromium played at 1× through the loop from three-quarter, right and back views. Checked 14 reverse seeks with props, cues and highlights, paused poses and all four Learn stops. Sampling can miss shorter events. Neither pressure nor individual joint tolerance was measured.

After a [fresh build](../../scripts/audit/README.md#run), repeat the [grip classification](../../scripts/tests/test_prop_contacts.py) and [compiled checks](../../scripts/audit/dowel.test.mjs) with the following commands.

```sh
python3 -m unittest scripts.tests.test_prop_contacts
node --test scripts/audit/dowel.test.mjs
node scripts/audit/run.mjs $(python3 - <<'PY'
import json
from pathlib import Path
for path in Path("motions").glob("*.json"):
    m = json.loads(path.read_text())
    if any(a["kind"] in ("pole", "yoga_block") for a in m.get("apparatus", [])) or any(
        a["kind"] == "yoga_block" or (a["kind"] == "dowel" and a["attach"] == "both_hands")
        for a in m.get("accessories", [])
    ):
        print(m["id"])
PY
)
```
