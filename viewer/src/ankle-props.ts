import * as THREE from "three";

const up = new THREE.Vector3(0, 1, 0);

// Shin-local Y runs from knee to ankle. Fit the elliptical section 80 mm
// above the joint, with extra depth behind the tibia for the Achilles.
function cuff(weighted: boolean): THREE.Group {
  const group = new THREE.Group();
  const wrap = (width: number, x: number, z: number, color: number, start = 0, arc = 2 * Math.PI) => {
    const h = width / 2;
    const profile = [[0.85, -h], [0.95, -h], [1, -h + 0.004], [1, h - 0.004],
      [0.95, h], [0.85, h], [0.85, -h]].map(([r, y]) => new THREE.Vector2(r, y));
    const mesh = new THREE.Mesh(
      new THREE.LatheGeometry(profile, Math.ceil(8 * arc), start, arc),
      new THREE.MeshStandardMaterial({ color, roughness: 0.8 })
    );
    mesh.scale.set(x, 1, z);
    group.add(mesh);
  };
  if (weighted) {
    wrap(0.096, 0.048, 0.055, 0x142532);
    const pocket = Math.PI / 5;
    for (let i = 0; i < 10; i++) wrap(0.09, 0.055, 0.064, 0x315367, i * pocket, pocket - 0.045);
    wrap(0.025, 0.058, 0.067, 0x1292a4);
  } else {
    wrap(0.058, 0.036, 0.046, 0x213845);
    wrap(0.036, 0.038, 0.048, 0x117f99);
  }
  return group;
}

// Constant-sized direction cue only. Its size does not encode force.
function directionCue(): THREE.Mesh {
  const profile = [[0, -0.062], [0.011, -0.062], [0.011, 0.021], [0.029, 0.021], [0, 0.062]];
  return new THREE.Mesh(
    new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 24),
    new THREE.MeshBasicMaterial({ color: 0xd65b04, toneMapped: false })
  );
}

export function createAnkleProp(weighted: boolean): THREE.Object3D[] {
  const parts: THREE.Object3D[] = [cuff(weighted), directionCue()];
  if (!weighted) {
    const rubber = new THREE.MeshStandardMaterial({ color: 0x117f99, roughness: 0.58 });
    parts.push(new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 1, 16), rubber));
  }
  return parts;
}

export function updateAnkleProp(
  [wrap, cue, band]: THREE.Object3D[], root: THREE.Object3D, side: "L" | "R", tie?: THREE.Vector3
): void {
  const shin = root.getObjectByName("shin_" + side);
  if (!shin) return;
  const lateral = side === "R" ? 1 : -1;
  shin.localToWorld(wrap.position.set(lateral * 0.003, 0.319, -0.031));
  shin.getWorldQuaternion(wrap.quaternion);
  if (!tie) {
    // Offset to the outside of the weight, but point down in world space.
    wrap.localToWorld(cue.position.set(lateral * 0.102, 0, 0));
    cue.rotation.x = Math.PI;
    return;
  }
  const start = wrap.localToWorld(new THREE.Vector3(lateral * 0.037, 0, 0));
  const axis = tie.clone().sub(start);
  band.position.lerpVectors(start, tie, 0.5);
  band.scale.y = axis.length();
  band.quaternion.setFromUnitVectors(up, axis.normalize());
  cue.position.lerpVectors(start, tie, 0.62);
  cue.quaternion.copy(band.quaternion);
}

// Upper and lower edges of a flat loop over the instep, in millimetres
// from the ankle. The two tails pass either side of the heel to a low tie.
const instep = [
  // medial/forward at +5 mm, medial/forward at -12 mm
  [-38, -75, -40, -75], [-33, -8, -34, 7], [-28, 10, -26, 36],
  [-19, 24, -14, 56], [-7, 36, -7, 62], [4, 41, 4, 69],
  [11, 42, 11, 69], [14, 41, 16, 68], [20, 35, 22, 64],
  [26, 25, 27, 56], [34, -5, 36, 25], [39, -75, 42, -75],
];

export function ankleGlideBand(): THREE.Mesh[] {
  const strap = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1, 1, instep.length + 1),
    new THREE.MeshStandardMaterial({ color: 0x117f99, side: THREE.DoubleSide, roughness: 0.65 })
  );
  return [strap, directionCue()];
}

export function fitAnkleGlideBand(
  [strap, cue]: THREE.Object3D[], root: THREE.Object3D, side: "L" | "R", tie: THREE.Vector3
): void {
  const heel = root.getObjectByName("hindfoot_" + side);
  const ball = root.getObjectByName("forefoot_" + side);
  if (!heel || !ball) return;
  // The loop follows the planted foot while the tibia rocks forward over it.
  const origin = heel.getWorldPosition(new THREE.Vector3());
  const forward = ball.getWorldPosition(new THREE.Vector3()).sub(origin);
  forward.y = 0;
  forward.normalize();
  const across = up.clone().cross(forward).multiplyScalar(side === "R" ? 1 : -1);
  const geometry = (strap as THREE.Mesh).geometry;
  const vertices = geometry.attributes.position;
  const point = new THREE.Vector3();
  let index = 0;
  function edge(x: number, y: number, z: number) {
    point.copy(origin).addScaledVector(across, x / 1000).addScaledVector(forward, z / 1000);
    vertices.setXYZ(index++, point.x, point.y + y / 1000, point.z);
  }
  function anchor() {
    vertices.setXYZ(index++, tie.x, tie.y + 0.01, tie.z);
    vertices.setXYZ(index++, tie.x, tie.y - 0.01, tie.z);
  }
  anchor();
  for (const [x1, z1, x2, z2] of instep) {
    edge(x1, 5, z1);
    edge(x2, -12, z2);
  }
  anchor();
  vertices.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  cue.position.lerpVectors(origin, tie, 0.5).addScaledVector(up, 0.062);
  cue.quaternion.setFromUnitVectors(up, tie.clone().sub(origin).normalize());
}
