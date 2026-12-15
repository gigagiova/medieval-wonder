// Probe across every side of the burial and cistern floors, even in adjacent chunks.
import assert from 'node:assert/strict';
import { FrontSide, Ray, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MeshBVH } from 'three-mesh-bvh';
import { Builder, DETAIL } from '../src/builder';
import { setSite } from '../src/displace';
import { initLayout } from '../src/world';
import { ground, makeChunks } from '../src/benevento/fabric';
import { burialPaving, cisternPaving } from '../src/benevento/stair-paving';
import { buildCistern, cisternDatum } from '../src/benevento/cistern';
import { SITES, siteToWorld } from '../src/benevento/sites';
import { buildPaccaBurials, PACCA_SITE, paccaDatum } from '../src/benevento/pacca-burials';
import { buildTriggioBurials, triggioBurialDatum } from '../src/benevento/triggio-burials';

const { lay, holes } = initLayout(),
  chunks = makeChunks(lay, holes);
const ray = new Ray(new Vector3(), new Vector3(0, -1, 0));
for (const [site, build, datum, paving] of [
  [PACCA_SITE, buildPaccaBurials, paccaDatum(), burialPaving],
  [SITES.triggioBurials, buildTriggioBurials, triggioBurialDatum(), burialPaving],
  [SITES.hortusSophiae, buildCistern, cisternDatum(), cisternPaving],
] as const) {
  const b = new Builder();
  b.mode = 'render';
  setSite(site);
  build(b);
  setSite(null);
  const ring = paving.footprint();
  const [x0, z0] = siteToWorld(site, ...ring[0]);
  const cut = holes.find((h) => h.pts.some(([x, z]) => Math.hypot(x - x0, z - z0) < 0.001));
  assert(cut);
  for (const mid of [false, true]) {
    DETAIL.mid = mid;
    const town = new Builder();
    town.mode = 'render';
    for (const it of chunks.values()) if (it.holes.includes(cut)) ground(town, it);
    const mesh = new MeshBVH(
      mergeGeometries([...b.parts.get('slab')!, ...(b.parts.get('ground') ?? []), ...town.parts.get('ground')!], false),
    );
    let samples = 0,
      miss = 0,
      multiple = 0;
    for (let e = 0; e < ring.length; e++) {
      const [x, z] = ring[e],
        [u, v] = ring[(e + 1) % ring.length],
        len = Math.hypot(u - x, v - z);
      for (let k = 0; k < 500; k++) {
        const t = (k + 0.387) / 500;
        for (const d of [-0.25, -0.05, -0.001, 0.001, 0.05, 0.25]) {
          const [wx, wz] = siteToWorld(site, x + t * (u - x) - (d * (v - z)) / len, z + t * (v - z) + (d * (u - x)) / len);
          ray.origin.set(wx, datum + 1, wz);
          const hits = mesh.raycast(ray, FrontSide, 0, 2);
          samples++;
          if (!hits.length) miss++;
          if (hits.length > 1) multiple++;
        }
      }
    }
    console.log(site.id, { mid, samples, miss, multiple });
    if (miss || multiple) process.exitCode = 1;
  }
  DETAIL.mid = false;
}
