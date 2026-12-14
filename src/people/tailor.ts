import * as T from 'three';
import { fabric } from '../npc/fabric';
import { woven } from './pigment';
import { Drape } from './drape';
import type { Rig } from './rig';
import { cutGarment, type Garment, type Pattern } from './cut';

// The worker and the synchronous fallback share the same cutting pattern.
export function tailor(rig: Rig, o: Pattern, cut: Garment = cutGarment(rig, o)) {
  const { waistX, waistZ, pin, panels, boundary, attributes, index } = cut;
  const g = new T.BufferGeometry();
  for (const a of attributes) g.setAttribute(a.name, new T.BufferAttribute(a.array, a.itemSize));
  g.setIndex(new T.BufferAttribute(index, 1));
  g.setDrawRange(0, boundary);
  const fastening = pin && new T.Vector3().fromArray(pin);
  const R = (a: number) => 1 / Math.hypot(Math.sin(a) / waistX, Math.cos(a) / waistZ);
  const m = fabric(o.kind, 0xffffff, { attr: 'position', vertexColors: true, side: T.DoubleSide, detail: 0.48 });
  m.specularIntensity *= 0.25;
  m.forceSinglePass = true;
  const mesh = new T.SkinnedMesh(g, m);
  mesh.frustumCulled = false;
  rig.root.add(mesh);
  mesh.bind(rig.skeleton, new T.Matrix4());
  const count = index.length - boundary;
  let coarse = false;
  const updateDetail = (distance: number) => {
    const next = distance > (coarse ? 8 : 9);
    if (next === coarse) return;
    coarse = next;
    g.setDrawRange(coarse ? boundary : 0, coarse ? count : boundary);
  };
  const drape = new Drape(rig, g, panels);
  const { female } = rig;
  const { seed } = o;
  woven(mesh.material, { female, seed, over: o.over, trim: o.trim, finish: o.finish });
  return {
    mesh,
    updateDetail,
    drape,
    fastening,
    belt: { y: 1.022, cx: 0, cz: 0, r: (a: number) => R(a) + 0.012 },
  };
}
