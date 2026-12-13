// npx tsx tools/check-oil-lamps.ts
import './holes/dom-shim';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { Builder, DETAIL } from '../src/builder';
import { bracketLantern, hangingLamp, torch } from '../src/lights';
import { setSite } from '../src/displace';
import { SITES } from '../src/benevento/sites';

for (const mid of [false,true]) {
  DETAIL.mid=mid;
  for (const site of [null,SITES.quadraginta]) {
    setSite(site);
    for(const mode of ['bracket','sconce','pendant']) {
      const b=new Builder();
      const datum=site ? null : 33;
      b.absY=datum;
      if(mode==='pendant')hangingLamp(b,1.3,1.84,-3.7);
      else (mode==='bracket'?bracketLantern:torch)(b,1.3,1.84,-3.7,1.37);
      assert.equal(b.absY,datum);
      assert.equal(b.colliders.length,0);
      assert.equal(b.lamps.length,1);
      assert.equal(b.flames.length,1);
      const fire=b.flames[0];
      assert.equal(fire.kind,'oil');
      assert(Math.abs(fire.pos.distanceTo(b.lamps[0].pos)-.092)<1e-5);
      let n=0, wick=Infinity;
      for(const [m,parts] of b.parts)for(const g of parts){
        const p=g.attributes.position;
        assert(p.array.every(Number.isFinite));
        assert(g.attributes.normal.array.every(Number.isFinite));
        n+=p.count/3;
        if(m==='iron')for(let i=0;i<p.count;i++)
          wick=Math.min(wick,fire.pos.distanceTo(new Vector3().fromBufferAttribute(p,i)));
      }
      assert(wick<.011,'flame detached from wick');
      assert(n<1200);
      if(!site)console.log(mode,mid?'middle':'near',n,'triangles');
    }
  }
}
setSite(null);
DETAIL.mid=false;
