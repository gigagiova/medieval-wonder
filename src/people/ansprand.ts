import * as T from 'three';
import type { ResidentAssets } from './assets';
import { withAtmos } from '../npc/rig';
import type { Rig, Movement } from './rig';

type Kit = { near: T.BufferGeometry; far: T.BufferGeometry };
let kit: Kit | undefined;
export async function loadGuard(assets: ResidentAssets, shared: WeakSet<T.BufferGeometry>) {
  const g = await assets.model('models/anso/ansprand.json');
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
  kit = { near: part('Figure'), far: part('Far') };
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
   vec3 iris=mix(vec3(.023,.046,.084),vec3(.138,.315,.42),light);
   iris*=.92+.1*sin(21.*atan(q.y,q.x)+r*.9);
   iris=mix(iris,vec3(.012,.018,.032),smoothstep(3.7,5.1,r));
   iris=mix(vec3(.004,.003,.009),iris,smoothstep(2.55-width*.45,2.55+width*.45,r));
   vec3 white=mix(vec3(.87,.72,.51),vec3(.37,.17,.10),smoothstep(5.,14.,r));
   vec3 paint=mix(iris,white,smoothstep(5.2-width*.5,5.2+width*.5,r));
   paint*=1.-.72*smoothstep(-1.,4.,vDetail.y);
   float glint=spot(q-vec2(-1.65,1.75),vec2(1.32,1.17));
   glint+=.6*spot(q-vec2(1.2,2.),vec2(.64));
   return paint + vec3(2.,1.92,1.76)*glint;
 }
 vec3 paintFace(){
   vec3 p=vPoint;
   float a=abs(p.x);
   if(vInk.z>1.5){
     float t=vDetail.x;
     float comb=vDetail.y;
     // Bend fine strokes with the lock. Fade them out when a pixel
     // covers several ridges, especially at the street distance.
     float curl=.52+.48*sin(t*3.14159);
     float strokes=comb*16.+4.*t;
     float fine=1.-smoothstep(.8,3.4,fwidth(strokes));
     float streak=.94+.15*cos(strokes*.49)+fine*(.14*sin(strokes)+.12*sin(strokes*2.26));
     vec3 chestnut=mix(vec3(.031,.007,.01),vec3(.207,.058,.029),curl);
     if(vInk.z<2.5){
       float wave=sin(.29*p.x+.09*p.z+.05*p.y);
       chestnut=vec3(.071,.016,.014)*(.81+.2*wave);
     }
     if(vInk.z>3.5)chestnut*=vec3(.53,.53,.64);
     return chestnut*streak*(1.-.92*vInk.x);
   }
   if(vInk.z>.5)return paintEye();
   vec2 xy=vec2(a,p.y);
   float front=smoothstep(54.,86.,p.z);
   float cheek=spot(xy-vec2(46.,-24.),vec2(32.,21.))*front;
   float nose=smoothstep(115.,142.,p.z);
   float ear=smoothstep(62.,77.,a)*(1.-smoothstep(9.,41.,abs(p.z)));
   float socket=spot(xy-vec2(31.,0.),vec2(28.,21.))*front;
   float lip=spot(xy-vec2(0.,-69.+.009*a*a),vec2(30.,10.))*front;
   float chin=spot(xy-vec2(0.,-85.),vec2(60.,45.))*front;
   vec3 skin=vec3(.68,.292,.139);
   skin=mix(skin,vec3(.61,.127,.064),.47*cheek+.76*nose+.58*ear);
   skin=mix(skin,vec3(.35,.116,.079),.58*chin);
   skin=mix(skin,vec3(.333,.073,.041),.85*lip);
   skin=mix(skin,vec3(.322,.104,.060),.76*socket);
   skin=mix(skin,vec3(.023,.005,.006),.93*sqrt(clamp(vDetail.y,0.,1.)));
   float shade=1.-pow(1.-clamp(vDetail.x,0.,1.),2.);
   skin*=mix(vec3(1.),vec3(.34,.17,.18),shade);
   float neck=(1.-front)*(1.-smoothstep(-136.,-77.,p.y));
   skin*=1.-neck*(.27+.27*smoothstep(-166.,-83.,p.y));
   return mix(skin,vec3(.018,.003,.005),vInk.x);
 }
`;

export class Ansprand {
  static get ready() {
    return !!kit;
  }
  readonly face: T.SkinnedMesh<T.BufferGeometry, T.MeshStandardMaterial>;
  private gaze = new T.Vector2();
  private data: Kit;
  constructor(rig: Rig) {
    const entry = (this.data = kit!);
    bind(entry.near, rig);
    bind(entry.far, rig);
    const mat = withAtmos(new T.MeshStandardMaterial({ roughness: 1 }));
    const init = mat.onBeforeCompile;
    mat.onBeforeCompile = (s, r) => {
      init.call(mat, s, r);
      Object.assign(s.uniforms, {
        uGaze: { value: this.gaze },
      });
      s.vertexShader = s.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
       attribute vec3 _brush;varying vec3 vPoint,vInk;varying vec2 vDetail;`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
       vPoint=1000.*(position-vec3(0.,1.627,0.));vInk=_brush;vDetail=uv;`,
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
        vec3 colour=paintFace();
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
    mat.customProgramCacheKey = () => 'ansprand';
    const mesh = (this.face = new T.SkinnedMesh(entry.near, mat));
    mesh.frustumCulled = false;
    rig.root.add(mesh);
    mesh.bind(rig.skeleton, new T.Matrix4());
  }
  tick(m: Movement, distance: number, blink: number) {
    const mesh = this.face;
    const far = distance > (mesh.geometry === this.data.far ? 5.3 : 6);
    mesh.geometry = far ? this.data.far : this.data.near;
    if (far) return;
    const w = mesh.morphTargetInfluences!;
    this.gaze.set(m.gazeX * 0.55, 0.15 + m.gazeY * 0.45);
    w[0] = 0.225 * m.mouth;
    w[1] = blink;
    w[2] = blink;
    const rise = 0.13 * Math.sin(m.time * 1.72) + m.brow * 0.68;
    w[3] = rise + 0.29;
    w[4] = rise - 0.13;
    w[5] = 0.15 + 0.12 * Math.sin(0.94 * m.time) + 0.19 * m.mouth;
  }
}
