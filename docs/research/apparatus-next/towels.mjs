// The three towel looks compared for the forehead support. The viewer draws
// its own copy of the picked look in viewer/src/towel.ts and imports nothing
// from here. Each look fills the block's size in metres: w across, d deep,
// h high. Y is up and +z points past the top of the head.

// One strip of cloth seen from the side, as [z, y] points along its middle.
// A third number turns the strip back on itself around a half circle.
function strip(THREE, moves) {
  const points = [];
  for (const [z, y, side] of moves) {
    const last = points.at(-1);
    for (let i = 1; side && i < 16; i++) {
      const a = Math.PI * (i / 16 - 0.5), r = (y - last.y) / 2;
      points.push(new THREE.Vector2(z + side * Math.abs(r) * Math.cos(a), (last.y + y) / 2 + r * Math.sin(a)));
    }
    points.push(new THREE.Vector2(z, y));
  }
  return points;
}

// Thicken the strip, round its free ends and sweep it across the towel.
function cloth(THREE, path, thick, w, { edge = 0.002, sag = 0, slip = 0 } = {}) {
  const along = path.map((_, i) =>
    path[Math.min(i + 1, path.length - 1)].clone().sub(path[Math.max(i - 1, 0)]).normalize());
  const outline = [];
  const add = (i, a) => outline.push({ p: path[i], i, n: along[i].clone().rotateAround(new THREE.Vector2(), a) });
  path.forEach((_, i) => add(i, Math.PI / 2));
  for (let k = 1; k < 8; k++) add(path.length - 1, Math.PI / 2 - Math.PI * k / 8);
  path.forEach((_, i) => add(path.length - 1 - i, -Math.PI / 2));
  for (let k = 1; k < 8; k++) add(0, -Math.PI / 2 - Math.PI * k / 8);
  // Round both cut ends, then a few stations between for the sag.
  const stations = [];
  for (let k = 0; k <= 4; k++) {
    const a = Math.PI / 2 * k / 4;
    stations.push([-w / 2 + edge * (1 - Math.sin(a)), edge * (1 - Math.cos(a))]);
  }
  for (let k = 1; k < 16; k++) stations.push([(w / 2 - edge) * (k / 8 - 1), 0]);
  for (const [x, inset] of stations.slice(0, 5).reverse()) stations.push([-x, inset]);
  const position = [], index = [], n = outline.length;
  const ring = ([x, inset]) => {
    for (const { p, i, n } of outline) {
      const at = p.clone().addScaledVector(n, thick / 2 - inset), far = Math.abs(2 * x / w);
      position.push(x * (1 - slip * (1 - Math.cos(5 * i / path.length)) / w), at.y * (1 - sag * THREE.MathUtils.smoothstep(far, 0.5, 1)), at.x);
    }
  };
  stations.forEach(ring);
  for (let s = 0; s < stations.length - 1; s++) for (let i = 0; i < n; i++) {
    const a = s * n + i, b = s * n + (i + 1) % n;
    index.push(a, b, a + n, b, b + n, a + n);
  }
  // The cut ends get their own points, so they stay flat.
  for (const [station, flip] of [[stations[0], false], [stations.at(-1), true]]) {
    const start = position.length / 3;
    ring(station);
    const face = outline.map(({ p, n }) => p.clone().addScaledVector(n, thick / 2 - edge));
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(face, []))
      index.push(start + a, start + (flip ? c : b), start + (flip ? b : c));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

const gap = 0.0006;
export const towels = {
  // Three flat layers, folded once each way.
  "towel-flat"(THREE, w, d, h) {
    const thick = h / 3 - gap, pitch = (h - thick) / 2, z = (d - pitch - thick) / 2, e = (d - thick) / 2, y = i => thick / 2 + i * pitch;
    return [cloth(THREE, strip(THREE, [[-e, y(0)], [z, y(0)], [z, y(1), 1], [-z, y(1)], [-z, y(2), -1], [e, y(2)]]), thick, w)];
  },
  // Folded in half twice. The thick fold is past the head, the thin edges by the brow.
  "towel-soft"(THREE, w, d, h) {
    const thick = h * 0.23, pitch = (h - thick) / 3, outer = (d - h) / 2, small = (d - pitch - thick) / 2, e = (d - thick) / 2, y = i => thick / 2 + i * pitch;
    return [cloth(THREE, strip(THREE, [[-e, y(2)], [outer, y(2)], [outer, y(1), 1], [-small, y(1)],
      [-small, y(0), -1], [outer, y(0)], [outer, y(3), 1], [-e, y(3)]]), thick, w, { sag: 0.06, slip: 0.004 })];
  },
  // Three flat layers by the brow with the spare end rolled up past the head.
  "towel-rolled"(THREE, w, d, h) {
    const thick = h / 3 - gap, roll = h / 2, z = d / 2 - roll, tight = thick / 2, path = [];
    for (let i = 0; i <= 80; i++) {
      const a = Math.PI / 2 - 2.5 * Math.PI * (1 - i / 80), r = tight + (roll - thick / 2 - tight) * i / 80;
      path.push(new THREE.Vector2(z + r * Math.cos(a), h / 2 + r * Math.sin(a)));
    }
    path.push(new THREE.Vector2(thick / 2 - d / 2, h - thick / 2));
    const back = h / 3 - d / 2, front = z - roll - 0.001;
    return [cloth(THREE, path, thick, w), cloth(THREE, strip(THREE, [[front, h / 6], [back, h / 6], [back, h / 2, -1], [front, h / 2]]), thick, w)];
  },
};
