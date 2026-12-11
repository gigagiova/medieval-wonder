import * as T from 'three';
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
export function portraitMaterial(base: T.MeshStandardMaterial, id: string, grey: number, covered: boolean) {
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
      uCovered: { value: covered ? 1 : 0 },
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
      uniform float uEyelid, uGrey,uCovered;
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
        float lash=mix(3.05,-3.8,uEyelid)+edge*mix(-3.1,3.,uEyelid);
        float socket=1.-smoothstep(.38,1.,edge+p.y*p.y/68.);
        // Lift the photographic iris out of the scan's baked shadow.
        float openEye=socket*(1.-smoothstep(lash-1.,lash+.8,p.y));
        diffuseColor.rgb+=vec3(.018,.014,.011)*openEye;
        diffuseColor.rgb*=1.-.32*socket*smoothstep(-1.5,2.9,p.y);
        float fill=smoothstep(lash-1.3,lash+0.8,p.y)*(1.-smoothstep(0.70,1.45,edge+p.y*p.y/85.));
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
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
          float lum=dot(diffuseColor.rgb,vec3(.29,.59,.12));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(lum)*vec3(1.18,.96,.82),.24);
          // Soft contact under a hood or cap. Never black out the eyes.
          float brow=uCovered*smoothstep(59.,133.,vPortrait.y);
          diffuseColor.rgb*=1.-.52*brow;
          skCav=mix(.43,1.,skCav);
        `,
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
          // Tint only the diffuse sky bounce. Local lamps keep their colour.
          vec3 skyN=inverseTransformDirection(normal,viewMatrix);
          float sky=smoothstep(-.61,.82,skyN.y);
          reflectedLight.indirectDiffuse*=mix(vec3(.62,.69,.81),vec3(1.16,1.12,1.08),sky);
        `,
      );
  };
  m.customProgramCacheKey = () => key + '-portrait';
  return { material: m, lid };
}
