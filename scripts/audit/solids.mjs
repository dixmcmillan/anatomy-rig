import { Box3, Matrix3, Matrix4, Plane, Quaternion, Triangle, Vector3 } from "../../viewer/node_modules/three/build/three.module.js";

// Only the viewer's closed convex extrusions and individual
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

// Transform the planes, not just the probe, so depth stays in metres
// even on a shaft stretched along its local X axis.
export function cylinderDepth(mesh) {
  const { type, parameters: p } = mesh.geometry;
  if (type !== "CylinderGeometry" || p.openEnded || p.thetaLength !== 2*Math.PI ||
      !(p.radiusTop > 0 && p.radiusTop === p.radiusBottom && p.height > 0) ||
      !mesh.matrixWorld.determinant()) return;
  const normal = new Matrix3().getNormalMatrix(mesh.matrixWorld);
  const planes = facesOf(mesh.geometry).faces.map(({ plane }) =>
    plane.clone().applyMatrix4(mesh.matrixWorld, normal));
  const bounds = new Box3().setFromObject(mesh);
  return group => {
    let depth = 0;
    if (!bounds.intersectsBox(group.box)) return depth;
    for (const point of group.points) {
      if (!bounds.containsPoint(point)) continue;
      let inside = Infinity;
      for (const plane of planes) {
        inside = Math.min(inside, -plane.distanceToPoint(point));
        if (inside <= depth) break;
      }
      depth = Math.max(depth, inside);
    }
    return depth;
  };
}

const local = new Vector3(), closest = new Vector3();
export function convex(mesh) {
  if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
  const box = mesh.geometry.boundingBox;
  const { faces, top } = facesOf(mesh.geometry);
  const inverse = new Matrix4().copy(mesh.matrixWorld).invert();
  return {
    bounds: box.clone().applyMatrix4(mesh.matrixWorld),
    // A head can cut across a skin triangle without enclosing a vertex.
    // Clip the triangle to the inside of each outward-facing plane.
    intersectsTriangle(points) {
      let polygon = points.map(p => p.clone().applyMatrix4(inverse));
      for (const { plane } of faces) {
        const next = [];
        for (let i = 0; i < polygon.length; i++) {
          const a = polygon[i], b = polygon[(i + 1) % polygon.length];
          const da = plane.distanceToPoint(a), db = plane.distanceToPoint(b);
          if (da <= 0) next.push(a);
          if ((da <= 0) !== (db <= 0)) next.push(a.clone().lerp(b, da / (da - db)));
        }
        if (!next.length) return false;
        polygon = next;
      }
      return true;
    },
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

// Signed distance from (x, y), both positive, to an ellipse. Walks to the
// nearest point through the local centre of curvature.
export function ellipseDistance(x, y, a, b) {
  let c = Math.SQRT1_2, s = Math.SQRT1_2;
  for (let i = 0; i < 6; i++) {
    const ex = (a*a-b*b)*c**3/a, ey = (b*b-a*a)*s**3/b;
    const r = Math.hypot(a*c-ex, b*s-ey), q = Math.hypot(x-ex, y-ey) || 1;
    c = Math.min(1, Math.max(0, ((x-ex)*r/q + ex)/a));
    s = Math.min(1, Math.max(0, ((y-ey)*r/q + ey)/b));
    const t = Math.hypot(c, s);
    c /= t; s /= t;
  }
  const d = Math.hypot(x-a*c, y-b*s);
  return (x/a)**2 + (y/b)**2 < 1 ? -d : d;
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
  // A squeezed ball, round about its narrow X axis.
  if (kind === "stability_ball" && type === "SphereGeometry" && parameters.thetaLength === Math.PI &&
      Math.abs(scale.y-scale.z) < 1e-6) {
    const center = mesh.getWorldPosition(new Vector3()), turn = mesh.getWorldQuaternion(new Quaternion()).invert();
    const a = scale.x * parameters.radius, b = scale.y * parameters.radius;
    return {
      bounds: new Box3().setFromCenterAndSize(center, new Vector3().setScalar(2*Math.max(a, b))),
      distance(points) {
        let min = Infinity;
        for (const p of points) {
          local.subVectors(p, center).applyQuaternion(turn);
          min = Math.min(min, ellipseDistance(Math.abs(local.x), Math.hypot(local.y, local.z), a, b));
        }
        return min;
      },
    };
  }
  if (scale.distanceToSquared(unit) > 1e-10) return;
  if (kind === "yoga_block" && type === "ExtrudeGeometry" ||
      kind === "pole" && type === "CylinderGeometry") return convex(mesh);
}
const unit = new Vector3(1,1,1);

// Cache references to the moving skin. Only faces entirely on the holding
// hand can touch the handle. Check mixed faces and both collars and heads.
export function dumbbellIntersection(mesh, skin) {
  const index = mesh.geometry.index.array;
  const faces = [], box = new Box3();
  for (let i = 0; i < index.length; i += 3) {
    const vs = [0, 1, 2].map(j => skin.vertices[index[i + j]]);
    const group = vs.every(v => v.group === vs[0].group) ? vs[0].group : null;
    faces.push({ points: vs.map(v => v.p), group });
  }
  return (shapes, hand) => {
    const bounds = new Box3();
    for (const shape of shapes) bounds.union(shape.bounds);
    for (const { points, group } of faces) {
      if (!box.setFromPoints(points).intersectsBox(bounds)) continue;
      for (let i = group === hand ? 1 : 0; i < shapes.length; i++) {
        if (box.intersectsBox(shapes[i].bounds) && shapes[i].intersectsTriangle(points)) return i;
      }
    }
    return null;
  };
}
