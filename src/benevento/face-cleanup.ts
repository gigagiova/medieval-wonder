import * as THREE from 'three';
import type { Builder } from '../builder';

// A triangle can collapse when transformed into float32 world coordinates,
// especially near the poles of a curved mesh. All Builder render geometries
// are unindexed. Compact their attributes together, before merging them.
// Keep even very small triangles if they have real area.
export function removeCollapsedFaces(b: Builder) {
  let removed = 0;
  for (const geos of b.parts.values()) {
    let kept = 0;
    for (const g of geos) {
      const p = g.attributes.position.array;
      // Offsets are in vertices. Move whole runs between rejected faces.
      let start = 0, write = 0;
      for (let i = 0; i < p.length; i += 9) {
        const ax = p[i+3] - p[i], ay = p[i+4] - p[i+1], az = p[i+5] - p[i+2];
        const bx = p[i+6] - p[i], by = p[i+7] - p[i+1], bz = p[i+8] - p[i+2];
        const x = ay*bz - az*by, y = az*bx - ax*bz, z = ax*by - ay*bx;
        const area4 = x*x + y*y + z*z;
        if (area4 > 0 && Number.isFinite(area4)) continue;
        if (write < start) shift(g, start, write, i/3);
        write += i/3 - start;
        start = i/3 + 3;
        removed++;
      }
      if (start) {
        const n = write + p.length/3 - start;
        if (!n) continue;
        shift(g, start, write, p.length/3);
        for (const [name, a] of Object.entries(g.attributes)) {
          const span = a.array.subarray(0, n * a.itemSize);
          g.setAttribute(name, new THREE.BufferAttribute(span, a.itemSize, a.normalized));
        }
        g.boundingBox = g.boundingSphere = null;
      }
      geos[kept++] = g;
    }
    geos.length = kept;
  }
  return removed;
}

function shift(g: THREE.BufferGeometry, start: number, write: number, end: number) {
  if (start === end) return;
  for (const a of Object.values(g.attributes)) {
    a.array.copyWithin(write * a.itemSize, start * a.itemSize, end * a.itemSize);
  }
}
