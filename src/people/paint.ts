import { stock } from './paper';
import type { MeshStandardMaterial } from 'three';

// Face and hands use the same faint tooth in rest space. Keep the warm
// flecks in the pigment so they darken in shadow and filter away at distance.
export const skinPaint = /* glsl */ `
 uniform sampler2D uPaper;
 vec3 skinTone(vec3 pigment,vec3 p) {
   vec2 uv=vec2(p.x+.63*p.z,p.y-.35*p.z+.21*p.x);
   vec3 grain=texture2D(uPaper,uv*4.2).rgb-.5;
   float warmth=texture2D(uPaper,uv*1.85).b-.5;
   return pigment*(1.+grain.r*.22+grain.b*.086+warmth*vec3(.01,.075,.10));
 }
`;

export function paintHands(m: MeshStandardMaterial) {
  const draw = m.onBeforeCompile,
    key = m.customProgramCacheKey();
  m.onBeforeCompile = (shader, renderer) => {
    draw.call(m, shader, renderer);
    shader.uniforms.uPaper = { value: stock };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vBindPaint;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBindPaint=position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vBindPaint;\n' + skinPaint)
      .replace(
        '#include <opaque_fragment>',
        `outgoingLight=skinTone(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse,vBindPaint)
          * (1.-.965*smoothstep(-.011,.021,vBindPaint.y));
        #include <opaque_fragment>`,
      );
  };
  m.customProgramCacheKey = () => key + '-paint-hand';
}
