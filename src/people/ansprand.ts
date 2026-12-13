import { stock } from './paper';
import { skinPaint } from './paint';
import { fitTeeth } from './dentition';
import { portraitFor } from './portraits';
import { portraitLight, portraitPaint } from './portrait-light';
import * as T from 'three';
import type { ResidentAssets } from './assets';
import { withAtmos } from '../npc/rig';
import type { Look } from '../npc';
import type { Rig, Movement } from './rig';

type Kit = { fibres: T.Texture; near: T.BufferGeometry; far: T.BufferGeometry };
const library = new Map<string, Kit>();
// The body indices in the town and story casts are local to each list.
export const families = {
  man: ['m_young', 'm_mid', 'm_elder'],
  woman: ['w_mid', 'w_young'],
};

export async function loadPortraits(assets: ResidentAssets, shared: WeakSet<T.BufferGeometry>) {
  await Promise.all(
    [...families.man, ...families.woman, 'ansprand', 'monk'].map((id) => loadProfile(assets, shared, id)),
  );
}

async function loadProfile(assets: ResidentAssets, shared: WeakSet<T.BufferGeometry>, profile: string) {
  if (library.has(profile)) return;
  const base = 'models/anso/' + profile;
  const [g, fibres] = await Promise.all([assets.model(base + '.json'), assets.texture(base + '.webp')]);
  fibres.flipY = false;
  fibres.anisotropy = 4;
  function part(id: string) {
    const m = g.scene.getObjectByName(id) as T.Mesh;
    const geom = m.geometry;
    for (const [name, i] of Object.entries(m.morphTargetDictionary ?? {})) {
      const target = geom.morphAttributes.position?.[i];
      if (target) target.name = name;
    }
    if (id === 'Figure') fitTeeth(geom);
    shared.add(geom);
    return geom;
  }
  library.set(profile, { fibres, near: part('Figure'), far: part('Far') });
}
function bind(g: T.BufferGeometry, rig: Rig, seat: T.Vector2) {
  if (g.hasAttribute('skinWeight')) return;
  const brush = g.getAttribute('_brush'),
    p = g.getAttribute('position'),
    n = brush.count;
  const weights = new Float32Array(n * 4),
    indices = new Uint16Array(n * 4);
  const joints = ['Head', 'Neck', 'Spine2'].map((k) => rig.joints.indexOf(rig.bones[k]));
  for (let i = 0; i < n; i++) {
    const f = brush.getY(i);
    const arc = 4 * f * (1 - f);
    const y = p.getY(i) + seat.x * (1 - f);
    const z = p.getZ(i);
    // Let the throat meet the underside of the jaw without following the
    // skull backwards. Keep the base fixed inside the collar on both LODs.
    const front = T.MathUtils.smoothstep(z, 0, 0.042);
    const back = T.MathUtils.smoothstep(-z, 0, 0.024);
    const nape = back * T.MathUtils.smoothstep(y, 1.478, 1.529) * (1 - T.MathUtils.smoothstep(y, 1.542, 1.576));
    const width = rig.female ? 1 : 1 + 0.071 * arc;
    const sternum = T.MathUtils.smoothstep(y, 1.413, 1.445) * (1 - T.MathUtils.smoothstep(y, 1.445, 1.483));
    const depth = rig.female ? front * 0.005 * arc - nape * 0.011 : front * (0.006 * arc + 0.009 * sternum);
    p.setXYZ(i, p.getX(i) * width, y, z + seat.y * (1 - f) + depth);
    // A broad oblique transition under the jaw. The old nested
    // smoothsteps put almost the entire twist on two rows of skin.
    const throat = T.MathUtils.clamp((1.551 - p.getY(i) - Math.max(0, p.getZ(i) - 0.04) * 0.85) / 0.109, 0, 1);
    const turn = T.MathUtils.lerp(f, throat, 0.75 * arc * (1 - T.MathUtils.smoothstep(f, 0.68, 1)));
    // Ease the last part of the twist to zero at the sewn neckline.
    const t = turn + (1 - turn) * turn ** 4;
    const head = (1 - t) ** 2,
      chest = t * t;
    indices.set(joints, 4 * i);
    weights.set([head, 2 * t * (1 - t), chest, 0], 4 * i);
  }
  finishNeck(g);
  g.setAttribute('skinWeight', new T.BufferAttribute(weights, 4));
  g.setAttribute('skinIndex', new T.BufferAttribute(indices, 4));
}

// Filter only adjacent skin in the neck patch. Large triangles under the
// chin otherwise dominate the tiny triangles beside them, producing bands
// that rotate with the jaw. Do this once per shared head at load time.
function finishNeck(g: T.BufferGeometry) {
  const brush = g.getAttribute('_brush');
  const original = g.getAttribute('normal');
  g.deleteAttribute('normal');
  g.computeVertexNormals();
  const fitted = g.getAttribute('normal');
  const neighbours = new Map<number, number[]>();
  const index = g.index!.array;
  for (let k = 0; k < index.length; k += 3) {
    for (let j = 0; j < 3; j++) {
      const i = index[k + j];
      if (brush.getY(i) <= 0) continue;
      if (!neighbours.has(i)) neighbours.set(i, []);
      neighbours.get(i)!.push(index[k + ((j + 1) % 3)]);
    }
  }
  const sum = new T.Vector3(),
    v = new T.Vector3();
  const scratch = new Float32Array(fitted.count * 3);
  for (let pass = 0; pass < 4; pass++) {
    for (const [i, ring] of neighbours) {
      sum.set(0, 0, 0);
      for (const j of ring) sum.add(v.fromBufferAttribute(fitted, j));
      sum
        .normalize()
        .lerp(v.fromBufferAttribute(fitted, i), 0.26)
        .normalize()
        .toArray(scratch, i * 3);
    }
    for (const i of neighbours.keys()) {
      v.fromArray(scratch, i * 3);
      fitted.setXYZ(i, v.x, v.y, v.z);
    }
  }
  const jaw = g.morphAttributes.normal?.[0];
  const position = g.getAttribute('position');
  for (let i = 0; i < fitted.count; i++) {
    if (brush.getZ(i) < 0) original.setXYZ(i, fitted.getX(i), fitted.getY(i), fitted.getZ(i));
    if (!neighbours.has(i)) continue;
    const blend = T.MathUtils.smoothstep(brush.getY(i), 0, 0.14);
    sum.fromBufferAttribute(original, i).lerp(v.fromBufferAttribute(fitted, i), blend).normalize();
    // Bias the long, narrow central throat triangles towards the
    // continuous oval of the neck. Keep relief where the jaw turns.
    const f = brush.getY(i);
    v.set(position.getX(i), 0.005, position.getZ(i) - 0.005).normalize();
    sum.lerp(v, 0.67 * T.MathUtils.smoothstep(f, 0.19, 0.72)).normalize();
    original.setXYZ(i, sum.x, sum.y, sum.z);
    if (jaw) {
      v.fromBufferAttribute(jaw, i).multiplyScalar(1 - blend);
      jaw.setXYZ(i, v.x, v.y, v.z);
    }
  }
  g.setAttribute('normal', original);
}

const portrait = /* glsl */ `
 varying vec3 vPoint,vInk;
 varying vec2 vDetail;
 uniform vec2 uGaze;
 uniform vec3 uSkin, uHair, uIris;
 uniform sampler2D uFibres;
 uniform float uFeminine, uYears, uPart;
 uniform vec4 uTint,uAct;
 ${portraitPaint}
 ${skinPaint}
 vec3 paintFace(vec3 normal){
   vec3 p=vPoint;
   float a=abs(p.x);
   if(vInk.z<-.5){
     // Warm enamel in the shadow of the lips. Darken towards each
     // contact and at the back of the arch, along the lower arch.
     float light=vDetail.y*(1.-.21*vDetail.x)*(1.-.48*smoothstep(8.,21.,a));
     return vec3(.38,.26,.17)*light*(vInk.z< -1.5?.49:1.);
   }
   if(vInk.z>1.5){
     // The same object-space strand field crosses every UV chart.
     // Keep the distant mesh independent of the fine UV layout.
     vec3 map=vDetail.x<0.?vec3(.5,.5,1.):texture2D(uFibres,vDetail).rgb;
     vec2 fibres=map.rg-.5;
     vec3 pigment=uHair;
     if(uTint.w>.5){
       if(vInk.z<3.5){
         // Follow a lock up from the temple. Taper the silver into
         // the crown and use the painted fibres to break up its edges.
         float lock=p.x-uTint.x*(1.-.012*(p.y-55.))+fibres.x*13.+fibres.y*5.;
         float white=spot(vec2(lock,p.y-69.),vec2(10.,60.))*smoothstep(18.,60.,p.z);
         float temple=smoothstep(40.,74.,a)*(1.-smoothstep(7.,76.,p.y));
         pigment=mix(pigment*(1.-.65*uYears),vec3(.62,.56,.45),max(white*.21,temple*uYears*.53));
       }else if(vInk.z<4.5){
         pigment*=.94-.44*uYears;
       }
     }
     if(uPart>.5 && vInk.z<3.5){
       float division=(1.-smoothstep(0.,5.,abs(p.x+1.7*fibres.x)))*smoothstep(6.,51.,p.z)*smoothstep(38.,63.,p.y);
       pigment*=1.-.54*division;
     }
     vec3 locks=portraitHair(normal,fibres,pigment,vInk.z,vInk.x);
     // Blue encodes distance from the skin to the hair surface in 7 mm.
     // The filaments break up the edge without transparent polygons.
     float width=vInk.z<3.5?.72:vInk.z<4.5?.19:.55;
     float edge=1.-smoothstep(-.14,width,map.b+.39*fibres.r+.18*fibres.g);
     vec3 root=uSkin*vec3(.38,.141,.070);
     return mix(locks,root,edge*(vInk.z<3.5?.64:.45));
   }
   if(vInk.z>.5)return paintEye(vDetail,uGaze,uIris,vec3(.69,.565,.44),1.,.69);
   vec2 xy=vec2(a,p.y+uFeminine*7.);
   float front=smoothstep(54.,86.,p.z);
   float cheek=spot(xy-vec2(46.,-24.),vec2(32.,21.))*front;
   float nose=smoothstep(111.,136.,p.z)*(1.-smoothstep(10.,21.,a));
   float ear=smoothstep(62.,77.,a)*(1.-smoothstep(9.,41.,abs(p.z)));
   float socket=spot(xy-vec2(31.,0.),vec2(28.,21.))*front;
   // Follow the two peaks of the upper lip, with a softer lower edge.
   float line=xy.y+69.-9.*uFeminine-.004*a*a;
   float bow=spot(vec2(a-5.,line-4.),vec2(6.,4.));
   float lip=spot(vec2(a,line-1.4*bow),vec2(28.,10.))*front;
   float chin=spot(xy-vec2(0.,-85.),vec2(60.,45.))*front;
   vec3 skin=vec3(.68,.292,.139);
   skin=mix(skin,vec3(.61,.127,.064),.31*cheek+.61*nose+.58*ear);
   skin=mix(skin,vec3(.35,.116,.079),(.49-.26*uFeminine)*chin);
   skin=mix(skin,vec3(.49,.105,.076),(.72+.18*uFeminine)*lip);
   skin=mix(skin,vec3(.37,.135,.082),.54*socket);
   skin=mix(skin,vec3(.023,.005,.006),.93*sqrt(clamp(vDetail.y,0.,1.)));
   // Thin short roots continue onto the skin. Keep the positive lid mask intact.
   skin=mix(skin,uHair*.53,.46*clamp(-vDetail.y,0.,1.));
   float shade=1.-pow(1.-clamp(vDetail.x,0.,1.),2.);
   skin*=mix(vec3(1.),vec3(.34,.17,.18),shade);
   // A flush on the apple of the cheek. Keep the cluster of freckles
   // asymmetric and anchored to the skin as the character smiles.
   skin*=1.+uTint.z*(cheek+.4*nose)*vec3(.04,-.14,-.10);
   if(uTint.y>.5 && cheek>0.){
     vec2 q=vec2(p.x,xy.y);
     float dots=spot(q-vec2(34.,-24.),vec2(1.8,1.5))+spot(q-vec2(42.,-20.),vec2(2.2,1.9))
       +spot(q-vec2(46.,-26.),vec2(1.6))+spot(q-vec2(52.,-22.),vec2(1.3))
       +spot(q-vec2(-40.,-23.),vec2(1.8))+spot(q-vec2(-48.,-26.),vec2(2.1,1.8))
       +spot(q-vec2(-51.,-19.),vec2(1.6));
     skin*=1.-.23*dots*cheek;
   }
   if(uFeminine>.5){
     // Lift the cheek light and fold a shadow beside the moving mouth.
     float cheekLift=spot(xy-vec2(39.,-26.),vec2(23.,14.))*front;
     float fold=spot(xy-vec2(28.+.52*(xy.y+55.),-54.),vec2(5.,15.))*front;
     skin*=1.+max(0.,uAct.y)*(cheekLift*vec3(.21,.09,.035)-.22*fold);
     skin*=1.-.19*max(0.,-uAct.x)*spot(xy-vec2(9.,12.),vec2(8.,12.))*front;
   }
   float neck=(1.-smoothstep(46.,90.,p.z))*(1.-smoothstep(-141.,-74.,p.y));
   float tendon=spot(vec2(a-(36.+.34*(p.y+117.)),p.y+140.),vec2(16.,56.));
   float collar=1.-smoothstep(-193.,-151.,p.y+max(p.z,0.)*.36);
   skin*=1.-neck*(.16+.25*smoothstep(-171.,-89.,p.y)+.24*collar-.065*tendon);
   skin*=uSkin*(1.-uYears*.18*socket);
   return mix(skin,vec3(.026,.005,.006),vInk.x);
 }
`;

interface Appearance {
  persona: Look;
  balanced: boolean;
  skin: T.Color;
  hair: T.Color;
  years: number;
  beard: number;
  covered: boolean;
  youth: boolean;
  seed: number;
}

export class SculptedPortrait {
  readonly face: T.SkinnedMesh<T.BufferGeometry, T.MeshStandardMaterial>;
  private gaze = new T.Vector2();
  private lips = new T.Vector2();
  private acting = new T.Vector4();
  private readonly female: boolean;
  private readonly warmth: number;
  private readonly questioning: number;
  private data: Kit;
  private bias: number;
  private lid: number;
  private smile: number;
  private emphasis: number;
  constructor(
    rig: Rig,
    readonly family: string,
    style: Appearance,
  ) {
    const entry = (this.data = library.get(family)!);
    const guard = family === 'ansprand';
    this.female = rig.female;
    const design = portraitFor(style.persona, style.seed);
    [this.lid, this.smile, this.bias, this.emphasis] = guard ? [0.05, 0.15, 0.21, 1] : design.acting;
    // Positive values let the cheek rise, negative ones tighten the
    // corners. The lamp bearer challenges, the mother searches the crowd.
    const part = style.persona.portrait;
    this.warmth =
      part === 'mother' ? -0.54 : part === 'lamp' ? -0.27 : T.MathUtils.clamp((this.smile - 0.11) * 3.3, -0.45, 1);
    this.questioning =
      part === 'lamp'
        ? -1
        : part === 'mother'
          ? 0.91
          : (this.bias > 0 ? 1 : -1) * (0.38 + 1.8 * Math.abs(this.bias));
    const { face, features, hair, eye, streak, freckles, flush } = design;
    // Offset from the Blender occipital pivot. Both detail levels share
    // the rig proportions and the shader paints in the original eye frame.
    const seat = new T.Vector2(rig.rest.Head.y - (rig.female ? 1.567 : 1.58), rig.rest.Head.z - 0.009);
    bind(entry.near, rig, seat);
    bind(entry.far, rig, seat);
    const mat = withAtmos(new T.MeshStandardMaterial({ roughness: 1 }));
    const init = mat.onBeforeCompile;
    mat.onBeforeCompile = (s, r) => {
      init.call(mat, s, r);
      Object.assign(s.uniforms, {
        uPaper: { value: stock },
        uFrame: { value: guard ? new T.Vector4(0, 0, 0, 0) : new T.Vector4(...face) },
        uFeatures: { value: guard ? new T.Vector4(0, 0, 0, 0) : new T.Vector4(...features) },
        uPart: { value: style.persona.parted || guard ? 1 : 0 },
        uGroom: { value: guard ? new T.Vector4(0, 0, 0, 0) : new T.Vector4(...hair) },
        uTint: {
          value: new T.Vector4(
            guard ? 200 : (streak ?? 200),
            !guard && freckles ? 1 : 0,
            guard ? 0 : (flush ?? 0),
            guard ? 0 : 1,
          ),
        },
        uGaze: { value: this.gaze },
        uLips: { value: this.lips },
        uAct: { value: this.acting },
        uSeat: { value: seat },
        uHair: { value: guard ? new T.Color(0.207, 0.058, 0.029) : style.hair },
        uFibres: { value: entry.fibres },
        uIris: { value: guard ? new T.Color(0.138, 0.315, 0.42) : new T.Color(eye) },
        uSkin: { value: guard ? new T.Color(1, 1, 1) : style.skin },
        uFeminine: { value: family.startsWith('w_') ? 1 : 0 },
        uYears: { value: style.years },
        uFit: {
          value: new T.Vector3(style.covered ? 1 : style.balanced ? -1 : 0, +style.youth, guard ? 6 : style.beard),
        },
      });
      s.vertexShader = s.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
       attribute vec3 _brush;uniform vec4 uFrame,uFeatures,uGroom,uAct;uniform float uFeminine,uPart;uniform vec3 uFit;uniform vec2 uLips;uniform vec2 uSeat;varying vec3 vPoint,vInk;varying vec2 vDetail;`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
       vPoint=1000.*(position-vec3(0.,1.627,0.)-vec3(0.,uSeat)*(1.-_brush.y));vInk=_brush;vDetail=uv;
       // The short cut exposes skin formerly under the long locks.
       if(_brush.z==0. && uPart>.5 && vPoint.z<0.){
         vDetail*=smoothstep(-68.,-31.,vPoint.y);
       }
       if(_brush.z<.5 && uv.y<0.){
         if(uv.y<-1.5)vDetail.y=uFit.z>5.5?uv.y+2.:0.;
         else if(uFit.x>.5)vDetail.y=0.;
       }
       float above=smoothstep(-113.,-53.,vPoint.y);
       transformed.x*=1.+above*(uFit.y*.077);
       transformed.y+=above*(uFit.y*.007);
       // All regions use the same coordinate field, including the oral
       // cavity and beard. Leave the neck ring and eye closures intact.
       float a=abs(vPoint.x);
       float front=smoothstep(25.,80.,vPoint.z);
       float lower=front*smoothstep(24.,76.,-vPoint.y);
       float cheek=front*(1.-smoothstep(3.,30.,abs(a-46.)))*smoothstep(6.,26.,-vPoint.y)
         *(1.-smoothstep(26.,54.,-vPoint.y));
       float tip=(1.-smoothstep(3.,20.,a))*(1.-smoothstep(4.,30.,abs(vPoint.y+35.)))*front;
       float jaw=lower*(1.-smoothstep(100.,147.,-vPoint.y));
       float chin=lower*smoothstep(65.,98.,-vPoint.y)*(1.-smoothstep(114.,160.,-vPoint.y));
       float lips=front*(1.-smoothstep(22.,43.,a))*(1.-smoothstep(6.,24.,abs(vPoint.y+66.)));
       transformed.x*=1.+above*.005*uFrame.x+.001*(jaw*uFrame.y*5.5+step(-.5,_brush.z)*lips*uFeatures.w*8.);
       transformed.x+=.00075*sign(vPoint.x)*cheek*uFrame.w;
       transformed.y+=.001*(.41*uFeatures.y*tip-.43*uFrame.z*chin);
       transformed.z+=.001*(.52*uFeatures.x*tip+.45*uFrame.w*cheek+.18*uFrame.z*chin);
       if(_brush.z>3.5 && _brush.z<4.5){
         transformed.y+=.0006*uFeatures.z*(smoothstep(10.,44.,a)*2.-1.);
       }
       if(_brush.z>4.5 && _brush.z<5.5){
         float end=smoothstep(12.,36.,a);
         transformed.y+=.00038*uGroom.w*end;
         transformed.x*=1.+.005*abs(uGroom.w)*end;
         transformed.z+=.00025*abs(uGroom.w)*end;
       }
       // Keep both helmets and the padded head-ring for the jar fitted.
       if(_brush.z>1.5 && _brush.z<3.5 && abs(uFit.x)<.5){
         // Settle the outer locks onto the skull without moving roots,
         // the coil below the occiput, or the short hair around the ear.
         float crown=smoothstep(30.,100.,vPoint.y);
         float side=smoothstep(56.,91.,a)*smoothstep(10.,62.,vPoint.y);
         float excess=max(0.,length(vPoint*vec3(1.36,1.,1.04))-124.);
         transformed.y+=.001*crown*(.10*uGroom.y+.002*uGroom.x*vPoint.x-.36*excess);
         transformed.x+=.001*(crown*uGroom.x*.13+sign(vPoint.x)*side*(uGroom.z*.1-5.5-.31*excess));
         transformed.z-=.00032*crown*front*excess;
         // Paul IV.22, an older fashion kept by some retainers. Open
         // the part at the brow and taper the hair high on the nape.
         if(uPart>.5){
           float rear=smoothstep(12.,69.,-vPoint.z)*(1.-smoothstep(-47.,40.,vPoint.y));
           transformed.z+=.012*rear;
           transformed.y+=.023*rear;
           float part=(1.-smoothstep(0.,27.,a))*smoothstep(10.,61.,vPoint.z)*crown;
           transformed.x+=.002*part*clamp(vPoint.x*.14,-1.,1.);
           transformed.z-=.003*part;
           transformed.y-=.001*part;
           float temple=smoothstep(46.,78.,a)*smoothstep(6.,49.,vPoint.z)*(1.-crown);
           transformed.y-=.014*temple;
         }
       }
       #ifdef USE_MORPHTARGETS
       if(uFeminine>.5 && front>0. && _brush.z>=0.){
         // AU1/4. Move the medial brow and its supporting skin together.
         float inside=(1.-smoothstep(14.,36.,a))*smoothstep(1.,9.,a);
         float ridge=_brush.z>3.5 && _brush.z<4.5 ? 1. :
           smoothstep(-1.,9.,vPoint.y)*(1.-smoothstep(15.,36.,vPoint.y));
         transformed.y+=.0035*inside*ridge*front*uAct.x;
         transformed.x+=.0028*sign(vPoint.x)*inside*ridge*front*min(0.,uAct.x);
         // AU6/12/15. Roll the cheeks up and out. Carry the oral cavity
         // with both corners, even through a rounded vowel.
         float apple=(1.-smoothstep(4.,26.,abs(a-38.)))*smoothstep(14.,31.,-vPoint.y)
           *(1.-smoothstep(31.,59.,-vPoint.y))*front;
         float corner=(1.-smoothstep(3.,20.,abs(a-23.)))*(1.-smoothstep(4.,21.,abs(vPoint.y+66.)))*front;
         transformed.z+=.0036*apple*uAct.y;
         transformed.y+=.0037*apple*uAct.y+.002*corner*(uAct.y+sign(vPoint.x)*uAct.z);
         transformed.x+=.002*sign(vPoint.x)*corner*uAct.y;
         transformed.z+=.0025*lips*uAct.w;
       }
       // Draw the corners in and the lips forward on rounded vowels.
       // Include the moustache and oral cavity in the same falloff.
       if(vPoint.z>70. && vPoint.y<-33. && _brush.z>=0.){
         vec2 d=vec2(vPoint.x/41.,(vPoint.y+68.)/27.);
         float mouth=1.-smoothstep(.10,1.,dot(d,d));
         transformed.x-=.17*mouth*uLips.x*position.x;
         transformed.z+=.003*mouth*uLips.x;
         transformed.y+=.000043*mouth*uLips.y*vPoint.x;
       }
       #endif
       // Compress the locks beneath a cap without moving skin or ears.
       if(uFit.x>.5 && _brush.z>1.5 && _brush.z<3.5){
         float f=smoothstep(-32.,23.,vPoint.y);
         transformed.xz-=.285*f*(transformed.xz-vec2(0.,uSeat.y));
         transformed.y-=max(0.,vPoint.y)*f*.00027;
       }`,
        );
      // Each whisker island carries a constant region ID. Cull whole
      // islands before rasterisation without duplicating morph buffers.
      s.vertexShader = s.vertexShader.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        if(_brush.z>uFit.z+.5) gl_Position=vec4(2.,2.,2.,1.);`,
      );
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
       ${portrait}`,
        )
        .replace(
          '#include <opaque_fragment>',
          `
        vec3 colour=paintFace(normal);
        float hair=step(1.5,vInk.z);
        float eyes=step(.5,vInk.z)-hair;
        float occlusion=vInk.x;
        if(vInk.z<.5){
          // Skin is diffuse. Keep the eyes' wet catchlights and directional
          // hair strokes off the cheeks, neck and lips.
          vec3 up=inverseTransformDirection(normal,viewMatrix);
          float sky=smoothstep(-.72,.76,up.y);
          vec3 fill=mix(vec3(.128,.073,.060),vec3(.235,.218,.254),sky);
          vec3 bounce=reflectedLight.indirectDiffuse*vec3(.88,.77,.72);
          vec3 light=fill+bounce+.88*reflectedLight.directDiffuse;
          outgoingLight=skinTone(colour,vPoint*.001)*light;
        }else{
          ${portraitLight}
        }
        #include <opaque_fragment>`,
        );
    };
    mat.customProgramCacheKey = () => 'sculpted-resident';
    const mesh = (this.face = new T.SkinnedMesh(entry.near, mat));
    mesh.frustumCulled = false;
    rig.root.add(mesh);
    mesh.bind(rig.skeleton, new T.Matrix4());
  }
  tick(m: Movement, distance: number, blink: number) {
    const mesh = this.face;
    const far = distance > (mesh.geometry === this.data.far ? 3.65 : 4.15);
    mesh.geometry = far ? this.data.far : this.data.near;
    if (far) return;
    const w = mesh.morphTargetInfluences!;
    this.gaze.set(m.gazeX, m.gazeY);
    // The sculpt has parted lips at zero. Retract the relative jaw morph
    // slightly at rest, without forcing a smile on every open syllable.
    w[0] = -0.075 + (this.female ? 0.3 : 0.28) * m.mouth;
    const clamp = T.MathUtils.clamp;
    const question = 0.76 * m.question * this.questioning;
    const worry = m.concern;
    const answer = 0.72 * m.feeling * this.warmth;
    const brow = clamp(0.72 * m.brow * this.emphasis + 0.09 * m.question, -0.48, 0.79);
    const smile = this.smile + (0.22 + 0.82 * this.smile) * m.response * this.emphasis - 0.24 * m.round;
    // Relax the lip corners as the jaw opens. The smile morph and cheek
    // lift otherwise pull against the rounded vowel at the same time.
    const cornerWeight = 1 - 0.45 * clamp(m.mouth, 0, 1);
    const lead = clamp(this.bias * (0.76 + 1.35 * brow) + 0.035 * m.gazeX + 0.55 * question, -0.54, 0.54);
    if (this.female) {
      const draw = clamp(0.62 * answer + 0.18 * smile - 0.39 * worry - 0.24 * m.round, -0.85, 0.94);
      const knit = clamp(0.86 * worry - 0.9 * question + 0.53 * answer - 0.24, -0.95, 1);
      this.acting.set(knit, draw * cornerWeight, (0.37 * lead - 0.22 * question) * cornerWeight, m.round);
    }
    this.lips.set(m.round, lead + 0.66 * m.response);
    w[5] = cornerWeight * (this.female ? clamp(0.78 * smile + 0.11 * answer, -0.4, 0.56) : smile);
    w[3] = clamp(brow - 0.12 + lead, -0.8, 1.54);
    w[4] = clamp(brow - 0.12 - lead, -0.8, 1.54);
    // FACS AU6 + AU12. A smile narrows the eyes. The upper lid follows
    // the iris vertically, and both sides still meet at full closure.
    const lid = T.MathUtils.clamp(
      this.lid * 0.82 +
        0.085 * smile -
        0.08 * brow -
        0.055 * m.gazeY +
        0.12 * answer -
        0.09 * m.question -
        0.04 * worry,
      this.female ? 0.1 : 0.06,
      this.female ? 0.49 : 0.43,
    );
    w[1] = T.MathUtils.lerp(Math.max(0, lid - 0.094 * lead), 1, blink);
    w[2] = T.MathUtils.lerp(Math.max(0, lid + 0.094 * lead), 1, blink);
  }
}
