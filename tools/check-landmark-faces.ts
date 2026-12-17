// npx tsx tools/check-landmark-faces.ts
// Inspect the same de-indexed, displaced triangles as the main thread,
// before batching. Check a whole landmark together across UV and material
// seams. A lone triangle is suspect if all three corners lack neighbours.
import './holes/dom-shim';
import * as T from 'three';
import {Builder} from '../src/builder';
import {removeCollapsedFaces} from '../src/benevento/face-cleanup';
import {buildLandmarks, initLayout} from '../src/world';
import {fastTerrain, setTessScale} from '../src/displace';
import assert from 'node:assert/strict';
const b=new Builder(),scene=new T.Scene();
b.mode='render';
setTessScale(1);
initLayout();
let label='initial', removed=0,count=0, invalid=0, collapsed=0, loose=0, low=0, rushes=0;
const a=new T.Vector3(),c=new T.Vector3(),d=new T.Vector3(),center=new T.Vector3();
async function inspect(next:string){
 removed+=removeCollapsedFaces(b);
 const hits=new Map<string,number>();
 const key=(p:T.Vector3)=>[Math.round(p.x*1000),Math.round(p.y*1000),Math.round(p.z*1000)].join('/');
 for(const geos of b.parts.values())for(const g of geos){
  const pos=g.getAttribute('position');
  assert(!g.index && pos.count%3===0);
  for(let i=0;i<pos.count;i++){
   const k=key(a.fromBufferAttribute(pos,i));
   hits.set(k,(hits.get(k)||0)+1);
  }
 }
 // packedFloor scatters single tapered rushes in the three occupied
 // theatre bays. Require support on the actual floor below each piece.
 const beds=(b.parts.get('packedEarth')??[]).map(g=>new T.Mesh(g));
 const down=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,.025);
 let n=0;
 for(const [mat,geos] of b.parts)for(const g of geos){
  const pos=g.getAttribute('position');
  for(let i=0;i<pos.count;i+=3){
   n++;
   a.fromBufferAttribute(pos,i);c.fromBufferAttribute(pos,i+1);d.fromBufferAttribute(pos,i+2);
   center.copy(a).add(c).add(d).multiplyScalar(1/3);
   const isolated=hits.get(key(a))===1 && hits.get(key(c))===1 && hits.get(key(d))===1;
   const area=c.sub(a).cross(d.sub(a)).length()*.5;
   if(!Number.isFinite(area)){invalid++;continue;}
   if(area===0){collapsed++;continue;}
   if(!isolated) continue;
   if(mat==='straw' && area<.002 && beds.length){
    down.ray.origin.copy(center);
    if(down.intersectObjects(beds,false).length){rushes++;continue;}
   }
   loose++;
   const dy=center.y-fastTerrain(center.x,center.z);
   if(Math.abs(dy)>1.8||area<.0005)continue;
   if(++low<=60) console.log('check',label,mat,center.toArray().map(x=>+x.toFixed(2)),+dy.toFixed(2),+area.toFixed(4));
  }
  g.dispose();
 }
 count+=n;
 if(n)console.log(label,n,'faces');
 b.parts.clear();
 label=next;
}
await buildLandmarks(scene,b,inspect,{reliefs:false});
await inspect('done');
console.log({count,removed,invalid,collapsed,loose,low,rushes});
assert.equal(rushes,3*4*15,'Expected four clusters of 15 grounded rushes per theatre home');
assert.equal(invalid+collapsed+loose,0);
