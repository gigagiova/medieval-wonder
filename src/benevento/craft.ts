// Small assemblies have their own local datum. Terrain and masonry displacement
// belong to the foundations, never to the joinery or the wares resting on it.
import * as T from 'three';
import { Builder, rng } from '../builder';
import { fastTerrain, toWorldXZ } from '../displace';
import type { MatName } from '../materials';
import { Acc, Frame } from '../arch/kit';
import { marketFrame } from '../arch/carve';
import { jar, stroke, fuel } from '../arch/workshop';
import { placeProp } from '../props';
import { shared, MAT, makeSurfaceMaterial } from '../materials';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const V = (x:number,y:number,z:number) => new T.Vector3(x,y,z);
const PI = Math.PI;
function rod(a:T.Vector3, b:T.Vector3, radius:number) {
  const dir = b.clone().sub(a);
  return new T.CylinderGeometry(radius,radius,dir.length(),7)
    .applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),dir.normalize()))
    .translate(...a.clone().lerp(b,.5).toArray());
}

export function marketStall(b:Builder, x:number,z:number,yaw:number, i:number) {
  const rand = rng(7300+i);
  const [wx,wz] = toWorldXZ(x,z,[0,0]);
  const datum = b.absY;
  b.absY = fastTerrain(wx,wz);
  const a=new Acc(), c=Math.cos(yaw),sn=Math.sin(yaw);
  const f=Frame.facade(x,z,c,-sn,sn,c);
  // The collision volumes stay inside the bowed frame.
  b.collide(new T.BoxGeometry(2.22,.88,.86).rotateY(yaw).translate(x,.44,z));
  for(const sign of [-1,1])b.collide(new T.CylinderGeometry(.075,.085,2.47,6).translate(...f.p(sign*1.07,1.2,.26).toArray()));
  const hanger=marketFrame(a,f,i);
  // Follow the rim into the bowl. Acc drops the collapsed half of every
  // quad at the poles. A little twist breaks the line of the wickerwork.
  function turned(m:MatName,u:number,y:number,w:number,profile:number[][],n:number) {
    const rings=profile.map(([r,h],k)=>Array.from({length:n},(_,j)=>{
      const t=2*PI*j/n+.061*k;
      const d=r*(1+.038*Math.cos(t*3+i+2*w)+.018*Math.sin(t*5+h));
      return f.p(u+d*Math.cos(t),y+h+d*.024*Math.cos(t*2+u),w+d*Math.sin(t));
    }));
    for(let k=1;k<rings.length;k++) for(let j=0;j<n;j++){
      const l=(j+1)%n,lo=rings[k-1],hi=rings[k];
      a.quad(m,lo[j],hi[j],hi[l],lo[l]);
    }
  }
  const pot=(u:number,q:number,h:number,r:number)=>jar(a,f,u,q,h,r,rand,.89);
  for(let j=0;j<3;j++) pot((j-1)*.52+.03,.252,.27+rand()*.24,.116+rand()*.044);
  if(i%2) {
    for(let j=0;j<5;j++) pot((j-2)*.337,-.181,.16+rand()*.14,.096+rand()*.038);
  } else {
    for(const u of [-.415,.415]) {
      const w=-.182;
      turned('straw',u,.891,w,[[.154,0],[.212,.046],[.25,.124],[.265,.145],[.254,.16],[.232,.154],[.206,.103],[0,.102]],16);
      for(const [h,r] of [[.065,.224],[.132,.256]]){
        turned('wood',u,.891,w,[[r-.012,h-.013],[r+.008,h],[r,h+.009]],16);
      }
      // Apples and the last winter pears. Raised middle layer rests on the
      // inner ring instead of a grid of intersecting polyhedra.
      for(let j=0;j<12;j++) {
        const t=j*PI*.25+(j<8?0:.34),r=j<8?.17:.076;
        const q=u+r*Math.cos(t),v=w+r*Math.sin(t);
        const h=j<8 ? .992 : 1.059;
        if(i===0 || i===4) {
          const pos=f.p(q,h,v),[gx,gz]=toWorldXZ(pos.x,pos.z,[0,0]);
          if(placeProp(null,'food_apple_01',pos.x,h+b.absY-fastTerrain(gx,gz),pos.z,t,1.14,{raw:true})) continue;
        }
        const pear=i===2||i===6;
        const profile=pear
          ? [[0,0],[.044,.009],[.058,.042],[.05,.071],[.029,.096],[.022,.118],[0,.121]]
          : [[0,0],[.045,.012],[.057,.044],[.054,.078],[.032,.095],[0,.09]];
        turned(pear?'leek':'beet',q,h,v,profile,8);
        if(j>=8) stroke(a,'wood',[f.p(q,h+.085,v),f.p(q-.015,h+(pear ? .14 : .109),v+.009)],.006,.004,4);
      }
    }
  }
  const side=i%2?1:-1;
  if(i===2 || i===5) {
    // A small equal-arm balance. A bronze weight holds one pan lower.
    const u=-.48, v=.26;
    stroke(a,'straw',[hanger(u),f.p(u,1.994,v)],.009);
    stroke(a,'bronze',[f.p(u-.292,1.964,v),f.p(u,1.998,v),f.p(u+.292,2.032,v)],.015,.012);
    for(const sign of [-1,1]){
      const x=u+sign*.266,y=1.61+sign*.031;
      for(let j=0;j<3;j++){
        const t=j*PI*2/3;
        stroke(a,'straw',[f.p(x,y+.383,v),f.p(x+.131*Math.cos(t),y+.048,v+.131*Math.sin(t))],.005,.004,4);
      }
      turned('bronze',x,y,v,[[0,0],[.083,.009],[.129,.036],[.14,.052],[.131,.055],[.082,.015],[0,.008]],12);
      if(sign<0)turned('iron',x,y+.008,v,[[.034,0],[.044,.023],[.032,.044],[0,.048]],8);
    }
  } else {
    // Tie the drying herb bundles directly to the beam.
    for(let k=0;k<3;k++){
      const u=side*(.81-.188*k), tie=hanger(u),y=tie.y-.18-.14*rand();
      stroke(a,'straw',[tie,f.p(u,y,.26)],.01,.014);
      for(let j=-1;j<=1;j++){
        const length=.186+.099*rand();
        stroke(a,i%3?'straw':'leek',[f.p(u,y+.033,.26),f.p(u+.015*j,y-.08,.26),
          f.p(u+j*.056,y-length,.27+j*.036)],.009,.033,6);
      }
    }
  }
  for(const [u,w,h] of [[-.57,.13,.72],[.05,.12,.58],[.53,-.11,.53]]) jar(a,f,u,w,h,h*.37,rand);
  if(i%2) fuel(a,f,side*1.54,0,.78,.71,.61,rand);
  else jar(a,f,side*1.49,.08,.91,.294,rand);
  turned('clay',.896,.888,-.271,[[.05,0],[.082,.03],[.07,.065],[.024,.074],[0,.057]],12);
  stroke(a,'clay',[f.p(.896,.935,-.271),f.p(.896,.952,-.375)],.029,.02);
  a.flush(b,false,true);
  if(b.mode!=='collide'){
    // Lamps usually bend with masonry. Here the lamp and its flame
    // share the rigid counter's site transform, down to the wick.
    const wick=f.p(.896,.97,-.375),[lx,lz]=toWorldXZ(wick.x,wick.z,[0,0]);
    b.lamp('oil',wick);
    b.flames[b.flames.length-1].pos.set(lx,b.absY+wick.y,lz);
    b.lamps[b.lamps.length-1].pos.set(lx,b.absY+wick.y+.05,lz);
  }
  b.absY=datum;
}

// One rigid, local-axis assembly. No per-frame mesh rebuild or deformation.
export function millWheel(group:T.Group, x:number, axle:number) {
  const parts:T.BufferGeometry[]=[];
  for(const s of [-1,1]){
    parts.push(new T.TorusGeometry(1.52,.081,6,40).rotateY(PI/2).translate(s*.31,0,0));
    for(let j=0;j<8;j++){
      const angle=j*PI/4;
      parts.push(rod(V(s*.21,0,0),V(s*.31,1.53*Math.sin(angle),1.53*Math.cos(angle)),.064));
    }
  }
  for(let j=0;j<24;j++) parts.push(new T.BoxGeometry(.83,.32,.057).translate(0,1.57,0).rotateX(j*PI/12));
  parts.push(new T.CylinderGeometry(.21,.21,1.06,12).rotateZ(PI/2));
  // Sample the grain in the moving frame. Keep light, weathering and
  // atmospheric extinction in world space.
  const oak=makeSurfaceMaterial(MAT.wood);
  const compile=oak.onBeforeCompile;
  oak.customProgramCacheKey=()=> 'mill-oak';
  oak.onBeforeCompile=(shader,renderer)=>{
    compile.call(oak,shader,renderer);
    shader.vertexShader='varying vec3 vLocal;varying vec3 vNormalLocal;\n'+shader.vertexShader.replace(
      '#include <project_vertex>','#include <project_vertex>\nvLocal=position;vNormalLocal=normal;');
    shader.fragmentShader='varying vec3 vLocal;varying vec3 vNormalLocal;uniform mat4 modelMatrix;\n'+shader.fragmentShader.replace(
      'Smp t = biplanar(p, n);','Smp t=biplanar(vLocal,normalize(vNormalLocal)); t.n=mat3(modelMatrix)*t.n;');
  };
  const wheel=new T.Mesh(mergeGeometries(parts),oak);
  wheel.position.set(x,axle,0);
  wheel.onBeforeRender=()=>{wheel.rotation.x=-shared.uTime.value*.42; wheel.updateMatrixWorld();};
  group.add(wheel);
}
