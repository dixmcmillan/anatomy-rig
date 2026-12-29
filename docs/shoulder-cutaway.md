# Shoulder anatomy

Pause the shoulder CAR at **5.6 seconds** and open **Shoulder anatomy**. The view moves behind the figure’s right shoulder. Scrub back to the start and watch the lower tip of the shoulder blade move relative to the ribs.

![The same overhead pose with bones, cuff muscles and the shoulder blade isolated](shoulder-cutaway.png)

- **Right shoulder** and **Left shoulder** refer to the figure’s sides.
- **Bones** shows the scapula, clavicle, humerus and first eight ribs on that side. Orbit to the front to follow the collarbone.
- **Muscles** adds the four rotator cuff muscles and serratus anterior. The colors identify structures. Surface highlights resume when you close the cutaway.
- Tap a structure or choose it from **All structures** to isolate it and read a short explanation. The menu also reaches structures behind bone, such as subscapularis. Pick **All structures** again to clear the selection.
- Drag to orbit, use a camera preset for a wider view or choose **Recenter shoulder** to follow the joint again. Closing the cutaway restores the previous view and keeps the current playhead. Playback continues if it was running.

The controls work in View, Learn and Studio. The cutaway is local to the viewer. Saved motion files, shared links and exported GLBs do not store this display setting.

## Embedding

Load a movement first. The first call loads a separate atlas chunk. Ship the generated chunks alongside the viewer entry point.

```ts
await viewer.setShoulderCutaway({ side: "right", layer: "bones" });
await viewer.setShoulderCutaway({ side: "right", layer: "muscles", focus: "serratus" });
viewer.frameShoulder();
await viewer.setShoulderCutaway(null);
```

Use `pickShoulderStructure(clientX, clientY)` for pointer selection. The viewer exports the `ShoulderStructure` and `ShoulderView` types. Surface picking is suspended while the cutaway is open.

## How to interpret it

This is an illustration for teaching movement. It cannot establish an individual’s joint clearance, muscle activity, tissue load or diagnosis. The meshes represent one body fitted to the neutral rig, mirrored for the opposite side. Bone shapes and muscle attachment regions are simplified. The model omits the spine, sternum, cartilage, joint capsule and separate tendon paths.

The skin window follows the rest coordinates of the selected side. A second skin uses the same joint transforms as the visible figure. The upper arm follows the full twist bone, and the ribs move with the upper thorax. The rig’s short scapula segment includes clavicle movement. Applying its entire rotation to a full blade would swing its lower tip away from the chest. The displayed blade instead pivots about the moving socket with an illustrative share of elevation, tilt and travel around the ribs. The clavicle blends toward its meeting point with the blade. The cuff follows mostly the blade, with limited motion over the upper arm. Serratus blends between the ribs and the medial border. These fitted weights and angles are visual approximations. At extreme poses, structures can overlap or separate.

The structure descriptions draw on the StatPearls entries for the [scapula](https://www.ncbi.nlm.nih.gov/sites/books/NBK538319/), [rotator cuff](https://www.ncbi.nlm.nih.gov/sites/books/NBK441844/) and [serratus anterior](https://www.ncbi.nlm.nih.gov/sites/books/NBK531457/).

## Mesh source and regeneration

BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International

The [archive license](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html) applies to the adapted meshes under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Retain this credit when redistributing them. The viewer code remains MIT licensed.

Download the [BodyParts3D IS-A 4.0 OBJ archive at 99% polygon reduction](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html). The input file is `isa_BP3D_4.0_obj_99.zip`. Regeneration is optional. The viewer builds from the checked-in atlas without Blender or a network request to the archive.

```sh
blender --background --factory-startup --python-exit-code 1 \
  --python scripts/prepare_shoulder.py -- /path/to/isa_BP3D_4.0_obj_99.zip
```

The [preparation script](../scripts/prepare_shoulder.py) lists the source element IDs. It welds seams, simplifies the meshes, fits the shoulder and elbow landmarks, allows space for the cuff, and bakes soft contact shading. Positions are stored in tenths of a millimeter. The [viewer](../viewer/src/shoulder.ts) handles mirroring, skinning and selection.

## Verification

With the generated GLBs present, run `make viewer-build viewer-test`. The viewer tests cover side switching, layer visibility, playhead and orbit restoration, and upper-arm rotation with a stationary scapula. The rotation check needs exported clips.

For a visual check, compare Studio with exported playback at the same moment. Try both themes and sides. In each view, play, pause, scrub past the target, return to it, and orbit before closing.

| Movement | Moment | Watch |
| --- | --- | --- |
| Standing overhead press | 1.8 s | Collarbone and socket at lockout |
| Shoulder CAR | 5.6 s | The lower tip of the blade and the cuff during the high turn |
| Wall slide | 3 s | The cuff over the raised upper arm |
| Quadruped scapular push-up | 2 s | Serratus and the blade relative to the inclined chest |
| Overhead shoulder axial rotation | 1 s | The humerus turning with the elbow steady |
