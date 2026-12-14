import * as T from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { rng } from '../builder';
import type { TreePack } from './pack';

// These plants share the deciduous leaf batch. Material numbers 2+ carry
// folded blades, canes and fruit. UV stores the two tones across a blade.
const V = T.Vector3;
class Spray {
  points: number[] = [];
  tones: number[] = [];
  surface: number[] = [];
  faces: number[] = [];

  vertex(p:T.Vector3, mat:number, tone:number, ridge=0) {
    this.points.push(p.x,p.y,p.z);
    this.tones.push(tone,ridge);
    return this.surface.push(mat)-1;
  }

  stem(a:T.Vector3, b:T.Vector3, r:number, t:number) {
    const d = b.clone().sub(a).normalize();
    const right = new V(-d.z,0,d.x);
    if (right.lengthSq()<.001) right.set(1,0,0);
    right.normalize();
    const side = new V().crossVectors(d,right);
    const n = this.surface.length;
    for(let j=0;j<3;j++) {
      const angle=j*2*Math.PI/3;
      const q=right.clone().multiplyScalar(Math.cos(angle)).addScaledVector(side,Math.sin(angle));
      this.vertex(a.clone().addScaledVector(q,r),4,.65);
      this.vertex(b.clone().addScaledVector(q,t),4,.88);
      const i=n+2*j,k=n+2*((j+1)%3);
      this.faces.push(i,k,k+1,i,k+1,i+1);
    }
  }

  // One swept cane with shared rings. Carry the cross-section through each bend
  // so the normals flow continuously across the joints, even under side light.
  cane(points:T.Vector3[], radius:number, detail:boolean) {
    const count=points.length-1, sides=detail?5:3;
    const path=new T.CatmullRomCurve3(points);
    const steps=detail ? count*2 : count;
    const right=new V(1,0,0);
    for(let j=0;j<=steps;j++){
      const f=j/steps, p=path.getPoint(f), tangent=path.getTangent(f);
      right.addScaledVector(tangent,-right.dot(tangent)).normalize();
      const side=new V().crossVectors(tangent,right);
      const width=radius*(1-.89*f)*(1+.055*Math.sin(f*23));
      const n=this.surface.length;
      for(let k=0;k<sides;k++){
        const a=k*2*Math.PI/sides;
        this.vertex(p.clone().addScaledVector(right,width*Math.cos(a)).addScaledVector(side,width*Math.sin(a)),4,.45+.45*f);
        if(!j) continue;
        const u=n+k,v=n+(k+1)%sides;
        this.faces.push(u-sides,v-sides,u,v-sides,v,u);
      }
    }
  }

  // Juvenile Hedera. The petiole enters at the sinus. All five primary
  // ribs radiate from that point. Each half has its own twist and lobing.
  ivyLeaf(bud:T.Vector3, axis:T.Vector3, tangent:T.Vector3, size:number, tone:number, simple:boolean){
    const a=axis.clone().normalize();
    const b=tangent.clone().addScaledVector(a,-tangent.dot(a)).normalize();
    const normal=new V().crossVectors(a,b).normalize();
    const twist=Math.sin(21*bud.y+bud.z*41);
    const depth=.5+.5*Math.sin(bud.y*39+bud.x*34);
    const width=size*(.76+.21*depth);
    const profile=simple ? ivyFar : ivy;
    // Store the blade coordinates and its quantised pigment in one UV.
    const pigment=2*Math.round(tone*20);
    const start=this.vertex(bud,2,pigment+.25,0);
    let last=-1;
    const edge=(x:number,y:number)=>{
      const r=Math.abs(x);
      const u=x*(1+twist*x*.09);
      const v=y*(1-.12*depth);
      const bend=.21*r*r-.26*v*v+.16*twist*u*v+.055*Math.sin(8*y+u)*r;
      const p=bud.clone().addScaledVector(a,v*size).addScaledVector(b,u*width)
        .addScaledVector(normal,bend*size);
      p.y-=.075*size*(u*u+v*v);
      const n=this.vertex(p,2,pigment+.25+y,x);
      if(last>=0) this.faces.push(start,last,n);
      last=n;
    };
    for(const sign of [-1,1]){
      for(let k=0;k<profile.length;k++){
        const i=sign<0?k:profile.length-k-1;
        const [x,y,lobe]=profile[i];
        const spread=1+(depth-.55)*lobe;
        edge(sign*x*spread,y*spread);
      }
      if(sign<0) edge(0,1);
    }
  }

  blade(a:T.Vector3, distal:T.Vector3, cross:T.Vector3, l:number, w:number, mat:number, tone:number, simple=false) {
    const tip = distal.clone().normalize();
    const wing = cross.clone().addScaledVector(tip,-cross.dot(tip)).normalize();
    const normal = new V().crossVectors(wing,tip).normalize();
    // A bowed midrib with two cupped halves. Vary the twist, the pitch
    // of the tip and the span at every bud. UV.y is signed across the rib.
    const seed=Math.sin(a.x*21+a.z*34+tip.z*7);
    const curl=.11+.21*Math.cos(a.y*19+tip.x*8);
    const v=(x:number,y:number)=>{
      const ripple=x*seed*.19*Math.sin(5*y)+curl*y*y+.2*Math.sin(y*3.14)-.28*Math.abs(x);
      const p=a.clone().addScaledVector(wing,w*(x*(1+seed*.13)+seed*.17*y*y))
        .addScaledVector(tip,l*y*(1+.15*seed)).addScaledVector(normal,ripple*w);
      p.y-=l*y*y*(.12+.09*seed);
      return this.vertex(p,mat,tone*(.57+.48*y),x);
    };
    if(simple) {
      const n=v(0,.39), outline=lance;
      for(let i=0;i<outline.length;i++){
        const [x,y]=outline[i];
        v(x,y);
        this.faces.push(n,n+1+i,n+1+(i+1)%outline.length);
      }
      return;
    }
    const start=v(0,0);
    const edges=mat===3?ruscus:oval;
    for(let j=0;j<edges.length;j++){
      const [span,y]=edges[j];
      const i=v(-span,y);
      v(0,y); v(span*(.9+.08*seed),y+.035*seed);
      if(j===0) this.faces.push(start,i,i+1,start,i+1,i+2);
      else for(let k=i;k<i+2;k++) this.faces.push(k-3,k,k+1,k-3,k+1,k-2);
    }
    const end=v(0,1);
    this.faces.push(end-3,end,end-2,end-2,end,end-1);
  }
  haw(bud:T.Vector3, r:number, k:number) {
    // A short pedicel and two curved shoulders around the fruit. Darken
    // the calyx and the underside so the haws read as fruit in lamplight.
    r*=.68+.13*Math.cos(4*k+bud.z);
    const p=bud.clone().add(new V(Math.sin(k*2)*r*1.2,-r*(1.8+k*.46),Math.cos(k*2)*r*1.2));
    this.stem(bud,p,.0016,.001);
    const top=this.vertex(p.clone().add(new V(0,r,0)),5,.93);
    this.vertex(p.clone().add(new V(0,-r,0)),5,.13);
    for(let i=0;i<6;i++){
      const angle=i*Math.PI/3;
      for(const h of [.48,-.49]){
        this.vertex(p.clone().add(new V(.89*r*Math.sin(angle),r*h,.89*r*Math.cos(angle))),5,h>0?1.14:.61);
      }
      const a=top+2+2*i, b=top+2+2*((i+1)%6);
      this.faces.push(top,a,b,a,a+1,b,b,a+1,b+1,top+1,b+1,a+1);
    }
  }

  mesh() {
    const g = new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.points,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(this.tones,2));
    g.setAttribute('aKind',new T.Uint8BufferAttribute(this.surface,1));
    g.setIndex(this.faces);
    g.computeVertexNormals();
    const norm = Int8Array.from(g.attributes.normal.array, n => Math.round(n*127));
    g.setAttribute('normal',new T.BufferAttribute(norm,3,true));
    return g;
  }
}

// Radius varies along a ray, keeping the vein attached to the same lobe.
const ivy = [[.13,-.105,0],[.37,-.15,0],[.58,-.12,0],[.76,-.04,0],
  [.91,.08,.08],[1,.17,.15],[.82,.19,0],[.68,.28,-.23],[.69,.42,.11],
  [.735,.58,.28],[.55,.51,-.03],[.405,.51,-.24],[.29,.63,-.08],[.19,.79,0]];
const ivyFar = [[.47,-.13,0],[1,.17,.1],[.54,.36,-.12],[.68,.61,.18],[.34,.54,-.12]];
const oval = [[.64,.16],[1,.4],[.77,.7]];
const ruscus = [[.55,.21],[.71,.45],[.37,.77]];
const lance = [[0,0],[-1,.43],[0,1],[.94,.51]];

// Follow the actual outside of the trunk from inside the bark. At each
// step reacquire the pith, stopping at a fork rather than bridging thin air.
function climber(bark:T.BufferGeometry, radius:number, seed:number) {
  const bvh = new MeshBVH(bark, { indirect:true });
  const centre = new V();
  const ray = new T.Ray(centre);
  const hit = (a:number) => {
    ray.direction.set(Math.cos(a),0,Math.sin(a));
    return bvh.raycastFirst(ray,T.DoubleSide,0,radius*2.3)?.distance;
  };
  const r = rng(seed), plant = new Spray(), middle = new Spray(), distant = new Spray();
  const base = 6.28*r();
  const last:T.Vector3[] = [];
  // Established colonies shingle the shaded side, then send a few
  // uneven leaders higher. More stems are needed around old, wide boles.
  const count=Math.min(18,Math.ceil(5+17*radius));
  const ends=Array.from({length:count},(_,j)=>j===0?77:Math.floor(29+r()*46));
  for (let i=0;i<78;i++) {
    centre.y = .1+i*.078;
    const e = hit(0), w=hit(Math.PI), n=hit(1.5708), s=hit(-1.5708);
    if(!e || !w || !n || !s) break;
    centre.x += .5*(e-w);
    centre.z += .5*(n-s);
    for(let j=0;j<count;j++){
      if(i>ends[j]) continue;
      const t=j/count;
      const angle = base+5.86*t+.45*Math.sin(i*.075+seed)+.21*Math.sin(i*.115+j);
      const d=hit(angle);
      if(!d) continue;
      const out = new V(Math.cos(angle),0,Math.sin(angle));
      const tangent = new V(-out.z,0,out.x);
      const p = centre.clone().addScaledVector(out,d+.005);
      if(last[j] && p.distanceToSquared(last[j])<.06) plant.stem(last[j],p,.008,.008);
      last[j]=p;
      const side = (i+j)%2 ? -1 : 1;
      const bud = p.clone().addScaledVector(out,.055+r()*.089).addScaledVector(tangent,side*(.028+r()*.066));
      plant.stem(p,bud,.004,.002);
      const axis = new V(0,-.59-.36*Math.cos(i*1.3+j),0).addScaledVector(tangent,side*(r()*.83+.05)).addScaledVector(out,.05+r()*.33);
      const size = (.106+r()*.069)*Math.min(1,.54+(ends[j]-i)*.068);
      const tone=(.52+.55*r())*(side>0?1:.86);
      plant.ivyLeaf(bud,axis,tangent,size,tone,false);
      // The same buds carry progressively broader leaves in the distance.
      // Every second leaf stays on the same bud in the distant mesh.
      if((i+3*j)%5<2) middle.ivyLeaf(bud,axis,tangent,size*1.32,tone,true);
      if((i+3*j)%5===0) distant.ivyLeaf(bud,axis,tangent,size*1.56,tone,true);
    }
  }
  return plant.points.length ? [plant.mesh(),middle.mesh(),distant.mesh()] : null;
}

// A patch has several crowns sharing a rootstock. The fine blades form an
// arch down to the litter. Keep the broad fans as the fine ribs fade away.
function tuft(level:number, seed:number) {
  const r=rng(seed), spray=new Spray();
  for(let j=0;j<6;j++){
    const a=j*2.4, y=.16+r()*.29;
    const root=new V(.35*Math.sin(a),-.11,.37*Math.cos(a));
    for(let i=0;i<12;i++){
      const t=i*2.399+r()*.75, u=Math.cos(t), v=Math.sin(t);
      const lean=.21+.39*r(), height=y*(.73+r()*.66);
      const w=.014+.018*r(), bend=r()*.38;
      const material=r()>.55?7:8;
      if (i>=[12,6,3][level]) continue;
      const n=spray.surface.length;
      const segments=level===0?4:2;
      for(let k=0;k<=segments;k++){
        const f=k/segments;
        const d=.05+lean*f*f;
        const p=root.clone().add(new V(u*d,height*f*(1.75-(.74+bend)*f),v*d));
        const width=w*(1-f*.91)*(level*.62+1);
        for(const side of [-1,1]) spray.vertex(new V(p.x+v*width*side,p.y,p.z-u*width*side),material,.24+.87*f+.09*side);
        const m=n+k*2;
        if(k) spray.faces.push(m-2,m-1,m,m,m-1,m+1);
      }
    }
  }
  return spray.mesh();
}

function fronds(level:number) {
  const r=rng(3719), spray=new Spray();
  for(let i=0;i<10;i++){
    const a=i*2.4+r()*.7, axis=new V(Math.sin(a),0,Math.cos(a)), side=new V(-axis.z,0,axis.x);
    const h=.3+r()*.43, length=.44+.48*r(), amber=r()<.55;
    let p=axis.clone().multiplyScalar(.078);
    p.y=-.09;
    for(let j=1;j<=9;j++){
      const t=j/9;
      const q=axis.clone().multiplyScalar(.078+length*t**1.65).addScaledVector(side,.037*Math.sin(t*6+a));
      q.y=h*Math.sin(t*2.45);
      if(level && j%2===0) continue;
      spray.stem(p,q,.007,.005);
      if(j>=2) for(const sign of [-1,1]){
        const wing=side.clone().multiplyScalar(sign).addScaledVector(axis,.48+t);
        wing.y=.38-t*.61;
        const size=(1.09-t*.77)*(.19+r()*.075);
        spray.blade(q,wing,axis,size,size*(level?.35:.21),amber?9:6,.5+.62*t,level>0);
      }
      p=q;
    }
  }
  return spray.mesh();
}

// Clumps of butcher's broom in shade, looping bramble canes at the margins
// and the much finer winter tracery of hawthorn. Each distance uses the
// same main stems. The outer leaves and side branches thin out first.
function scrub(type:number, level:number) {
  const r=rng(213+type*500), spray=new Spray();
  const stems = [15,10,10][type];
  for(let j=0;j<stems;j++){
    const a = j*2.4 + r()*.68;
    const axis=new V(Math.sin(a),0,Math.cos(a)), side=new V(-axis.z,0,axis.x);
    const h = [.76,.97,1.69][type]*(.5+.65*r());
    const reach = (.25+.76*r())*[.54,1.12,.87][type];
    if(level===2 && j%2) continue;
    const branch=rng(119*j+type+87);
    const p=axis.clone().multiplyScalar(.13);
    p.y=-.13;
    const cane=[p];
    for(let i=1;i<=6;i++){
      const t=i/6;
      const q=axis.clone().multiplyScalar(.13+reach*t**1.6).addScaledVector(side,Math.sin(i*.93+a)*.089);
      q.y=h*(type===1 ? Math.sin(t*2.8) : t*(1.34-.34*t));
      if(level===2 && i%2) continue;
      cane.push(q);
      if(i===1) continue;
      const twig=side.clone().multiplyScalar(i%2?1:-1).addScaledVector(axis,.21+branch()*.91);
      twig.y=.32+branch()*.84;
      if(type===2) {
        const elbow=q.clone().addScaledVector(twig,.21);
        const bud=elbow.clone().addScaledVector(axis,.15).addScaledVector(twig,.13);
        spray.stem(q,elbow,.009,.006);
        spray.stem(elbow,bud,.006,.002);
        if(level===0) {
          const spur=elbow.clone().addScaledVector(side,branch()*.34-.17);
          spur.y+=.15;
          spray.stem(elbow,spur,.005,.001);
          if(branch()<.24) for(let k=0;k<3;k++) spray.haw(spur,.015,k);
        }
      } else {
        const leaf=type===0?3:6;
        const tone=(.44+.61*t)*(.78+branch()*.43);
        const dir=twig.clone().normalize();
        const joint=q.clone().addScaledVector(dir,type===0?.065:.14);
        if(!level) spray.stem(q,joint,.005,.002);
        const base=level?q:joint;
        for(let k=-1;k<=1;k++){
          if((level===2 || type===0) && k) continue;
          const d=dir.clone().applyAxisAngle(new V(0,1,0),k*.88);
          d.y-=.47*t+(k?.21:0);
          const w=new V(-d.z,.16*Math.sin(a+i),d.x);
          spray.blade(base,d,w,(k?.117:.163)+.035*level,.058+.012*level,leaf,tone,level!==0);
        }
        if(type===0 && !level && branch()<.14) spray.haw(joint,.018,0);
      }
    }
    spray.cane(cane,type===2?.024:.014,!level);
  }
  return spray.mesh();
}

// Young white willow stools on damp gravel. Several co-dominant ascending
// stems, olive switches and a little droop at their ends, bare in winter.
function willow(near:boolean){
  const spray=new Spray(), r=rng(107);
  for(let j=0;j<5;j++){
    const a=2.4*j, out=new V(Math.sin(a),0,Math.cos(a));
    const side=new V(-out.z,0,out.x);
    const p=out.clone().multiplyScalar(.06);
    p.y=-.18;
    const trunk=[p.clone()];
    const height=4.1+r()*2.9, reach=.4+2*r();
    for(let i=1;i<=7;i++){
      const t=i/7;
      const q=out.clone().multiplyScalar(reach*(1-(1-t)**2)).addScaledVector(side,.12*Math.sin(6*t+a));
      q.y=height*t;
      trunk.push(q);
      p.copy(q);
      if(i<2) continue;
      const dir=side.clone().multiplyScalar(i%2 ? -1:1).addScaledVector(out,r()*.9);
      const elbow=q.clone().addScaledVector(dir,.42+.24*r());
      elbow.y+=1.1-.52*t;
      spray.stem(q,elbow,.038,.021);
      const end=elbow.clone().addScaledVector(dir,.54);
      end.y+=.38+r()*.57;
      spray.stem(elbow,end,.021,.009);
      if(!near) continue;
      for(let k=0;k<4;k++){
        const b=elbow.clone().lerp(end,k*.33);
        const tip=b.clone().addScaledVector(out,r()*.79-.31).addScaledVector(dir,.37);
        tip.y+=.17+.65*r();
        spray.stem(b,tip,.011,.003);
      }
    }
    spray.cane(trunk,.116,near);
  }
  return spray.mesh();
}

// Register geometry once per decoded pack, including in the isolated viewer.
export function addUnderstory(p:TreePack) {
  const add = (id:string, h:number, crown:number, models:T.BufferGeometry[]) => {
    const lods:[number,number][] = models.map(g => [-1,p.geos.push(g)-1]);
    p.byId.set(id,p.trees.length);
    p.trees.push({id,group:'understory',h,crown,trunk:0,bb:[-crown,0,-crown,crown,h,crown],lods,
      tris:models.map(g=>g.index!.count/3)});
  };
  if(p.byId.has('scrub0')) return;
  add('willow',8,3.5,[willow(true),willow(false)]);
  for(let i=0;i<3;i++) add('scrub'+i,1.8,1.55,[0,1,2].map(level=>scrub(i,level)));
  add('tuft',.68,1.05,[0,1,2].map(level=>tuft(level,7981)));
  add('fronds',.84,1.28,[fronds(0),fronds(1)]);
  for (const def of p.trees.slice()) {
    if (!/^(oak[MBL]|poplar)/.test(def.id)) continue;
    const mat = climber(p.geos[def.lods[0][0]]!,def.trunk,402+p.byId.get(def.id)!);
    if(mat) add('ivy-'+def.id,6.2,def.trunk*2.5+.3,mat);
  }
}
