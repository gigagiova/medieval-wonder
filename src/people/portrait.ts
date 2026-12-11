import * as T from 'three';
import { tempera } from './pigment';
import { skinMaterial } from '../npc/scan';

// Inner portrait coordinates (mm). The eyes in each scan have different
// heights, spacings and slants. Keep both lids on the original surface.
const landmarks: Record<string, [number, number, number, number, number]> = {
  nathan: [-31, 55, 26, 55, 0xad735b],
  manuel: [-27, 55, 30, 56, 0xba8466],
  eric: [-31, 55, 25, 55, 0xa87256],
  claudia: [-29, 66, 29, 67, 0xad755f],
  sophia: [-27, 73, 28, 73, 0xc28d72],
};
export function portraitMaterial(base: T.MeshStandardMaterial, id: string, grey: number) {
  const m = skinMaterial(base);
  const [x, y, r, h, tint] = landmarks[id];
  const lid = { value: 0 };
  const draw = m.onBeforeCompile,
    key = m.customProgramCacheKey();
  m.onBeforeCompile = (shader, renderer) => {
    draw.call(m, shader, renderer);
    Object.assign(shader.uniforms, {
      uEyelid: lid,
      uLidColour: { value: new T.Color(tint) },
      uEyeXY: { value: new T.Vector4(x, y, r, h) },
      uGrey: { value: grey },
    });
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `
      #include <common>
      varying vec3 vPortrait;
    `,
      )
      .replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vPortrait=position*1000.;
    `,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `
      #include <common>
      uniform float uEyelid, uGrey;
      uniform vec3 uLidColour;
      uniform vec4 uEyeXY;
      varying vec3 vPortrait;
    `,
      )
      .replace(
        'float skCav;',
        `
      if(vPortrait.z>39.) {
        vec2 p=vPortrait.xy-(vPortrait.x<0.?uEyeXY.xy:uEyeXY.zw);
        float edge=p.x*p.x/256.;
        // Rest the upper lid slightly over the iris. This also softens
        // highlights captured in the photographic eyes.
        float lash=mix(4.15,-3.8,uEyelid)+edge*mix(-4.4,3.,uEyelid);
        float socket=1.-smoothstep(.38,1.,edge+p.y*p.y/68.);
        diffuseColor.rgb*=1.-.21*socket;
        float fill=smoothstep(lash-1.6,lash+0.5,p.y)*(1.-smoothstep(0.70,1.45,edge+p.y*p.y/85.));
        vec3 skin=uLidColour*diffuse*(0.87+0.016*p.y);
        diffuseColor.rgb=mix(diffuseColor.rgb,skin,fill);
        diffuseColor.rgb*=1.-(.26+.36*uEyelid)*(1.-smoothstep(.1,1.4,abs(p.y-lash)))*(1.-smoothstep(.5,1.,edge));
      }
      // The jaw casts a warm occlusion gradient over the scan's cut edge.
      float throat = (1.-smoothstep(-54.,-12.,vPortrait.y))*(1.-smoothstep(52.,81.,vPortrait.z));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.119,.046,.029)*diffuse,throat);
      float hair=smoothstep(104.,132.,vPortrait.y)+smoothstep(46.,78.,abs(vPortrait.x))*smoothstep(34.,94.,vPortrait.y);
      float ash=clamp(hair,0.,1.)*uGrey*(1.-smoothstep(.055,.15,diffuseColor.g));
      diffuseColor.rgb=mix(diffuseColor.rgb,.089+1.75*diffuseColor.rgb,ash);
      float skCav;
    `,
      );
  };
  m.customProgramCacheKey = () => key + '-portrait';
  tempera(m);
  return { material: m, lid };
}
