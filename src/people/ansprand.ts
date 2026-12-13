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
  await Promise.all([...families.man, ...families.woman, 'ansprand', 'monk'].map((id) => loadProfile(assets, shared, id)));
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
    // The authored nape gradient wraps underneath the jaw. Translate the
    // skull intact, broadening only the lower sides towards the clavicles.
    // The collar ring (f = 1) stays in the shirt's bind space.
    const arc = 4 * f * (1 - f);
    const flare = arc * (f - 0.6) * (rig.female ? 0.24 : 0.15);
    const nape = 0.009 * arc * f * T.MathUtils.smoothstep(-p.getZ(i), 0, 0.045);
    p.setXYZ(i, p.getX(i) * (1 + flare), p.getY(i) + seat.x * (1 - f), p.getZ(i) + seat.y * (1 - f) + nape);
    const head = 1 - T.MathUtils.smoothstep(f, 0, 0.68),
      chest = T.MathUtils.smoothstep(f, 0.28, 0.98);
    indices.set(joints, 4 * i);
    weights.set([head, 1 - head - chest, chest, 0], 4 * i);
  }
  // Preserve the sculpted split normals of the face and hair.
  const original = g.getAttribute('normal');
  g.deleteAttribute('normal');
  g.computeVertexNormals();
  const neck = g.getAttribute('normal');
  for (let i = 0; i < n; i++) {
    if (brush.getY(i) > 0) original.setXYZ(i, neck.getX(i), neck.getY(i), neck.getZ(i));
  }
  g.setAttribute('normal', original);
  g.setAttribute('skinWeight', new T.BufferAttribute(weights, 4));
  g.setAttribute('skinIndex', new T.BufferAttribute(indices, 4));
}

const portrait = /* glsl */ `
 varying vec3 vPoint,vInk;
 varying vec2 vDetail;
 uniform vec2 uGaze;
 uniform vec3 uSkin, uHair, uIris;
 uniform sampler2D uFibres;
 uniform float uFeminine, uYears;
 ${portraitPaint}
 vec3 paintFace(vec3 normal){
   vec3 p=vPoint;
   float a=abs(p.x);
   if(vInk.z>1.5){
     // The same object-space strand field crosses every UV chart.
     // Keep the distant mesh independent of the fine UV layout.
     vec3 map=vDetail.x<0.?vec3(.5,.5,1.):texture2D(uFibres,vDetail).rgb;
     vec2 fibres=map.rg-.5;
     vec3 locks=portraitHair(normal,fibres,uHair,vInk.z,vInk.x);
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
   float nose=smoothstep(115.,142.,p.z);
   float ear=smoothstep(62.,77.,a)*(1.-smoothstep(9.,41.,abs(p.z)));
   float socket=spot(xy-vec2(31.,0.),vec2(28.,21.))*front;
   float lip=spot(xy-vec2(0.,-69.+10.*uFeminine+.009*a*a),vec2(30.,10.))*front;
   float chin=spot(xy-vec2(0.,-85.),vec2(60.,45.))*front;
   vec3 skin=vec3(.68,.292,.139);
   skin=mix(skin,vec3(.61,.127,.064),.47*cheek+.76*nose+.58*ear);
   skin=mix(skin,vec3(.35,.116,.079),.58*chin);
   skin=mix(skin,vec3(.41,.088,.055),(.76+.18*uFeminine)*lip);
   skin=mix(skin,vec3(.322,.104,.060),.76*socket);
   skin=mix(skin,vec3(.023,.005,.006),.93*sqrt(clamp(vDetail.y,0.,1.)));
   // Thin short roots continue onto the skin. Keep the positive lid mask intact.
   skin=mix(skin,uHair*.53,.46*clamp(-vDetail.y,0.,1.));
   float shade=1.-pow(1.-clamp(vDetail.x,0.,1.),2.);
   skin*=mix(vec3(1.),vec3(.34,.17,.18),shade);
   float neck=(1.-front)*(1.-smoothstep(-136.,-77.,p.y));
   float tendon=spot(vec2(a-(36.+.34*(p.y+117.)),p.y+140.),vec2(11.,56.));
   float collar=1.-smoothstep(-193.,-151.,p.y+max(p.z,0.)*.36);
   skin*=1.-neck*(.19+.31*smoothstep(-168.,-84.,p.y)+.32*collar-.11*tendon);
   skin*=uSkin*(1.-uYears*.26*socket);
   return mix(skin,vec3(.026,.005,.006),vInk.x);
 }
`;

const expressions = {
  bright: { lid: 0.21, smile: 0.39, brow: 0.13 },
  warm: { lid: 0.245, smile: 0.32, brow: -0.05 },
  dry: { lid: 0.29, smile: 0.09, brow: 0.28 },
  measured: { lid: 0.26, smile: 0.035, brow: -0.09 },
};
interface Appearance {
  manner?: Look['manner'];
  skin: T.Color;
  hair: T.Color;
  iris: T.Color;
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
  private data: Kit;
  private bias: number;
  private lid: number;
  private smile: number;
  constructor(
    rig: Rig,
    readonly family: string,
    style: Appearance,
  ) {
    const entry = (this.data = library.get(family)!);
    const guard = family === 'ansprand';
    const rest = style.manner && expressions[style.manner];
    this.bias = guard ? 0.21 : (rest?.brow ?? (style.seed - 0.5) * 0.38);
    // Male eye openings have a taller blink displacement in the sculpt.
    const lid = rest?.lid ?? 0.18 + style.seed * 0.1;
    this.lid = guard ? 0.05 : lid - (rig.female ? 0.025 : 0.085);
    this.smile = guard ? 0.15 : (rest?.smile ?? 0.055 + 0.29 * style.seed);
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
        uGaze: { value: this.gaze },
        uLips: { value: this.lips },
        uSeat: { value: seat },
        uHair: { value: guard ? new T.Color(0.207, 0.058, 0.029) : style.hair },
        uFibres: { value: entry.fibres },
        uIris: { value: guard ? new T.Color(0.138, 0.315, 0.42) : style.iris },
        uSkin: { value: guard ? new T.Color(1, 1, 1) : style.skin },
        uFeminine: { value: family.startsWith('w_') ? 1 : 0 },
        uYears: { value: style.years },
        uFit: {
          value: new T.Vector4(
            +style.covered,
            +style.youth,
            guard ? 6 : style.beard,
            guard ? 0 : style.seed - 0.5,
          ),
        },
      });
      s.vertexShader = s.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
       attribute vec3 _brush;uniform vec4 uFit;uniform vec2 uLips;uniform vec2 uSeat;varying vec3 vPoint,vInk;varying vec2 vDetail;`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
       vPoint=1000.*(position-vec3(0.,1.627,0.)-vec3(0.,uSeat)*(1.-_brush.y));vInk=_brush;vDetail=uv;
       if(_brush.z<.5 && uv.y<0.){
         if(uv.y<-1.5)vDetail.y=uFit.z>5.5?uv.y+2.:0.;
         else if(uFit.x>.5)vDetail.y=0.;
       }
       float above=smoothstep(-113.,-53.,vPoint.y);
       transformed.x*=1.+above*(uFit.y*.139+uFit.w*.098);
       transformed.y+=above*(uFit.y*.007+uFit.w*.004);
       #ifdef USE_MORPHTARGETS
       // Draw the corners in and the lips forward on rounded vowels.
       // Include the moustache and oral cavity in the same falloff.
       if(vPoint.z>70. && vPoint.y<-33.){
         vec2 d=vec2(vPoint.x/41.,(vPoint.y+68.)/27.);
         float mouth=1.-smoothstep(.10,1.,dot(d,d));
         transformed.x-=.24*mouth*uLips.x*position.x;
         transformed.z+=.003*mouth*uLips.x;
         transformed.y+=.000065*mouth*uLips.y*vPoint.x;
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
        ${portraitLight}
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
    w[0] = -0.075 + 0.28 * m.mouth;
    const smile = this.smile + (0.27 + this.smile) * m.response - 0.24 * m.round;
    const lead = this.bias * (0.76 + 1.35 * m.brow) + 0.035 * m.gazeX;
    this.lips.set(m.round, lead + 0.66 * m.response);
    w[5] = smile;
    w[3] = m.brow - 0.12 + lead;
    w[4] = m.brow - 0.12 - lead;
    // FACS AU6 + AU12. A smile narrows the eyes. The upper lid follows
    // the iris vertically, and both sides still meet at full closure.
    const lid = T.MathUtils.clamp(this.lid + 0.1 * smile - 0.08 * m.brow - 0.055 * m.gazeY, 0.03, 0.43);
    w[1] = T.MathUtils.lerp(lid - 0.094 * lead, 1, blink);
    w[2] = T.MathUtils.lerp(lid + 0.094 * lead, 1, blink);
  }
}
