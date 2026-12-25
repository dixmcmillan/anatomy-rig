import * as THREE from "three";

// Fixed floor station in glTF space. Only the arm rotates about the pin.
// Distances along its local +Y are measured from the pivot, in metres.
export function createLandmine() {
  const station = new THREE.Group();
  station.position.set(-0.377147, 0.1, 1.975065);
  const arm = new THREE.Group();
  station.add(arm);

  const frame = new THREE.MeshStandardMaterial({ color: 0x344454, roughness: 0.62, metalness: 0.35 });
  const steel = new THREE.MeshStandardMaterial({ color: 0xb1bcc9, roughness: 0.38, metalness: 0.64 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x202936, roughness: 0.85 });
  const grip = new THREE.MeshStandardMaterial({ color: 0xe9a337, roughness: 0.58 });

  function part(parent: THREE.Group, name: string, shape: THREE.BufferGeometry, material: THREE.Material, y: number) {
    const mesh = new THREE.Mesh(shape, material);
    mesh.name = name;
    mesh.position.y = y;
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  part(station, "base", new THREE.BoxGeometry(0.32, 0.03, 0.28), frame, -0.085);
  for (const sign of [-1, 1]) {
    part(station, "bracket", new THREE.BoxGeometry(0.018, 0.107, 0.09), frame, -0.0165).position.x = sign * 0.058;
  }
  part(station, "pin", new THREE.CylinderGeometry(0.018, 0.018, 0.15, 24), steel, 0).rotation.z = Math.PI / 2;
  part(arm, "pivot", new THREE.SphereGeometry(0.046, 24, 16), rubber, 0);

  function cylinder(name: string, radius: number, from: number, to: number, material: THREE.Material) {
    part(arm, name, new THREE.CylinderGeometry(radius, radius, to - from, 48), material, (from + to) / 2);
  }
  cylinder("socket", 0.032, 0, 0.21, frame);
  cylinder("shaft", 0.014, 0.21, 1.92, steel);
  cylinder("sleeve", 0.025, 1.56, 1.74, steel);
  cylinder("plate", 0.195, 1.633, 1.667, rubber);
  cylinder("collar", 0.044, 1.609, 1.633, frame);
  cylinder("collar", 0.044, 1.667, 1.691, grip);
  cylinder("grip", 0.014, 1.92, 2.08, grip);
  return { station, arm };
}
