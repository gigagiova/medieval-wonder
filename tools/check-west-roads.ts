// Regression checks for the western lanes on the ground and on parchment.
// Test the road graph first, then include the grassy gaps between rows.
import { cellaruloBeds } from '../src/benevento/cellarulo-streets';
import assert from 'node:assert/strict';
import { RIVERS, distPolyline, type P2 } from '../src/benevento/geo';
import { ROADS } from '../src/benevento/sites';
import { westFrontages, westPaths } from '../src/benevento/west-plan';

const roads = ROADS.filter((r) => r.pts.some(([x]) => x < 0)).map((r) => r.pts);
function check(paths: P2[][]) {
  const adj = new Map<P2, P2[]>(),
    byPoint = new Map<string, P2>();
  function node(p: P2) {
    let v = byPoint.get(p.join());
    if (!v) {
      v = p;
      byPoint.set(p.join(), p);
      adj.set(p, []);
    }
    return v;
  }
  const edges: [P2, P2][] = [];
  const bearing = ([x, z]: P2, [u, v]: P2) => Math.atan2(v - z, u - x);
  const cross = ([x, z]: P2, [u, v]: P2, [i, j]: P2) => (u - x) * (j - z) - (v - z) * (i - x);
  for (const line of [...paths, ...roads]) {
    for (let i = 1; i < line.length; i++) {
      const a = node(line[i - 1]),
        b = node(line[i]);
      assert(a !== b && !adj.get(a)!.includes(b), 'duplicate road ' + [a, b]);
      for (const [p, q] of edges) {
        if (a === p || a === q || b === p || b === q) continue;
        const overlap = (k: number) =>
          Math.max(Math.min(a[k], b[k]), Math.min(p[k], q[k])) <= Math.min(Math.max(a[k], b[k]), Math.max(p[k], q[k]));
        if (!overlap(0) || !overlap(1)) continue;
        assert(
          cross(a, b, p) * cross(a, b, q) > 0 || cross(p, q, a) * cross(p, q, b) > 0,
          'crossing without a shared junction ' + [a, b, p, q],
        );
      }
      adj.get(a)!.push(b);
      adj.get(b)!.push(a);
      edges.push([a, b]);
    }
  }
  for (const [v, list] of adj) {
    assert(list.length <= 4, 'crowded junction ' + v);
    list.sort((a, b) => bearing(v, a) - bearing(v, b));
    for (let i = 1; i <= list.length && list.length > 1; i++) {
      const angle = bearing(v, list[i % list.length]) - bearing(v, list[i - 1]);
      assert(Math.cos(angle) < Math.cos(Math.PI / 6), 'fork doubles back at ' + v);
    }
    if (list.length === 1) for (const e of edges) if (!e.includes(v)) assert(distPolyline(...v, e) > 4, 'unjoined tip ' + v);
  }
  // Follow the next clockwise exit at each vertex. Each directed edge
  // bounds exactly one face. The exterior face has negative signed area.
  const seen = new Set<string>();
  const areas: number[] = [];
  for (const [start, neighbors] of adj)
    for (const exit of neighbors) {
      let a = start,
        b = exit,
        twice = 0;
      while (!seen.has(a + '>' + b)) {
        seen.add(a + '>' + b);
        twice += a[0] * b[1] - a[1] * b[0];
        const links = adj.get(b)!;
        const next = links[(links.indexOf(a) + links.length - 1) % links.length];
        a = b;
        b = next;
      }
      if (twice > 0) areas.push(twice / 2);
    }
  const min = Math.min(...areas);
  console.log({ paths: paths.length, edges: edges.length, blocks: areas.length, smallest: min });
  assert(areas.length > 0 && min > 750, 'sliver block or small loop');
}
check(westPaths);
check(westFrontages);

// A modern crossing south of the Chain Tower must not return as a track.
const sabato = RIVERS.find(r => r.name === 'Sabbatus')!;
for (const path of [...roads, ...westPaths]) for (let i = 1; i < path.length; i++) {
  const [x,z] = path[i-1], dx = path[i][0]-x, dz = path[i][1]-z;
  const n = Math.ceil(Math.hypot(dx,dz));
  for (let j=0;j<=n;j++) {
    const u=x+dx*j/n, v=z+dz*j/n;
    if(u>-545 && u<-390 && v>15 && v<265)
      assert(distPolyline(u,v,sabato.pts)>sabato.w/2, 'road enters the Sabato south of Torre della Catena');
  }
}

// Trace the reconstructed beds back to the approach. A disconnected
// group of blocks can otherwise pass the face area test above.
const connected = new Set(westPaths.flat().map(p => p.join()));
for (let count = 0; count < cellaruloBeds.length; count++) {
  const old = connected.size;
  for (const line of cellaruloBeds)
    if (line.some(p => connected.has(p.join()))) for (const p of line) connected.add(p.join());
  if (old === connected.size) break;
}
for (const line of cellaruloBeds) {
  assert(connected.has(line[0].join()), 'Isolated street ' + line[0]);
  for (let i = 1; i < line.length; i++) {
    const [x,z] = line[i-1], dx = line[i][0]-x, dz = line[i][1]-z;
    const n = Math.ceil(Math.hypot(dx,dz));
    for (let j = 0; j <= n; j++) for (const r of RIVERS)
      assert(distPolyline(x+dx*j/n,z+dz*j/n,r.pts) > r.w/2 + 6, 'Street reaches river margin ' + line[i]);
  }
}
