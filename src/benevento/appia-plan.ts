import { Vector2 } from 'three';
import blocks from './blocks.json';
import { DECUMANUS, distPolyline, inPoly, type P2 } from './geo';
import { STREET, HOUSE, PLOT, RESERVED, OUTSIDE, type Layout, type Street } from './layout';

// The retained blocks, the new street faces and the cut garden plots are
// derived from the same narrow rights of way in tools/benevento/appian-blocks.py.
export function fitAppia(lay: Layout) {
  const { r } = lay;
  const changed = new Uint8Array(r.grid.length);
  const vector = ([x, z]: number[]) => new Vector2(x, z);
  const edits = new Map(blocks.lanes as [number, P2[][]][]);
  const building = new Map(blocks.lots as [number, [P2[], boolean][]][]);
  const yard = new Map(blocks.yards as [number, P2[][]][]);
  const clear = (k: number) => {
    if (r.grid[k] === OUTSIDE || r.grid[k] === RESERVED) return;
    r.grid[k] = STREET;
    r.parcel[k] = 0;
    r.trod[k] = 0;
    changed[k] = 1;
  };
  const road = (line: P2[], reference = 0): Street => ({
    main: !reference,
    reference,
    kind: 'lane',
    w: reference ? 2.6 : 5.2,
    pts: line.map(vector),
  });
  lay.streets = lay.streets
    .flatMap((s, i) => {
      if (s.main) return [road(DECUMANUS)];
      const parts = edits.get(i);
      return parts ? parts.map((line) => ({ ...s, pts: line.map(vector) })) : [s];
    })
    .concat((blocks.branches as [number, P2[]][]).map(([id, pts]) => road(pts, id)));
  r.main.fill(0);
  let lotId = 10000;
  lay.lots = lay.lots.flatMap((l) => {
    const parts = building.get(l.id);
    if (!parts || l.explore) return [l];
    r.fill(
      l.c.map((p) => [p.x, p.y]),
      clear,
    );
    return parts.map(([ring, hasFront], i) => {
      const c = ring.map(vector);
      const edge = c[1].clone().sub(c[0]).normalize();
      const front = hasFront ? { a: c[0], b: c[1], out: new Vector2(-edge.y, edge.x) } : undefined;
      return { ...l, id: i ? lotId++ : l.id, c, front, street: 2.3 };
    });
  });
  let plotId = 710000000;
  lay.plots = lay.plots.flatMap((p, i) => {
    const parts = yard.get(i);
    if (!parts || p.farm) return [p];
    if (!p.open)
      r.fill(p.pts, (k) => {
        if (r.grid[k] === PLOT) clear(k);
      });
    if (!p.free) return [];
    return parts.map((pts) => {
      // Reuse the old clearance samples, including the exclusions around
      // doorsteps and stairs, but limit radii at the new frontage.
      const free: number[] = [],
        f = p.free!;
      for (let j = 0; j < f.length; j += 3) {
        const x = f[j],
          z = f[j + 1];
        if (inPoly(x, z, pts)) free.push(x, z, Math.min(f[j + 2], distPolyline(x, z, pts, true)));
      }
      const well = p.well && inPoly(...p.well, pts) ? p.well : undefined;
      return {
        ...p,
        pts,
        free,
        well,
        seed: plotId++,
        cx: pts.reduce((u, q) => u + q[0], 0) / pts.length,
        cz: pts.reduce((u, q) => u + q[1], 0) / pts.length,
      };
    });
  });
  for (const p of lay.plots)
    if (p.seed >= 710000000 && p.seed < plotId && !p.open)
      r.fill(p.pts, (k) => {
        if (changed[k]) r.grid[k] = PLOT;
      });
  for (const l of lay.lots)
    if (building.has(l.id) || l.id >= 10000)
      r.fill(
        l.c.map((p) => [p.x, p.y]),
        (k) => {
          r.grid[k] = HOUSE;
          r.parcel[k] = l.parcel;
          changed[k] = 0;
        },
      );
  // Stamp at cell centres. All three consumers (shader, NPC navigation
  // and parchment) use this same path, including the short gate joins.
  for (const s of lay.streets)
    if (s.reference !== undefined)
      for (let i = 1; i < s.pts.length; i++) {
        const a = s.pts[i - 1],
          b = s.pts[i],
          u = b.x - a.x,
          v = b.y - a.y;
        const radius = s.w / 2;
        const stroke = (k: number) => {
          if (r.grid[k] === OUTSIDE || r.grid[k] === RESERVED) return;
          const x = r.x0 + ((k % r.nx) + 0.5) * r.res - a.x,
            z = r.z0 + (Math.floor(k / r.nx) + 0.5) * r.res - a.y;
          const t = Math.max(0, Math.min(1, (u * x + v * z) / (u * u + v * v)));
          const d = Math.hypot(x - u * t, z - v * t);
          if (d > radius + 0.4) return;
          changed[k] = 2;
          r.grid[k] = STREET;
          r.parcel[k] = 0;
          r.trod[k] = 255;
          if (s.main) r.main[k] = Math.max(r.main[k], Math.min(255, Math.max(0, Math.round(255 * (radius + 0.4 - d)))));
        };
        const L = Math.hypot(u, v),
          nx = -v / L,
          nz = u / L,
          h = radius + 0.5;
        const corner = (t: number, w: number): P2 => [a.x + (t * u) / L + nx * w, a.y + (t * v) / L + nz * w];
        r.fill([corner(-h, -h), corner(L + h, -h), corner(L + h, h), corner(-h, h)], stroke);
      }
  function overlaps(x: number, z: number, radius: number, any = false) {
    for (let u = -radius; u <= radius; u += r.res)
      for (let v = -radius; v <= radius; v += r.res) {
        if (changed[r.idx(x + u, z + v)] >= (any ? 1 : 2)) return true;
      }
    return false;
  }
  lay.plots = lay.plots.filter((p) => p.kind !== 'verge' || !overlaps(p.cx, p.cz, p.free![2] + 0.8));
  lay.bridges = lay.bridges.filter((p) => !overlaps(p.x, p.z, p.w + 3, true));
  lay.wells = lay.wells.filter((p) => !overlaps(p.x, p.z, 1.4));
}
