// npx tsx tools/check-mill.ts
// Test against the actual winter ribbon, including its extension beyond the surveyed banks.
import assert from 'node:assert/strict';
import * as T from 'three';
import { Builder } from '../src/builder';
import { fastTerrain, setSite } from '../src/displace';
import { SITES, siteToWorld, ROADS } from '../src/benevento/sites';
import { buildRivers } from '../src/benevento/rivers';
import { molendinum } from '../src/benevento/monuments';
import { getTeleports } from '../src/world';

const site = SITES.molendinum;
const scene = new T.Scene();
buildRivers(scene);
const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(0,-1,0));
function water(x:number,z:number) {
  ray.ray.origin.set(x,100,z);
  return ray.intersectObjects(scene.children,false)[0]?.point.y ?? -Infinity;
}
function dry(x:number,z:number) {
  const freeboard = fastTerrain(x,z)-water(x,z);
  assert(freeboard > .16, `Flooded mill access at ${x},${z} (clearance ${freeboard})`);
}
const landing = getTeleports().find(t=>t.name==='Molendinum')!;
dry(landing.x,landing.z);
const lane = ROADS.find(r=>r.name==='Semita Molendini')!;
for(let i=1;i<lane.pts.length;i++) {
  const [x,z]=lane.pts[i-1], [u,v]=lane.pts[i];
  const count=Math.ceil(Math.hypot(u-x,v-z)*2);
  for(let j=0;j<=count;j++) dry(x+(u-x)*j/count,z+(v-z)*j/count);
}

const group=new T.Group(), builder=new Builder();
setSite(site);
try { molendinum(builder,group); } finally { setSite(null); }
assert.equal(builder.absY,null);
const wheel=group.children[0] as T.Mesh;
const [x,z]=siteToWorld(site,wheel.position.x,wheel.position.z);
wheel.geometry.computeBoundingBox();
const bottom=fastTerrain(site.x,site.z)+wheel.position.y+wheel.geometry.boundingBox!.min.y;
console.log({bottom,water:water(x,z),bed:fastTerrain(x,z),floor:fastTerrain(site.x,site.z)});
assert(bottom>fastTerrain(x,z),'Paddles hit the bank');
assert(water(x,z)-bottom>.04 && water(x,z)-bottom<.35,'Only the paddle tips should dip into the Sabato');

// Walk straight through the arch with clearance for the player's 35 cm radius.
const material = new T.MeshBasicMaterial({side:T.DoubleSide});
const obstacles = builder.colliders.map(g=>new T.Mesh(g,material));
// Test the occupied foundation itself. Water may run below the mill.
const footing=obstacles[0];
const floor=fastTerrain(...siteToWorld(site,-3.5,-3.58))+.04;
for(let u=-3.46;u<3.47;u+=.25) for(let v=-3;v<2.7;v+=.25) {
  const [a,b]=siteToWorld(site,u,v);
  ray.ray.origin.set(a,100,b);
  const y=ray.intersectObject(footing)[0]?.point.y;
  assert(Math.abs(y-floor)<.001 && y-water(a,b)>.16 && y>fastTerrain(a,b),`Dry mill floor at ${u},${v} (expected ${floor}, hit ${y})`);
}
let previous=-Infinity;
for(let v=-5.5;v<-3;v+=.05) {
  const [a,b]=siteToWorld(site,0,v);
  ray.ray.origin.set(a,100,b);
  const y=Math.max(fastTerrain(a,b),ray.intersectObjects(obstacles.slice(0,5))[0]?.point.y??-Infinity);
  assert(y-water(a,b)>.16 && (previous===-Infinity || Math.abs(y-previous)<.245),'Dry, climbable steps');
  previous=y;
}
for (const dx of [-.35,0,.35]) {
  const [ax,az]=siteToWorld(site,dx,-4.8);
  const [bx,bz]=siteToWorld(site,dx,-1.35);
  const dir = new T.Vector3(bx-ax,0,bz-az);
  ray.far=dir.length();
  for (const h of [.18,.9,1.75]) {
    ray.set(new T.Vector3(ax,floor+h,az),dir.normalize());
    assert.equal(ray.intersectObjects(obstacles,false).length,0,'Blocked mill entrance');
  }
}
