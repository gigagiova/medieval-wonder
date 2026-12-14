// Horizontal cross sections through the actual meshes. Each return must
// intersect the parapet at one end and the tower at the other.
import * as T from 'three';
import assert from 'node:assert/strict';
import {Builder, DETAIL} from '../src/builder';
import {wallPlan, buildChunk, type TowerSpec, type WallPiece} from '../src/benevento/fabric';

type Point=[number,number];
type Edge=[Point,Point];
const {pieces,towers}=wallPlan();
function cut(y:number,wall:WallPiece[],tower:TowerSpec[]){
  const b=new Builder(); b.mode='render';
  buildChunk(b,{i:0,j:0,key:0,walls:wall,gates:[],towers:tower,holes:[],plots:[],wells:[],lots:[],bridges:[]});
  const edges=new Map<string,Edge>();
  for(const mat of ['rubble','curtain','limestone','brick','plaster'] as const)for(const geo of b.parts.get(mat)??[]){
    const a=geo.attributes.position.array;
    for(let k=0;k<a.length;k+=9){
      const p:Point[]=[];
      for(let j=0;j<9;j+=3){
        const u=k+j,v=k+(j+3)%9;
        if((a[u+1]<y)===(a[v+1]<y))continue;
        const f=(y-a[u+1])/(a[v+1]-a[u+1]);
        p.push([a[u]+f*(a[v]-a[u]),a[u+2]+f*(a[v+2]-a[u+2])]);
      }
      if(p.length===2)edges.set(p.join(','),[p[0],p[1]]);
    }
  }
  return edges;
}
const side=([x,z]:Point,[u,v]:Point,[a,b]:Point)=>(u-x)*(b-z)-(v-z)*(a-x);
function crosses([a,b]:Edge,[c,d]:Edge){
  return side(a,b,c)*side(a,b,d)<0 && side(c,d,a)*side(c,d,b)<0;
}
for(const mid of [false,true]){
  let checked=0;
  for(const t of towers){
    const gallery=t.gallery!;
    assert.equal(gallery.approaches.length,t.id==='panaro'?2:4);
    for(const h of [.237,.612]){
      const y=gallery.level+h;
      DETAIL.mid=mid;
      const drum=cut(y,[],[{...t,gallery:{...gallery,approaches:[]}}]);
      for(const a of gallery.approaches){
        if(!a.high && h>.4)continue;
        const label=[t.id,a.high?'outer':'inner',a.s,h,mid].join(' ');
        const added=cut(y,[],[{...t,gallery:{...gallery,approaches:[a]}}]);
        const wing=[...added].filter(([key])=>!drum.has(key)).map(([,e])=>e);
        const touches=(edges:Map<string,Edge>)=>[...edges.values()].some(e=>wing.some(w=>crosses(w,e)));
        assert(touches(drum),'Disconnected at pier '+label);
        const w=pieces.find(w=>w.walk!.start.s===a.s && w.walk!.capStart?.outer ||
          w.walk!.end.s===a.s && w.walk!.capEnd?.outer);
        assert(w);
        DETAIL.mid=!mid;
        assert(touches(cut(y,[w],[])),'Disconnected at wall '+label);
        DETAIL.mid=mid;
        checked++;
      }
    }
  }
  console.log('Return sections at both ends',checked,'mid',mid);
}

// At Panaro the edge of the walk used to stand 33 mm proud of the floor.
// Sweep across that diagonal from the reported player view (880 x 550).
const panaro=towers.find(t=>t.id==='panaro')!;
const camera=new T.PerspectiveCamera(72,880/550,.05,900);
camera.position.set(674.4,panaro.gallery!.level-.033+1.65,-147.3);
camera.rotation.set(-.37,-2.86,0,'YXZ');
camera.updateMatrixWorld();
const ray=new T.Raycaster();
const material=new T.MeshBasicMaterial({side:T.DoubleSide});
for(const mid of [false,true]){
  DETAIL.mid=mid;
  const b=new Builder(); b.mode='render';
  const walls=pieces.filter(w=>distToCamera(w.a)<12 || distToCamera(w.b)<12);
  function distToCamera([x,z]:Point){return Math.hypot(x-camera.position.x,z-camera.position.z);}
  buildChunk(b,{i:0,j:0,key:0,walls,towers:[panaro],gates:[],holes:[],plots:[],wells:[],lots:[],bridges:[]});
  const meshes:T.Mesh[]=[];
  for(const [name,parts] of b.parts)for(const g of parts){
    const m=new T.Mesh(g,material); m.name=name; meshes.push(m);
  }
  for(const [x,y] of [[330,350],[371,420],[429,510]])for(let i=x-12;i<=x+12;i++){
    ray.setFromCamera(new T.Vector2(i/440-1,1-y/275),camera);
    const hit=ray.intersectObjects(meshes)[0];
    assert(hit?.object.name==='curtain' && hit.face && hit.face.normal.y>.95,
      'Exposed threshold at '+[i,y,mid,hit?.object.name,hit?.face?.normal.y].join(' '));
  }
  console.log('Continuous Panaro paving, mid',mid);
}
