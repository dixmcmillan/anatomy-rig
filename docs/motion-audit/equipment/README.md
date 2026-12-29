# Equipment contacts in compiled movement

The first repair to consider is the head entering the ball during the kneeling thoracic circle. Six clips also show a block suspended between the knees. These observations extend [the original review](../README.md) for [#221](https://github.com/dixmcmillan/anatomy-rig/issues/221). The poses and viewer are unchanged.

## Matched scan

Both runs sampled 635 clips at 225,315 times. The revised scan preserved all 145 original excursions in 29 clips. It added 24 excursions in 14 other clips, bringing the review queue to 43 clips. A single clip can cross a threshold repeatedly or on both sides. The 196 clips with unclear support phases are unchanged.

| Family | Clips with unknown contact before → after | Measured on this export | Newly flagged clips |
| --- | ---: | --- | ---: |
| Named poles | 10 → 0 | 12 grips and two stacked palms across 10 clips. Non-hand depth in 53 pole clips. | 1 palm support |
| Fixed yoga blocks | 4 → 0 | Six named hands in four clips. Depth in 20 block clips. | 2 depth |
| Carried yoga blocks | 11 → 0 | 20 knee contacts and one hand | 6 gap, 1 depth |
| Thigh bands | 12 → 0 | 24 arcs | 0 |
| Resistance bands | 8 → 0 | 50 clips including previously partial checks. 110 attachment and 25 grip measurements. | 0 |
| Carried stability balls | 6 → 0 | 10 hand and two knee contacts | 3 depth |
| Fixed stability balls | No named contact | Four spherical shells | 1 depth |

Unknown named supports fell from 14 clips to zero. Unknown attachments fell from 44 to seven, covering five Indian club clips, one sled and one sandbag. Clips with at least one untested solid fell from 236 to 203. These counts overlap. A measured band end says nothing about the rest of the route or its tension. Ball depth uses a new 30 mm review threshold to allow for compression. The [measurement rules](../../../scripts/audit/README.md#equipment-contacts) describe the remaining limits.

## Playback findings

Each link opens the [local viewer](../../../scripts/audit/README.md#read-the-output) at the listed time and detail camera. Use props on and highlights off. The four sheets show context followed by three exact seeks. Read across the wrap for peaks at the start or end. Measurements are peak skin vertex distances in millimetres. Left and right refer to the figure.

### First repair candidates

| Clip and time (s) | Observation | Evidence |
| --- | --- | --- |
| [kneeling-ball-thoracic-cars · 0](http://localhost:5173/?motion=kneeling-ball-thoracic-cars&t=0&view=1.81_0.92_0.03_0_0.81_0.35) | At Round the arms cradle the ball, but most of the head disappears into it. The deepest head vertex is 166.0 inside the shell. Both hand contacts alone would miss this. | [Balls, row 1](equipment-balls.jpg) |
| [seated-hip-ir-liftoff · 5.533](http://localhost:5173/?motion=seated-hip-ir-liftoff&t=5.533&view=-0.587_1.19_0.824_-0.03_1.17_0.49) | The lower right hand stays above the dowel through the lift, with 22.6 clearance from the cap. The left palm is deliberately stacked 35 mm higher. Its 54.8 clearance at 3.083 does not imply a second lost support. | [Hands, row 1](equipment-hands.jpg) |
| [seated-scapular-depression · 2](http://localhost:5173/?motion=seated-scapular-depression&t=2&view=0.85_1.03_0.83_0.25_1_0.56) | The left fingers disappear into the carried block at Hold. The thumb tip reaches 44.9 inside and the index fingertip reaches 43.8. | [Hands, row 2](equipment-hands.jpg) |
| [prone-shoulder-abduction-pails · 5.05](http://localhost:5173/?motion=prone-shoulder-abduction-pails&t=5.05&view=-1.072_0.115_0.927_-0.44_0.07_0.78) | The right thumb tip sinks 32.5 into the pad at Sustain. The rest of the palm stays mostly clear. | [Hands, row 3](equipment-hands.jpg) |

### Blocks between the knees

The [gap sheet](equipment-gaps.jpg) follows the table in order. The block moves with the knees even when neither side touches. The first two views look down past the thighs. The other views look toward the knees from the head end. The last row is a close-contact control.

| Clip and time (s) | Peak gap, left / right (mm) | Observation |
| --- | ---: | --- |
| [wall-sit-hamstring-tuck · 0](http://localhost:5173/?motion=wall-sit-hamstring-tuck&t=0&view=0_1.39_0.18_0_0.47_0.01) | 40.3 / 40.4 | Clear on both sides from setup through the tuck. |
| [seated-block-calf-raise · 1.717](http://localhost:5173/?motion=seated-block-calf-raise&t=1.717&view=0_1.42_0.6_0_0.5_0.42) | 35.9 / 36.1 | The block rises with the heels despite the visible gaps. |
| [mini-wipers · 1.2](http://localhost:5173/?motion=mini-wipers&t=1.2&view=0_0.51_-0.77_0_0.46_0.03) | 35.2 / 35.2 | The larger gap switches sides during the tilt. Compare the opposite tilt at 3.5. |
| [single-leg-heel-dig-bridge · 3.8](http://localhost:5173/?motion=single-leg-heel-dig-bridge&t=3.8&view=0_0.51_-0.77_0_0.46_0.03) | 34.4 / 32.2 | Both knees clear the block at reset and in the raised hold. |
| [supine-hamstring-activation · 4.55](http://localhost:5173/?motion=supine-hamstring-activation&t=4.55&view=0_0.51_-0.77_0_0.46_0.03) | 33.6 / 33.6 | The block floats during the hold. |
| [knees-up-cross-crunch · 0](http://localhost:5173/?motion=knees-up-cross-crunch&t=0&view=0_0.51_-0.77_0_0.46_0.03) | 33.6 / 33.6 | The gap is clearest at setup, before the weights cross the view. |
| [heel-dig-with-block · 1.17](http://localhost:5173/?motion=heel-dig-with-block&t=1.17&view=0_0.51_-0.77_0_0.46_0.03) | 1.0 / 1.0 | The knees stay close to both sides. |

### Review in context

- [half-kneeling-ball-twist-press at 4.6 s](http://localhost:5173/?motion=half-kneeling-ball-twist-press&t=4.6&view=-1.9_1.18_0.18_0_1.05_0.23) has 62.1 mm of head overlap at reset. Compare [balls, rows 2 and 5](equipment-balls.jpg). The hip flexor stretch keeps the ball lower and the head clear.
- [prone-ball-shoulder-car at 0 s](http://localhost:5173/?motion=prone-ball-shoulder-car&t=0&view=0.95_0.282_1.15_0.14_0.25_0.55) puts the left thumb tip 52.4 mm into the fixed ball. It is the hugging arm. [seated-ball-adduction at 6 s](http://localhost:5173/?motion=seated-ball-adduction&t=6&view=0_1.87_0.71_0_0.46_0.37) reaches 73.0 mm at the distal thigh on each side. The ball resizes as the knees squeeze. Review the soft contact before deciding what to change. See [balls, rows 3 and 4](equipment-balls.jpg).
- [prone-block-swimmer at 6.733 s](http://localhost:5173/?motion=prone-block-swimmer&t=6.733&view=-0.949_0.088_1.061_-0.3_0.06_1.05) puts the little-finger side of the right palm 17.1 mm into the front pad briefly on the return. Inspect 6.717 to 6.750 and 0.133 to 0.150 at slow speed. The fingers obscure the edge in [hands, row 4](equipment-hands.jpg).

### Controls

[Hands, rows 5 and 6](equipment-hands.jpg) show the pike fold and two-pole hip opener. The block test applies during the 2 to 3.2 s plant only. Both peak gaps are 14.5 mm, below the 20 mm review threshold. The hip turn keeps both grips through 1.717 s. A passing threshold alone cannot establish a firm grasp.

[Band controls](equipment-bands.jpg) show each thigh arc during stepping, both forefoot loops during eversion, the opposite grasp above a loose tail, and the paired shin straps during a Spanish squat. No force or routing inference follows from proximity. The middle frame labelled Peak marks the chosen inspection time for controls.

## Repeat the comparison

Use the [build and sampling instructions](../../../scripts/audit/README.md) on this branch. The reference run used Blender 5.3.1, Node 24.24.0 and a clean build of `d359181` in batches of up to ten clips per Blender process. Both scanners read the same 635 GLBs. Their ordered GLB index SHA-256 was `f2ff05249e76e38617c0ed617886841bd3a4d84a523b05db4b28d0d38b87732c`. Compare the two hashes within a run since other Blender versions can change the bytes.

Run from the repository root with fresh exports and the viewer library built. This extracts only the original scanner under the ignored output directory. Both reports remain available for inspection.

```sh
set -e
before=$(mktemp -d "$PWD/dist/before.XXXXXX")
git archive d359181 scripts/audit | tar -x -C "$before"
mkdir "$before/dist"
ln -s "$PWD/viewer" "$PWD/motions" "$PWD/schemas" "$before/"
ln -s "$PWD/scripts/manifest_utils.py" "$before/scripts/"
ln -s "$PWD/dist/motions" "$PWD/dist/rig-schema.json" "$before/dist/"
(cd "$before" && node scripts/audit/run.mjs)
node scripts/audit/run.mjs
python3 - "$before/dist/audit" dist/audit <<'PY'
import csv, json, sys
from pathlib import Path
from collections import Counter
old, new = map(Path, sys.argv[1:])
def read(root, name):
    return list(csv.DictReader((root / name).open()))
def summary(root):
    report = json.loads((root / 'summary.json').read_text())
    print(report['motions'], report['samples'], report['flagged'])
    rows = read(root, 'coverage.csv')
    print(Counter(kind for row in rows for kind in
                  {key.split(':')[0] for key in row['untested equipment'].split()}))
    return report['glbIndexSha256']
assert summary(old) == summary(new)
for row in read(old, 'coverage.csv'):
    name = row['motion'] + '.json'
    a, b = (json.loads((root / name).read_text()) for root in (old, new))
    assert a['trace'] == b['trace'] and a['sha256'] == b['sha256'], name
    assert all(b['peaks'].get(key) == peak for key, peak in a['peaks'].items()), name
a, b = read(old, 'flags.csv'), read(new, 'flags.csv')
assert all(row in b for row in a)
added = [row for row in b if row not in a]
print(len(added), 'new excursions in', len({r['motion'] for r in added}), 'clips')
PY
```

For per-family counts, match `surface:<id>/<effector>` to the apparatus ID in the source and `attachment:<kind><index>` to the zero-based accessory binding. Count distinct clips in each family. The new per-side keys include a suffix for the landmark, join or tie. Hand-held band ends use `grip`. Use the [equipment playback commands](../../../scripts/audit/README.md#second-pass-playback) to regenerate the sheets, live frames and camera queries.
