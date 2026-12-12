import * as T from 'three';
import { skinMaterial } from '../npc/scan';

// Fixed material coordinates for each painting. Positions are measured in
// the original atlas, independent of the resolution of the shipped WebP.
// Left pupil, right pupil, mouth centre and chin.
const studies = [
  [206, 206, 324, 206, 267, 344, 429],
  [707, 197, 832, 197, 772, 321, 457],
  [1228, 201, 1356, 201, 1291, 327, 455],
  [1737, 219, 1863, 219, 1802, 349, 429],
  [206, 733, 328, 733, 270, 853, 931],
  [720, 727, 843, 727, 781, 850, 939],
  [1232, 721, 1354, 717, 1296, 832, 929],
  [1735, 703, 1857, 703, 1799, 844, 980],
  [204, 1229, 331, 1229, 263, 1356, 1458],
  [721, 1238, 844, 1236, 789, 1366, 1461],
  [1226, 1245, 1352, 1245, 1288, 1379, 1457],
  [1740, 1256, 1863, 1247, 1810, 1368, 1462],
];
const lips: Record<string, number[]> = {
  nathan: [-2, -9, -52],
  eric: [-4, -9, -50],
  manuel: [1, -9, -53],
  claudia: [0, 4, -35],
  sophia: [0, 13, -23],
};

// Inner portrait coordinates (mm). The eyes in each scan have different
// heights, spacings and slants. Keep both lids on the original surface.
const landmarks: Record<string, [number, number, number, number, number]> = {
  nathan: [-31, 55, 26, 55, 0xad735b],
  manuel: [-27, 55, 30, 56, 0xba8466],
  eric: [-31, 55, 25, 55, 0xa87256],
  claudia: [-29, 66, 29, 67, 0xad755f],
  sophia: [-27, 73, 28, 73, 0xc28d72],
};
export function portraitMaterial(
  base: T.MeshStandardMaterial,
  id: string,
  grey: number,
  covered: boolean,
  seed: number,
  beard: number,
  atlas: T.Texture,
) {
  const m = skinMaterial(base);
  const [x, y, r, h, tint] = landmarks[id];
  const woman = id === 'claudia' || id === 'sophia';
  // Keep the resident's appearance stable without drawing another
  // random value from the generator used for movement and equipment.
  const choices = woman
    ? grey > 0.42
      ? [5]
      : id === 'claudia'
        ? [3, 10]
        : [11, 4]
    : grey > 0.42
      ? beard > 0.62
        ? [2, 8]
        : [8]
      : beard < 0.1
        ? [0, 6]
        : beard < 0.65
          ? [6, 0, 9, 1]
          : [7, 1, 9];
  const index = choices[Math.floor(seed * choices.length)];
  const [lx, ly, rx, ry, mx, my, cy] = studies[index];
  // Median cheek swatches measured on the two rows of portrait studies.
  // Adapt their skin to the live scan in linear light. Preserve inks and
  // highlights by applying most correction in the midtones.
  const cheek = [
    0xcd713b, 0xce6f3c, 0xc16636, 0xba6636, 0xb36032, 0xc86e3b, 0xcd703b, 0xc66831, 0xc26437, 0xcf743d, 0xc97137,
    0xb56332,
  ];
  const skin = new T.Color(tint);
  const match = new T.Color(cheek[index]);
  const gain = new T.Vector3(skin.r / match.r, skin.g / match.g, skin.b / match.b);
  const lid = { value: 0 };
  const expression = { value: 0 };
  const gaze = { value: new T.Vector2() };
  const draw = m.onBeforeCompile,
    key = m.customProgramCacheKey();
  m.onBeforeCompile = (shader, renderer) => {
    draw.call(m, shader, renderer);
    Object.assign(shader.uniforms, {
      uHairStyle: { value: id === 'claudia' ? 1 : id === 'sophia' ? 2 : 0 },
      uStudy: { value: atlas },
      uGain: { value: gain },
      uCell: { value: new T.Vector2(index % 4, Math.floor(index / 4)) },
      uPupils: { value: new T.Vector4(lx, ly, rx, ry) },
      uMouth: { value: new T.Vector3(mx, my, cy) },
      uLips: { value: new T.Vector3(...lips[id]) },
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
      varying float vNape;
      uniform vec3 uProfile;
      attribute float nape;
      uniform float uExpression;
      uniform vec4 uEyeXY;
    `,
      )
      .replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vPortrait=position*1000.;
      vNape=nape;
      // Keep the scanned asymmetries. Soft tissue above each eye follows
      // the performance, with a different leading side for each resident.
      vec3 mm=vPortrait;
      vec2 eye=mm.xy-(mm.x<0.?uEyeXY.xy:uEyeXY.zw);
      float front=smoothstep(28.,74.,mm.z);
      // Shape the brow ridge, bridge, cheek and chin in bind space.
      float nose=front*exp(-pow(abs(mm.x)*.067,2.)-pow(abs(mm.y-24.)*.041,2.));
      transformed.z+=.001*nose*(6.+12.*uProfile.x);
      float cheek=front*(1.-smoothstep(4.,28.,length(eye-vec2(7.*sign(mm.x),-18.))));
      transformed.x+=.005*sign(mm.x)*cheek;
      transformed.z+=.004*cheek;
      float brow=front*(1.-smoothstep(3.,18.,abs(eye.y-14.)))*(1.-smoothstep(14.,33.,abs(eye.x)));
      float lead=sign(mm.x)*uProfile.z;
      transformed.y+=.001*brow*(uExpression*(5.5+lead*5.)+lead);
      // Raise one corner as a speaker begins a phrase. The jaw morph
      // supplies the opening and closing of the entire mouth.
      float lip=front*(1.-smoothstep(3.,19.,length(mm.xy-vec2(sign(uProfile.x)*18.,-1.))));
      transformed.y+=.0016*lip*(uExpression+.35);
    `,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `
      #include <common>
      uniform float uHairStyle;
      uniform sampler2D uStudy;
      uniform vec2 uCell;
      uniform vec4 uPupils;
      uniform vec3 uMouth, uLips;
      uniform float uEyelid, uGrey, uCovered;
      uniform vec3 uProfile;
      uniform vec2 gaze;
      uniform vec3 uLidColour, uGain;
      uniform vec4 uEyeXY;
      varying vec3 vPortrait;
      varying float vNape;
    `,
      )
      .replace(
        'float skCav;',
        `
      // Project the artwork into bind space. Align the eyes and lip
      // line separately, continuing under the jaw. Texture coordinates
      // stay attached through speech, head turns and brow motion.
      float across=(vPortrait.x-uEyeXY.x)/(uEyeXY.z-uEyeXY.x);
      float eyeY=mix(uEyeXY.y,uEyeXY.w,across);
      float down=(eyeY-vPortrait.y)/(eyeY-uLips.y);
      vec2 xy=mix(uPupils.xy,uPupils.zw,across);
      float scaleX=(uPupils.z-uPupils.x)/(uEyeXY.z-uEyeXY.x);
      xy.x=mix(xy.x,uMouth.x+(vPortrait.x-uLips.x)*scaleX,smoothstep(0.,1.,down));
      xy.y=mix(xy.y,uMouth.y,min(down,1.))+max(0.,uLips.y-vPortrait.y)*(uMouth.z-uMouth.y)/(uLips.y-uLips.z);
      // The jaw narrows beyond the mouth. Stay inside the painted
      // cheek instead of sampling the ear or loose hair beside it.
      xy.x=mix(xy.x,uMouth.x,.21*smoothstep(.21,1.52,down)*smoothstep(26.,56.,abs(vPortrait.x)));
      vec2 p=vPortrait.xy-(vPortrait.x<0.?uEyeXY.xy:uEyeXY.zw);
      float edge=p.x*p.x/339.;
      float socket=1.-smoothstep(.34,1.,edge+p.y*p.y/108.);
      xy-=vec2(gaze.x,-gaze.y)*scaleX*socket*.83;
      // Carry sideburns around the jaw without stretching the front
      // painting across surfaces that face away from the portrait.
      float side=smoothstep(36.,62.,abs(vPortrait.x))*smoothstep(.13,.67,down);
      xy.x+=sign(vPortrait.x)*side*max(0.,72.-vPortrait.z)*.43*scaleX;
      vec2 origin=floor(uMouth.xy/512.)*512.;
      vec2 uvPlate=(uCell+clamp(xy-origin,vec2(14.),vec2(498.))/512.)/vec2(4.,3.);
      vec3 painted=texture2D(uStudy,uvPlate).rgb*diffuse;
      // Keep each scan's original hairline above the brow ridge.
      float temple=1.-smoothstep(37.,59.,abs(vPortrait.x)+.2*max(0.,vPortrait.y-70.));
      float jaw=smoothstep(uLips.z-6.,uLips.z+6.,vPortrait.y);
      float cover=temple*jaw*smoothstep(30.,60.,vPortrait.z)*(1.-smoothstep(18.,34.,p.y));
      float ink=smoothstep(.04,.4,painted.r)*(1.-smoothstep(.59,.94,painted.r));
      vec3 adjusted=painted*mix(vec3(.9,1.04,1.15),min(uGain,vec3(1.2,1.5,3.2)),ink*.76);
      // Let the original planes show at the outer cheeks and hairline.
      float features=max(1.-smoothstep(11.,21.,length(p)),
                         1.-smoothstep(14.,32.,length(vPortrait.xy-uLips.xy)));
      float whiskers=smoothstep(.77,1.18,down)*(1.-smoothstep(.045,.19,painted.g));
      cover*=mix(.89,1.,max(whiskers,features));
      diffuseColor.rgb=mix(diffuseColor.rgb,adjusted,cover);
      if (vPortrait.z>39. && abs(p.x)<20. && abs(p.y)<13.) {
        // The eyelid covers the painted eye only during a blink.
        float phase=uEyelid+sign(vPortrait.x)*uProfile.y*uEyelid*(1.-uEyelid)*.24;
        float lash=mix(6.,-4.,phase)+edge*mix(-5.,3.,phase);
        float fill=smoothstep(lash-1.7,lash+1.,p.y)*socket*smoothstep(0.,.27,phase);
        vec3 skin=uLidColour*diffuse*(.69+.018*p.y);
        diffuseColor.rgb=mix(diffuseColor.rgb,skin,fill);
        diffuseColor.rgb*=1.-.55*phase*socket*(1.-smoothstep(.1,1.5,abs(p.y-lash)));
        vec2 at=p-gaze*.82;
        float glint=(1.-smoothstep(.32,1.28,length(at-vec2(-1.4,.98))))*(1.-phase);
        diffuseColor.rgb+=vec3(.38,.31,.25)*glint;
      }
      // The jaw casts a warm occlusion gradient over the scan's cut edge.
      float throat = (1.-smoothstep(-40.,4.,vPortrait.y))*(1.-smoothstep(34.,75.,vPortrait.z));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.145,.082)*diffuse,throat);
      float hair=smoothstep(104.,132.,vPortrait.y)+smoothstep(46.,78.,abs(vPortrait.x))*smoothstep(34.,94.,vPortrait.y);
      // Wrap the swept locks of the same character across the hair cap.
      // The donor hairline still determines where skin gives way to hair.
      float crown=smoothstep(90.,132.,vPortrait.y);
      float locks=clamp(max(crown,hair*.78),0.,1.)*(1.-smoothstep(.036,.16,diffuseColor.g));
      vec2 headUV=vec2(.5+vPortrait.x*.0036,.18-.0013*(vPortrait.y-111.)+.00058*vPortrait.z);
      vec3 curl=texture2D(uStudy,(uCell+clamp(headUV,vec2(.18,.058),vec2(.82,.258)))/vec2(4.,3.)).rgb;
      diffuseColor.rgb=mix(diffuseColor.rgb,curl,locks*.81);
      float ash=clamp(hair,0.,1.)*uGrey*(1.-smoothstep(.055,.15,diffuseColor.g));
      diffuseColor.rgb=mix(diffuseColor.rgb,.057+1.62*diffuseColor.rgb,ash);
      // Use the captured hairline and brows. Vary the tint of dark hair
      // independently of skin without introducing a mirrored mask.
      diffuseColor.rgb*=1.+clamp(hair,0.,1.)*(1.-smoothstep(.03,.15,diffuseColor.g))*uProfile.z*vec3(.9,.62,.33);
      float skCav;
    `,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
          // Retain the uneven detail on each cheek and the nose.
          float skinZone=smoothstep(.024,.12,diffuseColor.r)*(1.-smoothstep(75.,118.,vPortrait.y));
          diffuseColor.rgb*=1.+skinZone*vec3(.15*uProfile.x,.16*uProfile.y,.13*uProfile.z);
          float lum=dot(diffuseColor.rgb,vec3(.29,.59,.12));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(lum)*vec3(1.18,.96,.82),.24);
          // Soft contact under a cap. Never black out the eyes.
          float brow=uCovered*smoothstep(59.,133.,vPortrait.y);
          diffuseColor.rgb*=1.-.52*brow;
          skCav=mix(.74,1.,skCav);
          // Keep skin in the shadow of the jaw warm. Occlusion increases
          // again where the collar meets the clavicles.
          float graft=smoothstep(.03,.47,vNape);
          float throatLight=.55+.36*smoothstep(.37,.72,vNape)-.38*smoothstep(.71,.89,vNape);
          float fleck=texture2D(uNoise,vec2(vPortrait.x+.59*vPortrait.z,vPortrait.y)*.064).r;
          vec3 neck=uLidColour*diffuse*throatLight*(.94+.12*fleck);
          diffuseColor.rgb=mix(diffuseColor.rgb,neck,graft);
          skCav=mix(skCav,1.,graft);
          // Continue the colour of the photographed hair into its shade
          // under the nape, stopping before the collar transition.
          float tress=uHairStyle>1.5?max(abs(vPortrait.x)-55.,-vPortrait.z-66.):-vPortrait.z-60.;
          float hairTip=smoothstep(-9.,6.,tress)*(1.-smoothstep(-2.,23.,vPortrait.y))
              *(1.-smoothstep(.31,.54,vNape))*step(.5,uHairStyle);
          float grain=texture2D(uNoise,vPortrait.xy*vec2(.026,.002)).r;
          vec3 umber=uHairStyle>1.5?vec3(.036,.014,.009):vec3(.073,.036,.021);
          diffuseColor.rgb=mix(diffuseColor.rgb,(umber+.052*uGrey)*(.6+.8*grain),hairTip);
          // The cropped tie has no hair texture in the source scan.
          // Carry the adjacent hair colour over the end of the knot.
          if(uHairStyle==1.) {
            float knot=1.-smoothstep(12.,23.,abs(vPortrait.x-4.));
            knot*=smoothstep(59.,72.,-vPortrait.z)*(1.-smoothstep(22.,39.,vPortrait.y));
            float fibre=texture2D(uNoise,vPortrait.xy*vec2(.18,.017)).r;
            diffuseColor.rgb=mix(diffuseColor.rgb,(.57+fibre*.81)*vec3(.128,.065,.04),knot);
          }
        `,
      )
      .replace(
        '#include <lights_physical_fragment>',
        `// The neck has no scan texture. Reject the shirt's normal map.
        normal=normalize(mix(normal,nonPerturbedNormal,graft));
        #include <lights_physical_fragment>`,
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
          // Tint only the diffuse sky bounce. Local lamps keep their colour.
          vec3 skyN=inverseTransformDirection(normal,viewMatrix);
          float sky=smoothstep(-.61,.82,skyN.y);
          reflectedLight.indirectDiffuse*=mix(vec3(.88,.85,.88),vec3(1.15,1.12,1.08),sky);
        `,
      );
  };
  m.customProgramCacheKey = () => key + '-portrait';
  return { material: m, lid, expression, gaze };
}
