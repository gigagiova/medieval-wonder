import * as T from 'three';
import { withAtmos } from '../npc/rig';
import { portraitLight, portraitPaint } from '../people/portrait-light';

// Warm ochre and burnt umber, ivory bibs. Give the dark coats a
// cooler violet half-tone in the same way as the cast's painted hair.
const coats = [
  [0xa96742, 0xf0d6b5, 0x552f2e, 0xa5ac76],
  [0x857575, 0xffe7c9, 0x352b37, 0xd19c49],
  [0x4d4145, 0xf3dabc, 0x211a28, 0x94bb99],
  [0x9e5e3b, 0xeed6b5, 0x342632, 0xaf7040],
  [0xd79757, 0xf8dfb9, 0x653a32, 0x845333],
  [0x796259, 0xead5b6, 0x251d27, 0xbb7f3c],
];

const paint = /* glsl */ `
varying vec3 vInk;
varying vec2 vDetail;
varying vec3 vRest;
uniform sampler2D uFibres;
uniform vec3 uMantle, uMilk, uSable, uIris;
uniform vec2 uGaze;
uniform float uLid;

${portraitPaint}
vec3 glassEye(){
  vec3 iris=paintEye(vDetail*4.72,uGaze*4.72,uIris,vec3(.082,.041,.029),FELINE==1?1.31:1.,.52);
  float level=vDetail.y+1.78*uLid;
  return mix(iris,uSable*.26,smoothstep(.83,.97,level));
}

vec3 velvetNose(){
  vec2 p=vec2(abs(vDetail.x),vDetail.y);
  float hollow=spot(vec2(p.x-.64,p.y-.09+.62*(p.x-.64)),vec2(.35,.28));
  float cleft=(1.-smoothstep(0.,.085,p.x))*(1.-smoothstep(-.77,-.1,p.y));
  vec3 leather=FELINE==1?vec3(.29,.068,.057):vec3(.044,.022,.025);
  leather*=.65+.43*smoothstep(-1.,.5,p.y);
  leather+=vec3(.033,.024,.02)*spot(p-vec2(.31,.44),vec2(.73,.43));
  return mix(leather,vec3(.006,.003,.008),max(hollow,cleft));
}

vec3 fur(vec3 normal){
  vec3 p=vRest;
  float a=abs(p.x);
  vec3 tex=vDetail.x<0.?vec3(.5,.5,vDetail.y*.5+.5):texture2D(uFibres,vDetail).rgb;
  float paint=tex.b*2.-1.;
  vec3 base=mix(uMantle,uSable,smoothstep(-.04,1.,-paint));
  base=mix(base,uMilk,smoothstep(.06,.95,paint));
  float eyeShade=spot(vec2(a-54.,p.y-646.),vec2(39.,34.))*smoothstep(387.,450.,p.z);
  base*=1.-.57*eyeShade;
  float front=smoothstep(341.,438.,p.z);
  float cheek=spot(vec2(a-75.,p.y-601.),vec2(51.,53.))*front;
  base=mix(base,base*vec3(1.14,.73,.67),cheek*.54);
  base=mix(base,vec3(.28,.078,.064),vInk.z*.64);
  // Two scales of brushed fibres baked by the portrait groom.
  vec3 locks=portraitHair(normal,(tex.rg-.5)*.54,base,2.,vInk.x);
  float down=1.-smoothstep(10.,318.,p.y);
  return locks*(1.-.25*down);
}
`;

export function coatMaterial(cat: boolean, variant: number, map: T.Texture) {
  const mat = withAtmos(new T.MeshStandardMaterial({ roughness: 1 }));
  const [coat, milk, dark, iris] = coats[(cat ? 0 : 3) + (variant % 3)].map((x) => new T.Color(x));
  const gaze = new T.Vector2();
  const lid = { value: 0 };
  const init = mat.onBeforeCompile;
  mat.customProgramCacheKey = () => (cat ? 'portrait-cat' : 'portrait-dog');
  mat.onBeforeCompile = (sh, r) => {
    init.call(mat, sh, r);
    Object.assign(sh.uniforms, {
      uFibres: { value: map },
      uMantle: { value: coat },
      uMilk: { value: milk },
      uSable: { value: dark },
      uIris: { value: iris },
      uGaze: { value: gaze },
      uLid: lid,
    });
    sh.vertexShader = sh.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
      attribute vec3 _ink,rest;
      varying vec3 vInk,vRest;
      varying vec2 vDetail;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      vInk=_ink; vDetail=uv; vRest=rest;`,
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
      #define FELINE ${Number(cat)}
      ${paint}`,
      )
      .replace(
        '#include <opaque_fragment>',
        `
      float hair=1.-step(.5,vInk.y);
      float eyes=1.-.26*hair; // reduce sheen on short fur
      float occlusion=vInk.x;
      vec3 colour;
      if(vInk.y<.5) colour=fur(normal);
      else if(vInk.y<1.5) colour=mix(vec3(.016,.005,.01),uMantle,vInk.z);
      else if(vInk.y<2.5) colour=glassEye();
      else if(vInk.y<3.5) colour=velvetNose();
      else colour=vInk.y<4.5?vec3(.037,.009,.014):uMilk*.64;
      ${portraitLight}
      #include <opaque_fragment>`,
      );
  };
  return { mat, gaze, lid };
}
