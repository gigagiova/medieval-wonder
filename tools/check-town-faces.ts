// npx tsx tools/check-town-faces.ts
// Streamed buildings and props, both worker detail settings. A triangle
// with no shared corners is a candidate. Keep the material and world
// position for review instead of pruning valid decorative detail.
import { Builder, DETAIL } from '../src/builder';
import { removeCollapsedFaces } from '../src/benevento/face-cleanup';
import { buildChunk, makeChunks, CHUNK } from '../src/benevento/fabric';
import { setTessScale } from '../src/displace';
import { initLayout } from '../src/world';
import assert from 'node:assert/strict';

const {lay,holes}=initLayout();
const chunks=[...makeChunks(lay,holes).values()].filter(c=>
  c.lots.length+c.bridges.length+c.plots.length+c.wells.length+
  c.walls.length+c.towers.length+c.gates.length>0);
let faces=0, removed=0, invalid=0, collapsed=0, loose=0, done=0;
for(const it of chunks) {
  for (const mid of [true,false]) {
    DETAIL.mid=mid;
    setTessScale(mid?5:1.9);
    const b=new Builder();
    b.mode='render';
    buildChunk(b,it);
    // Ground and its skirts are covered by scan-ground.ts.
    b.parts.delete('ground');
    removed+=removeCollapsedFaces(b);
    const hits=new Map<number,number>();
    const x0=it.i*CHUNK,z0=it.j*CHUNK;
    // Millimetre bins relative to the chunk. 17 bits per horizontal
    // coordinate, with more than 18 bits available for elevation.
    const key=(p:ArrayLike<number>,i:number)=>
      (Math.round(p[i+1]*1000)*131072+Math.round((p[i]-x0)*1000))*131072+
      Math.round((p[i+2]-z0)*1000);
    for(const geos of b.parts.values())for(const g of geos) {
      const p=g.attributes.position.array;
      assert(!g.index && p.length%9===0);
      for(let i=0;i<p.length;i+=3){
        const k=key(p,i);
        hits.set(k,(hits.get(k)??0)+1);
      }
    }
    for(const [mat,geos] of b.parts)for(const g of geos) {
      const p=g.attributes.position.array;
      for(let i=0;i<p.length;i+=9) {
        faces++;
        const u=p[i+3]-p[i],v=p[i+4]-p[i+1],w=p[i+5]-p[i+2];
        const a=p[i+6]-p[i],c=p[i+7]-p[i+1],d=p[i+8]-p[i+2];
        const area=(v*d-w*c)**2+(w*a-u*d)**2+(u*c-v*a)**2;
        if(!Number.isFinite(area)){invalid++;continue;}
        if(!area){collapsed++;continue;}
        if(hits.get(key(p,i))!==1||hits.get(key(p,i+3))!==1||hits.get(key(p,i+6))!==1)continue;
        if(++loose<=40)console.log('inspect',it.i,it.j,mid?'mid':'near',mat,Array.from(p.slice(i,i+9),x=>+x.toFixed(3)));
      }
    }
  }
  if(++done%50===0||done===chunks.length)console.log(done,'/',chunks.length,{faces,removed,invalid,collapsed,loose});
}
assert.equal(invalid+collapsed+loose,0);
