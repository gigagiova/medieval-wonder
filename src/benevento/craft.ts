// Small assemblies have their own local datum. Terrain and masonry displacement
// belong to the foundations, never to the joinery or the wares resting on it.
import * as T from 'three';
import { Builder, bothSides, rng } from '../builder';
import { fastTerrain, toWorldXZ } from '../displace';
import type { MatName } from '../materials';
import { arcadeGeo, archRings } from '../shapes';
import { Acc, Frame, box, coppo, voussoirs } from '../arch/kit';
import { placeProp } from '../props';
import { shared, MAT, makeSurfaceMaterial } from '../materials';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const V = (x:number,y:number,z:number) => new T.Vector3(x,y,z);
const PI = Math.PI;
const lathe = (profile: number[][], n = 14) => new T.LatheGeometry(profile.map(([r,h]) => new T.Vector2(r,h)),n);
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
  const add = (m:MatName,g:T.BufferGeometry,solid=false) =>
    b.add(g.rotateY(yaw).translate(x,0,z), m, undefined, solid,true,true);
  const plank = (w:number,h:number,d:number,u:number,v:number,q:number,solid=false) =>
    add('wood',new T.BoxGeometry(w,h,d).translate(u,v,q),solid);
  // The table has a single, continuous collision surface. A narrow trestle
  // footprint keeps the passage at either end clear.
  plank(2.18,.12,.88,0,.8,0,true);
  for(let n=0;n<5;n++) plank(2.2+rand()*.08,.038,.176,0,.872,(n-2)*.18);
  for(const s of [-1,1]) {
    for(const k of [-1,1]) add('wood',rod(V(s*.9,-.2,k*.4),V(s*.9,.8,k*.25),.052),true);
    plank(.09,.1,.84,s*.9,.54,0);
    add('wood',rod(V(s*1.07,-.22,.26),V(s*1.07,2.39,.26),.047),true);
    add('wood',rod(V(s*1.07,1.81,.26),V(s*1.07,2.2,-.38),.031));
    add('wood',rod(V(s*1.07,2.08,-.73),V(s*1.07,2.48,.89),.036));
  }
  plank(2.35,.07,.08,0,2.28,.26);
  // A sagging woven canopy with a folded selvedge and a scalloped hem.
  const awning = new T.PlaneGeometry(2.55,1.8,24,10);
  const p = awning.attributes.position;
  for(let j=0;j<p.count;j++) {
    const u=p.getX(j), q=p.getY(j)+.08;
    const fold=.023*Math.sin(19*u+q+i)+.012*Math.cos(33*u-q*2);
    const dip=Math.max(0,1-u*u/.99)*(.10+.015*i)*Math.abs(q-.26);
    p.setXYZ(j,u,2.32+q*.245+fold-dip-(q<-.75?.15:0),q);
  }
  awning.computeVertexNormals();
  add('cloth',bothSides(awning.toNonIndexed()));
  const pot = (u:number,q:number,h:number,r:number) => {
    const g=lathe([[.56,0],[.59,.08],[.93,.39],[1,.62],[.94,.72],[.48,.86],[.46,.94],[.56,.96],[.56,1],[.39,1],[.36,.9],[.55,.73],[0,.69]])
      .scale(r,h,r).translate(u,.89,q);
    add('clay',g);
    if(h>.32) for(const side of [-1,1]) add('clay',new T.TorusGeometry(.073,.014,5,12)
      .scale(.82,1.14,1).translate(u+side*r*.78,.89+h*.78,q));
  };
  for(let j=0;j<3;j++) pot((j-1)*.49+.04, .19, .28+rand()*.25,.13+rand()*.063);
  if(i%2) {
    for(let j=0;j<5;j++) pot((j-2)*.36,-.18,.16+rand()*.14,.1+rand()*.05);
  } else {
    for(const u of [-.43,.43]) {
      add('straw', lathe([[.19,0],[.28,.12],[.3,.16],[.26,.18],[.22,.14],[0,.13]],16).translate(u,.89,-.14));
      for(let n=0;n<4;n++) add('wood',new T.TorusGeometry(.23+n*.019,.008,4,16).rotateX(PI/2).translate(u,.95+n*.034,-.14));
      for(let n=0;n<14;n++) {
        const a=n*2.4, r=.053*Math.sqrt(n);
        if(i===0 || i===4) {
          const pos=V(u+r*Math.cos(a),1.078-r*.34,-.14+r*Math.sin(a)).applyAxisAngle(V(0,1,0),yaw);
          const [gx,gz]=toWorldXZ(x+pos.x,z+pos.z,[0,0]);
          if(placeProp(null,'food_apple_01',x+pos.x,pos.y+b.absY-fastTerrain(gx,gz),z+pos.z,a,1.14,{raw:true})) continue;
        }
        add(i===2?'leaf':'straw',new T.IcosahedronGeometry(.055+rand()*.01,0).scale(1,.69,1.21).rotateY(a)
          .translate(u+r*Math.cos(a),1.12-r*.34,-.14+r*Math.sin(a)));
      }
    }
  }
  // Open oil lamp, with a wick in a pinched nozzle.
  add('clay',lathe([[.05,0],[.082,.03],[.07,.065],[.024,.074],[0,.057]]).translate(.87,.89,-.28));
  add('clay',rod(V(.87,.94,-.28),V(.87,.957,-.38),.022));
  b.lamp('oil',V(.87,.973,-.38).applyAxisAngle(V(0,1,0),yaw).add(V(x,0,z)));
  b.absY=datum;
}

/** Square exterior drums over two connected vaulted bays. The curved plaster
 * actually meets the nave walls. Closed boxes here used to mask both cupolas. */
export function twinVaults(b:Builder, x:number,z:number,L:number,W:number,H:number,Tw:number) {
  const a=new Acc(), base=H-.3, pitch=L/2, span=W-2*Tw, width=Math.min(pitch-.14,span+.32);
  const front=Frame.facade(x-L/2,z,0,1,-1,0);
  const course=(f:Frame,w:number,h:number,m:MatName='brick',d=.15)=>{
    box(a,m,f,0,h,0,w/2,.065,d,.007);
  };
  // Reused pale corner blocks and bands of flat brick in the rubble.
  for(const s of [-1,1]) {
    const f=Frame.facade(x,z+s*W/2,s,0,0,s);
    for(const h of [.29,base-.56,base-.18]) course(f,L+.08,h,h<1?'block':'brick');
    if(s===1) for(const h of [base-.56,base-.18]) course(front,W+.08,h);
    for(let n=0;n<8;n++){
      const q=.26+(n%2)*.14;
      box(a,'block',front,s*(W/2-q),.59+n*.5,-.06,q,.18,.14,.024);
    }
    // Buttressing strip below the central arch.
    box(a,'rubble',f,0,base/2,0,.39,base/2,.23,.008);
    for(const dx of [-pitch/2,pitch/2]) {
      const u=s*dx;
      for(const side of [-1,1]) box(a,'brick',f,u+side*.36,base-1.97,.03,.075,.55,.065,.006);
      voussoirs(a,'brick',f,u,base-1.42,.31,.49,-.05,.11,0,PI,.12);
      box(a,'iron',f,u,base-1.93,.025,.29,.54,.028);
      box(a,'block',f,u,base-2.53,.04,.47,.062,.13);
    }
  }
  // Keep the threshold open at grade.
  for(const s of [-1,1]) {
    box(a,'block',front,s*.69,1.05,.055,.15,1.09,.14);
    box(a,'marble',front,s*1.15,1.74,.43,.33,.08,.34);
  }
  box(a,'marble',front,0,3.12,.12,1.54,.16,.25);
  box(a,'marble',front,0,3.81,.05,.081,.43,.085);
  box(a,'marble',front,0,3.88,.05,.31,.076,.085);
  // Narrow transverse arch on imposts.
  const aw=span-1.02, spring=base-aw/2-.18;
  b.geo('plaster',arcadeGeo(span,base+.18,.55,1,aw,spring),x,0,z,PI/2);
  archRings(b,'brick',x,0,z,PI/2,.55,aw,spring,.24,.15);
  for(const s of [-1,1]) b.box('block',.8,.16,.62,x,spring-.14,z+s*(aw/2+.23),0,false);
  for(const side of [-1,1]) {
    const cx=x+side*pitch/2, h=side===1?3.22:2.36, top=base+h;
    // Hemispherical cap carried into the four corners by a skirt with
    // square outer boundary, instead of a floating circular hemisphere.
    const n=24, r=width*.446;
    const dome=new T.SphereGeometry(r,n,9,0,PI*2,0,PI/2).scale(1,(h-.06)/r,1);
    const pp=dome.attributes.position;
    for(let j=9*(n+1);j<pp.count;j++){
      const u=pp.getX(j), v=pp.getZ(j), k=1/Math.max(Math.abs(u),Math.abs(v));
      pp.setXYZ(j,u*k*(pitch/2+.025),-.21,v*k*(W/2+.015));
    }
    dome.computeVertexNormals();
    b.geo('plaster',bothSides(dome.toNonIndexed()),cx,base,z,0,false,0,0,true);
    for(const sign of [-1,1]) for(const axis of [0,1]) {
      const f=axis?Frame.facade(cx+sign*width/2,z,0,-sign,sign,0):Frame.facade(cx,z+sign*width/2,sign,0,0,sign);
      box(a,'rubble',f,0,base+h/2-.045,-.14,width/2,h/2+.06,.14);
      course(f,width+.10,base+.16,'block');
      course(f,width+.17,top-.35);
      course(f,width+.32,top-.11,'block',.2);
      for(let j=-6;j<=6;j++) box(a,'brick',f,j*(width/14),top-.235,.10,.095,.082,.112,.012);
      if(axis && sign!==side) continue;
      box(a,'iron',f,0,base+1.07,.03,.185,.37,.05);
      for(const k of [-1,1]) box(a,'brick',f,k*.245,base+1.07,.045,.062,.4,.075);
      box(a,'block',f,0,base+.66,.052,.37,.055,.12);
      voussoirs(a,'brick',f,0,base+1.44,.17,.33,-.04,.1,0,PI,.09);
      // Tapered runs of coppi, emphatic ridge caps and open tile mouths.
      for(let j=-10;j<=10;j++){
        const u=j*(width+.46)/21;
        coppo(a,'roof',f.p(u,top-.015,.295), f.p(u*.05,top+1.68,-width*.47),f.y,f.x,.084,.041,4,3,true);
      }
    }
    b.geo('roof',new T.ConeGeometry((width+.66)*Math.SQRT1_2,1.8,4,3),cx,top+.88,z,PI/4,false);
    for(const u of [-1,1]) for(const v of [-1,1]) {
      const d=(width+.66)/2;
      b.geo('clay',rod(V(u*d,0,v*d),V(0,1.84,0),.105),cx,top,z,0,false);
    }
  }
  a.flush(b);
}

// One rigid, local-axis assembly. No per-frame mesh rebuild or deformation.
export function millWheel(group:T.Group) {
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
  wheel.position.set(6.2,1.77,0);
  wheel.onBeforeRender=()=>{wheel.rotation.x=-shared.uTime.value*.42; wheel.updateMatrixWorld();};
  group.add(wheel);
}
