import { addOrder } from './trajan-order';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { fastTerrain, worldTerrain } from '../displace';
import { SITES, siteToWorld } from './sites';
import { carvedStone, slabAxis } from './trajan-stone';

interface ReliefField { rect: number[]; slot: string; cols: number; rows: number; depth: number[] }

function faceOrder(f: ReliefField) {
  return f.slot.startsWith('country') ? 0 : f.slot.startsWith('passage') ? 1 : 2;
}

// Sample every other vertex in the middle distance. The fine surface
// directions and recesses are common to all three meshes.
export function reliefGeometry(f: ReliefField, step: 1 | 2 | 0) {
  const passage = faceOrder(f) === 1;
  const face = faceOrder(f) === 0 ? -1 : 1;
  const side = passage ? (f.slot.includes('sacrifice') ? -1 : 1) : (f.slot.endsWith('right') ? 1 : -1) * face;
  const attic = f.slot.includes('attic');
  const width = passage ? 4.5 : attic ? 2.20 : 2.24;
  const height = passage ? 2.8 : f.slot.includes('lower') ? 2.58 : 2.65;
  const bottom = passage ? 2.1 : attic ? 12.21 : f.slot.includes('upper') ? 6.02 : 2.42;
  const cx = side * (attic ? 4.72 : 4.42);
  const cols = step ? f.cols / step : 1, rows = step ? f.rows / step : 1;
  const geometry = new THREE.PlaneGeometry(width, height, cols, rows);
  const { position: pos, uv } = geometry.attributes;
  const site = SITES.arcusTraiani, datum = worldTerrain(site.x, site.z);
  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    const k = step * (Math.floor(i / (cols+1)) * (f.cols+1) + i % (cols+1));
    const depth = .018 + .31 * f.depth[k] / 255;
    const x = pos.getX(i), y = pos.getY(i) + bottom + height / 2;
    if (passage) pos.setXYZ(i, side * (2.565 - depth), y, side * x);
    else pos.setXYZ(i, cx + face*x, y, face * ((attic ? 2.985 : 3.125) + depth));
    const [wx,wz] = siteToWorld(site,pos.getX(i),pos.getZ(i));
    pos.setY(i, y + fastTerrain(wx,wz) - datum);
    uv.setXY(i, (f.rect[0]+u*f.rect[2])/1024, 1-(f.rect[1]+(1-v)*f.rect[3])/1024);
  }
  geometry.computeVertexNormals();
  slabAxis(geometry, passage ? 0 : face, passage ? side : 0);
  return geometry;
}

export async function addTrajanReliefs(group: THREE.Group): Promise<THREE.Mesh> {
  const base = import.meta.env.BASE_URL + 'models/trajan/';
  const [fields, material] = await Promise.all([
    fetch(base + 'panels.json').then(r => {
      if (!r.ok) throw new Error('Trajan relief data failed to load');
      return r.json() as Promise<ReliefField[]>;
    }),
    carvedStone(base + 'reliefs'),
    addOrder(group, base),
  ]);
  // Country, passage, city. The passage and either approach are always
  // contiguous, so the renderer can omit the opposite face in one draw.
  fields.sort((a,b) => faceOrder(a)-faceOrder(b));
  const lod = new THREE.LOD();
  for (const step of [1, 2, 0] as const) {
    const counts = [0,0,0];
    const parts = fields.map(f => {
      const g = reliefGeometry(f, step);
      counts[faceOrder(f)] += g.index!.count;
      return g;
    });
    const geometry = mergeGeometries(parts);
    parts.forEach(g => g.dispose());
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = 'Arch of Trajan photographic reliefs';
    mesh.castShadow = step !== 0;
    mesh.receiveShadow = true;
    const eye = new THREE.Vector3();
    mesh.onBeforeRender = (_renderer,_scene,camera) => {
      const z = mesh.worldToLocal(eye.setFromMatrixPosition(camera.matrixWorld)).z;
      const start = z < -2.94 ? 0 : counts[0];
      const end = z > 2.94 ? geometry.index!.count : counts[0]+counts[1];
      geometry.setDrawRange(start, end-start);
    };
    lod.addLevel(mesh, step === 1 ? 0 : step === 2 ? 16 : 40);
  }
  lod.addLevel(new THREE.Object3D(), 100);
  group.add(lod);
  return lod.levels[0].object as THREE.Mesh;
}
