import * as THREE from 'three';
import { makeSurfaceMaterial, MAT } from '../materials';
import { fillTexture } from '../ktx2';

// Horizontal axis of the original slab. The relief map is in this fixed
// frame, independent of tessellation and the steep sides of the figures.
export function slabAxis(g: THREE.BufferGeometry, x: number, z: number) {
  const axis = new THREE.Int8BufferAttribute(g.attributes.position.count * 2, 2);
  for (let i = 0; i < axis.count; i++) axis.setXY(i, x, z);
  g.setAttribute('slabAxis', axis);
}

export async function carvedStone(url: string) {
  const m = makeSurfaceMaterial(MAT.carvedMarble);
  m.map = new THREE.Texture();
  await fillTexture(m.map, url, false);
  m.map.anisotropy = 4;
  // Keep the marble's grain, weathering, sky visibility, lamp light and
  // paper wash. The atlas supplies shape and crevice depth, never colour.
  const marble = m.onBeforeCompile;
  m.onBeforeCompile = (sh, renderer) => {
    marble.call(m, sh, renderer);
    sh.vertexShader = 'attribute vec2 slabAxis; varying vec3 vRight;\n' + sh.vertexShader.replace(
      '#include <project_vertex>',
      '#include <project_vertex>\nvRight = mat3(modelMatrix) * vec3(slabAxis.x,0.,slabAxis.y);',
    );
    sh.fragmentShader = 'varying vec3 vRight;\n' + sh.fragmentShader.replace(
      'Surf S = surface(vWPos, nW);',
      `Surf S = surface(vWPos, nW);
       vec3 cut = texture2D(map, vMapUv).rgb;
       vec2 xy = (cut.rg * 2.0 - 1.0) * .94;
       vec3 up = vec3(0.,1.,0.);
       vec3 carved = vRight*xy.x + up*xy.y + cross(vRight,up)*sqrt(max(.015,1.-dot(xy,xy)));
       S.nrm = normalize(mix(nW, carved, .73) + .50*(S.nrm-nW));
       S.ao *= min(1., .36+.84*cut.b);
       S.alb *= .59+.58*cut.b;
       S.rough = max(.9, S.rough);`,
    );
  };
  m.customProgramCacheKey = () => 'trajan-carving';
  return m;
}
