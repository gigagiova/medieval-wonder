import assert from 'node:assert/strict';
import * as T from 'three';
import {Builder,DETAIL} from '../src/builder';
import {wallPlan,buildChunk} from '../src/benevento/fabric';
import {wallWalk,towerPost} from '../src/benevento/wall-walk';
import {distPolyline} from '../src/benevento/geo';

const {pieces,towers}=wallPlan();
// Match the edges of the rendered upper wall even when adjacent cells
// pick different levels of detail. Omit separate stairs and round knees.
for(const parity of [0,1]){
  const edges=new Map<string,number[]>();
  for(const [i,w] of pieces.entries()){
    DETAIL.mid=(i+parity)%2===0;
    const b=new Builder(); b.mode='render';
    const walk={...w.walk!,flight:undefined,elbow:undefined};
    wallWalk(b,{...w,walk});
    const bottom=Math.min(walk.start.level,walk.end.level)-.5;
    assert(!b.parts.has('slab'),'Street basalt on wall section '+i);
    for(const mat of ['limestone','curtain','rubble','plaster'] as const)for(const g of b.parts.get(mat)??[]){
      const a=g.attributes.position.array;
      for(let k=0;k<a.length;k+=3){
        const j=k%9===6?k-6:k+3;
        if(Math.max(a[k+1],a[j+1])<bottom-4)continue;
        const p=a.slice(k,k+3).join(','),q=a.slice(j,j+3).join(',');
        const key=p<q?p+' '+q:q+' '+p;
        const ids=edges.get(key)??[];
        ids.push(i);edges.set(key,ids);
      }
    }
  }
  // Porta Aurea is a separate monument. Its two jambs are the only
  // intentional ends of the upper skin, covered by the Roman attic.
  const attic=pieces.findIndex(w=>w.walk!.over?.throughAttic);
  assert(attic>0);
  const ends=new Set<number>();
  for(const [edge,ids] of edges){
    if(ids.length===2)continue;
    const i=ids[0], w=pieces[i].walk!;
    const points=edge.split(' ').map(v=>v.split(',').map(Number));
    if(points.some(([,y])=>y<Math.min(w.start.level,w.end.level)-.3))continue;
    const jamb=i===attic?pieces[i].a:i===attic-1?pieces[i].b:null;
    assert(ids.length===1 && jamb && points.every(([x,,z])=>Math.hypot(x-jamb[0],z-jamb[1])<1.4),
      'Open or overlapping upper wall at section '+i+' '+edge);
    ends.add(i);
  }
  assert.equal(ends.size,2);
  console.log('Continuous upper wall, alternating detail',parity);
}
DETAIL.mid=false;
for(const t of towers){
  const p=towerPost(t);
  assert(distPolyline(p.x,p.z,t.gallery!.path)>1.4,t.id);
  const b=new Builder();b.mode='render';
  buildChunk(b,{i:0,j:0,key:0,walls:[],gates:[],towers:[t],holes:[],plots:[],wells:[],lots:[],bridges:[]});
  assert(!b.parts.has('slab'),'Street basalt in gallery '+t.id);
  const mat=new T.MeshBasicMaterial({side:T.DoubleSide});
  const meshes=[...b.parts.values()].flat().map(g=>new T.Mesh(g,mat));
  function cast(y:number,dir:T.Vector3){
    return new T.Raycaster(new T.Vector3(p.x,p.floor+y,p.z),dir,0,5).intersectObjects(meshes)[0]?.distance;
  }
  const out=new T.Vector3(p.dx,0,p.dz);
  const floor=cast(.5,new T.Vector3(0,-1,0)),sill=cast(.75,out);
  assert(floor && Math.abs(floor-.5)<.001,'Footing at '+t.id);
  assert(sill && sill>.7 && sill<1.5,'Sill at '+t.id);
  assert.equal(cast(1.58,out),undefined,'Window at '+t.id);
}
console.log('Checked gallery posts',towers.length);
