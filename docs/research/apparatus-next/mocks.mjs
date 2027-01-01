// Throwaway equipment for this study. Nothing in the viewer imports it.
// Each mock takes THREE and a viewer holding a posed figure, and returns a
// group of closed convex meshes in metres, Y up and Z toward the front
// camera. Names mark the parts that measure.mjs reports.
import { benches } from "./benches.mjs";
import { towels } from "./towels.mjs";

const colors = { pad: 0x364250, steel: 0x1c2330, frame: 0x43566b, bright: 0x9aa7b5, foam: 0x458faa,
  grip: 0xf5b642, cloth: 0xd9cfb8, towel: 0x8ab3c4, tread: 0x495d73, line: 0x20262e, wall: 0xc9d2dc };
const rad = Math.PI / 180;

function kit(THREE) {
  const group = new THREE.Group();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  function add(geometry, color, name) {
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
      color: colors[color], roughness: color === "bright" ? 0.4 : 0.75, metalness: color === "bright" ? 0.6 : 0.1 }));
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.name = name ?? color;
    group.add(mesh);
    return mesh;
  }
  const box = (w, h, d, at, color, name) => {
    const mesh = add(new THREE.BoxGeometry(w, h, d), color, name);
    mesh.position.copy(at);
    return mesh;
  };
  function between(geometry, a, b, color, name) {
    const mesh = add(geometry, color, name);
    mesh.position.copy(a).lerp(b, 0.5);
    mesh.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
    return mesh;
  }
  const tube = (size, a, b, color = "steel", name) =>
    between(new THREE.BoxGeometry(size, a.distanceTo(b), size), a, b, color, name);
  const rod = (r, a, b, color = "bright", name) =>
    between(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 40), a, b, color, name);
  // A closed side profile of [z, y] points, swept across X.
  function prism(points, width, x, color, name) {
    const shape = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(-z, y)));
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false });
    geometry.translate(0, 0, -width / 2).rotateY(Math.PI / 2);
    const mesh = add(geometry, color, name);
    mesh.position.x = x;
    return mesh;
  }
  return { group, V, box, tube, rod, prism, add };
}

// ---- Adjustable bench -----------------------------------------------------
// `plane` is how far the back pad's face sits from the origin along its normal.
function hinged(THREE, { angle = 30, seatTop = 0.3847, plane = 0.1003, tilt = 0, length = 0.86 }) {
  const { group, V, box, tube, rod } = kit(THREE);
  const a = angle * rad, pad = 0.055, width = 0.3;
  const up = V(0, Math.cos(a), Math.sin(a)), along = V(0, Math.sin(a), -Math.cos(a));
  const seam = V(0, seatTop, angle ? (plane - seatTop * Math.cos(a)) / Math.sin(a) : -0.466);
  const on = (s, below) => seam.clone().addScaledVector(along, s).addScaledVector(up, -below);
  const slab = (thick, w, from, to, below, color, name) => {
    const mesh = box(w, thick, to - from, on((from + to) / 2, below + thick / 2), color, name);
    mesh.rotation.x = a;
  };
  slab(pad, width, 0.006, length, 0, "pad", "back pad");
  slab(0.03, 0.09, 0.02, length * 0.9, pad, "steel");
  // The seat turns about the seam, front edge up.
  const t = tilt * rad, deep = 0.3;
  const seatAt = (s, below) => seam.clone().add(V(0, s * Math.sin(t) - below * Math.cos(t), s * Math.cos(t) + below * Math.sin(t)));
  const seat = box(width, pad, deep - 0.006, seatAt(deep / 2 + 0.003, pad / 2), "pad", "seat pad");
  seat.rotation.x = -t;
  tube(0.05, seatAt(0.02, pad + 0.025), seatAt(deep - 0.04, pad + 0.025));
  // Hinge pin, base rail and two floor feet.
  const pin = V(0, seam.y - pad - 0.045, seam.z);
  rod(0.02, pin.clone().setX(-0.09), pin.clone().setX(0.09), "bright");
  const front = seam.z + 0.24, rear = seam.z - 0.72, rail = 0.07;
  tube(0.06, V(0, rail, front), V(0, rail, rear), "frame");
  for (const z of [front, rear]) box(0.46, 0.04, 0.06, V(0, 0.02, z), "frame");
  tube(0.055, V(0, rail, front - 0.02), V(0, pin.y - 0.005, seam.z + 0.03), "frame");
  // A strut from the back to a row of stops sets the angle.
  const mount = on(length * 0.5, pad + 0.04);
  const foot = V(0, rail + 0.045, seam.z - 0.2 - 0.4 * Math.cos(a));
  for (const x of [-0.055, 0.055]) tube(0.022, mount.clone().setX(x), foot.clone().setX(x), "bright");
  for (let i = 0; i < 6; i++) box(0.05, 0.03, 0.02, V(0, rail + 0.045, seam.z - 0.3 - 0.065 * i), "bright");
  return { group };
}

// ---- Cable and pulley -----------------------------------------------------
const pulley = [-0.46, 0.86, 1.15], shortest = 0.6256;
function cable(THREE, v, tower) {
  const tools = kit(THREE), { group, V, rod, box } = tools;
  const hand = v.getHandBasis("R"), P = V(...pulley);
  const grip = hand.palmCenter.clone().addScaledVector(hand.palmNormal, 0.007).addScaledVector(hand.fingerDir, 0.006);
  const pull = P.clone().sub(grip), span = pull.length();
  pull.normalize();
  const side = hand.radialDir.clone().addScaledVector(pull, -hand.radialDir.dot(pull)).normalize();
  const ring = grip.clone().addScaledVector(pull, 0.16);
  const ends = [-0.065, 0.065].map(d => grip.clone().addScaledVector(side, d));
  rod(0.014, ends[0], ends[1], "grip", "handle grip");
  for (const end of ends) rod(0.004, end, ring, "line", "handle strap");
  rod(0.005, ring, P, "line", "cable");
  const axis = V(0.016, 0, 0);
  rod(0.045, P.clone().sub(axis).add(V(0, -0.045, 0.01)), P.clone().add(axis).add(V(0, -0.045, 0.01)), "bright", "pulley");
  // A fixed line: the stack climbs by exactly what the hand draws out.
  const rise = Math.max(0, span - shortest);
  tower(tools, P, rise);
  return { group, span, rise };
}
function stack({ V, box, rod }, x, z, rise, top, width = 0.2) {
  const plate = 0.032, count = 12, lifted = 4, base = 0.1;
  for (let i = 0; i < count; i++)
    box(width, plate - 0.005, 0.1, V(x, base + plate * i + (i >= count - lifted ? rise : 0), z), "bright", "stack");
  for (const d of [-0.07, 0.07]) rod(0.008, V(x + d, 0.04, z), V(x + d, top, z), "bright", "tower");
  rod(0.005, V(x, base + plate * count + rise - 0.02, z), V(x, top, z), "line", "stack line");
}
function column(tools, P, rise) {
  const { V, tube, box } = tools, x = P.x, top = 1.5;
  tube(0.07, V(x, 0.03, P.z + 0.1), V(x, top, P.z + 0.1), "frame", "tower");
  tube(0.07, V(x, top - 0.035, P.z + 0.065), V(x, top - 0.035, P.z + 0.33), "frame", "tower");
  box(0.1, 0.12, 0.1, V(x, P.y - 0.045, P.z + 0.1), "steel", "tower");
  box(0.5, 0.05, 0.07, V(x, 0.025, P.z + 0.1), "frame", "tower");
  tube(0.05, V(x, 0.025, P.z + 0.1), V(x, 0.025, P.z + 0.42), "frame", "tower");
  stack(tools, x, P.z + 0.26, rise, top - 0.06);
}
function station(tools, P, rise) {
  const { V, tube, box } = tools, x = P.x, top = 1.9, z = P.z + 0.12;
  for (const d of [-0.27, 0.27]) {
    tube(0.07, V(x + d, 0.03, z), V(x + d, top, z), "frame", "tower");
    box(0.07, 0.05, 0.6, V(x + d, 0.025, z + 0.05), "frame", "tower");
  }
  tube(0.07, V(x - 0.305, top, z), V(x + 0.305, top, z), "frame", "tower");
  tube(0.05, V(x - 0.25, P.y - 0.045, z - 0.01), V(x + 0.25, P.y - 0.045, z - 0.01), "bright", "tower");
  stack(tools, x, z + 0.14, rise, top - 0.03);
}
function wallUnit(tools, P) {
  const { V, box, rod } = tools, x = P.x, z = P.z + 0.16;
  box(1.1, 1.9, 0.04, V(x, 0.95, z + 0.05), "wall", "tower");
  box(0.1, 1.5, 0.05, V(x, 0.9, z), "frame", "tower");
  for (let y = 0.3; y < 1.6; y += 0.15) rod(0.012, V(x, y, z - 0.03), V(x, y, z - 0.024), "bright", "tower");
  box(0.11, 0.13, 0.1, V(x, P.y - 0.045, z - 0.06), "steel", "tower");
}

// ---- Wedges and bolsters --------------------------------------------------
const knee = { x: -0.16, width: 0.3 };
const arc = (r, cy, z, from, to) => Array.from({ length: 41 }, (_, i) => {
  const a = from + (to - from) * i / 40;
  return [z + r * Math.cos(a), cy + r * Math.sin(a)];
});
const slopeTop = z => 0.0121 + (0.29 - z) * Math.tan(20 * rad);
const wedge = (k, from, to, width, x) =>
  k.prism([[from, 0], [to, 0], [to, slopeTop(to)], [from, slopeTop(from)]], width, x, "tread", "wedge");

// ---- Roman chair ----------------------------------------------------------
// Positions run up the leg (u) and out from the 35 degree pad face (n).
function chairPad(k, THREE, from, to, width, thick, name) {
  const a = 35 * rad, point = ([u, n]) => k.V(-u * Math.cos(a) + n * Math.sin(a), u * Math.sin(a) + n * Math.cos(a), 0.005);
  const p = point(from), q = point(to), along = q.clone().sub(p), length = along.length();
  along.normalize();
  const out = k.V(along.y, -along.x, 0);
  const place = (h, w, l, below, color, label) => {
    const mesh = k.box(l, h, w, p.clone().lerp(q, 0.5).addScaledVector(out, -below - h / 2), color, label);
    mesh.quaternion.setFromUnitVectors(k.V(1, 0, 0), along);
  };
  place(thick, width, length, 0, "pad", name);
  place(0.02, width * 0.8, length * 0.85, thick, "steel", "backing");
  return { p, q, out, along };
}

export const mocks = {
  ...benches,
  "bench-hinged": THREE => hinged(THREE, {}),
  "bench-tilted-seat": THREE => hinged(THREE, { tilt: 10, seatTop: 0.3035, plane: 0.0361 }),
  ...Object.fromEntries([0, 20, 30, 45, 75].map(angle => ["bench-at-" + angle, THREE => hinged(THREE, { angle,
    plane: 0.3847 * Math.cos(angle * rad) - 0.466 * Math.sin(angle * rad) })])),

  "cable-column": (THREE, v) => cable(THREE, v, column),
  "cable-station": (THREE, v) => cable(THREE, v, station),
  "cable-wall": (THREE, v) => cable(THREE, v, wallUnit),

  "bolster-round": THREE => {
    const k = kit(THREE), r = 0.073, x = knee.x, half = knee.width / 2;
    k.rod(r, k.V(x - half, r, 0.404), k.V(x + half, r, 0.404), "foam", "bolster");
    return k;
  },
  "bolster-half": THREE => {
    const k = kit(THREE), h = 0.143, r = 0.1;
    // A half round with short straight sides, flat on the floor.
    k.prism([[0.4 - r, 0], [0.4 + r, 0], ...arc(r, h - r, 0.4, 0, Math.PI)], knee.width, knee.x, "foam", "bolster");
    return k;
  },
  "bolster-wedge": THREE => {
    const k = kit(THREE);
    k.prism([[0.232, 0], [0.532, 0], [0.412, 0.138], [0.372, 0.138]], knee.width, knee.x, "foam", "bolster");
    return k;
  },
  "wedge-pair": THREE => {
    const k = kit(THREE);
    for (const s of [-1, 1]) wedge(k, -0.05, 0.26, 0.15, s * 0.182);
    return k;
  },
  "wedge-heel": THREE => {
    const k = kit(THREE);
    wedge(k, -0.05, 0.07, 0.56, 0);
    return k;
  },
  "head-towel": THREE => {
    const k = kit(THREE), fold = 0.0088;
    for (let i = 0; i < 3; i++) {
      const y = fold * (i + 0.5);
      k.box(0.24, fold - 0.0008, 0.13, k.V(0, y, 0.782), "cloth", "towel");
      k.rod(fold / 2 - 0.0004, k.V(-0.12, y, 0.782 + (i % 2 ? -0.065 : 0.065)), k.V(0.12, y, 0.782 + (i % 2 ? -0.065 : 0.065)), "cloth", "towel");
    }
    return k;
  },
  ...Object.fromEntries(Object.entries(towels).map(([name, draw]) => [name, THREE => {
    const k = kit(THREE);
    for (const geometry of draw(THREE, 0.22, 0.11, 0.03)) k.add(geometry, "towel", "towel").position.z = 0.782;
    return k;
  }])),
  "head-pillow": THREE => {
    const k = kit(THREE), g = new THREE.SphereGeometry(1, 48, 32), p = g.attributes.position;
    const soft = (c, e) => Math.sign(c) * Math.abs(c) ** e;
    for (let i = 0; i < p.count; i++)
      p.setXYZ(i, 0.13 * soft(p.getX(i), 0.6), 0.0755 * soft(p.getY(i), 0.6), 0.2 * soft(p.getZ(i), 0.6));
    g.computeVertexNormals();
    k.add(g, "cloth", "pillow").position.set(-0.714, 0.0755, 0.045);
    return k;
  },

  "hip-separate": THREE => {
    const k = kit(THREE);
    const hip = chairPad(k, THREE, [0.345, 0.4190], [0.455, 0.4365], 0.3, 0.05, "hip pad");
    const from = hip.p.clone().addScaledVector(hip.out, -0.085).addScaledVector(hip.along, -0.12);
    k.tube(0.04, from, hip.q.clone().addScaledVector(hip.out, -0.085).addScaledVector(hip.along, -0.02));
    return k;
  },
  "hip-long": THREE => {
    const k = kit(THREE);
    chairPad(k, THREE, [0.1107, 0.4179], [0.415, 0.4179], 0.357, 0.052, "long pad");
    return k;
  },
};
