// Run with node --import tsx tools/check-benches.ts
import assert from 'node:assert/strict';
import { Box3, Mesh, Raycaster, Vector2, Vector3, type BufferAttribute } from 'three';
import { benchParts } from '../src/arch/bench';
import { buildFront, planFront, sideLine, type FrontLine } from '../src/arch/dress';
import { Acc } from '../src/arch/kit';
import { Builder, DETAIL } from '../src/builder';
import { bake, makeChunks } from '../src/benevento/fabric';
import { buildInterior, interiorFrame } from '../src/benevento/interiors';
import { roomPlan } from '../src/benevento/furnishings';
import { planPlot, PLANNED } from '../src/benevento/plotfill';
import { buildPlan } from '../src/benevento/plotbuild';
import { initLayout } from '../src/world';

// At either level, the seat overlaps the trestle shoulders and the feet
// straddle the floor. Both levels must preserve the same clearance.
for (const mid of [false,true]) for (const len of [1.1,1.62,2.27,2.8,3.53,4.09,5.52]) {
  for (let seed=0; seed<8; seed++) {
    const parts=benchParts(len,.38,.48,seed,mid);
    const triangles=parts.reduce((sum,{geometry})=>sum+geometry.index!.count/3,0);
    if (mid) assert(triangles<=170);
    const bounds=parts.map(({geometry})=>new Box3().setFromBufferAttribute(geometry.getAttribute('position') as BufferAttribute));
    const seat=bounds[0];
    assert(Math.abs(seat.max.y-.48)<.006);
    assert(Math.abs(seat.max.x-len/2)<.021);
    const supports=bounds.filter(box=>box.min.y<0);
    assert(supports.length>=2 && (len<3 || supports.length>=3));
    for (const box of supports) {
      assert(box.intersectsBox(seat) && box.intersectsBox(bounds[1]));
      assert(box.max.y<seat.max.y-.04);
    }
    for (const {geometry} of parts) {
      for(const attr of Object.values(geometry.attributes)) assert(attr.array.every(Number.isFinite));
    }
  }
}

const {lay, holes}=initLayout();
const chunks = makeChunks(lay,holes);
let counts: Record<string,number> | undefined;
for (const mid of [false,true]) {
  DETAIL.mid=mid;
  const total={front:0, hut:0, domestic:0, church:0};
  for (const it of chunks.values()) {
    const b=new Builder();
    b.mode='render';
    const pieces=()=>b.parts.get('joinery')?.length ?? 0;
    // The short street seats have two trestles. In the distance only
    // the two small keys are omitted. Pegs go into the misc draw.
    const size=mid ? 4 : 6;
    const front=(line:FrontLine,w:number,h:number,seed:number,side:boolean)=>{
      const p=planFront(line,w,h,seed,side);
      const items=p.items.filter(item=>item.kind==='bench');
      if(!items.length)return;
      const n=pieces();
      buildFront(b,new Acc(),line,{...p,stair:null,items},seed);
      assert.equal(pieces()-n,size*items.length);
      total.front+=items.length;
    };
    for(const l of it.lots) {
      if (l.explore) {
        const n=pieces();
        const kind=l.explore.kind;
        if (l.explore.id==='sanctusPetrusForum') {
          buildInterior(b,l);
          assert.equal(pieces()-n,8*size+2); // also two timbers in the apse cross
          total.church+=8;
        } else if (kind==='synagoga') {
          // The fitted reading-room seats carry the two finds in check-synagoga.ts.
          continue;
        } else if (kind!=='ecclesia' && roomPlan(interiorFrame(l),kind).bench) {
          const start=b.parts.get('bronze')?.length ?? 0;
          buildInterior(b,l);
          const seats=(pieces()-n)/size;
          assert(Number.isInteger(seats) && seats>=1);
          total.domestic+=seats;
          if (!mid) {
            // A material-specific displacement can separate the bronze
            // from the timber. Probe the finished mesh in world space.
            const seat=new Mesh(b.parts.get('joinery')![n]);
            const pegs=b.parts.get('bronze')!.slice(start).filter(g=>g.attributes.position.count===96);
            assert.equal(pegs.length,4);
            for (const peg of pegs) {
              peg.computeBoundingBox();
              const box=peg.boundingBox!;
              const origin=box.getCenter(new Vector3());
              origin.y+=.25;
              const hit=new Raycaster(origin,new Vector3(0,-1,0)).intersectObject(seat)[0];
              assert(hit && hit.point.y>box.min.y+.005 && hit.point.y<box.max.y+.004,l.explore.id);
            }
          }
        }
        continue;
      }
      if(l.form==='ruin')continue;
      const f=l.front;
      if(f)front({a:new Vector2(...f.a),b:new Vector2(...f.b),out:new Vector2(...f.out)},l.street,l.h,l.seed,false);
      for(const [k,w] of l.side??[])front(sideLine(l.c,k),w,l.h,l.seed+k*101,true);
    }
    for(const p of it.plots) if(PLANNED.has(p.kind)) {
      const plan=planPlot(p);
      if(!plan.huts.length)continue;
      const n=pieces();
      buildPlan(b,plan,p.seed);
      total.hut+=(pieces()-n)/size;
    }
    if (!pieces()) continue;
    const wood=bake(b,it).find(o=>o.m==='joinery');
    assert(wood?.uv && wood.uv.length*3===wood.pos.length*2);
    assert(wood.uv.every(v=>v>0 && v<1));
    assert(wood.pos.every(Number.isFinite));
  }
  console.log({mid,...total});
  if(!mid)counts=total;
  else assert.deepEqual(total,counts);
}
