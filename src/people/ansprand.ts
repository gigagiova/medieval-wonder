import * as T from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { withAtmos } from '../npc/rig';
import type { Rig, Movement } from './rig';
import { stock, paperGLSL } from './paper';

type Kit = { near: T.BufferGeometry; far: T.BufferGeometry; study: T.Texture };
let kit: Kit | undefined;
export async function loadGuard(get: (url: string) => Promise<GLTF>, shared: Set<T.BufferGeometry>) {
  const [g, study] = await Promise.all([
    get('./models/anso/ansprand.json'),
    new T.TextureLoader().loadAsync('./models/anso/study.webp'),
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
     vec2 centre=p.x<0.?vec2(180.,397.):vec2(331.,394.);
     vec3 eye=swatch(centre+vec2(2.51,-2.41)*iris);
     float shine=1.-smoothstep(.13,1.2,length(iris-vec2(-1.7,1.3)));
     return eye*1.35+vec3(.61,.47,.32)*shine;
   }
   // Projection coordinates in millimetres remain invariant across poses.
   float ear=smoothstep(61.,75.,a)*(1.-smoothstep(18.,44.,abs(p.z-4.)));
   vec2 side=vec2(831.-p.z*2.33,394.-p.y*2.43);
   side+=ear*vec2(11.,-13.);
   vec2 back=vec2(1291.-p.x*2.38,387.-p.y*2.39);
   if(vInk.z>1.5){
     if(vInk.z>2.5){
       vec3 wisps=swatch(vStudy);
       if(wisps.b>.49*wisps.r+.024 || wisps.r>.35)discard;
       return mix(wisps,vec3(.039,.016,.009),.14);
     }
     float high=smoothstep(43.,106.,p.y);
     float curl=1.-smoothstep(-35.,41.,p.y);
     // Keep each sample within the hair of its respective study.
     front=vec2(253.+p.x*2.48,368.-p.y*2.10);
     front.x+=sign(p.x)*(1.-high)*24.;
     side=vec2(825.-p.z*2.05,365.-p.y*1.94);
     side.x=mix(side.x,911.-p.z*.96,curl);
     side.y-=18.*(1.-high);
     side.y+=sin(p.z*.132+p.y*.051)*8.*curl;
     vec2 crownUV=vec2(1288.-p.x*1.69,242.+p.z*1.08);
     back=mix(back,crownUV,.27*curl);
     vec3 f=swatch(clamp(front,vec2(2.,65.),vec2(492.,677.)));
     vec3 s=swatch(clamp(side,vec2(502.,67.),vec2(1043.,657.)));
     vec3 b=swatch(clamp(back,vec2(1046.,68.),vec2(1533.,674.)));
     float latitude=clamp((p.z-4.)/110.,-1.,1.);
     float wf=smoothstep(.38,.76,latitude),wb=smoothstep(.29,.78,-latitude);
     float cap=smoothstep(84.,119.,p.y);
     vec3 crown=swatch(crownUV);
     vec3 lock=mix(mix(s,f,wf),b,wb);
     float bare=smoothstep(.10,.225,lock.r)*(1.-high);
     lock=mix(lock,crown,max(cap*.86,bare));
     if(backing(lock)>.52)discard;
     return mix(lock,vec3(.045,.021,.014),backing(lock));
   }
   float nape=1.-smoothstep(-64.,-21.,p.z);
   float along=smoothstep(42.,69.,a);
   float neck=(1.-smoothstep(-130.,-97.,p.y))*(1.-smoothstep(56.,80.,p.z));
   front=mix(front,vec2(253.+p.x*2.07,clamp(577.-1.15*p.y,719.,775.)),neck);
   side.y=min(side.y,716.);
   back.y=mix(back.y,clamp(634.-p.y*.56,674.,736.),neck);
   back.y=min(back.y,735.);
   float turn=mix(along,smoothstep(19.,50.,a),neck);
   turn=max(turn,1.-smoothstep(-10.,9.,p.z));
   turn*=1.-.84*neck;
   vec3 f=swatch(clamp(front,vec2(4.,82.),vec2(475.,815.)));
   vec3 s=swatch(clamp(side,vec2(489.,83.),vec2(1036.,779.)));
   vec3 b=swatch(clamp(back,vec2(1055.,77.),vec2(1529.,779.)));
   s=mix(s,f,backing(s));f=mix(f,s,backing(f));
   b=mix(b,vec3(.115,.047,.021),backing(b));
   vec3 c=mix(mix(f,s,turn),b,nape);
   if(neck>.01){
     vec3 throat=swatch(vec2(241.+p.x*1.64,clamp(615.-p.y*.81,718.,780.)));
     c=mix(c,throat,neck*.62*(1.-nape));
   }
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
        uPaper: { value: stock },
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
       ${paperGLSL}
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
        vec3 hue=mix(vec3(.63,.62,.79),vec3(1.14,1.04,.91),wash);
        vec3 light=hue*(.41+.66*reflectedLight.indirectDiffuse)+.67*reflectedLight.directDiffuse;
        vec3 dye=colour*light;
        outgoingLight=onPaper(dye,vPoint*.001,facing,.88);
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
    w[0] = 0.23 * m.mouth;
    w[1] = blink;
    w[2] = blink;
    const rise = 0.13 * Math.sin(m.time * 1.72) + m.brow * 0.68;
    w[3] = rise + 0.1;
    w[4] = rise - 0.13;
    w[5] = 0.15 + 0.12 * Math.sin(0.94 * m.time) + 0.19 * m.mouth;
  }
}
