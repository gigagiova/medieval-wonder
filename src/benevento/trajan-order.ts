import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { shared } from '../materials';
import { noiseGLSL, atmosGLSL } from '../shaders';
import { fastTerrain, worldTerrain } from '../displace';
import { SITES, siteToWorld } from './sites';

// A single carved surface runs around the keystone and out to the
// pilasters. Vertical sections follow the registers on the real monument.
function order(face: number, data: number[], coarse: boolean) {
  const cols = coarse ? 56 : 112,
    rows = coarse ? 13 : 26;
  const geo = new T.PlaneGeometry(1, 1, cols, rows);
  const { position: p, uv } = geo.attributes;
  const site = SITES.arcusTraiani,
    ground = worldTerrain(site.x, site.z);
  const smooth = T.MathUtils.smoothstep;
  for (let i = 0; i < p.count; i++) {
    const u = uv.getX(i),
      v = 1 - uv.getY(i);
    const x = face * (u - 0.5) * 12.58;
    const d = Math.abs(x);
    const center = d < 2.68;
    const end = center ? 5.6 + Math.sqrt(2.93 ** 2 - d * d) : 8.87;
    const t = !center && v > 0.475 ? 0.475 + (v - 0.475) * 0.485 : v;
    const y = v < 0.475 ? 11.255 - (1.34 * v) / 0.475 : T.MathUtils.lerp(9.915, end, (v - 0.475) / 0.525);
    const height = data[Math.round(t * 26) * 113 + Math.round(u * 112)] / 255;
    const pilaster = Math.max(0, 1 - smooth(Math.min(Math.abs(d - 2.94), Math.abs(d - 5.92)), 0.22, 0.41));
    const key = (1 - smooth(d, 0.22, 0.51)) * smooth(v, 0.4, 0.59);
    const ledge = 1 - smooth(v, 0.05, 0.16) + 0.84 * Math.exp(-((v - 0.41) ** 2) / 0.002);
    const depth =
      0.06 +
      0.066 * Math.sin(v * 6.28) +
      0.144 * ledge +
      0.17 * key +
      0.115 * pilaster +
      0.175 * height +
      0.038 * Math.sin(2 * x + v);
    const z = face * (3.04 + depth - (center ? 0.13 : 0.065) * smooth(v, 0.88, 1));
    const [wx, wz] = siteToWorld(site, x, z);
    p.setXYZ(i, x, y + fastTerrain(wx, wz) - ground, z);
    uv.setXY(i, 0.002 + 0.996 * u, (face === 1 ? 0.998 : 0.498) - 0.496 * t);
  }
  geo.computeVertexNormals();
  return geo;
}

export async function addOrder(group: T.Group, base: string) {
  const [map, fields] = await Promise.all([
    new T.TextureLoader().loadAsync(base + 'order.webp'),
    fetch(base + 'order.json').then((r) => {
      if (!r.ok) throw Error('Trajan order unavailable');
      return r.json() as Promise<number[][]>;
    }),
  ]);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const m = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.038, roughness: 0.96, color: 0xe6d3bb });
  m.envMapIntensity = 0.04;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, shared);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vStone;')
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nvStone=(modelMatrix*vec4(transformed,1.)).xyz;',
      );
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vStone;\n${noiseGLSL}\n${atmosGLSL}`)
      .replace('#include <fog_fragment>', 'gl_FragColor.rgb=applyAtmos(gl_FragColor.rgb,vStone);');
  };
  m.customProgramCacheKey = () => 'traian-order';
  const lod = new T.LOD();
  for (const mid of [false, true]) {
    const front = order(1, fields[0], mid),
      rear = order(-1, fields[1], mid);
    const geo = mergeGeometries([front, rear]);
    const count = front.index!.count;
    front.dispose();
    rear.dispose();
    const mesh = new T.Mesh(geo, m),
      eye = new T.Vector3();
    mesh.name = 'Trajan sculpted order';
    mesh.onBeforeRender = (_renderer, _scene, camera) => {
      const z = mesh.worldToLocal(eye.setFromMatrixPosition(camera.matrixWorld)).z;
      geo.setDrawRange(z < 0 ? count : 0, Math.abs(z) < 3 ? 0 : count);
    };
    lod.addLevel(mesh, mid ? 25 : 0);
  }
  lod.addLevel(new T.Object3D(), 90);
  group.add(lod);
}
