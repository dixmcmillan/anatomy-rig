# Shoulder anatomy

Pause the shoulder CAR at **5.6 seconds** and open **Shoulder anatomy**. The view moves behind the figure’s right shoulder. Scrub back to the start and watch the lower tip of the shoulder blade move relative to the ribs.

![The same overhead pose showing bones, the rotator cuff with serratus anterior, and the optional purple lat](shoulder-cutaway.png)

- **Right shoulder** and **Left shoulder** refer to the figure’s sides.
- **Bones** shows the scapula, clavicle, humerus and ribs on that side. Orbit to the front to follow the collarbone.
- **Muscles** adds the four rotator cuff muscles and serratus anterior (teal). The pale ends of the cuff show where the tendons attach to the upper arm. Try overhead shoulder axial rotation and watch the tips turn with the bone while the broad ends stay on the blade.
- **Lat** adds a purple illustration of latissimus dorsi over either layer. The view widens to show the muscle running from the lower back to the upper arm. Toggle it off to return to the close view. Colors identify structures. Surface highlights resume when you close the cutaway.
- Tap a structure or choose it from **All structures** to isolate it and read a short explanation. The menu also reaches structures behind bone, such as subscapularis. Pick **All structures** again to clear the selection.
- Drag to orbit, use a camera preset for a wider view or choose **Recenter shoulder** to follow the joint again. Closing the cutaway restores the previous view and keeps the current playhead. Playback continues if it was running.

The controls work in View, Learn and Studio. The cutaway is local to the viewer. Saved motion files, shared links and exported GLBs do not store this display setting.

## Follow the lat in Learn

Open **Learn → Steps → 2 → Explore latissimus dorsi** in either pull-up. Choose **Right lat** or **Left lat** to isolate that side of the figure in gold. Trace the broad fan on the back to its narrow end on the same upper arm. **Replay step** runs the current interval once. **Hide** restores the previous camera at the current time. **Return** or Escape restores the pose, camera, play or pause state and phase loop from before Learn.

- In [Pull-up](../motions/pull-up.json), replay **Pull** from 0.6 to 1.8 s. The upper arm sweeps down toward the trunk while the hands stay on the bar.
- In [Scapular pull-up](../motions/scapular-pull-up.json), replay **Draw down** from 0.5 to 1.83 s. The torso rises a little with both arms still overhead. Use this as a comparison with the larger arm movement in Pull-up.

The link below the explanation opens the other movement in a new tab, paused at the start of that step from Back. The text and replay work without a close-up. Close manual anatomy or motion guides to use the side buttons. A Learn guide and the lat close-up replace each other.

### What the illustration represents

The broad attachment includes the lower thoracic spine, thoracolumbar fascia, iliac crest and lower ribs. The tendon attaches to the floor of the intertubercular groove of the humerus. The lat can bring the upper arm toward the body (adduction), move it back (extension) and turn it inward (medial rotation). See Jeno and Varacallo, [Anatomy, Back, Latissimus Dorsi, “Structure and Function”](https://www.ncbi.nlm.nih.gov/books/NBK448120/), and the University of Hawaiʻi John A. Burns School of Medicine, [Superficial Back, “Structures to Identify”, Latissimus Dorsi](https://xrcore.jabsom.hawaii.edu/back/2-1-superficial-back.html).

The gold surface shows simplified attachment regions. It does not resolve the groove or the path of the tendon. The clips illustrate how the arm moves relative to the trunk. The poses and surface highlights are authored cues and cannot tell us which muscles produced the movement or how active they were.

## Embedding

Load a movement first. The first call loads a separate atlas chunk. Ship the generated chunks alongside the viewer entry point.

```ts
await viewer.setShoulderCutaway({ side: "right", layer: "bones" });
await viewer.setShoulderCutaway({ side: "right", layer: "muscles", focus: "serratus" });
await viewer.setShoulderCutaway({ side: "right", layer: "muscles", showLat: true });
viewer.frameShoulder();
await viewer.setShoulderCutaway(null);
```

Use `pickShoulderStructure(clientX, clientY)` for pointer selection. The viewer exports the `ShoulderStructure` and `ShoulderView` types. Surface picking is suspended while the cutaway is open. The lat defaults to hidden. Use `showLat: true` with `focus: "latissimus"` to isolate it.

## How to interpret it

This is an illustration for teaching movement. It cannot establish an individual’s joint clearance, muscle activity, tissue load or diagnosis. The meshes represent one body fitted to the neutral rig, mirrored for the opposite side. Bone shapes and muscle attachment regions are simplified. The model omits the spine, sternum, cartilage, joint capsule and separate tendon paths.

The skin window follows the rest coordinates of the selected side. A second skin uses the same joint transforms as the visible figure. The ribs follow the thoracic spine. The rig’s short scapula segment includes clavicle movement. Applying its entire rotation to a full blade would swing its lower tip away from the chest. The displayed blade instead pivots about the moving socket with an illustrative share of elevation, tilt and travel around the ribs. The clavicle blends toward its meeting point with the blade. Serratus blends between the ribs and the medial border.

The humerus and the insertion regions of the four cuff muscles share the full upper-arm twist. The broad ends follow the blade. Between them, the mesh bends around the socket. The pale regions are part of the muscle meshes. The optional lat is a separate, hand-shaped surface generated in the viewer. Its broad end follows the pelvis and spine, its fold under the arm follows part of the reach, and its tip turns with the humerus. The model does not calculate tissue collisions. Surfaces can overlap or separate in extreme poses.

The structure descriptions draw on the StatPearls entries for the [scapula](https://www.ncbi.nlm.nih.gov/sites/books/NBK538319/), [rotator cuff](https://www.ncbi.nlm.nih.gov/sites/books/NBK441844/), [serratus anterior](https://www.ncbi.nlm.nih.gov/sites/books/NBK531457/) and [extrinsic back muscles](https://www.ncbi.nlm.nih.gov/sites/books/NBK537216/). See also the [shoulder anatomy review](https://pmc.ncbi.nlm.nih.gov/articles/PMC6251069/) for the cuff attachments.

## Mesh source and regeneration

BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International

The [archive license](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html) applies to the adapted meshes under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Retain this credit when redistributing them. The viewer code remains MIT licensed.

Download the [BodyParts3D IS-A 4.0 OBJ archive at 99% polygon reduction](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html). The input file is `isa_BP3D_4.0_obj_99.zip`. Regeneration is optional. The viewer builds from the checked-in atlas without Blender or a network request to the archive.

```sh
blender --background --factory-startup --python-exit-code 1 \
  --python scripts/prepare_shoulder.py -- /path/to/isa_BP3D_4.0_obj_99.zip
```

The [preparation script](../scripts/prepare_shoulder.py) lists the source element IDs. It welds seams, simplifies the meshes, adds detail where the cuff bends, fits the shoulder and elbow landmarks, preserves contact at the insertions and bakes soft contact shading. Positions are stored in tenths of a millimeter. The [viewer](../viewer/src/shoulder.ts) generates the lat and handles mirroring, skinning and selection.

## Verification

With the generated GLBs present, run `make viewer-build viewer-test`. The viewer tests cover independent layers, playhead and orbit restoration, cuff and lat attachments on both sides, and scrubbing through a half-turn. The overhead rotation check also uses an exported clip.

For a visual check, compare Studio with exported playback at the same moment. Try both themes and sides. In each view, play, pause, scrub past the target, return to it, and orbit before closing.

| Movement | Moment | Watch |
| --- | --- | --- |
| Standing overhead press | 1.8 s | Collarbone and socket at lockout |
| Shoulder CAR | 5.6 s | The lower tip of the blade and the cuff during the high turn |
| Wall slide | 3 s | The cuff over the raised upper arm |
| Quadruped scapular push-up | 2 s | Serratus and the blade relative to the inclined chest |
| Overhead shoulder axial rotation | 1 s | The humerus turning with the elbow steady |

## Pulls, pushes and reaches

Start with the two bar movements from **Back**. Turn off highlights and follow the elbows against the bar. Open **Shoulder anatomy**, choose **Muscles** and toggle **Lat**. Follow the lower tip of the blade against the ribs as the body rises. On the return, watch the cuff and the narrow end of the lat follow the upper arm. Switch sides to check the other grip.

![Before and revised views of the initial pull-up hang, the dumbbell raise at shoulder height and the bottom of the floor push-up](shoulder-mechanics.jpg)

The left column uses [633adc6](https://github.com/dixmcmillan/anatomy-rig/tree/633adc61da1c9f110ef949652bbf056d7634e14f). Each pair shares the same camera and time. From top to bottom, use Back at 0 s, Back at 1.3 s and Right Side at 1.65 s. Zoom in on the upper body for the first two.

| Movement | View and time | What to watch |
| --- | --- | --- |
| [Scapular pull-up](../motions/scapular-pull-up.json) | Back, 0.5 to 1.83 s | The body rises about 63 mm with the elbows long. Both hands stay on the bar. |
| [Pull-up](../motions/pull-up.json) | Back, 0 to 0.6 s, then 1.8 s | The blades draw down before the elbows bend into the full pull. Follow the grip through the return from 2.5 s. |
| [Supported dumbbell row](../motions/single-arm-dumbbell-row.json) | Right Side, 0 to 1.35 s | Orbit toward the back. The right shoulder draws back with a small chest turn. The left palm stays on the bench. |
| [Suspension row](../motions/trx-suspension-row.json) | Right Side, 0 to 1.45 s | The chest approaches the handles as the elbows bend. Both straps keep their length and the heels stay put. |
| [Push-up](../motions/push-up.json) | Right Side, 0 to 1.65 s | The shoulders move forward a little as the elbows bend. Check the toes and palms, then use Top for the blades. |
| [Incline push-up](../motions/incline-push-up.json) | Top, 2.3 to 2.7 s | The blades move together on the way down. The hands stay on the bench as the body presses away. |
| [Dumbbell lateral raise](../motions/dumbbell-lateral-raise.json) | Back, 1.3 s, then Top | The weights pause near shoulder height. From above, the upper arms travel slightly forward throughout the lift. |
| [Landmine press](../motions/half-kneeling-landmine-press.json) | Right Side, 0 to 2 s | Follow the collarbone as the hand arcs up and forward. The bar pivots at the floor and the knee stays on the pad. |
| [Band external rotation](../motions/band-shoulder-external-rotation-at-shoulder-height.json) | Front, 0 to 2 s | The forearm turns up around the lifted elbow. Use Right Side to follow the band back toward the anchor. |
| [Shelf reach](../motions/standing-overhead-shelf-reach.json) | Right Side, 2.375 to 3.625 s | The fingers clear the front edge before reaching over the shelf. Check the return from the same angle. |

### Rechecking the fits

The pull-up, suspension row, floor push-up, lateral raise and band rotation use revised poses. The other five retained their existing paths. With a fresh build, run `make viewer-test`. The [shoulder tests](../viewer/test/shoulder.test.mjs) sample live and baked poses. The [equipment test](../viewer/test/viewer_framing.test.mjs) measures the rendered straps.

The two hangs share the same bar dimensions. The full pull-up uses a grip pin on each side. Its offset places the shaft inside the curled fingers after the solver applies its palm and wrist offsets. Check the hand surface as well as wrist drift when changing the grip. In the band drill, use axial rotation to turn the humerus about the shoulder-to-elbow line.

These are reference poses for this figure. The measured angles and distances describe these clips only.
