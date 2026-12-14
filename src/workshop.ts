import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rng, type Builder } from './builder';
import { fastTerrain, toWorldXZ } from './displace';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { basinSurface, stain, workshopFinish } from './workshop-finish';
import { type MatName } from './materials';
import { arcadeGeo } from './shapes';
import { paintPia } from './lupa-paint';
import { mystery } from './lupa';

// Everything in the workshop is measured in the rigid frame of the shelves.
// Combine the fittings by material, and cull the whole alcove behind the press.
export function workshop(b:Builder, parent:T.Group) {
  const room = new T.Group();
  room.name='Officina';
  parent.add(room);
  const rand=rng(334), pi=Math.PI;
  const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
  const cx=-7.93, wall=-62.98, foot=.07, rim=.84;
  const solids:T.BufferGeometry[]=[];
  const patina=rng(1556), finish=workshopFinish();
  function add(m:MatName,g:T.BufferGeometry,x:number,y:number,z:number) {
    solids.push(stain((g.index?g.toNonIndexed():g).translate(x,y,z),m,patina()));
  }
  function block(m:MatName,x:number,y:number,z:number,w:number,h:number,d:number,ry=0) {
    // Soften chipped corners without changing the dimensions of the walk mesh.
    const r=Math.min(m==='wood' ? .014 : .038,Math.min(w,h,d)*.19);
    const g=new RoundedBoxGeometry(w,h,d,1,r);
    const a=g.attributes.position;
    for(let i=0;i<a.count;i++){
      const u=a.getX(i), t=a.getY(i), q=a.getZ(i);
      const twist=Math.sin(9*(x+u)+4*(z+q))*Math.cos(21*t+7*q+y);
      a.setXYZ(i,u+r*.23*twist,t+r*.18*Math.sin(7*u+13*q+3*y),q+r*.21*twist);
    }
    add(m,g.rotateY(ry),x,y,z);
  }
  function pot(m:MatName,x:number,y:number,z:number,p:number[][],n=12) {
    const g=new T.LatheGeometry(p.map(([r,h])=>new T.Vector2(r,h)),n);
    if(m==='clay'||m==='cloth'||m==='linen'||m==='bone'){
      const a=g.attributes.position;
      for(let i=0;i<a.count;i++){
        const u=a.getX(i),t=a.getY(i),q=a.getZ(i);
        const wave=Math.sin(39*u+12*t+x)*Math.cos(34*q+z);
        const k=1+.054*wave;
        a.setXYZ(i,u*k+(m==='bone' ? 0 : .007*Math.sin(t*14)),t*(1+.018*wave),q*k);
      }
    }
    add(m,g,x,y,z);
  }
  function rod(m:MatName,a:T.Vector3,c:T.Vector3,r:number) {
    const q=new T.Quaternion().setFromUnitVectors(v(0,1,0),c.clone().sub(a).normalize());
    const mid=a.clone().lerp(c,.5);
    add(m,new T.CylinderGeometry(r,r,a.distanceTo(c),6).applyQuaternion(q),mid.x,mid.y,mid.z);
  }
  function tube(points:T.Vector3[],r:number) {
    return new T.TubeGeometry(new T.CatmullRomCurve3(points),16,r,7,false);
  }
  function light(x:number,y:number,z:number,power:number,fire=false) {
    if (b.mode==='collide') return;
    const [u,w]=toWorldXZ(x,z,[0,0]);
    const p=v(u,y+(b.absY??fastTerrain(u,w)),w);
    b.flames.push({pos:p,kind:fire?'brazier':'candle',scale:fire ? .29 : .83,under:false});
    if(power) b.lamps.push({pos:p.clone().add(v(0,.09,fire ? .1 : .04)),color:fire?new T.Color(1,.32,.075):new T.Color(1,.61,.32),intensity:power,seed:rand()*100,under:false});
  }
  function taper(x:number,y:number,z:number,h:number,power=0) {
    pot('bone',x,y,z,[[0,0],[.051,0],[.041,.012],[.027,.019],[.025,h-.01],[.022,h],[0,h-.006]],9);
    for(let i=0;i<3;i++) {
      const a=rand()*pi;
      add('bone',new T.SphereGeometry(.005,5,3).scale(1,3+rand()*7,1),x+.023*Math.cos(a),y+h*.69,z+.023*Math.sin(a));
    }
    rod('charcoal',v(x,y+h-.01,z),v(x,y+h+.008,z),.003);
    light(x,y+h+.004,z,power);
  }
  // A recessed plaster field with a double ring of individually set voussoirs.
  const size=1.72, low=.94, spring=low+size/2, radius=size/2;
  block('rubble',cx,.52,wall-.12,2.29,1.05,.47);
  block('limestone',cx,.88,wall+.108,2.27,.134,.49);
  block('brick',cx,.78,wall+.11,2.14,.074,.405);
  for (const s of [-1,1]) {
    const x=cx+s*.965;
    for(let i=0;i<5;i++)block(i%2?'block':'limestone',x,1.031+i*.167,wall-.017,.213,.163,.405,rand()*.035);
    block('marble',x,spring-.04,wall+.01,.296,.091,.48);
    block('limestone',x,spring-.115,wall+.003,.25,.06,.423);
    block('marble',x,1.008,wall+.03,.248,.114,.449);
    for (let i=0;i<3;i++) taper(cx+s*(.54+i*.122),.948,wall+.24-rand()*.08,[.2,.117,.29][i]+rand()*.09,i===0 ? .061 : 0);
  }
  for(let j=0;j<23;j++) {
    const a=j*pi/23+.014, c=(j+1)*pi/23-.014;
    const r=radius+.19+rand()*.034;
    const shape=new T.Shape([radius,r,r,radius].map((k,i)=>{
      const t=i<2?a:c;
      return new T.Vector2(Math.cos(t)*k,Math.sin(t)*k);
    }));
    const g=new T.ExtrudeGeometry(shape,{depth:.38+rand()*.027,bevelSegments:2,bevelSize:.012,bevelThickness:.018});
    add(j%4===3?'limestone':'brick',g,cx,spring,wall-.213);
  }
  // Dark reveal behind the masonry. The face follows the same round arch.
  const arch=new T.Shape();
  arch.moveTo(-radius,0);arch.lineTo(radius,0);
  arch.absarc(0,radius,radius,0,pi,false);arch.closePath();
  const field=new T.ShapeGeometry(arch,22);
  const uv=field.attributes.uv;
  for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)/size+.5,uv.getY(i)/size);
  const paint=workshopFinish(paintPia(false));
  stain(field.translate(cx,low,wall),'votive',.42);
  const picture=new T.Mesh(field,paint);

  room.add(picture);
  // Broken courses around the shrine and the ash-darkened returns.
  for(const s of [-1,1]){
    for(let j=0;j<12;j++){
      const y=.145+j*.29;
      const edge=y<1.8?1.04:Math.sqrt(Math.max(0,1.065**2-(y-1.8)**2));
      const width=1.6-edge;
      block(j%5===3?'block':'rubble',cx+s*(edge+width/2),y,wall-.113,width+.025,.302,.24+patina()*.044,patina()*.028);
    }
    // Jagged joints on the narrow, cool side walls.
    for(let j=0;j<9;j++){
      let z=wall-.06;
      while(z<-59.37){
        const size=Math.min(.36+patina()*.47,-59.25-z);
        block(j%3===1?'block':'rubble',cx+s*1.555,.155+.301*j,z+size/2,.252+patina()*.041,.312,size+.01,patina()*.041-.02);
        z+=size;
      }
    }
  }
  // Basin, tarnished lip and scrolled handles.
  const bz=wall+.36;
  block('block',cx,.401,bz,.58,.77,.55);
  block('limestone',cx,.164,bz,.74,.204,.72);
  block('marble',cx,.74,bz,.78,.125,.72);
  // Cut mouldings and a small wheel of interlaced stone on the basin support.
  for(const y of [.286,.629])block('limestone',cx,y,bz,.65,.063,.61);
  for(const s of [-1,1])block('limestone',cx+s*.233,.45,bz+.275,.059,.36,.052);
  add('limestone',new T.TorusGeometry(.135,.016,6,20),cx,.455,bz+.275);
  for(let i=0;i<6;i++){
    const a=i*pi/3;
    add('marble',new T.TorusGeometry(.048,.009,5,10).scale(.55,1,1).rotateZ(a),cx-.055*Math.sin(a),.455+.055*Math.cos(a),bz+.284);
  }
  b.collide(new T.BoxGeometry(.76,.82,.85).translate(cx,.4,bz-.05));
  pot('bronze',cx,.802,bz,[[0,0],[.14,0],[.15,.022],[.095,.047],[.173,.073],[.277,.188],[.291,.193],[.291,.21],[.269,.21],[.228,.152],[.105,.063],[0,.061]],24);
  pot('gilt',cx,.802,bz,[[.29,.198],[.295,.204],[.291,.21]],24);
  for(const s of [-1,1]) add('bronze',new T.TorusGeometry(.056,.009,5,12),cx+s*.298,.966,bz);
  const surface=basinSurface();
  const water=new T.Mesh(new T.CircleGeometry(.263,32),surface.material);
  water.rotation.x=-pi/2;water.position.set(cx,.989,bz);room.add(water);
  // The hypocaust-like hearth is built around a real opening. The pot has
  // a continuous hammered copper head and a curved spout to the receiving jar.
  const fx=-8.975,fz=-62.21;
  const mouth=arcadeGeo(.789,.65,.536,1,.392,.221);
  add('brick',mouth,fx,foot,fz);
  block('charcoal',fx,.32,fz-.25,.466,.527,.06);
  block('charcoal',fx,.091,fz+.063,.405,.08,.48);
  for(let j=0;j<18;j++)add(j%3?'ember':'charcoal',new T.DodecahedronGeometry(.038+rand()*.028).scale(1,.63,1),fx+rand()*.304-.152,.152+rand()*.04,fz+.12+rand()*.131);
  light(fx,.167,fz+.206,.16,true);
  for(let i=0;i<11;i++){
    const a=(i+.5)*pi/11;
    add('clay',new RoundedBoxGeometry(.112,.066,.084,1,.009).rotateZ(a),fx+.25*Math.cos(a),.29+.25*Math.sin(a),fz+.276);
  }
  for(const s of [-1,1])for(let j=0;j<3;j++)block('clay',fx+s*.247,.115+j*.07,fz+.276,.112,.065,.08);
  block('limestone',fx,.741,fz,.85,.087,.635);
  b.collide(new T.BoxGeometry(.84,.77,.64).translate(fx,.39,fz));
  pot('clay',fx,.784,fz,[[0,0],[.137,0],[.144,.041],[.195,.09],[.22,.237],[.193,.32],[.11,.392],[.113,.44]],16);
  pot('bronze',fx,1.195,fz,[[.132,0],[.14,.035],[.119,.047],[.129,.081],[.107,.149],[.053,.191],[.02,.199],[0,.199]],18);
  add('bronze',tube([v(fx+.04,1.355,fz),v(fx+.13,1.33,fz),v(fx+.294,1.204,fz+.02),v(fx+.321,1.056,fz+.048)],.018),0,0,0);
  pot('clay',fx+.321,.784,fz+.048,[[0,0],[.052,0],[.081,.077],[.069,.162],[.028,.21],[.028,.28],[.036,.29],[.02,.295],[.017,.266]],10);
  // Copper fastening bands with small rivets on the still.
  for(const [r,y] of [[.214,.982],[.179,1.122],[.129,1.228]]){
    add('bronze',new T.TorusGeometry(r,.012,6,24).rotateX(pi/2),fx,y,fz);
    for(let i=0;i<12;i++)add('gilt',new T.IcosahedronGeometry(.011),fx+r*Math.cos(i*pi/6),y,fz+r*Math.sin(i*pi/6));
  }
  // The exposed siphon can actually be removed. Its two sockets stay behind.
  const siphon=new T.Mesh(stain(tube([v(fx,1.394,fz),v(fx,1.52,fz-.1),v(fx+.01,1.56,wall+.27),v(cx-.78,1.56,wall+.263),v(cx-.75,1.56,wall)],.019),'bronze',.4),finish);
  room.add(siphon);
  rod('bronze',v(fx,1.363,fz),v(fx,1.416,fz),.037);
  rod('bronze',v(cx-.75,1.56,wall),v(cx-.75,1.56,wall+.05),.042);
  // A charred scrap pinned above the stove and the accounts beside the scales.
  function letter(x:number,y:number,z:number,yaw:number,tilt:number,burnt:boolean) {
    const c=document.createElement('canvas'); c.width=128;c.height=160;
    const g=c.getContext('2d')!;
    g.fillStyle='#c9ab72';g.fillRect(0,0,128,160);
    for(let i=0;i<15;i++){
      g.fillStyle=i%6?'#563a25':'#8b3020';
      for(let j=9;j<112-rand()*20;j+=5)g.fillRect(j,12+i*9,2+rand()*4,1+rand()*4);
    }
    if(burnt)for(let i=0;i<120;i++){
      const h=rand()*24;
      g.fillStyle=i%3?'#563420':'#281914';g.fillRect(i*1.1,160-h,2,h);
    }
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
    const paper=new T.Mesh(new T.PlaneGeometry(.207,.265,4,4),new T.MeshStandardMaterial({map,side:T.DoubleSide}));
    paper.position.set(x,y,z);paper.rotation.set(tilt,yaw,0,'YXZ');room.add(paper);
  }
  letter(fx,.748,fz+.346,.07,-.13,true);
  rod('iron',v(fx,.75,fz+.256),v(fx,.75,fz+.374),.013);
  // Boarded bench, edge pegs, tool rack, turned bottles and a stoppered ewer.
  const tx=-6.72,tz=-61.28;
  for(let i=0;i<3;i++)block('wood',tx+(i-1)*.214,rim-.04,tz,.211,.08,1.85);
  b.collide(new T.BoxGeometry(.64,rim,1.85).translate(tx,rim*.5,tz));
  for(const s of [-1,1]) {
    block('wood',tx+s*.23,.68,tz,.062,.14,1.65);
    for(const k of [-1,1])block('wood',tx+s*.23,.4,tz+k*.78,.092,.8,.092);
    block('wood',tx,.265,tz+s*.78,.48,.104,.067);
  }
  block('wood',tx,.249,tz,.064,.109,1.6);
  letter(-6.875,.844,-60.97,-pi/2,-pi/2,false);
  pot('madder',-6.945,.846,-60.908,[[0,0],[.031,0],[.031,.009],[0,.01]]);
  for(const [x,z,h] of [[-9.25,-61.53,1.54],[-6.57,-61.24,1.54],[-6.57,-61.48,1.995]]) {
    const s=x<cx?-1:1;
    block('wood',x,h-.035,z,.445,.07,1.62);
    for(const k of [-1,1])rod('wood',v(x+s*.166,h-.385,z+.63*k),v(x-s*.147,h-.049,z+.63*k),.036);
    for(let i=0;i<6;i++) {
      const r=.069+rand()*.045, height=.127+rand()*.17;
      const jz=z-.655+i*.256+rand()*.036;
      const jx=x-s*rand()*.091;
      pot(i%3?'clay':'bronze',jx,h,jz,[[0,0],[r*.58,0],[r*.79,.03],[r,height*.54],[r*.9,height*.72],[r*.46,height*.84],[r*.46,height],[r*.59,height],[r*.59,height+.018],[0,height+.018]],10);
      pot(i%2?'cloth':'wood',jx,h+height+.016,jz,[[r*.64,0],[r*.51,.027],[0,.036]],9);
      add('wood',new T.TorusGeometry(r*.54,.006,5,12).rotateX(pi/2),jx,h+height*.934,jz);
      if(i%3)pot('linen',jx,h,jz,[[r*1.012,height*.49],[r*.982,height*.636]],10);
    }
  }
  // The pans hang on three fine cords fastened at the ends of the beam.
  const peg=v(tx-.01,rim+.42,tz+.15);
  rod('bronze',v(peg.x,rim,peg.z),peg,.012);
  pot('bronze',peg.x,rim,peg.z,[[0,0],[.061,0],[.056,.012],[.025,.024],[.012,.069]]);
  add('gilt',new T.SphereGeometry(.021,10,6),peg.x,peg.y,peg.z);
  for(const s of [-1,1]){
    const hook=peg.clone().add(v(s*.19,s*.024,0));
    rod('bronze',peg,hook,.008);
    const pan=hook.clone().add(v(0,-.25,0));
    pot('bronze',pan.x,pan.y,pan.z,[[0,0],[.04,.006],[.076,.029],[.076,.034],[.042,.012],[0,.006]],16);
    for(let k=0;k<3;k++){
      const a=2*pi*k/3;
      rod('iron',hook,pan.clone().add(v(.074*Math.cos(a),.031,.074*Math.sin(a))),.002);
    }
  }
  // Dried bunches bound to the hooks under the rafters.
  for(const s of [-1,1]) {
    const x=cx+s*1.21;
    block('wood',x,2.65,-61.36,.083,.091,2.89);
    for(let j=0;j<4;j++){
      const z=-62.16+j*.57+rand()*.16,y=2.33+rand()*.17;
      rod('iron',v(x,2.65,z),v(x,y,z),.006);
      for(let k=0;k<3;k++)add('straw',new T.TorusGeometry(.016,.005,4,9).rotateX(pi/2),x,y-.01*k,z);
      // The midrib bends under the binding. Each blade folds along its vein.
      for(let k=0;k<13;k++){
        const a=k*2.4,reach=.027+rand()*.092;
        const d=v(reach*Math.cos(a),-.14-rand()*.2,reach*Math.sin(a));
        const tip=v(x,y,z).add(d);
        const bud=tip.clone().addScaledVector(d,-.38);
        rod('straw',v(x,y,z),bud,.0024);
        for(let h=0;h<3;h++){
          const angle=a+h*2.1;
          const blade=new T.PlaneGeometry(.047,.134,2,5);
          const u=blade.attributes.position;
          for(let i=0;i<u.count;i++){
            const w=u.getX(i),t=(.067-u.getY(i))/.134;
            u.setXYZ(i,w*(.08+Math.sin(t*pi))+.013*t*t,-t*.134,
              Math.abs(w)*.63+.024*Math.sin(t*3.4)-.006*t);
          }
          blade.computeVertexNormals();
          blade.rotateX(.07+h*.115).rotateY(angle);
          const root=bud.clone().lerp(tip,h*.31);
          add(k%5 ? 'leek' : 'straw',blade,root.x,root.y,root.z);
        }
      }
    }
  }
  // Soft grounding shadows on the existing uneven stone floor. The
  // feathered edges are baked into vertex alpha and cost one draw in all.
  const patches:T.BufferGeometry[]=[];
  for(const [x,z,w,d] of [[fx,fz,.425,.323],[tx,tz,.3,.89],[cx,bz,.37,.36],[cx,wall,1.19,.14]]){
    const g=new T.PlaneGeometry(w*2+.44,d*2+.44,16,16).rotateX(-pi/2);
    const pos=g.attributes.position;
    const c=new T.BufferAttribute(new Float32Array(pos.count*4),4);
    for(let i=0;i<pos.count;i++){
      const dist=Math.hypot(Math.max(0,Math.abs(pos.getX(i))-w),Math.max(0,Math.abs(pos.getZ(i))-d));
      c.setXYZW(i,.012,.006,.015,.78*(1-T.MathUtils.smoothstep(dist,0,.22)));
    }
    g.setAttribute('color',c);
    patches.push(g.translate(x,.089,z));
  }
  room.add(new T.Mesh(mergeGeometries(patches),new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false})));
  // A single draw for the fixed fittings behind the press.
  room.add(new T.Mesh(mergeGeometries(solids,false)!,finish));
  room.visible=false;
  const drops=new T.InstancedMesh(new T.SphereGeometry(.011,7,5),new T.MeshStandardMaterial({color:0xe8bd74,emissive:0x492b0c,roughness:.1}),4);
  drops.frustumCulled=false;
  room.add(drops);
  const matrix=new T.Matrix4();
  const focus=mystery(()=>{
    siphon.visible=false;
    paint.map?.dispose();
    paint.map=paintPia(true);
    drops.material.emissive.setHex(0xc99143);
  });
  function tick(pos:T.Vector3, open:boolean) {
    room.visible=parent.visible && (open || (pos.z < -59.08 && pos.z > -63.4 && Math.abs(pos.x-cx)<1.7));
    if(!room.visible)return;
    surface.phase.value=performance.now()*.00051%1;
    for(let i=0;i<4;i++){
      const t=(surface.phase.value+i*.25)%1;
      const f=siphon.visible?t*t:1-t;
      const eye=i%2?14:-17;
      const x=cx+eye*size/384;
      const y=low+size*(1-132/384);
      matrix.makeScale(.75,1.55,.75).setPosition(x,y+(.993-y)*f,wall+.018+f*.244);
      drops.setMatrixAt(i,matrix);
    }
    drops.instanceMatrix.needsUpdate=true;
  }
  return {focus,tick};
}
