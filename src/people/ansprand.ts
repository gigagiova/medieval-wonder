import * as T from 'three';
import type { ResidentAssets } from './assets';
import { withAtmos } from '../npc/rig';
import type { Rig, Movement } from './rig';

type Kit = { near: T.BufferGeometry; far: T.BufferGeometry; study: T.Texture };
let kit: Kit | undefined;
export async function loadGuard(assets: ResidentAssets, shared: WeakSet<T.BufferGeometry>) {
  const [g, study] = await Promise.all([
    assets.model('models/anso/ansprand.json'),
    assets.texture('models/anso/study.webp'),
  ]);
  study.flipY = false;
  study.colorSpace = T.SRGBColorSpace;
  study.anisotropy = 4;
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
  kit = { near: part('Figure'), far: part('Far'), study };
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
 varying vec2 vStudy;
 uniform sampler2D uStudy;
 uniform vec2 uGaze;
 vec3 swatch(vec2 xy){return texture2D(uStudy,xy/vec2(1536.,1024.)).rgb;}
 float backing(vec3 c){return smoothstep(.026,.072,c.b-.64*c.r);}
 vec3 paintFace(){
   vec3 p=vPoint;
   float a=abs(p.x);
   vec2 front=vStudy;
   if(vInk.z>.5&&vInk.z<1.5){
     vec2 iris=vStudy-uGaze;
     vec2 centre=p.x<0.?vec2(195.,368.):vec2(319.,356.);
     vec3 eye=swatch(centre+vec2(3.6,-4.72)*iris);
     float shine=1.-smoothstep(.13,1.2,length(iris-vec2(-1.7,1.3)));
     return eye*1.2+vec3(.61,.47,.32)*shine;
   }
   // Projection coordinates in millimetres remain invariant across poses.
   float ear=smoothstep(61.,75.,a)*(1.-smoothstep(18.,44.,abs(p.z-4.)));
   vec2 side=vec2(823.-p.z*2.25,366.-p.y*2.28);
   side+=ear*vec2(11.,-13.);
   vec2 back=vec2(1291.-p.x*2.38,358.-p.y*2.31);
   if(vInk.z>1.5){
     if(vInk.z>2.5){
       float stroke=sin(vStudy.x*7.+vStudy.y*17.);
       vec3 c=swatch(vec2(1250.+vStudy.y*70.,169.+vStudy.x*119.));
       return mix(c,vec3(.091,.022,.014),.68)*(.24+vStudy.y*.89+.19*stroke);
     }
     vec3 c=swatch(vec2(1285.-p.x*1.47+p.z*.32,235.-p.y*.72+p.z*.37));
     return mix(c,vec3(.061,.015,.011),.68);
   }
   float nape=1.-smoothstep(-64.,-21.,p.z);
   float along=smoothstep(41.,64.,a);
   float neck=(1.-smoothstep(-134.,-80.,p.y))*(1.-smoothstep(40.,74.,p.z));
   // Exclude the painted eye itself from the lid margins. The separate
   // animated shell supplies the visible pupil and highlight.
   vec2 centre=p.x<0.?vec2(195.,368.):vec2(319.,356.);
   vec2 offset=front-centre;
   float socket=1.-smoothstep(.79,1.22,length(offset/vec2(47.,32.)));
   float paintLid=smoothstep(53.,76.,p.z)*socket;
   side.y=min(side.y,680.);
   back.y=mix(back.y,clamp(634.-p.y*.56,674.,736.),neck);
   back.y=min(back.y,696.);
   // The profile study includes the bridge and far moustache. Keep
   // those features on the frontal projection only.
   side.x+=42.*smoothstep(22.,86.,p.z)*(1.-smoothstep(-44.,-20.,p.y));
   side.x+=31.*smoothstep(31.,89.,p.z)*smoothstep(-49.,-15.,p.y);
   float turn=mix(along,smoothstep(19.,50.,a),neck);
   turn=max(turn,1.-smoothstep(-9.,35.,p.z));
   turn=mix(turn,smoothstep(20.,43.,a),neck);
   vec3 f=swatch(clamp(front,vec2(4.,82.),vec2(475.,815.)));
   vec3 s=swatch(clamp(side,vec2(489.,83.),vec2(1036.,779.)));
   vec3 b=swatch(clamp(back,vec2(1055.,77.),vec2(1529.,779.)));
   vec3 eyelid=mix(vec3(.116,.028,.017),vec3(.48,.167,.063),smoothstep(-5.,22.,abs(offset.y)));
   f=mix(f,eyelid,paintLid);
   s=mix(s,f,backing(s));f=mix(f,s,backing(f));
   b=mix(b,vec3(.115,.047,.021),backing(b));
   vec3 c=mix(mix(f,s,turn),b,nape);
   float mouth=smoothstep(-90.,-69.,p.y)*(1.-smoothstep(-48.,-30.,p.y));
   c=mix(c,vec3(.034,.009,.008),mouth*smoothstep(127.,144.,p.z));

   float throat=(1.-smoothstep(-137.,-80.,p.y))*(1.-smoothstep(44.,75.,p.z));
   vec3 skin=swatch(vec2(248.+p.x*1.26,680.-p.y*.128));
   c=mix(c,mix(vec3(.48,.172,.092),skin,.43)*(.88-.35*smoothstep(-147.,-82.,p.y)),throat);
   c=mix(c,vec3(.021,.004,.005),vInk.x);
   return c*(1.-.21*neck);
 }`;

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
    const mat = withAtmos(new T.MeshStandardMaterial({ roughness: 1, side: T.DoubleSide }));
    const init = mat.onBeforeCompile;
    mat.onBeforeCompile = (s, r) => {
      init.call(mat, s, r);
      Object.assign(s.uniforms, {
        uStudy: { value: entry.study },
        uGaze: { value: this.gaze },
      });
      s.vertexShader = s.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
       attribute vec3 _brush;varying vec3 vPoint,vInk;varying vec2 vStudy;`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
       vPoint=1000.*(position-vec3(0.,1.627,0.));vInk=_brush;vStudy=uv;`,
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
        float wash=smoothstep(-.18,.32,tilt);
        vec3 hue=mix(vec3(.56,.58,.91),vec3(1.12,1.02,.88),wash);
        vec3 light=hue*(.41+.66*reflectedLight.indirectDiffuse)+.67*reflectedLight.directDiffuse;
        vec3 dye=colour*light;
        float contour=pow(1.-facing,2.75);
        vec3 edge=mix(vec3(.035,.008,.004),vec3(.085,.158,.26),smoothstep(-.4,.7,N.y-.54*N.x));
        outgoingLight=dye*(.89+.18*wash)+edge*contour;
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
    w[0] = 0.265 * m.mouth;
    w[1] = blink;
    w[2] = blink;
    const rise = 0.13 * Math.sin(m.time * 1.72) + m.brow * 0.68;
    w[3] = rise + 0.29;
    w[4] = rise - 0.13;
    w[5] = 0.15 + 0.12 * Math.sin(0.94 * m.time) + 0.19 * m.mouth;
  }
}
