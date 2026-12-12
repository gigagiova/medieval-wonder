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
export function portraitMaterial(base: T.MeshStandardMaterial, id: string, grey: number, covered: boolean, seed: number) {
  const m = skinMaterial(base);
  const [x, y, r, h, tint] = landmarks[id];
  const lid = { value: 0 };
  const expression = { value: 0 };
  const gaze = { value: new T.Vector2() };
  const draw = m.onBeforeCompile,
    key = m.customProgramCacheKey();
  m.onBeforeCompile = (shader, renderer) => {
    draw.call(m, shader, renderer);
    Object.assign(shader.uniforms, {
      uEyelid: lid,
      gaze,
      uExpression: expression,
      uProfile: { value: new T.Vector3(seed - 0.5, ((seed * 7.39) % 1) - 0.5, ((seed * 15.16) % 1) - 0.5) },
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
      uniform vec3 uProfile;
      uniform float uExpression;
      uniform vec4 uEyeXY;
    `,
      )
      .replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vPortrait=position*1000.;
      // Widen the cheek planes, sculpt the bridge and vary the length
      // and taper of the jaw. Keep the UVs and eyelid masks in scan space.
      vec3 mm=vPortrait;
      float front=smoothstep(28.,74.,mm.z);
      float chin=front*(1.-smoothstep(-9.,30.,mm.y));
      float bridge=front*(1.-smoothstep(4.,22.,abs(mm.x)))*smoothstep(15.,44.,mm.y)*(1.-smoothstep(45.,77.,mm.y));
      float cheek=front*smoothstep(17.,40.,abs(mm.x))*(1.-smoothstep(4.,30.,abs(mm.y-41.)));
      vec2 eye=mm.xy-(mm.x<0.?uEyeXY.xy:uEyeXY.zw);
      float brow=front*(1.-smoothstep(3.,18.,abs(eye.y-14.)))*(1.-smoothstep(14.,33.,abs(eye.x)));
      transformed.x+=.001*(sign(mm.x)*(cheek*5.2+chin*(uProfile.x*10.-3.8))+uProfile.y*bridge*3.);
      transformed.z+=.001*(bridge*(8.2+8.*uProfile.y)+cheek*2.+chin*(4.+6.*uProfile.z)+brow*5.3);
      transformed.y+=.001*(brow*(uExpression*(mm.x>0.?4.:2.)-1.1)-chin*(2.8+5.*uProfile.x)-bridge*2.);
    `,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `
      #include <common>
      uniform float uEyelid, uGrey,uCovered;
      uniform vec2 gaze;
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
        float side=sign(vPortrait.x);
        float browX=(p.x*side+2.)/21.;
        float ridge=12.6+3.1*browX-4.3*browX*browX;
        float arch=(1.-smoothstep(.72,1.08,abs(browX)))*(1.-smoothstep(1.4,4.6,abs(p.y-ridge)));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.039,.022,.016),arch*.68);
        float cheek=smoothstep(21.,44.,abs(vPortrait.x))*(1.-smoothstep(3.,27.,abs(p.y+17.)));
        float browPlane=(1.-smoothstep(3.,10.,abs(p.y-4.)))*(1.-smoothstep(.6,2.8,edge));
        diffuseColor.rgb*=mix(vec3(1.),vec3(1.22,1.01,.87),cheek);
        diffuseColor.rgb*=1.-.24*browPlane;
        vec2 at=p-gaze;
        float glint=(1.-smoothstep(.36,1.46,length(at-vec2(-1.3,1.))))*(1.-uEyelid);
        // Rest the upper lid slightly over the iris. This also softens
        // highlights captured in the photographic eyes.
        float lash=mix(4.55,-3.8,uEyelid)+edge*mix(-4.6,3.,uEyelid)+side*p.x*.045;
        float socket=1.-smoothstep(.38,1.,edge+p.y*p.y/68.);
        // Lift the photographic iris out of the scan's baked shadow.
        float openEye=socket*(1.-smoothstep(lash-1.,lash+.8,p.y));
        float aperture=smoothstep(-4.7,-2.5,p.y-3.5*edge)*openEye;
        float radius=length(at);
        vec3 iris=mix(vec3(.077,.038,.017),vec3(.014,.009,.007),smoothstep(3.2,5.7,radius));
        iris=mix(vec3(.006,.003,.002),iris,smoothstep(2.2,3.1,radius));
        vec3 whites=vec3(.352,.256,.194)*(.91-.62*edge);
        vec3 eyeColor=mix(iris,whites,smoothstep(5.,6.,radius));
        diffuseColor.rgb=mix(diffuseColor.rgb,eyeColor,.93*aperture)+vec3(.87,.76,.59)*glint;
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
          // Broader pigment on the cheeks. Retain the photographed mouth,
          // eyes and hair at full resolution.
          float cheeks=smoothstep(22.,42.,abs(vPortrait.x))*(1.-smoothstep(38.,56.,vPortrait.y));
          vec3 wash=textureLod(map,vMapUv,2.0).rgb*diffuse;
          diffuseColor.rgb=mix(diffuseColor.rgb,wash,.29*cheeks*(1.-vBeard));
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
  return { material: m, lid, expression, gaze };
}
