// The atlas stores material weights in metre cells. Measure street coverage
// before lighting and per-fragment erosion, excluding houses and fields.
import assert from 'node:assert/strict';
import { insideWalls } from '../src/benevento/geo';
import { STREET } from '../src/benevento/layout';
import { initLayout, townTexture, TOWN_TEX } from '../src/world';

const { lay } = initLayout();
const { r } = lay,
  t = TOWN_TEX;
const data = townTexture(lay).image.data;
const report = {
  lanes: { total: 0, paved: 0 },
  main: { total: 0, paved: 0 },
  open: { total: 0, paved: 0 },
};
for (let j = 0; j < t.h; j++)
  for (let i = 0; i < t.w; i++) {
    const x = t.x0 + i + 0.5,
      z = t.z0 + j + 0.5;
    const k = r.idx(x, z);
    if (k < 0 || r.grid[k] !== STREET || !insideWalls(x, z)) continue;
    const o = 4 * (j * t.w + i);
    const group = !r.trod[k] ? report.open : r.main[k] ? report.main : report.lanes;
    group.total++;
    if (data[o + 1] >= 128) group.paved++;
  }
console.log('In-wall street mask, square metres', report);
assert(report.lanes.total > 0 && report.main.total > 0);
assert(report.lanes.paved * 2 < report.lanes.total, 'Minor lanes should be mostly earthen');
assert(report.main.paved * 2 > report.main.total, 'Preserve the main road beds');
