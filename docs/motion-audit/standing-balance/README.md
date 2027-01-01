# Standing balance: five single-leg clips

Five clips stood on the left leg with the body still midway between the feet, where a real person would fall over ([finding 5](../library-coverage.md#top-findings)). Four now hold a post with the left hand. One balances freely over the foot.

Sizes are in mm. "Off balance" is the distance from the estimated centre of mass to the edge of the skin touching the floor, at the worst key, frame or half frame. 0 means the mass is over the support.

| Clip | Support | Off balance before | Off balance now | Pelvis closer to the left foot |
| --- | --- | ---: | ---: | ---: |
| [`hip-car`](../../../motions/hip-car.json) | Post | 175.9 | 58 | 132 |
| [`standing-block-hip-abduction`](../../../motions/standing-block-hip-abduction.json) | Post | 170.8 | 47 | 132 |
| [`standing-elevated-hip-flexion-lift-off`](../../../motions/standing-elevated-hip-flexion-lift-off.json) | Post | 147.5 | 24 | 131 |
| [`knee-tibial-rotation`](../../../motions/knee-tibial-rotation.json) | Post | 131.5 | 24 | 117 |
| [`standing-ankle-inversion-eversion`](../../../motions/standing-ankle-inversion-eversion.json) | None | 149.5 | **0** | 181 |

## Decisions

The maintainer picked from the options below.

1. **Hip CAR: C, hand on a post.** A light hand support with the smaller shift is how the exercise should look. The block, box and knee clips follow it.
2. **`standing-ankle-inversion-eversion`: A, hips over the foot.** It is now called "Ankle Inversion and Eversion". Searching the old "Supported" title still finds it.

## How the post works

- The post is a `pole` and `hand_L` holds it with a `grip` pin, as in `hand-supported-mini-squat`. The closed fingers are copied from that clip.
- The grip is 1.1 m up, about elbow height. Any lower and the wrist has to bend past its 25° limit to stay round an upright post.
- The left foot is a floor pin. The authored arm reaches the grip within 2 mm by itself, so the pin has little to correct.
- **The post does not make the base wider on the side the body leans to.** It stands on the left and the mass is right of the foot. The hand has to hold on, with a pull of about 5% of body weight in the hip CAR and half that in the box and knee clips. It has to be a fixed post or rail. A loose stick cannot pull back.

In the hip CAR the weight crosses in the first 0.4 s while the right toes stay down, and returns in the last 0.5 s after they land. The other four never stand on the right foot, so they stay shifted. The circle keeps its times, labels, cues and every right leg angle from 1.0 to 4.9 s. The other clips change only the left hip, the left arm and where the block or box stands.

## Before and after

![Hip CAR before and after](hip-car.jpg)

![Standing Block Hip Abduction before and after](standing-block-hip-abduction.jpg)

![Standing Elevated Hip Flexion Lift-Off before and after](standing-elevated-hip-flexion-lift-off.jpg)

![Knee Screw-Home and Tibial Rotation before and after](knee-tibial-rotation.jpg)

![Ankle Inversion and Eversion before and after](standing-ankle-inversion-eversion.jpg)

## The hip CAR options

These were prototypes. In the library clip the post stands closer and the fingers close around it, so its numbers differ a little from C.

![Current and three options from the front at 0, 0.4 and 2.8 seconds](hip-car-options.jpg)

| | Before | A. Hips move over the foot | B. Hips move less, trunk leans | C. Hand on a post, smaller shift |
| --- | ---: | ---: | ---: | ---: |
| Most off balance | 175.9 | **0** | **0** | 55.1 |
| Pelvis shift sideways | 0 | 180 | 141 | 102 |
| Trunk lean | 0° | 0° | 8.1° | 0° |
| Planted foot slide | 0 | 0.7 | 0.4 | 0 |
| Right foot slide while still down | 73 | under 20 | under 20 | under 20 |

B needs up to 14° of side bend through the spine.

## Repeat the checks

After `make build viewer-lib`:

```sh
node --test scripts/audit/standing-support.test.mjs scripts/audit/hip-car-support.test.mjs
```

The centre of mass uses standard segment masses, as in the [library scan](../library-coverage.md#how-the-new-scan-works). The scan skips balance for clips with a post, so the new test reads it directly and allows 60 mm.
