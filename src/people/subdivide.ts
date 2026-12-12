import * as T from 'three';

// One midpoint refinement of the cubic PN boundary curves (Vlachos
// et al.). Keep the photographic UV seams and the jaw morph. The five
// shared results are built on demand, never for each resident.
const close = new WeakMap<T.BufferGeometry, T.BufferGeometry>();
export function refinePortrait(base: T.BufferGeometry) {
  const cached = close.get(base);
  if (cached) return cached;
  const result = new T.BufferGeometry();
  const { position, normal, uv, beard, nape } = base.attributes;
  const delta = base.morphAttributes.position![0];
  const points = Array.from(position.array),
    normals = Array.from(normal.array);
  const coords = Array.from(uv.array),
    facialHair = Array.from(beard.array),
    collar = Array.from(nape.array),
    jaw = Array.from(delta.array);
  const vec = (i: number) => new T.Vector3().fromBufferAttribute(position, i);
  // Vertices duplicated along atlas boundaries must use a common tangent plane.
  const welded = new Map<string, T.Vector3>();
  const axes = Array.from({ length: position.count }, (_, i) => {
    const key = vec(i)
      .toArray()
      .map((x) => Math.round(x * 1e6))
      .join(',');
    const axis = welded.get(key) ?? new T.Vector3();
    axis.add(new T.Vector3().fromBufferAttribute(normal, i));
    welded.set(key, axis);
    return axis;
  });
  for (const axis of welded.values()) axis.normalize();
  const edges = new Map<number, number>();
  const split = (i: number, j: number) => {
    const id = Math.min(i, j) * position.count + Math.max(i, j);
    const cached = edges.get(id);
    if (cached !== undefined) return cached;
    const a = vec(i),
      b = vec(j),
      edge = b.clone().sub(a);
    const l = axes[i],
      r = axes[j];
    const m = a.lerp(b, 0.5);
    const correction = r.clone().multiplyScalar(edge.dot(r)).addScaledVector(l, -edge.dot(l)).multiplyScalar(0.125);
    const v = points.length / 3;
    edges.set(id, v);
    points.push(...m.add(correction.clampLength(0, 0.0016)).toArray());
    normals.push(
      ...new T.Vector3()
        .fromBufferAttribute(normal, i)
        .add(new T.Vector3().fromBufferAttribute(normal, j))
        .normalize()
        .toArray(),
    );
    coords.push((uv.getX(i) + uv.getX(j)) * 0.5, (uv.getY(i) + uv.getY(j)) * 0.5);
    collar.push((nape.getX(i) + nape.getX(j)) * 0.5);
    facialHair.push((beard.getX(i) + beard.getX(j)) * 0.5);
    for (let k = 0; k < 3; k++) jaw.push((delta.getComponent(i, k) + delta.getComponent(j, k)) * 0.5);
    return v;
  };
  const ix = base.index!.array;
  const out: number[] = [];
  for (let k = 0; k < ix.length; k += 3) {
    const a = ix[k],
      b = ix[k + 1],
      c = ix[k + 2],
      l = split(a, b),
      m = split(b, c),
      r = split(c, a);
    out.push(a, l, r, l, b, m, m, c, r, l, m, r);
  }
  result.setIndex(out);
  result.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  result.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
  result.setAttribute('uv', new T.Float32BufferAttribute(coords, 2));
  result.setAttribute('nape', new T.Float32BufferAttribute(collar, 1));
  result.setAttribute('beard', new T.Float32BufferAttribute(facialHair, 1));
  result.morphTargetsRelative = base.morphTargetsRelative;
  result.morphAttributes.position = [new T.Float32BufferAttribute(jaw, 3)];
  close.set(base, result);
  return result;
}
