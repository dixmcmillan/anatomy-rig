# One dumbbell held by its ends

[Alternating Loaded Hip Hinges](../../../motions/alternating-loaded-hip-hinges.json) is a chest-loaded hinge: one dumbbell stays at the chest while the hips travel back over one leg. The usual hold for that load is a hand on each end, with the handle level and running across the chest. The clip used to hold the dumbbell upright in the right hand with the left hand cupped under it, because a dumbbell could only be drawn in one hand or as a pair.

## What changed

- A dumbbell on `"both_hands"` can now carry `"hold": "ends"`. The viewer then draws one dumbbell midway between the palms, along the line joining them. See the dumbbell entry in [the authoring rules](../../authoring-motions.md#keyframe-authoring-rules).
- The clip holds the dumbbell level across the upper chest. Each palm lies on the outer face of a head, the fingers wrap over its rim and the thumb rests on the face. The elbows sit down by the ribs, below the hands and about 86 mm outside the wrists.
- The arms do not move relative to the chest, so the dumbbell stays there through the hinge. The legs, pelvis, timing and cues are unchanged.

## Before and after

Top of the stand, bottom of the hinge and the middle of the switch, from the front, three-quarter and right side.

![The hold before and after at the top, the bottom and mid-switch, from three views](before-after.jpg)

Close views of the new hold at the same three moments. At the bottom the head covers the view from above.

![Close views of both hands on the ends of the dumbbell](hands.jpg)

## Measurements

Taken from the compiled clip at every key, frame and half frame: 673 poses over 11.2 s. Distances are in mm, least and most across the clip.

| Measure | Before | After |
| --- | --- | --- |
| Left palm to dumbbell | 19.6 | 0.8 |
| Right palm to dumbbell | 0.5 | 0.8 |
| Nearest hand skin to dumbbell, left and right | 1.6 and 0.3 | 0.1 and 0.1 |
| Elbow outside the wrist, left and right | 181.8 and 161.6 | 85.8 and 85.8 |
| Dumbbell to chest | 12.0 | 12.1 |
| Dumbbell to head and neck | 107.2 to 115.8 | 132.2 to 140.2 |
| Dumbbell to thighs | 145.6 to 217.3 | 283.8 to 349.0 |
| Handle off level | 25.8° to 80.6° | 0.0° |
| Handle off the shoulder line | 96.3° | 0.0° |
| Poses where the dumbbell cuts through skin | 0 | 0 |
| Deepest hand or forearm inside the body | 4.5, right forearm in the trunk at 5.6 s | 0.0 |

The values that do not change through the clip are given once. The old clip's right forearm dipped 4.5 mm into the trunk. The new arms stay clear of it.

[The focused test](../../../scripts/audit/dumbbell-end-hold.test.mjs) repeats the checks on the live Studio solver and on the compiled clip. At every pose it wants one dumbbell, level and along the shoulder line, no skin triangle through any part of it, each palm, thumb and finger within 2 mm of its head, every finger more than 10 mm past the rim, the elbows 40 to 110 mm outside the wrists and the dumbbell 5 to 20 mm off the chest.

## Playback

The built site playing the clip at 1× on a 1280 by 800 desktop and a 390 by 844 phone, caught at the start of the hinge, the bottom and mid-switch.

![Desktop playback from the three-quarter and right side views](playback-desktop.jpg)

![Phone playback from the front and three-quarter views](playback-phone.jpg)

## Older viewers

The hold is an extra field on an attachment that every viewer already knows. The registry in `anatomy-rig-viewer` 0.9.0 accepts a manifest entry with it and ignores the field, so it draws a dumbbell upright in each hand:

![The same clip in the 0.9.0 viewer, with a dumbbell in each hand](older-viewer.jpg)

That is the wrong picture for this clip, so release the package before the assets. A new attachment name such as `"between_hands"` would read more simply, but 0.9.0 rejects a whole manifest that holds an attachment it does not know for a dumbbell.

The full manifest on this branch is already refused by 0.9.0 for another reason: one clip's slant board is steeper than that version allows. Without that clip, 0.9.0 accepts the rest with this change in it.

## Not checked

- Other body builds. The clip is not in the figure-build set, so the hold was only fitted to the standard figure.
- A moving hold. Here the arms stay still relative to the chest. A clip that presses or lowers the dumbbell needs the palms kept 268 mm apart on every key.
- The thumb hooking the rim. It cannot reach past the face without the base of the thumb pressing into the head, so it rests flat.

## Run it again

```sh
make build viewer-lib
node --test scripts/audit/dumbbell-end-hold.test.mjs
node docs/motion-audit/dumbbell-end-hold/measure.mjs
```

The before column needs the old clip in `dist/mock`. Check out the parent of the commit that added this page in a second worktree, run `make build` there, then copy its `dist/base-figure.glb`, `dist/muscle-mask.png` and `dist/rig-schema.json` into `dist/mock/`, and the clip's `.glb` and `manifest.json` into `dist/mock/motions/`.

```sh
node docs/motion-audit/dumbbell-end-hold/measure.mjs dist/mock
node docs/motion-audit/dumbbell-end-hold/sheets.mjs
make viewer-build
node docs/motion-audit/dumbbell-end-hold/playback.mjs
```

For the older viewer still, unpack the 0.9.0 package from npm and point the `lib` root of [the sheet renderer](../../research/apparatus-next/render.mjs) at its `dist-lib`.
