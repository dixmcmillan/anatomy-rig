import * as THREE from "three";

// Bound CPU skinning work on load. getVertexPosition includes bone and morph
// deformation, unlike geometry bounds, which describe the standing rest pose.
export function collectPosePoints(
  root: THREE.Object3D,
  points: number[],
  detail?: { bones: RegExp; points: number[] }
): void {
  root.updateMatrixWorld(true);
  const point = new THREE.Vector3();
  root.traverseVisible((object) => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh) return;
    const count = mesh.geometry.attributes.position.count;
    const stride = Math.max(1, Math.ceil(count / 1024));
    const skin = mesh as THREE.SkinnedMesh;
    for (let i = 0; i < count; i += stride) {
      mesh.getVertexPosition(i, point).applyMatrix4(mesh.matrixWorld);
      points.push(point.x, point.y, point.z);
      if (detail && skin.isSkinnedMesh) {
        const bone = skin.skeleton.bones[skin.geometry.attributes.skinIndex.getX(i)];
        if (detail.bones.test(bone.name)) detail.points.push(point.x, point.y, point.z);
      }
    }
  });
}

/** Fit a perspective frustum to all sampled poses without changing the preset's direction. */
export function fitPreset(
  preset: { pos: [number, number, number]; target: [number, number, number] },
  camera: THREE.PerspectiveCamera,
  points: Float32Array,
  minDistance: number
): { position: THREE.Vector3; target: THREE.Vector3 } {
  const position = new THREE.Vector3(...preset.pos);
  const target = new THREE.Vector3(...preset.target);
  if (!points.length) return { position, target };

  const back = position.clone().sub(target).normalize();
  const right = new THREE.Vector3().crossVectors(camera.up, back).normalize();
  const up = new THREE.Vector3().crossVectors(back, right);
  // Leave 8% on each edge for breathing room and between-sample motion.
  const slopeY = Math.tan(THREE.MathUtils.degToRad(camera.getEffectiveFOV()) / 2) * 0.84;
  const slopeX = slopeY * camera.aspect;
  const point = new THREE.Vector3();
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  for (let i = 0; i < points.length; i += 3) {
    point.fromArray(points, i);
    const x = point.dot(right), y = point.dot(up), z = point.dot(back);
    // Each point requires |x - eyeX| <= (eyeZ - z) * slopeX, likewise for Y.
    // Intersect those constraints so a foot close to the lens also fits.
    minX = Math.min(minX, x - z * slopeX);
    maxX = Math.max(maxX, x + z * slopeX);
    minY = Math.min(minY, y - z * slopeY);
    maxY = Math.max(maxY, y + z * slopeY);
    minZ = Math.min(minZ, z);
    maxZ = Math.max(maxZ, z);
  }
  const centerZ = (minZ + maxZ) / 2;
  const eyeZ = Math.max(
    (maxX - minX) / (2 * slopeX),
    (maxY - minY) / (2 * slopeY),
    maxZ + camera.near,
    centerZ + minDistance
  );

  // The tighter axis is centered already. Balance the remaining screen space
  // on the other axis, using the nearest depth so no point can overshoot.
  let centerX = (maxX + minX) / 2;
  let centerY = (maxY + minY) / 2;
  for (let pass = 0; pass < 2; pass++) {
    let left = Infinity, bottom = Infinity, rightEdge = -Infinity, top = -Infinity;
    for (let i = 0; i < points.length; i += 3) {
      point.fromArray(points, i);
      const depth = eyeZ - point.dot(back);
      const x = (point.dot(right) - centerX) / depth;
      const y = (point.dot(up) - centerY) / depth;
      left = Math.min(left, x);
      rightEdge = Math.max(rightEdge, x);
      bottom = Math.min(bottom, y);
      top = Math.max(top, y);
    }
    centerX += (left + rightEdge) * (eyeZ - maxZ) / 2;
    centerY += (bottom + top) * (eyeZ - maxZ) / 2;
  }
  target.copy(right).multiplyScalar(centerX)
    .addScaledVector(up, centerY)
    .addScaledVector(back, centerZ);
  position.copy(target).addScaledVector(back, eyeZ - centerZ);
  return { position, target };
}
