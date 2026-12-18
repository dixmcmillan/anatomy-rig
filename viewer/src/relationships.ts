export type Relation = "Progression" | "Regression" | "Alternative" | "Prepare with" | "Build toward" | "Complement";
export type Link = { id: string; kind: Relation; reason: string };

export const relationships = new Map<string, Link[]>();

function add(from: string, id: string, kind: Relation, reason: string) {
  const links = relationships.get(from) ?? [];
  links.push({ id, kind, reason });
  relationships.set(from, links);
}

function progress(from: string, to: string, increase: string, decrease: string) {
  add(from, to, "Progression", increase);
  add(to, from, "Regression", decrease);
}

function prepare(first: string, next: string, reason: string) {
  add(next, first, "Prepare with", reason);
  add(first, next, "Build toward", reason);
}

function pair(a: string, b: string, reason: string) {
  add(a, b, "Complement", reason);
  add(b, a, "Complement", reason);
}

// Family members share a focus. A specific coaching link takes precedence.
function alternatives(reason: string, ...family: string[]) {
  for (const a of family) {
    for (const b of family) {
      if (a !== b && !relationships.get(a)?.some(link => link.id === b)) add(a, b, "Alternative", reason);
    }
  }
}

progress("glute-bridge", "bridge-march", "Lift one foot while keeping the pelvis level.", "Keep both feet planted throughout the bridge.");
progress("glute-bridge", "banded-glute-bridge", "Press outward against a thigh band as you lift.", "Remove the thigh band.");
progress("banded-glute-bridge", "balance-platform-band-bridge", "Move the feet to a tilting platform.", "Return both feet to the floor.");
progress("bridge-march", "bench-bridge-march", "Support the upper back on a bench during the march.", "Return the upper back to the floor.");
progress("mini-squat", "bodyweight-squat", "Move through a deeper two-leg squat.", "Shorten the squat while keeping both feet down.");
progress("mini-squat", "single-leg-mini-squat", "Keep the shallow range and balance on one leg.", "Use two legs for the shallow squat.");
progress("bodyweight-squat", "goblet-box-squat", "Add a weight at the chest and a box for depth.", "Remove the load and the box.");
progress("bodyweight-squat", "offset-dumbbell-front-squat", "Carry a dumbbell on one side of the chest.", "Remove the offset load.");
progress("adductor-twist-squat", "banded-twist-squat", "Add outward band tension during the turn.", "Take off the band.");
progress("split-squat", "bulgarian-split-squat", "Elevate the back foot on a bench.", "Return the back foot to the floor.");
progress("split-squat", "dumbbell-split-squat-slow-lowering", "Add dumbbells and control a slow descent.", "Use an unloaded split stance.");
progress("two-pole-single-leg-hip-opener", "single-leg-hip-airplane", "Remove pole support during the hinged rotation.", "Use two poles for balance.");
progress("kickstand-hip-hinge", "kickstand-kettlebell-deadlift", "Add a kettlebell to the staggered hinge.", "Remove the kettlebell.");
progress("semi-tandem-stance", "tandem-stance-head-nod", "Line up the feet heel to toe and add a head nod.", "Place the rear toes beside the front instep and look ahead.");
progress("unloaded-step-and-hold", "suitcase-step-and-balance", "Carry a weight on one side during the step.", "Practice the step and balance without a weight.");
progress("y-pattern-toe-reaches", "eight-direction-star-excursion", "Add the side, front diagonal and straight back reaches.", "Use just the forward and two back diagonal reaches.");
progress("single-leg-balance", "single-leg-balance-with-arm-sweep", "Sweep both arms without losing balance.", "Keep the arms quiet.");
progress("single-leg-balance", "single-leg-balance-with-head-turns", "Turn the head while balancing on one foot.", "Keep the head facing forward.");
progress("single-leg-balance", "single-leg-forward-reach", "Add a forward hinge and reach.", "Stay upright on one leg.");
progress("single-leg-balance", "single-leg-mini-squat", "Bend the stance knee while balancing.", "Remove the squat and stay upright.");
progress("single-leg-balance", "single-leg-hip-opening-balance", "Open the lifted hip during the balance.", "Keep the lifted knee facing forward.");
progress("single-leg-forward-reach", "single-leg-cross-body-reach", "Reach across the body to add rotation.", "Keep the reach straight ahead.");
progress("walk-in-place", "walk-in-place-long-step", "Lengthen the step.", "Shorten the step.");
progress("standing-calf-raise", "dumbbell-calf-raise", "Add dumbbell resistance and remove hand support.", "Use light wall support without dumbbells.");
progress("bent-knee-soleus-raise", "bent-knee-single-leg-heel-lowering", "Control the lowering on one bent leg.", "Lift and lower on both feet.");
progress("seated-tibialis-raise", "standing-tibialis-raise", "Raise the forefoot in standing.", "Sit down for the forefoot lift.");
progress("side-lying-bent-knee-abduction", "side-lying-lateral-leg-raise", "Straighten the top knee for a longer lever.", "Bend the top knee for a shorter lever.");
progress("side-lying-hip-internal-rotation", "side-lying-hip-ir-isometric", "Add a block and a sustained squeeze.", "Rotate the hip without the block.");
progress("dead-bug-arm-lowering", "dead-bug", "Add an opposite leg reach to the arm movement.", "Keep both legs still.");
progress("dead-bug", "stability-ball-dead-bug", "Maintain pressure against a ball during each reach.", "Remove the ball.");
progress("quadruped-arm-reach", "bird-dog", "Extend the opposite leg with the reaching arm.", "Keep both knees grounded and reach with one arm.");
progress("quadruped-leg-extension", "bird-dog", "Add the opposite arm reach to the leg extension.", "Keep both hands grounded.");
progress("bird-dog", "loaded-bird-dog", "Add a dumbbell to the reaching hand.", "Remove the dumbbell.");
progress("quadruped-scapular-push-up", "one-arm-kneeling-scapular-push-up", "Shift to one supporting hand on a block.", "Share support across both hands.");
progress("push-up", "double-push-up", "Add a second pressing effort.", "Use a single pressing effort.");
progress("suspension-lat-pull", "suspension-single-arm-lat-pull", "Pull with one arm on the strap.", "Distribute the pull across both arms.");
progress("standing-band-external-rotation", "band-shoulder-external-rotation-at-shoulder-height", "Raise the elbow to shoulder height during the rotation.", "Keep the upper arm beside the torso.");
progress("bilateral-shoulder-cars", "shoulder-car", "Remove the seat and circle one arm standing.", "Use a seat and move both arms together.");
progress("wall-shoulder-cars", "shoulder-car", "Move away from the wall during the circle.", "Use one hand against the wall for support.");
progress("seated-hip-ir-er", "seated-hip-ir-liftoff", "Actively lift the foot at the end of rotation.", "Practice seated rotation without the lift-off.");
progress("supine-chin-nod", "chin-tuck-with-head-lift", "Add a small head lift to the nod.", "Keep the head supported.");
progress("forearm-wall-slide", "wall-slide-with-lift-off", "Lift the forearms away from the wall at the top.", "Keep the forearms against the wall throughout the slide.");
progress("active-wrist-flexion-and-extension", "eccentric-dumbbell-wrist-extension", "Add a weight and control the lowering from wrist extension.", "Remove the weight and move through flexion and extension.");
progress("wrist-side-to-side-deviation", "eccentric-dumbbell-radial-deviation", "Add a weight and slow the return from radial deviation.", "Move the wrist side to side without a weight.");
progress("seated-forearm-turn", "club-eccentric-pronation", "Control a club as the forearm turns.", "Practice turning the forearm without a club.");
progress("bench-sit-to-stand", "seated-pick-up-to-stand", "Pick up two weights as part of the chair rise.", "Practice the chair rise with empty hands.");
progress("standing-assisted-dowel-flexion", "tall-kneeling-dumbbell-overhead-raise", "Raise dumbbells overhead from tall kneeling.", "Use a dowel to assist the overhead reach in standing.");
progress("double-knee-fold", "tabletop-heel-tap", "Alternate heel taps from the lifted position.", "Practice bringing both knees up first.");
progress("bridge-march", "elevated-bridge-march", "March with the shoulders supported above floor level.", "March with the shoulders on the floor.");
progress("kickstand-hip-hinge", "single-leg-romanian-deadlift", "Lift the trailing foot to balance through the hinge.", "Keep the back toes down as a kickstand.");
progress("single-leg-romanian-deadlift", "single-leg-hip-airplane", "Add pelvic rotation while holding the hinge.", "Practice a straight single-leg hinge without rotation.");
progress("single-leg-balance", "single-arm-overhead-balance", "Balance with a dumbbell held overhead.", "Remove the overhead weight.");
progress("single-leg-balance", "single-leg-knee-extension-balance", "Extend the lifted knee while balancing.", "Keep the raised knee bent.");
progress("single-leg-balance", "single-leg-overhead-ball-lift", "Raise a ball overhead on one leg.", "Practice standing on one leg without the ball.");
progress("single-leg-balance", "single-leg-calf-isometric", "Rise onto the forefoot and hold the heel up.", "Keep the heel down during the balance.");
progress("short-arc-knee-extension", "long-arc-knee-extension", "Extend the knee through a longer arc from a seat.", "Support the knee on a block for a shorter arc.");
progress("floor-press-hover", "floor-press-hover-abduction", "Open and close the elbows while maintaining the hover.", "Hold the elbows in place.");
progress("seated-elbow-bend-and-straighten", "dumbbell-hammer-curl", "Use dumbbells with a neutral grip while standing.", "Practice bending the elbows seated with no load.");
progress("dead-bug-arm-lowering", "stability-ball-dead-bug", "Coordinate an arm and leg reach around the ball.", "Leave out the ball and move the arms only.");
progress("bird-dog", "quadruped-knee-to-elbow", "Draw the reaching elbow and knee together under the trunk.", "Return to a straight opposing arm and leg reach.");
progress("quadruped-leg-extension", "quadruped-hip-sweep", "Sweep the raised leg out to the side.", "Keep the extension in a straight line.");
progress("active-wrist-flexion-and-extension", "eccentric-dumbbell-wrist-flexion", "Resist a slow lowering from wrist flexion with a dumbbell.", "Practice the wrist movement without a weight.");
progress("seated-dowel-front-raise", "tall-kneeling-dumbbell-overhead-raise", "Move from a seated dowel raise to an overhead raise with dumbbells.", "Use a seat and a dowel for a supported starting position.");
progress("quadruped-arm-reach", "crawl-in-place", "Lift the opposite knee as the hand leaves the floor.", "Keep both knees planted for the arm reach.");
progress("seated-tibial-rotation", "knee-tibial-rotation", "Turn the shin while balancing on the opposite leg.", "Sit down for the rotation.");
progress("bent-arm-shoulder-car", "shoulder-car", "Extend the elbow to trace a larger circle.", "Keep the elbow bent for a shorter lever.");
progress("quadruped-hip-cars", "hip-car", "Move the hip circle from hands and knees to standing on one leg.", "Support the trunk on both hands and one knee.");
progress("seated-upright-shoulder-rotation", "overhead-shoulder-axial-rotation", "Explore rotation with the arm held overhead.", "Sit with the arm beside the body.");
progress("supine-march", "supine-single-leg-stretch", "Extend one leg as the other bends toward the torso.", "March with bent knees and shorter levers.");

prepare("glute-bridge", "bridge-march", "Practice lifting the hips with both feet planted.");
prepare("kneeling-forearm-plank", "push-up", "Practice holding the trunk steady during hand support.");
prepare("quadruped-knee-hover", "crawl-in-place", "Hold both knees just off the floor before lifting opposite limbs.");
prepare("kickstand-hip-hinge", "barbell-romanian-deadlift", "Learn the hinge with a staggered stance before adding a barbell.");
prepare("diagonal-weight-shift", "unloaded-step-and-hold", "Practice moving onto the front foot before lifting the rear foot.");
prepare("single-leg-balance", "single-leg-hand-reaches-around-a-clock", "Steady the stance leg before reaching to each clock position.");
prepare("three-direction-toe-reach", "y-pattern-toe-reaches", "Practice returning to center before adding the rear diagonals.");
prepare("single-leg-balance", "single-leg-hip-airplane", "Practice steady single-leg support before adding hip rotation.");
prepare("half-kneeling-ankle-rock", "half-kneeling-ankle-dorsiflexion-pails-rails", "Explore the knee-forward ankle motion before adding isometric efforts.");
prepare("shin-box-switch", "90-90-rear-hip-ir-lift-off", "Explore the seated hip positions before adding a lift-off.");
prepare("quadruped-scapular-push-up", "double-push-up", "Practice pressing the floor away with the shoulder blades.");
prepare("mini-squat", "forward-step-down", "Rehearse a small knee bend before stepping down.");
prepare("standing-calf-raise", "single-leg-calf-isometric", "Practice rising onto both forefeet before a one-leg hold.");
prepare("short-arc-knee-extension", "tall-kneeling-reverse-nordic", "Explore knee extension in a supported position before the kneeling lean.");
prepare("standing-low-scapular-set", "pull-up", "Practice setting the shoulder blades before pulling from a hang.");
prepare("seated-forearm-turn", "forearm-pronation-pails-rails", "Practice turning the forearm before adding resistance.");
prepare("active-wrist-flexion-and-extension", "wrist-cars", "Explore bending and extending the wrist before circling.");
prepare("bench-sit-to-stand", "floor-get-up", "Practice rising to standing from a bench.");
prepare("supine-pelvic-tilt", "dead-bug", "Practice pelvic control before reaching with opposite limbs.");
prepare("seated-elbow-bend-and-straighten", "band-resisted-elbow-flexion", "Rehearse bending the elbow before using a band.");
prepare("bench-braced-cat-cow", "segmental-spinal-roll-down", "Practice rounding the spine with hand support.");
prepare("quadruped-arm-reach", "quadruped-overhead-band-row", "Establish a steady three-point base before the band row.");
prepare("supine-heel-slide", "kneeling-knee-flexion-pails-rails", "Practice active knee bending with the heel supported.");
prepare("cervical-retraction-into-extension", "prone-neck-extension-to-neutral", "Practice the head movement seated before working face down.");
prepare("standing-assisted-dowel-flexion", "overhead-press", "Explore reaching overhead before pressing a weight.");

pair("half-kneeling-ankle-rock", "bodyweight-squat", "Explore forward ankle movement alongside squat depth.");
pair("bodyweight-squat", "glute-bridge", "Pair a knee-dominant pattern with hip extension on the floor.");
pair("bridge-march", "banded-glute-bridge", "Compare pelvic control with outward band tension.");
pair("side-lying-external-rotation", "standing-band-internal-rotation", "Explore external and internal shoulder rotation.");
pair("band-shoulder-external-rotation-at-shoulder-height", "shoulder-internal-rotation-at-90-abduction", "Explore both directions of rotation with the elbow at shoulder height.");
pair("side-lying-clamshell", "side-lying-hip-internal-rotation", "Compare outward and inward hip rotation in side lying.");
pair("90-90-hip-pails-rails", "90-90-rear-hip-ir-pails-rails", "Explore rotation of both hips in the 90/90 position.");
pair("90-90-front-hip-er-lift-off", "90-90-rear-hip-ir-lift-off", "Compare the front and rear hip lift-offs.");
pair("forearm-pronation-pails-rails", "forearm-supination-pails-rails", "Work with both directions of forearm rotation.");
pair("tibial-external-rotation-pails-rails", "tibial-internal-rotation-pails-rails", "Compare both directions of shin rotation.");
pair("eccentric-dumbbell-wrist-extension", "eccentric-dumbbell-wrist-flexion", "Pair wrist extension and flexion under load.");
pair("half-kneeling-ball-twist-press", "half-kneeling-band-press-hold", "Explore rotation and resistance to rotation from half kneeling.");
pair("push-up", "trx-suspension-row", "Pair a horizontal push with a horizontal pull.");
pair("pull-up", "overhead-press", "Pair an overhead pull with an overhead press.");
pair("suspension-lat-pull", "quadruped-overhead-band-row", "Compare upright and quadruped pulling positions.");
pair("standing-calf-raise", "standing-tibialis-raise", "Alternate lifting the heels and the forefeet.");
pair("seated-cervical-extension-isometric", "seated-cervical-flexion-isometric", "Explore opposite directions of neck effort.");
pair("double-yoga-block-pike-fold", "segmental-spinal-roll-down", "Compare a hip fold with segmental spinal flexion.");
pair("dumbbell-arm-bar-roll", "floor-get-up", "Explore rolling to one side as part of a floor transition.");
pair("prone-chest-lift", "bent-knee-curl-up", "Pair trunk extension with trunk flexion.");
pair("prone-chest-lift", "prone-press-up", "Compare lifting the chest with the back muscles and pressing up through the hands.");
pair("kneeling-forearm-plank", "kneeling-side-bridge", "Support the trunk on both forearms facing down and on one forearm facing sideways.");
pair("single-knee-to-chest", "supine-heel-slide", "Compare bending the knee with the heel supported and drawing the thigh toward the chest.");
pair("prone-femoral-nerve-glide", "supine-sciatic-knee-glide", "Compare front and back leg glide patterns.");
pair("seated-dowel-front-raise", "seated-dowel-extension", "Move the dowel in front of and behind the body.");
pair("seated-rotation-with-shrug", "seated-scapular-depression", "Compare lifting and lowering the shoulder girdle.");
pair("shoulder-pendulum-swing", "shoulder-car", "Compare a relaxed arm swing with a controlled circle.");
pair("skater-lunge", "cossack-squat-flow", "Explore lateral weight shifts in two stances.");
pair("tall-kneeling-dumbbell-overhead-raise", "half-kneeling-single-arm-dumbbell-press", "Compare overhead movements in two kneeling positions.");
pair("wrist-cars", "wrist-side-to-side-deviation", "Isolate side-to-side wrist movement from the full circle.");
pair("reverse-crunch", "prone-chest-lift", "Compare trunk flexion with a prone lift.");
pair("cat-cow", "bird-dog", "Compare moving the spine with keeping it steady on all fours.");
pair("shoulder-car", "standing-scapular-cars", "Explore shoulder and shoulder blade circles separately.");
pair("half-kneeling-adductor-stretch", "bear-sit-hip-abduction-pails-rails", "Pair an inner thigh stretch with active hip abduction.");
pair("eccentric-dumbbell-curl", "slow-dumbbell-triceps-kickback", "Pair bending and straightening the elbow with slow lowering.");
pair("forward-step-up", "forward-step-down", "Practice ascending and descending a step.");
pair("side-supported-hip-extension-adduction", "side-supported-hip-flexion", "Compare the free leg moving behind and in front of the body.");
pair("quadruped-arm-reach", "quadruped-leg-extension", "Compare arm and leg reaches while on all fours.");

alternatives("Hip rotation in 90/90", "90-90-front-hip-er-lift-off", "90-90-hip-pails-rails", "90-90-rear-hip-ir-lift-off", "90-90-rear-hip-ir-pails-rails", "modified-90-90-liftoff-rollover", "seated-shin-grab-stretch", "shin-box-switch");
alternatives("Active hip rotation", "frog-hip-ir-pails-rails", "long-sitting-hip-rotations", "seated-hip-ir-er", "seated-hip-ir-liftoff", "side-lying-hip-internal-rotation", "side-lying-hip-ir-isometric");
alternatives("Hip circles", "hip-car", "prone-ball-hip-car", "quadruped-hip-capsular-cars", "quadruped-hip-cars", "side-lying-hip-capsular-car", "supine-hip-capsular-car");
alternatives("Hip abduction", "banded-seated-hip-abduction-hold", "bear-sit-hip-abduction-pails-rails", "side-lying-bent-knee-abduction", "side-lying-lateral-leg-raise", "standing-block-hip-abduction", "standing-hip-abduction-hold");
alternatives("Hip adduction", "half-kneeling-adductor-stretch", "seated-ball-adduction", "seated-hip-adduction-abduction", "side-lying-adduction-extension", "side-supported-hip-extension-adduction", "standing-slider-adduction");
alternatives("Hip extension mobility", "half-kneeling-ball-hip-flexor-stretch", "half-kneeling-hip-extension-pails-rails", "suspension-leg-swing");
alternatives("Active hip flexion", "long-sitting-block-hover", "seated-loaded-hip-flexion", "side-supported-hip-flexion", "standing-elevated-hip-flexion-lift-off", "supine-straight-leg-raise");
alternatives("Hip flexion mobility", "quadruped-rock-back", "supine-bent-knee-hip-flexion-pails-rails", "supine-straight-knee-hip-flexion-pails-rails");
alternatives("Hip rotation with balance", "single-leg-hip-airplane", "single-leg-hip-opening-balance", "supported-hinge-rotation-reach", "two-pole-single-leg-hip-opener");
alternatives("Lateral band steps", "banded-farmer-side-steps", "banded-v-steps");
alternatives("Hip hinges", "alternating-loaded-hip-hinges", "barbell-romanian-deadlift", "dumbbell-stiff-leg-deadlift", "kettlebell-swing", "kickstand-hip-hinge", "kickstand-kettlebell-deadlift", "single-leg-romanian-deadlift", "suitcase-hip-hinge", "supported-single-leg-dumbbell-rdl", "tall-kneeling-hip-hinge");
alternatives("Bridges with a band", "balance-platform-band-bridge", "banded-glute-bridge", "banded-hip-abduction-bridge");
alternatives("Bridges with a march", "bench-bridge-march", "bridge-march", "elevated-bridge-march", "hip-flexion-twist-bridge");
alternatives("Hip extension", "banded-single-leg-carry-hip-thrust", "glute-bridge", "single-hip-step-bridge", "sumo-wall-sit-hip-thrust", "wall-bridge");
alternatives("Heel-supported bridges", "long-lever-heel-bridge", "single-leg-heel-dig-bridge");
alternatives("Two-leg squat", "bench-sit-to-stand", "bodyweight-squat", "goblet-box-squat", "kettlebell-goblet-squat", "mid-range-squat-isometric", "mini-squat", "offset-dumbbell-front-squat", "padded-bar-box-squat", "slant-board-squat", "stability-ball-hover-squat", "suspension-horse-squat", "suspension-hover-squat");
alternatives("Lateral squat", "adductor-twist-squat", "banded-twist-squat", "cossack-squat-flow", "lateral-kickstand-squat", "side-step-squat");
alternatives("Single-leg knee control", "balancing-hip-dip", "forward-step-down", "loaded-eccentric-step-down", "single-leg-mini-squat");
alternatives("Lunge with a slider", "braced-slider-lunge-head-turn", "wall-slider-hamstring-lunge");
alternatives("Split squat", "bulgarian-split-squat", "dumbbell-split-squat-slow-lowering", "split-squat");
alternatives("Step up", "forward-step-up", "lateral-step-up");
alternatives("Single-leg balance", "single-arm-overhead-balance", "single-leg-balance-with-arm-sweep", "single-leg-balance-with-head-turns", "single-leg-balance", "single-leg-diagonal-arm-sweep", "single-leg-hip-opening-balance", "single-leg-knee-extension-balance", "single-leg-overhead-ball-lift");
alternatives("Standing weight shifts", "diagonal-weight-shift", "forward-and-backward-weight-shift", "lateral-weight-shift");
alternatives("Single-leg reaches", "single-leg-cross-body-reach", "single-leg-forward-reach", "single-leg-hand-reaches-around-a-clock", "single-leg-side-bend-and-reach", "three-direction-toe-reach");
alternatives("Narrow or staggered balance", "narrow-stance-head-turns", "semi-tandem-stance", "staggered-stance-arm-raise", "staggered-stance-trunk-turns", "tandem-stance-head-nod");
alternatives("Marching", "dumbbell-suitcase-march", "soft-knee-march", "walk-in-place-long-step", "walk-in-place", "wall-dorsiflexion-steps");
alternatives("Weighted carries", "banded-farmer-side-steps", "dumbbell-suitcase-march", "suitcase-carry", "suitcase-step-and-balance");
alternatives("Knee extension", "long-arc-knee-extension", "seated-knee-extension-pails-rails", "seated-mid-range-knee-extension-hold", "short-arc-knee-extension", "standing-terminal-knee-extension", "supine-quad-set");
alternatives("Knee flexion", "kneeling-knee-flexion-pails-rails", "seated-knee-flexion-slide", "supine-heel-slide");
alternatives("Hamstring curl", "half-kneeling-hamstring-curl", "supported-standing-hamstring-curl");
alternatives("Heel pressure", "heel-dig-with-block", "seated-heel-drag-hold", "standing-bent-knee-hamstring-hold", "supine-hamstring-activation", "wall-hamstring-activation");
alternatives("Shin rotation", "floor-seated-tibial-rotation", "knee-tibial-rotation", "seated-knee-cars", "seated-tibial-rotation", "tibial-external-rotation-pails-rails", "tibial-internal-rotation-pails-rails");
alternatives("Calf raises while standing", "bent-knee-single-leg-heel-lowering", "bent-knee-soleus-raise", "dumbbell-calf-raise", "single-leg-calf-isometric", "standing-calf-raise", "supported-kettlebell-calf-raise");
alternatives("Calf raises while seated", "alternating-loaded-seated-calf-raise", "seated-banded-calf-raise", "seated-block-calf-raise");
alternatives("Ankle control", "ankle-pump", "seated-ankle-cars", "seated-heel-and-toe-rock", "standing-ankle-inversion-eversion");
alternatives("Ankle dorsiflexion", "ankle-dorsiflexion-lift-off", "half-kneeling-ankle-dorsiflexion-pails-rails", "half-kneeling-ankle-rock", "seated-tibialis-raise", "standing-tibialis-raise", "straight-knee-ankle-dorsiflexion-pails-rails");
alternatives("Ankle plantarflexion", "kneeling-ankle-plantarflexion-pails-rails", "rear-foot-plantarflexion-press");
alternatives("Toe coordination", "active-toe-curl-and-release", "big-toe-side-glide", "footwork-toe-articulation", "seated-short-foot", "seated-toe-fan", "seated-toe-yoga");
alternatives("Big toe control", "hallux-extension-pails-rails", "isometric-hallux-press", "seated-hallux-adduction", "standing-hallux-press");
alternatives("Pelvic control", "bent-knee-fallout", "mini-wipers", "supine-lumbar-rolls", "supine-pelvic-tilt", "lower-trunk-rotations");
alternatives("Lumbar extension", "prone-press-up", "standing-lumbar-extension");
alternatives("Supine trunk stability", "alternating-leg-lifts", "bent-knee-hollow-hold", "dead-bug-arm-lowering", "dead-bug", "double-knee-fold", "hollow-ankle-taps", "offset-dead-bug-leg-reach", "stability-ball-dead-bug", "supine-march", "supine-single-leg-stretch", "tabletop-heel-tap");
alternatives("Trunk flexion", "balance-dome-myotatic-crunch", "bent-knee-curl-up", "lumbar-roll-up", "pelvic-roll-up-fly", "reverse-crunch");
alternatives("Trunk flexion with rotation", "knees-up-cross-crunch", "thoracic-twist-crunch");
alternatives("Side bends", "bench-braced-side-bend", "half-kneeling-side-bend", "incline-roman-chair-side-bend", "single-leg-side-bend-and-reach");
alternatives("Spinal articulation", "bench-braced-cat-cow", "cat-cow", "kneeling-downdog-roll-up", "lumbar-cat-stretch", "lumbar-locked-thoracic-segmentation", "segmental-spinal-roll-down", "thoracic-spine-mobility");
alternatives("Thoracic rotation", "bench-thoracic-rotation-pails-rails", "half-kneeling-ball-twist-press", "half-kneeling-dowel-paddle", "kneeling-ball-thoracic-cars", "standing-thoracic-cars", "supine-cross-body-reach");
alternatives("Overhead mobility", "bench-prayer-stretch", "bench-shoulder-flexion-pails-rails", "dowel-shoulder-passthrough", "kneeling-overhead-lift-off", "quadruped-bench-shoulder-stretch", "standing-assisted-dowel-flexion", "standing-stick-thoracic-opener", "wall-angels", "wall-slide", "forearm-wall-slide");
alternatives("Shoulder circles", "bent-arm-shoulder-car", "bilateral-shoulder-cars", "prone-ball-shoulder-car", "shoulder-car", "wall-shoulder-cars");
alternatives("Shoulder axial rotation", "overhead-shoulder-axial-rotation", "seated-upright-shoulder-rotation", "shoulder-axial-rotation-in-extension");
alternatives("Shoulder external rotation", "band-shoulder-external-rotation-at-shoulder-height", "banded-external-rotation-hold", "bench-external-rotation-eccentric", "bench-passive-external-rotation", "club-external-rotation-lift", "seated-external-rotation-curl", "side-lying-external-rotation", "standing-band-external-rotation", "supported-shoulder-er-pails-rails", "zero-curl-external-rotation");
alternatives("Shoulder internal rotation", "behind-back-shoulder-ir-lift-off", "prone-shoulder-er-lift-off", "shoulder-internal-rotation-at-90-abduction", "sleeper-shoulder-ir-pails-rails", "standing-band-internal-rotation");
alternatives("Shoulder extension", "band-shoulder-extension", "quadruped-dumbbell-shoulder-extension", "seated-dowel-extension", "seated-shoulder-extension-pails-rails");
alternatives("Shoulder abduction", "banded-horizontal-abduction-rails", "dumbbell-lateral-raise", "dumbbell-scaption-hold", "prone-abduction-hover", "prone-shoulder-abduction-pails", "standing-half-angel-lift");
alternatives("Shoulder stretches", "bench-fly-stretch-rotations", "cross-body-shoulder-adduction-pails-rails", "half-kneeling-pole-shoulder-opener", "standing-banded-shoulder-distraction", "suspension-lunge-shoulder-stretch");
alternatives("Prone shoulder control", "prone-bilateral-swimmer", "prone-block-swimmer", "prone-i-raise", "prone-t-raise", "prone-w-raise", "prone-y-raise", "weighted-prone-shoulder-hover");
alternatives("Scapular circles", "head-tilt-shoulder-roll", "quadruped-scapular-cars", "standing-ball-scapular-cars", "standing-scapular-cars");
alternatives("Shoulder blade retraction", "band-pull-apart", "scapular-retraction-pails-rails", "standing-low-scapular-set");
alternatives("Scapular protraction", "one-arm-kneeling-scapular-push-up", "quadruped-scapular-push-up", "scapular-protraction-pails-rails", "supine-serratus-punch");
alternatives("Pulling from overhead", "pull-up", "suspension-lat-pull", "suspension-single-arm-lat-pull");
alternatives("Horizontal row", "bench-supported-kettlebell-row", "half-kneeling-anti-rotation-row", "single-arm-dumbbell-row", "split-stance-horizontal-band-row", "split-stance-lateral-band-row", "split-stance-row-to-high-abduction", "trx-suspension-row");
alternatives("Fly variations", "floor-half-angel-fly", "single-arm-floor-fly", "suspension-iron-angels", "suspension-lunge-fly");
alternatives("Overhead pressing", "half-kneeling-single-arm-dumbbell-press", "overhead-press");
alternatives("Pullover", "heel-supported-dumbbell-pullover", "single-arm-pullover-hold");
alternatives("Horizontal pressing", "double-push-up", "floor-press-hover-abduction", "floor-press-hover", "push-up", "single-arm-floor-press", "suspension-overhead-push-up", "wide-to-supinated-floor-press");
alternatives("Anti-rotation", "half-kneeling-anti-rotation-row", "half-kneeling-band-press-hold", "standing-single-arm-anti-rotation-press");
alternatives("Plank stability", "balance-platform-plank-tilt", "balance-platform-push-up-hold", "kneeling-forearm-plank", "slider-mountain-climbers");
alternatives("Quadruped stability", "bird-dog", "crawl-in-place", "loaded-bird-dog", "quadruped-arm-reach", "quadruped-hip-sweep", "quadruped-knee-to-elbow", "quadruped-leg-extension");
alternatives("Elbow flexion", "band-resisted-elbow-flexion", "dumbbell-hammer-curl", "eccentric-dumbbell-curl", "hammer-curl-midpoint-hold", "seated-elbow-bend-and-straighten");
alternatives("Elbow extension", "kneeling-suspension-triceps-extension", "prone-triceps-pulse-extension", "seated-dumbbell-triceps-extension", "slow-dumbbell-triceps-kickback");
alternatives("Forearm rotation", "club-eccentric-pronation", "elbow-cars", "forearm-pronation-pails-rails", "forearm-supination-pails-rails", "seated-forearm-turn");
alternatives("Wrist deviation", "eccentric-dumbbell-radial-deviation", "wrist-deviation-lift-offs", "wrist-side-to-side-deviation");
alternatives("Wrist flexion and extension", "active-wrist-flexion-and-extension", "eccentric-dumbbell-wrist-extension", "eccentric-dumbbell-wrist-flexion", "quadruped-wrist-extension-pails-rails", "wrist-extension-passive-range-hold", "wrist-flexion-pails-rails", "wrist-tenodesis-motion");
alternatives("Finger coordination", "finger-knuckle-extension", "finger-spread-and-close", "finger-tendon-gliding-sequence", "hand-grip-articulation", "index-finger-middle-joint-curl", "index-finger-side-glide", "index-finger-tip-curl", "sequential-finger-curls");
alternatives("Thumb control", "thumb-abduction", "thumb-and-index-pinch-release", "thumb-knuckle-flexion", "thumb-sweep-across-palm", "thumb-tip-flexion");
alternatives("Cervical rotation", "cervical-car", "neutral-cervical-rotation-isometric", "seated-cervical-rotation-pails-rails", "seated-cervical-rotation");
alternatives("Cervical extension", "cervical-retraction-into-extension", "prone-neck-extension-to-neutral", "seated-cervical-extension-isometric", "seated-neck-extension");
alternatives("Cervical flexion", "chin-tuck-with-head-lift", "seated-cervical-flexion-isometric", "seated-neck-flexion", "supine-chin-nod");
alternatives("Cervical retraction", "quadruped-cervical-retraction", "seated-chin-tuck", "standing-wall-chin-tuck");
alternatives("Neck side bending", "levator-scapulae-stretch", "scalene-stretch", "seated-cervical-lateral-flexion-pails-rails", "seated-cervical-side-bend-isometric", "upper-trapezius-stretch");
alternatives("Median nerve glide", "median-nerve-elbow-and-wrist-slider", "median-nerve-slider-with-head-tilt");
alternatives("Ulnar nerve glide", "seated-ulnar-nerve-wrist-pump", "ulnar-nerve-elbow-and-wrist-slider", "ulnar-nerve-glide-with-head-tilt");
alternatives("Radial nerve glide", "radial-nerve-behind-the-hip-glide", "radial-nerve-rotation-slider");
alternatives("Sciatic nerve glide", "seated-sciatic-head-and-knee-slider", "seated-sciatic-slider-with-toe-point", "seated-sciatic-slump-slider-with-dorsiflexion", "side-lying-sciatic-knee-glide", "supine-sciatic-knee-glide");
alternatives("Arm glide", "dart-thrower-arm-glide", "sowing-the-seeds-arm-glide", "tray-to-mirror-arm-glide");
alternatives("Lunge and reach", "worlds-greatest-stretch", "yoga-block-lunge-reach");
alternatives("Club circles", "indian-club-shoulder-circles", "single-indian-club-mill");
alternatives("Standing shoulder arcs", "band-cross-body-to-overhead", "suspension-alligator", "suspension-snow-angels");
alternatives("Wall sit", "sumo-wall-sit-hip-thrust", "wall-sit-hamstring-tuck", "wall-sit-hinge-fly");
