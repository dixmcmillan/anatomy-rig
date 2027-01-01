import * as THREE from "three";

// Steps around each fold.
const turn = 16;

/**
 * A towel folded in half twice, filling a block of the same size. Its base
 * sits at y = 0. The thick fold faces +z, past a forehead resting on it, and
 * the thin edges face the brow. The top is flat and only dips toward its two
 * ends, so a contact measured against the block still holds.
 */
export function createTowel(w: number, d: number, h: number): THREE.Mesh {
  // A fold is half as deep as it is high. Squash a taller one into the depth.
  const tall = Math.min(h, d / 2);
  const thick = tall * 0.23, pitch = (tall - thick) / 3, edge = tall / 15;
  const layer = (i: number) => thick / 2 + i * pitch;
  const outer = d / 2 - tall / 2, inner = (pitch + thick) / 2 - d / 2, free = thick / 2 - d / 2;

  // The middle of the cloth, seen from the side: free end, small turn inside
  // the thick fold, back to the brow, then around the outside to the top.
  const path: THREE.Vector2[] = [];
  const lay = (z: number, y: number) => path.push(new THREE.Vector2(z, y));
  const fold = (z: number, from: number, to: number, side: number) => {
    const r = (to - from) / 2;
    for (let i = 0; i <= turn; i++) {
      const a = Math.PI * (i / turn - 0.5);
      lay(z + side * Math.abs(r) * Math.cos(a), (from + to) / 2 + r * Math.sin(a));
    }
  };
  lay(free, layer(2));
  fold(outer, layer(2), layer(1), 1);
  fold(inner, layer(1), layer(0), -1);
  fold(outer, layer(0), layer(3), 1);
  lay(free, layer(3));

  // Walk around the cloth: one face, a round end, the other face, the other end.
  const last = path.length - 1;
  const outline: { p: THREE.Vector2; n: THREE.Vector2; s: number }[] = [];
  const add = (i: number, angle: number) => {
    const along = path[Math.min(i + 1, last)].clone().sub(path[Math.max(i - 1, 0)]).normalize();
    outline.push({ p: path[i], n: along.rotateAround(new THREE.Vector2(), angle), s: i / last });
  };
  for (let i = 0; i <= last; i++) add(i, Math.PI / 2);
  for (let k = 1; k < 8; k++) add(last, Math.PI * (0.5 - k / 8));
  for (let i = last; i >= 0; i--) add(i, -Math.PI / 2);
  for (let k = 1; k < 8; k++) add(0, -Math.PI * (0.5 + k / 8));

  // Sweep it across the towel. Round both cut ends and let them dip.
  const end = [0, 1, 2, 3, 4].map(k => {
    const a = Math.PI * k / 8;
    return [-w / 2 + edge * (1 - Math.sin(a)), edge * (1 - Math.cos(a))];
  });
  const stations = [...end, ...Array.from({ length: 15 }, (_, k) => [(w / 2 - edge) * ((k + 1) / 8 - 1), 0]),
    ...end.map(([x, inset]) => [-x, inset]).reverse()];
  const position: number[] = [], index: number[] = [], n = outline.length;
  const ring = ([x, inset]: number[]) => {
    const dip = 1 - 0.06 * THREE.MathUtils.smoothstep(Math.abs(2 * x / w), 0.5, 1);
    for (const { p, n, s } of outline) {
      // Cloth never folds quite square: each layer ends up to 4 mm short.
      const slip = 1 - Math.min(0.02, 0.004 / w) * (1 - Math.cos(5 * s));
      const at = p.clone().addScaledVector(n, thick / 2 - inset);
      position.push(x * slip, at.y * dip * h / tall, at.x);
    }
  };
  stations.forEach(ring);
  for (let s = 0; s < stations.length - 1; s++) for (let i = 0; i < n; i++) {
    const a = s * n + i, b = s * n + (i + 1) % n;
    index.push(a, b, a + n, b, b + n, a + n);
  }
  // The cut ends get their own points, so the sides do not smooth into them.
  const face = THREE.ShapeUtils.triangulateShape(outline.map(({ p, n }) => p.clone().addScaledVector(n, thick / 2 - edge)), []);
  for (const near of [true, false]) {
    const start = position.length / 3;
    ring(near ? stations[0] : stations[stations.length - 1]);
    for (const [a, b, c] of face) index.push(start + a, start + (near ? b : c), start + (near ? c : b));
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  const towel = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: 0x8ab3c4, roughness: 1 }));
  towel.name = "folded-towel";
  towel.castShadow = towel.receiveShadow = true;
  return towel;
}
