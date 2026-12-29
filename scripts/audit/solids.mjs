import { Box3, Matrix4, Plane, Triangle, Vector3 } from "../../viewer/node_modules/three/build/three.module.js";

// Only the viewer's closed, convex block extrusions and individual pole
// cylinders. Keep the actual bevels, tapered sides and flat ends.
const cache = new WeakMap();
function facesOf(geometry) {
  if (cache.has(geometry)) return cache.get(geometry);
  const { attributes: { position }, index } = geometry;
  const vertex = i => new Vector3().fromBufferAttribute(position, index ? index.getX(i) : i);
  const faces = [];
  for (let i = 0; i < (index ?? position).count; i += 3) {
    const tri = new Triangle(vertex(i), vertex(i+1), vertex(i+2));
    if (!tri.getArea()) continue;
    faces.push({ tri, plane: tri.getPlane(new Plane()) });
  }
  const top = faces.filter(f => f.plane.normal.y > 0.999999);
  const result = { faces, top };
  cache.set(geometry, result);
  return result;
}

const local = new Vector3(), closest = new Vector3();
function convex(mesh) {
  const box = mesh.geometry.boundingBox;
  const { faces, top } = facesOf(mesh.geometry);
  const inverse = new Matrix4().copy(mesh.matrixWorld).invert();
  return {
    bounds: box.clone().applyMatrix4(mesh.matrixWorld),
    distance(points, topOnly = false, min = Infinity) {
      for (const p of points) {
        local.copy(p).applyMatrix4(inverse);
        if (!box.containsPoint(local) && box.distanceToPoint(local) >= min) continue;
        // Inside a convex solid, the nearest face plane gives the depth.
        // Outside, use the finite triangles, including edges and corners.
        let signed = -Infinity, d2 = Infinity;
        for (const { tri, plane } of topOnly ? top : faces) {
          const d = plane.distanceToPoint(local);
          signed = Math.max(signed, d);
          if (topOnly || d > 0) {
            tri.closestPointToPoint(local, closest);
            d2 = Math.min(d2, local.distanceToSquared(closest));
          }
        }
        min = Math.min(min, topOnly || signed > 0 ? Math.sqrt(d2) : signed);
      }
      return min;
    },
  };
}

export function solid(mesh, kind) {
  const scale = mesh.getWorldScale(new Vector3());
  const { type, parameters } = mesh.geometry;
  if (kind === "stability_ball" && type === "SphereGeometry" && parameters.thetaLength === Math.PI &&
      Math.max(Math.abs(scale.x-scale.y), Math.abs(scale.x-scale.z)) < 1e-6) {
    const center = mesh.getWorldPosition(new Vector3()), radius = scale.x * parameters.radius;
    return {
      bounds: new Box3().setFromCenterAndSize(center, new Vector3().setScalar(2*radius)),
      distance(points) {
        let d2 = Infinity;
        for (const p of points) d2 = Math.min(d2, center.distanceToSquared(p));
        return Math.sqrt(d2) - radius;
      },
    };
  }
  if (scale.distanceToSquared(unit) > 1e-10) return;
  if (kind === "yoga_block" && type === "ExtrudeGeometry" ||
      kind === "pole" && type === "CylinderGeometry") return convex(mesh);
}
const unit = new Vector3(1,1,1);
