import * as T from 'three';
import { withAtmos } from '../npc/rig';
import { portraitPaint } from '../people/portrait-light';

// Warm ochre and burnt umber, ivory bibs. Give the dark coats a
// cooler violet half-tone in the same way as the cast's painted hair.
export const species = ['cat', 'dog', 'horse', 'sheep', 'pig', 'boar'] as const;
export type Species = (typeof species)[number];
const coats = [
  [0xad693e, 0xf0d6b5, 0x552f2e, 0xa5ac76],
  [0x887970, 0xffe7c9, 0x352b37, 0xd19c49],
  [0x4d4145, 0xf3dabc, 0x211a28, 0x94bb99],
  [0x995537, 0xeed6b5, 0x342632, 0xaf7040],
  [0xc48a55, 0xf8dfb9, 0x653a32, 0x845333],
  [0x796259, 0xead5b6, 0x251d27, 0xbb7f3c],
  [0x975133, 0xefdfca, 0x251c21, 0x835238],
  [0x673b2d, 0xddccb0, 0x1e1720, 0x9c6845],
  [0xb6a18c, 0xf6e7d1, 0x483933, 0x70432d],
  [0x89725c, 0xede0c5, 0x322728, 0xb48a51],
  [0x674f44, 0xd3bd9d, 0x251c1b, 0xae733d],
  [0xb59772, 0xffefd4, 0x6e5141, 0x946444],
  [0xb6785f, 0xeab197, 0x3d2a28, 0x6f4a33],
  [0x946054, 0xd19580, 0x342728, 0x714834],
  [0xd89276, 0xeeb397, 0x633936, 0x955333],
  [0x69504a, 0xc19a6a, 0x211c21, 0x995831],
  [0x765440, 0xd4b588, 0x342628, 0x854a32],
  [0x57423d, 0xb3916e, 0x211b21, 0x8a5034],
];

// One mipmapped volume shared by all coats. Project on two rigid frames,
// so the fine nap stays at constant scale even when a painted spot bends.
function napVolume() {
  const size = 64,
    values = new Uint8Array(size ** 3);
  let seed = 714;
  for (let i = 0; i < values.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    values[i] = seed >>> 24;
  }
  const tile = new T.Data3DTexture(values, size, size, size);
  tile.format = T.RedFormat;
  tile.wrapR = tile.wrapT = tile.wrapS = T.RepeatWrapping;
  tile.generateMipmaps = true;
  tile.minFilter = T.LinearMipmapLinearFilter;
  tile.magFilter = T.LinearFilter;
  tile.needsUpdate = true;
  return tile;
}
const nap = napVolume();

const paint = /* glsl */ `
varying vec3 vInk;
varying vec4 vComb;
uniform highp sampler3D uNap;
uniform vec3 uPile;
varying vec2 vDetail;
varying vec3 vRest;
uniform sampler2D uFibres;
uniform vec3 uMantle, uMilk, uSable, uIris;
uniform vec2 uGaze;
uniform float uLid;

${portraitPaint}
vec3 glassEye(){
  vec3 iris=paintEye(vDetail*4.72,uGaze*4.72,uIris,vec3(.082,.041,.029),FELINE==1?1.6:1.,.31);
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

// Surface-gradient bump mapping (Mikkelsen, 2010). The groom controls
// the soft relief of the coat in diffuse light.
vec3 coatNormal(vec3 n,vec3 view,float height){
  vec3 dx=dFdx(view),dy=dFdy(view);
  vec3 rx=cross(dy,n),ry=cross(n,dx);
  float det=dot(dx,rx);
  vec3 gradient=(dFdx(height)*rx+dFdy(height)*ry)*sign(det);
  return normalize(n-gradient/max(abs(det),1.e-12));
}
float pile(vec3 p){
  return texture(uNap,vec3(p.x,p.y-.56*p.z,(p.z+.56*p.y)*uPile.y)*uPile.x).r-.5;
}
vec3 coatPigment(float marking){
  vec3 p=vRest;
  float a=abs(p.x);

  float paint=marking*2.-1.;
  vec3 base=mix(uMantle,uSable,smoothstep(-.04,1.,-paint));
  base=mix(base,uMilk,smoothstep(.06,.95,paint));
  #if HORSE == 1
  // Thin skin around the eye, muzzle and flank, darker points along
  // the ridge and knees. Work in rest space so these follow the bow.
  float brow=spot(p.yz-vec2(692.,390.),vec2(36.,40.));
  float ridge=smoothstep(472.,598.,p.y-.79*max(0.,p.z-175.));
  float flank=spot(p.yz-vec2(409.,-79.),vec2(118.,94.));
  float cheek=spot(p.yz-vec2(645.,358.),vec2(49.,52.));
  float knee=1.-smoothstep(125.,317.,p.y);
  float bay=1.-smoothstep(.06,.76,abs(paint));
  base*=1.-bay*(.46*brow+.28*ridge+.42*knee);
  base*=1.+bay*(flank+cheek)*vec3(.21,.27,.13);
  #elif STOCK == 0
  float eyeShade=spot(vec2(a-54.,p.y-(FELINE==1?541.:614.)),vec2(39.,34.))*smoothstep(387.,450.,p.z);
  base*=1.-.57*eyeShade;
  float front=smoothstep(341.,438.,p.z);
  float cheek=spot(vec2(a-75.,p.y-(FELINE==1?496.:567.)),vec2(51.,53.))*front;
  base=mix(base,base*vec3(1.14,.73,.67),cheek*.54);
  base=mix(base,vec3(.28,.078,.064),vInk.z*.64);
  #endif
  return base*(.75+.25*smoothstep(10.,318.,p.y));
}

// Sky and ground fill from the residents' skin in ansprand.ts. Use the
// unperturbed normal for the broad planes, the groom for the fine surface relief.
vec3 litCoat(vec3 pigment,vec3 n,ReflectedLight light){
  float sky=smoothstep(-.72,.76,inverseTransformDirection(n,viewMatrix).y);
  vec3 fill=mix(vec3(.128,.073,.060),vec3(.235,.218,.254),sky);
  vec3 bounce=light.indirectDiffuse*vec3(.88,.77,.72);
  float cavity=1.-.86*vInk.x;
  vec3 body=pigment*((fill+bounce)*cavity+.88*light.directDiffuse);
  body*=mix(vec3(.62,.54,.61),vec3(1.14,1.09,1.03),sky);
  return body*cavity;
}
`;

// Relief changes how the fibres catch diffuse light. Only the eye paint
// contains a catchlight. No skin, nose or mane has a specular term.
const reliefByKind = { horse: .24, pig: .21, sheep: .92, boar: .65, cat: .13, dog: .26 };

export function coatMaterial(kind: Species, variant: number, map: T.Texture) {
  const cat = kind === 'cat';
  const stock = !cat && kind !== 'dog';
  const [coat, milk, dark, iris] = coats[species.indexOf(kind) * 3 + (variant % 3)].map((x) => new T.Color(x));
  const mat = withAtmos(new T.MeshLambertMaterial());
  const comb = new T.Matrix4();
  const pile = new T.Vector3(
    kind === 'sheep' ? .004 : kind === 'boar' ? .007 : stock ? .009 : .008,
    kind === 'sheep' ? .81 : kind === 'pig' ? .78 : kind === 'boar' ? .24 : .36,
    reliefByKind[kind],
  );
  const gaze = new T.Vector2();
  const lid = { value: 0 };
  const init = mat.onBeforeCompile;
  mat.customProgramCacheKey = () => (kind === 'horse' ? 'coat-horse' : stock ? 'coat-stock' : cat ? 'coat-cat' : 'coat-dog');
  mat.onBeforeCompile = (sh, r) => {
    init.call(mat, sh, r);
    Object.assign(sh.uniforms, {
      uComb: { value: comb },
      uNap: { value: nap },
      uPile: { value: pile },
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
      attribute float neck;
      uniform mat4 uComb;
      varying vec4 vComb;
      varying vec3 vInk,vRest;
      varying vec2 vDetail;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      vComb=vec4((uComb*vec4(position,1.)).xyz,smoothstep(0.,.38,neck/128.)*(1.-smoothstep(.68,1.,neck/128.)));
      vInk=_ink; vDetail=uv; vRest=rest;`,
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
      #define HORSE ${Number(kind === 'horse')}
      #define STOCK ${Number(stock)}
      #define FELINE ${Number(cat)}
      ${paint}`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        vec3 fibres=vDetail.x<0.?vec3(.5,.5,vDetail.y*.5+.5):texture2D(uFibres,vDetail).rgb;
        float grain=mix(pile(vRest),pile(vComb.xyz),vComb.w);
        float relief=grain+.48*(fibres.g-.5)*(1.-vComb.w);
        vec3 planeN=normal;
        vec3 coatN=coatNormal(normal,-vViewPosition,relief*.00063*uPile.z);
        if(vInk.y<.5)normal=coatN;`,
      )
      .replace(
        '#include <opaque_fragment>',
        `
      if(vInk.y<.5){
        outgoingLight=litCoat(coatPigment(fibres.b),planeN,reflectedLight);
      }else{
        float occlusion=vInk.x;
        vec3 colour;
        if(vInk.y<1.5) colour=mix(vec3(.016,.005,.01),uMantle,vInk.z);
        else if(vInk.y<2.5) colour=glassEye();
        else if(vInk.y<3.5) colour=velvetNose();
        else if(vInk.y>5.5){
          vec2 threads=fibres.rg-.5;
          vec3 locks=uSable*1.34*(.98+dot(threads,vec2(.81,.61)))*(1.-.78*occlusion);
          float edge=1.-smoothstep(-.14,.72,vInk.z+.39*threads.x+.18*threads.y);
          colour=mix(locks,uMantle*vec3(.38,.141,.070),.64*edge);
        }
        else colour=vInk.y<4.5?vec3(.037,.009,.014):uMilk*.64;
        outgoingLight=litCoat(colour,planeN,reflectedLight);
      }
      #include <opaque_fragment>`,
      );
  };
  return { mat, gaze, lid, comb };
}
