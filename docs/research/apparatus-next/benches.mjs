// The looks compared for the adjustable bench. Each takes THREE and a viewer
// holding a clip with the joined `seat` and `backrest`, and returns a group of
// closed convex meshes, Y up and Z toward the feet, measured from the seat.
// Both pads stay where the clip puts them. Only what is under them changes.
const colors = { pad: 0x364250, steel: 0x1c2330, frame: 0x43566b, bright: 0x9aa7b5 };

function bench(THREE, viewer) {
  const parts = viewer.currentMotion.apparatus, seat = parts.find(a => a.id === "seat"), back = parts.find(a => a.id === "backrest");
  const [width, depth, height] = seat.size_m, run = back.size_m[1], angle = back.slope_deg * Math.PI / 180;
  const offset = back.position_m[1] - seat.position_m[1], rise = run * Math.tan(angle), length = run / Math.cos(angle);
  const center = back.position_m[2] + Math.max(0.008, back.size_m[2] - rise) + rise / 2;
  const group = new THREE.Group(), V = (x, y, z) => new THREE.Vector3(x, y, z);
  group.position.set(seat.position_m[0], 0, -seat.position_m[1]);
  function add(geometry, at, color, name) {
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: colors[color],
      roughness: color === "bright" ? 0.4 : color === "pad" ? 0.76 : 0.6, metalness: color === "bright" ? 0.6 : color === "pad" ? 0.08 : 0.3 }));
    mesh.position.copy(at);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.name = name ?? color;
    group.add(mesh);
    return mesh;
  }
  const box = (w, h, d, at, color = "frame", name) => add(new THREE.BoxGeometry(w, h, d), at, color, name);
  function between(geometry, a, b, color, name) {
    const mesh = add(geometry, a.clone().lerp(b, 0.5), color, name);
    mesh.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
  }
  const tube = (size, a, b, color = "frame", name) => between(new THREE.BoxGeometry(size, a.distanceTo(b), size), a, b, color, name);
  const rod = (r, a, b, color = "bright", name) => between(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 24), a, b, color, name);
  // A point under the back pad: along it from the middle, and below its face.
  const on = (along, below) => V(0, center + along * Math.sin(angle) - below * Math.cos(angle), -offset - along * Math.cos(angle) - below * Math.sin(angle));
  const slab = (w, thick, long, below, color, name) => { box(w, thick, long, on(0, below + thick / 2), color, name).rotation.x = angle; };
  return { group, V, width, depth, height, run, angle, offset, length, center, box, tube, rod, on, slab };
}

// The drawing before this change: a fixed post on a high rail.
function welded(THREE, viewer) {
  const { group, V, width, depth, height, run, angle, offset, length, center, box, slab } = bench(THREE, viewer);
  box(width, 0.055, depth, V(0, height - 0.0275, 0), "pad", "seat pad");
  const rail = height - 0.055, front = depth / 4, rear = offset + run / 4;
  box(0.09, 0.06, front + rear + 0.06, V(0, rail - 0.03, (front - rear) / 2), "steel");
  for (const at of [front, -rear]) {
    box(0.06, rail - 0.08, 0.06, V(0, rail / 2, at), "steel");
    box(width + 0.12, 0.04, 0.06, V(0, 0.02, at), "steel");
  }
  const mount = center - 0.067 / Math.cos(angle);
  box(0.055, mount - rail + 0.01, 0.05, V(0, (mount + rail - 0.01) / 2, -offset), "steel");
  slab(width * 0.85, 0.024, length * 0.94, 0.055, "steel");
  slab(width, 0.055, length, 0, "pad", "back pad");
  return { group };
}

// `strut` is where the strut meets the back, from hinge to top. `high` keeps
// the rail under the seat. `upright` stands the seat on its own post.
function hinged(THREE, viewer, { strut = 0.5, high = false, upright = false, cushion = 0.055, foot = [0.24, 0.48] }) {
  const { group, V, width, depth, height, run, angle, offset, length, box, tube, rod, on, slab } = bench(THREE, viewer);
  const backing = 0.016, bar = 0.05, axis = cushion + backing + bar / 2;
  box(width, cushion, depth, V(0, height - cushion / 2, 0), "pad", "seat pad");
  box(width * 0.85, backing, depth * 0.9, V(0, height - cushion - backing / 2, 0), "steel");
  slab(width * 0.85, backing, length * 0.94, cushion, "steel");
  slab(width, cushion, length, 0, "pad", "back pad");
  // The pin sits where the tube under the seat meets the tube under the back.
  const pin = V(0, height - axis, run / 2 - offset - axis * Math.tan(angle / 2));
  const top = on(length * 0.4, axis), front = depth / 4, rear = offset + run * 0.35;
  tube(bar, V(0, pin.y, depth * 0.4), pin);
  tube(bar, pin, top);
  const rail = high ? pin.y - 0.045 : 0.05;
  tube(bar, V(0, rail, front + 0.025), V(0, rail, -rear - 0.025));
  for (const z of [front, -rear]) {
    box(width + 0.12, 0.04, 0.06, V(0, 0.02, z));
    if (high) tube(bar, V(0, 0.02, z), V(0, rail, z));
  }
  const post = upright || high ? V(0, rail, pin.z) : V(0, rail, front - 0.02);
  tube(bar, post, pin);
  if (upright) tube(bar, V(0, rail, front), V(0, pin.y, front));
  rod(0.019, pin.clone().setX(-0.075), pin.clone().setX(0.075));
  const mount = pin.clone().lerp(top, strut), stop = V(0, rail + 0.04, pin.z - run * (foot[0] + foot[1] * Math.cos(angle)));
  for (const end of [mount, stop]) rod(0.009, end.clone().setX(-0.055), end.clone().setX(0.055));
  for (const x of [-0.04, 0.04]) tube(0.02, mount.clone().setX(x), stop.clone().setX(x), "bright");
  for (let i = -3; i < 3; i++) {
    const z = stop.z + (i + 0.5) * 0.045;
    if (z > -rear + 0.05) box(0.05, 0.028, 0.014, V(0, rail + 0.037, z), "bright");
  }
  return { group };
}

export const benches = {
  "bench-welded": welded,
  "bench-b": (THREE, v) => hinged(THREE, v, {}),
  "bench-b-upright": (THREE, v) => hinged(THREE, v, { upright: true, strut: 0.68, cushion: 0.045, foot: [0.3, 0.46] }),
  "bench-b-high": (THREE, v) => hinged(THREE, v, { high: true, strut: 0.42, foot: [0.16, 0.5] }),
};
