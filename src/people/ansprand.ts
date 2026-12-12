import * as T from 'three';
import type { ResidentAssets } from './assets';
import { withAtmos } from '../npc/rig';
import type { Look } from '../npc';
import type { Rig, Movement } from './rig';

type Kit = { fibres: T.Texture; near: T.BufferGeometry; far: T.BufferGeometry };
const library = new Map<string, Kit>();
export const families = ['m_young', 'm_mid', 'm_elder', 'w_mid', 'w_young'];

export async function loadPortraits(assets: ResidentAssets, shared: WeakSet<T.BufferGeometry>) {
  await Promise.all([...families, 'ansprand', 'monk'].map((id) => loadProfile(assets, shared, id)));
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
function bind(g: T.BufferGeometry, rig: Rig) {
  if (g.hasAttribute('skinWeight')) return;
  const brush = g.getAttribute('_brush'),
    n = brush.count;
  const weights = new Float32Array(n * 4),
    indices = new Uint16Array(n * 4);
  const joints = ['Head', 'Neck', 'Spine2'].map((k) => rig.joints.indexOf(rig.bones[k]));
  for (let i = 0; i < n; i++) {
    const f = brush.getY(i);
    const head = 1 - T.MathUtils.smoothstep(f, 0, 0.68),
      chest = T.MathUtils.smoothstep(f, 0.28, 0.98);
    indices.set(joints, 4 * i);
    weights.set([head, 1 - head - chest, chest, 0], 4 * i);
  }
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
 float spot(vec2 d,vec2 r) {
   vec2 q=d/r;
   return 1.-smoothstep(0.,1.,dot(q,q));
 }
 vec3 paintEye() {
   // Physical eye shell in lid space. Keep the corneal highlight off
   // the eyelid and let the upper rim cast a warm, soft shadow.
   vec2 q=(vDetail-uGaze)*vec2(.91,1.);
   float r=length(q);
   float width=clamp(fwidth(r),.12,1.);
   float light=1.-smoothstep(-4.,4.,q.y);
   vec3 iris=mix(vec3(.023,.046,.084),uIris,light);
   iris*=.92+.1*sin(21.*atan(q.y,q.x)+r*.9);
   iris=mix(iris,vec3(.012,.018,.032),smoothstep(3.7,5.1,r));
   iris=mix(vec3(.004,.003,.009),iris,smoothstep(2.55-width*.45,2.55+width*.45,r));
   vec3 white=mix(vec3(.80,.664,.49),vec3(.37,.17,.10),smoothstep(5.,14.,r));
   vec3 paint=mix(iris,white,smoothstep(5.2-width*.5,5.2+width*.5,r));
   paint*=1.-.72*smoothstep(-1.,4.,vDetail.y);
   float glint=spot(q-vec2(-1.65,1.75),vec2(1.32,1.17));
   glint+=.6*spot(q-vec2(1.2,2.),vec2(.64));
   return paint + vec3(2.,1.92,1.76)*glint;
 }
 vec3 paintFace(vec3 normal){
   vec3 p=vPoint;
   float a=abs(p.x);
   if(vInk.z>1.5){
     // The same object-space strand field crosses every UV chart.
     // Keep the distant mesh independent of the fine UV layout.
     vec3 map=vDetail.x<0.?vec3(.5,.5,1.):texture2D(uFibres,vDetail).rgb;
     vec2 fibres=map.rg-.5;
     float sheen=dot(normal,normalize(vec3(-.39,.63,.51)));
     float brush=dot(fibres,vec2(.81,.61));
     float grain=smoothstep(.04,.30,brush);
     vec3 locks=uHair*(.84+brush);
     locks+=uHair*(.17+.30*grain)*smoothstep(.36,.99,sheen);
     if(vInk.z>3.5)locks*=vInk.z<4.5?vec3(.56,.53,.60):vec3(.86,.82,.82);
     locks*=1.-.78*vInk.x;
     locks+=vec3(.038,.025,.019)*grain*smoothstep(-.32,.76,sheen)*(1.-vInk.x);
     // Blue encodes distance from the skin to the hair surface in 7 mm.
     // The filaments break up the edge without transparent polygons.
     float width=vInk.z<3.5?.72:vInk.z<4.5?.19:.55;
     float edge=1.-smoothstep(-.14,width,map.b+.39*fibres.r+.18*fibres.g);
     vec3 root=uSkin*vec3(.38,.141,.070);
     return mix(locks,root,edge*(vInk.z<3.5?.64:.45));
   }
   if(vInk.z>.5)return paintEye();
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
  bright: { lid: 0.064, smile: 0.51, brow: 0.13 },
  warm: { lid: 0.155, smile: 0.44, brow: -0.05 },
  dry: { lid: 0.173, smile: 0.09, brow: 0.28 },
  measured: { lid: 0.122, smile: 0.035, brow: -0.09 },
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
    this.lid = guard ? 0 : (rest?.lid ?? 0.06 + style.seed * 0.087);
    this.smile = guard ? 0.15 : (rest?.smile ?? 0.055 + 0.29 * style.seed);
    bind(entry.near, rig);
    bind(entry.far, rig);
    const mat = withAtmos(new T.MeshStandardMaterial({ roughness: 1 }));
    const init = mat.onBeforeCompile;
    mat.onBeforeCompile = (s, r) => {
      init.call(mat, s, r);
      Object.assign(s.uniforms, {
        uGaze: { value: this.gaze },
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
       attribute vec3 _brush;uniform vec4 uFit;varying vec3 vPoint,vInk;varying vec2 vDetail;`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
       vPoint=1000.*(position-vec3(0.,1.627,0.));vInk=_brush;vDetail=uv;
       if(_brush.z<.5 && uv.y<0.){
         if(uv.y<-1.5)vDetail.y=uFit.z>5.5?uv.y+2.:0.;
         else if(uFit.x>.5)vDetail.y=0.;
       }
       float above=smoothstep(-113.,-53.,vPoint.y);
       transformed.x*=1.+above*(uFit.y*.139+uFit.w*.098);
       transformed.y+=above*(uFit.y*.007+uFit.w*.004);
       // Compress the locks beneath a cap without moving skin or ears.
       if(uFit.x>.5 && _brush.z>1.5 && _brush.z<3.5){
         float f=smoothstep(-32.,23.,vPoint.y);
         transformed.xz*=1.-.285*f;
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
        vec3 N=inverseTransformDirection(normal,viewMatrix);
        float facing=abs(dot(normal,normalize(vViewPosition)));
        float tilt=dot(N,normalize(vec3(-.41,.78,.47)));
        float wash=smoothstep(-.48,.54,tilt);
        vec3 hue=mix(vec3(.56,.58,.91),vec3(1.12,1.02,.88),wash);
        vec3 light=hue*(.27+.61*reflectedLight.indirectDiffuse)+.93*reflectedLight.directDiffuse;
        vec3 dye=colour*light;
        float hair=step(1.5,vInk.z);
        float eyes=step(.5,vInk.z)-hair;
        float gloss=pow(max(0.,dot(normal,normalize(vec3(-.38,.47,.76)))),14.);
        dye+=vec3(.087,.044,.024)*gloss*(1.-vInk.x)*(1.-eyes)*(.42+.39*hair);
        float contour=pow(clamp(1.-facing,0.,1.),2.75);
        vec3 edge=mix(vec3(.035,.008,.004),vec3(.061,.109,.178),smoothstep(-.4,.7,N.y-.54*N.x));
        outgoingLight=dye*(.77+.33*wash)+edge*contour*(1.-.95*vInk.x)*(1.-.5*hair);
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
    this.gaze.set(m.gazeX * 0.55, 0.15 + m.gazeY * 0.45);
    w[0] = 0.225 * m.mouth;
    w[1] = w[2] = this.lid + (1 - this.lid) * blink;
    const rise = 0.13 * Math.sin(m.time * 1.72) + m.brow * 0.68;
    w[3] = rise + 0.08 + this.bias;
    w[4] = rise + 0.08 - this.bias;
    w[5] = this.smile + 0.12 * Math.sin(0.94 * m.time) + 0.19 * m.mouth;
  }
}
