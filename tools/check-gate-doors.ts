// node --import tsx tools/check-gate-doors.ts
import './holes/dom-shim';
import assert from 'node:assert/strict';
import { Group, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { dressGate, gateSize } from '../src/arch/city-gate';
import { Builder, DETAIL } from '../src/builder';
import { AUREA_POSTS } from '../src/benevento/arcus-traiani-dimensions';
import { wallPlan } from '../src/benevento/fabric';
import { archDoors } from '../src/benevento/sacramenti-doors';
import { GATES, SITES } from '../src/benevento/sites';
import { worldTerrain } from '../src/displace';

// At both detail levels each fixed gate must have timber on both jambs.
const fixed = wallPlan().gates;
assert.deepEqual([...fixed.map(g=>g.id),'sacramenti','aurea'].sort(), GATES.map(g=>g.id).sort());
for (const mid of [true,false]) {
  DETAIL.mid = mid;
  for (const g of fixed) {
    const b = new Builder();
    b.mode = 'render';
    dressGate(b,g);
    const {radius} = gateSize(g);
    const sides = new Set<number>();
    for (const geo of b.parts.get('wood') ?? []) {
      const p = geo.getAttribute('position');
      for (let i=0; i<p.count; i++) {
        const across = (p.getX(i)-g.x)*g.dx+(p.getZ(i)-g.z)*g.dz;
        assert(Math.abs(across)>radius-.35, g.id+' obstructed');
        sides.add(Math.sign(across));
      }
    }
    assert.equal(sides.size,2,g.id+' missing leaf');
  }
}

function frame(site:typeof SITES.arcusTraiani) {
  const group = new Group();
  group.position.set(site.x,worldTerrain(site.x,site.z),site.z);
  group.rotation.y = site.rot;
  return group;
}
const sacra=frame(SITES.arcusSacramenti), aurea=frame(SITES.arcusTraiani);
const material = new MeshBasicMaterial();
const gates = archDoors(sacra,aurea,material,material);
const guards = AUREA_POSTS.map(([x,z])=>aurea.localToWorld(new Vector3(x,0,z)));
for (const [arch,plane] of [[aurea,2.76],[sacra,-.85]] as const) {
  const world=(x:number,z:number)=>arch.localToWorld(new Vector3(x,1.65,z+plane));
  for (const side of [1,-1]) {
    const start=world(0,3.46*side), yaw=arch.rotation.y+(side>0?0:Math.PI);
    const step=world(0,0).sub(start).normalize();
    function advance(crowd=guards) {
      for (let i=0;i<110;i++) gates.update(1/60,start,()=>crowd);
      arch.updateMatrixWorld(true);
    }
    function check(closed:boolean) {
      for (const x of [-1.3,.2,1.3]) {
        const ray = new Raycaster(world(x,3.46*side),step,0,7);
        assert.equal(ray.intersectObject(arch).length>0,closed,'leaves across the passage');
      }
      const p=start.clone();
      for (let i=0;i<120;i++) {
        p.addScaledVector(step,.05);
        gates.update(1/60,p,()=>guards);
      }
      const distance=p.sub(start).dot(step);
      assert(closed ? Math.abs(distance-2.94)<.001 : Math.abs(distance-6)<.001, 'walking clearance');
    }
    advance();
    check(false);
    assert.equal(gates.action(start,yaw),'close');
    gates.toggle(start,yaw);
    advance();
    check(true);
    assert.equal(gates.action(start,yaw),'open');
    gates.toggle(start,yaw);
    advance();
    check(false);
    gates.toggle(start,yaw);
    for(let i=0;i<40;i++) gates.update(1/60,start,()=>guards);
    advance([...guards,world(0,-2).add(new Vector3(0,-1.65,0))]);
    check(false);
  }
}
console.log('Checked',GATES.length,'gates, including passage, collisions and pedestrian reopening from both approaches.');
