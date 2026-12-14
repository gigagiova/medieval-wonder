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

// A dense path edge at phone height. Count the actual indices submitted
// across a full turn, including the detailed fronds in the tree batch.
const draws=field.commit();
const sprays=draws.children.filter(m=>m.name.startsWith('Understory ')) as T.Mesh<T.InstancedBufferGeometry>[];
assert.equal(sprays.length,2);
// At 8 m only the four shared shoots remain. Check shape, width and tint.
const [near,far]=sprays.map(m=>m.geometry);
for(const attr of ['position','blade']){
  const expected=far.attributes[attr].array;
  assert.deepEqual(near.attributes[attr].array.slice(0,expected.length),expected);
}
assert.deepEqual(near.index!.array.slice(0,far.index!.count),far.index!.array);
let peak=0, cover=0;
for(const aspect of [390/844,844/390]){
  const camera=new T.PerspectiveCamera(72,aspect,.05,900);
  camera.position.set(0,2.65,30);
  for(let i=0;i<24;i++){
    camera.rotation.set(-.12,Math.PI*i/12,0,'YXZ');
    camera.updateMatrixWorld();
    field.update(camera,true);
    let roots=0, triangles=0;
    for(const m of sprays){
      const g=m.geometry;
      assert(g.instanceCount<=g.attributes.root.count);
      assert.equal(m.visible,g.instanceCount>0);
      roots+=g.instanceCount;
      triangles+=g.instanceCount*g.index!.count/3;
    }
    assert.equal(roots,field.stats.sprays);
    assert(triangles<=field.stats.groundTris && field.stats.groundTris<=triangles+10500);
    peak=Math.max(peak,field.stats.groundTris);
    cover=Math.max(cover,roots);
  }
}
assert(cover>1200 && peak<46000,'sparse or over-budget understory');
console.log({peak,cover});
const {westUnderstory}=await import('../../src/benevento/west');
const {atCellarulo,cellaruloFinds,ruins}=await import('../../src/benevento/cellarulo-plan');
const blocked=(u:number,v:number)=>westUnderstory(...atCellarulo(u,v));
for(const [,u,,v] of cellaruloFinds)assert(blocked(u,v),'plant over a find');
for(const [u,v] of [[8,13],[-12.8,13.6],[0,18],[0,0]])assert(blocked(u,v),'blocked kiln, shelter or track');
for(const {runs,bounds:[x,z,X,Z]} of ruins){
  for(const [a,b,c,d] of runs)for(let n=0;n<=10;n++)
    assert(blocked(a+(c-a)*n/10,b+(d-b)*n/10),'plant inside masonry');
  let free=0;
  for(let u=x+.125;u<X;u+=.25)for(let v=z+.125;v<Z;v+=.25)if(!blocked(u,v))free++;
  assert(free>3*(X-x)*(Z-z),'ruin excluded as a rectangle');
}
console.log('Cellarulo planting and clearances passed');

// Walk the same gap through a dense stand in both directions. A tree or
// climber already in the foreground must keep its mesh as we pass it.
const {buildForest}=await import('../../src/forest');
const {Builder}=await import('../../src/builder');
const {field:height,fastTerrain}=await import('../../src/displace');
Object.assign(globalThis,{window:globalThis});
const grove=buildForest(new T.Scene(),new Builder(),{
  inside:(x,z)=>Math.hypot(x,z)<72,keepOut:(x,z)=>Math.abs(x-3)<7 && z>60 && z<200,
}).userData.trees as InstanceType<typeof TreeField>;
const eye=new T.PerspectiveCamera(72,390/844,.05,900);
const root=new T.Vector3();
let checked=0;
for(let step=0;step<=80;step++){
  const x=53,z=158+Math.abs(40-step)*.5;
  eye.position.set(x,1.65+height(x,0,z,'ground',root).y+fastTerrain(x,z),z);
  eye.rotation.set(-.06,step>40?Math.PI:0,0,'YXZ');
  eye.updateMatrixWorld();
  const previous=grove['lod'].slice();
  grove.update(eye,true);
  for(let i=0;i<previous.length;i++){
    if(previous[i]===255 || root.fromArray(grove['pos'],3*i).distanceTo(eye.position)>10)continue;
    assert.equal(grove['lod'][i],previous[i],'tree or ivy switched within 10 m');
    checked++;
  }
}
assert(checked>100,'walk missed the grove');
console.log(checked,'foreground tree and ivy checks passed');
