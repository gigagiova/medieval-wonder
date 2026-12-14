// node --import tsx tools/check-pietro-floor.ts
import assert from 'node:assert/strict';
import { Ray, Vector3, FrontSide, DoubleSide } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MeshBVH } from 'three-mesh-bvh';
import { Builder, DETAIL } from '../src/builder';
import { PETRUS, siteToWorld } from '../src/benevento/sites';
import { buildSanPietro } from '../src/benevento/san-pietro';
import type { MatName } from '../src/materials';
import { fastTerrain } from '../src/displace';
for(const mid of [false,true]){
  DETAIL.mid=mid;
  const b=new Builder();
  b.mode='render';
  buildSanPietro(b);
  const surfaces=(names: MatName[])=>new MeshBVH(mergeGeometries(names.flatMap(m=>b.parts.get(m)??[]),false));
  const floor=surfaces(['beddedBasalt']), stripe=surfaces(['brick','limestone']);
  const ray=new Ray(new Vector3(),new Vector3(0,-1,0));
  // Span the nave and both former stripes, then sample the curved apse.
  // Exclude the raised limestone platform and the apse wall.
  let n=0;
  for(let u=-11.04;u<12.55;u+=.05)for(let v=-1.426;v<1.43;v+=.041){
    if(u>6.35&&u<9.94)continue;
    if(u>=9.94&&Math.hypot(u-10,v)>2.57)continue;
    const [x,z]=siteToWorld(PETRUS,u,v);
    ray.origin.set(x,fastTerrain(x,z)+.19,z);
    const hits=floor.raycast(ray,FrontSide,0,.21);
    assert.equal(hits.length,1,'basalt at '+[u,v]);
    assert(!stripe.raycastFirst(ray,FrontSide,0,hits[0].distance+.0001),'stripe at '+[u,v]);
    n++;
  }
  assert(n>27000);
  // Probe across the actual cut around each base. At floor height the
  // grout must tuck under the stone and meet the undisturbed basalt outside.
  const stone=surfaces(['granite','limestone','marble']);
  const radial=new Ray();
  let seams=0;
  for (const side of [-1,1]) for (let i=0;i<7;i++) {
    const [x,z]=siteToWorld(PETRUS,-9.87+i*2.47,side*2.49);
    const y=fastTerrain(x,z)+.08;
    radial.origin.set(x,y,z);
    for (let j=0;j<96;j++) {
      const a=(j+.31)*Math.PI/48;
      radial.direction.set(Math.cos(a),0,Math.sin(a));
      const foot=stone.raycastFirst(radial,DoubleSide,0,1);
      assert(foot && foot.distance>.65);
      for (const d of [-.012,0,.013,.04,.115,.24,.32]) {
        radial.at(foot.distance+d,ray.origin);
        ray.origin.y+=.1;
        const hits=floor.raycast(ray,FrontSide,0,.14);
        assert.equal(hits.length,1,'gap or overlap at '+[side,i,j,d]);
        if (d>=.115) assert(Math.abs(hits[0].point.y-y)<.002);
        seams++;
      }
    }
  }
  console.log({mid, basaltSamples:n, seams});
}
