/** Validate the shipped meshopt geometry without loading a browser. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { loadTreePack } from '../../src/vegetation/pack';
import { addUnderstory } from '../../src/vegetation/understory';

T.TextureLoader.prototype.loadAsync = async () => new T.Texture();
globalThis.fetch = async path => new Response(readFileSync('public/' + path));
const p = await loadTreePack();
addUnderstory(p);
let tested=0, climbers=0;
for(const tree of p.trees) {
  if(tree.id.startsWith('ivy-')) climbers++;
  for(const [b,l] of tree.lods) {
    for(const index of [b,l]) if(index>=0) {
      const g=p.geos[index]!;
      for(const attr of Object.values(g.attributes)) assert(attr.array.every(Number.isFinite),tree.id);
      g.computeBoundingBox();
      const box=g.boundingBox!;
      assert(Math.max(-box.min.z,box.max.z)<tree.crown*1.5+2,tree.id+' escaped the crown');
      if(index===b) {
        const pos=g.attributes.position;
        let foot=Infinity;
        for(let i=0;i<pos.count;i++) if(pos.getY(i)<.3) {
          foot=Math.min(foot,Math.hypot(pos.getX(i),pos.getZ(i)));
        }
        assert(foot<tree.trunk*2+.5,tree.id+' moved away from its root');
      }
      tested++;
    }
  }
}
assert(climbers>=8);
console.log(tested,'finite meshes registered at roots,',climbers,'ivy profiles');

// Check actual layers, not just a count of tree instances. All ten mature
// trunk profiles need a foreground mantle and two aligned distant versions.
for (const host of p.trees.filter(t => /^(oak[MBL]|poplar)/.test(t.id))) {
  const vine = p.trees[p.byId.get('ivy-'+host.id)!];
  assert(vine, host.id+' has no matching climber');
  assert.equal(vine.lods.length,3);
  for (const [,leaf] of vine.lods) {
    const geom=p.geos[leaf]!;
    assert(geom.boundingBox!.max.y > 3.5, host.id+' loses its leaders');
    assert(geom.boundingBox!.min.y < .4,host.id+' floats above the root');
  }
  const near=p.geos[vine.lods[0][1]]!;
  const lobes=Array.from(near.attributes.aKind.array).filter(x=>x===2).length;
  assert(lobes>=30*250, host.id+' too few full leaves');
  assert(vine.tris[0]>vine.tris[1] && vine.tris[1]>vine.tris[2]);
}

const { TreeField } = await import('../../src/vegetation/field');
const { thickets } = await import('../../src/vegetation/thickets');
const field = new TreeField(p);
const bounds = {x0:-90,z0:-90,x1:90,z1:90};
thickets(field, {bounds, density:()=>.9, inside:(_,z)=>z<0, keepOut:x=>Math.abs(x)<2}, ()=>1);
const first = field.coverAt!(0,30).slice();
assert(first.length>3000,'dense test site has lost ground cover');
assert(first.every(a=>a.z>=0 && Math.abs(a.x)>=2),'plants entered a road or town');
assert.equal(field.coverAt!(420,420).length,0);
assert.deepEqual(field.coverAt!(0,30),first,'ground growth moved on return');
console.log(first.length,'shrubs, ferns and clumps across the test plots, exclusions and return trip passed');
