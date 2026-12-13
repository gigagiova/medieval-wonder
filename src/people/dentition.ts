import * as T from 'three';

// Near portraits all use the same MPFB topology (tools/anso/portrait.py).
// Fit the incisors relative to the two inner lip margins in each sculpt.
// The arch sits inside the oral cavity. Only the lip-facing surface and
// the rounded biting edges are exposed. No surfaces between neighbours.
export function fitTeeth(g: T.BufferGeometry) {
  const lip = 520,
    mandible = 540;
  const p = g.getAttribute('position');
  const jaw = g.morphAttributes.position![0];
  const brush = g.getAttribute('_brush');
  if (brush.getX(lip) !== 1 || brush.getX(mandible) !== 1 || jaw.getY(mandible) > -0.02)
    throw new Error('Portrait mouth landmarks have changed');
  const pos: number[] = [],
    uv: number[] = [],
    ink: number[] = [],
    move: number[] = [],
    index: number[] = [];
  const origin = p.getY(lip),
    depth = p.getZ(lip);
  // Measured from the centre. Each crown shares a shallow groove with
  // its neighbour. The lower arch bites just inside the upper one.
  for (const lower of [false, true]) {
    const arc = lower ? [0, 5.7, 11.7, 18.6] : [0, 8, 14.3, 20.9];
    const edges = [
      ...arc
        .slice(1)
        .reverse()
        .map((x) => -x),
      ...arc,
    ];
    const base = p.count + pos.length / 3;
    for (let col = 0; col <= 24; col++) {
      const tooth = Math.min(5, Math.floor(col / 4)),
        t = col / 4 - tooth;
      const x = T.MathUtils.lerp(edges[tooth], edges[tooth + 1], t);
      const seam = (2 * t - 1) ** 4;
      const rise = 0.004 * x * x + (tooth === 1 || tooth === 4 ? 0.36 : 0);
      const edge = lower ? -1.85 - 0.47 * seam : -2.64 + 0.49 * seam + rise;
      for (let row = 0; row < 3; row++) {
        const y = edge + (lower ? -1 : 1) * [0, 0.6, 6.8][row];
        const z = (lower ? -4.2 : -1.8) - 0.022 * x * x - 0.48 * seam - [0.52, 0, 0.72][row];
        pos.push(x * 0.001, origin + y * 0.001, depth + z * 0.001);
        ink.push(0.54, 0, lower ? -2 : -1);
        uv.push(seam, [0.78, 1, 0.29][row]);
        move.push(0, lower ? jaw.getY(mandible) : 0, lower ? jaw.getZ(mandible) : 0);
        if (row && col) {
          const v = base + 3 * col + row;
          if (lower) index.push(v - 4, v, v - 1, v - 4, v - 3, v);
          else index.push(v - 4, v - 1, v, v - 4, v, v - 3);
        }
      }
    }
  }
  // Extend the shared buffers once, before binding the skeleton. Keep
  // all six expression channels and reuse the existing face draw.
  function extend(a: T.BufferAttribute, extra?: number[]) {
    const values = new Float32Array(a.array.length + (pos.length / 3) * a.itemSize);
    values.set(a.array);
    if (extra) values.set(extra, a.array.length);
    const result = new T.BufferAttribute(values, a.itemSize);
    result.name = a.name;
    return result;
  }
  const data: Record<string, number[]> = { position: pos, uv, _brush: ink };
  for (const [name, a] of Object.entries(g.attributes))
    g.setAttribute(name, extend(a as T.BufferAttribute, data[name]));
  for (const [name, targets] of Object.entries(g.morphAttributes))
    targets!.forEach((a, i) => {
      targets![i] = extend(a as T.BufferAttribute, name === 'position' && !i ? move : undefined);
    });
  const faces = new Uint16Array(g.index!.count + index.length);
  faces.set(g.index!.array);
  faces.set(index, g.index!.count);
  g.setIndex(new T.BufferAttribute(faces, 1));
}
