// npx tsx tools/check-porticus.ts
import { strict as assert } from 'node:assert';
import * as T from 'three';
import { acceleratedRaycast, MeshBVH } from 'three-mesh-bvh';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { ChunkItems } from '../src/benevento/fabric';
import { Builder } from '../src/builder';
import { quadragintaRuins, getTeleports, groundCollider } from '../src/world';
import { SITES, PORTICUS_FLOOR, PORTICUS_DECK, siteToWorld, ROADS, GATES } from '../src/benevento/sites';
import { baseHeight } from '../src/benevento/geo';
import { porticusRooms } from '../src/benevento/sites';
import { setSite, fastTerrain, worldTerrain } from '../src/displace';

const b = new Builder(),
  site = SITES.quadraginta;
setSite(site);
quadragintaRuins(b);
// Local ground patch on the same elevation function. No other landmarks,
// NPCs, road furniture or gate meshes are included in this test.
setSite(null);
// Use the same world-aligned metre grid as the game. A plane aligned
// with the gallery would miss interpolation at the oblique rear wall.
const chunks=new Map<number,ChunkItems>();
for(let i=-21;i<=-12;i++)for(let j=-14;j<=-9;j++){
  const holes=porticusRooms.filter(({pts})=>pts.some(([x])=>x>=32*i)&&pts.some(([x])=>x<=32*i+32)
    &&pts.some(([,z])=>z>=32*j)&&pts.some(([,z])=>z<=32*j+32));
  chunks.set(chunks.size,{i,j,holes} as ChunkItems);
}
groundCollider(b,chunks,[]);
const mesh = new T.Mesh(mergeGeometries(b.colliders, false)!, new T.MeshBasicMaterial({ side: T.DoubleSide }));
Object.assign(mesh.geometry,{boundsTree:new MeshBVH(mesh.geometry)});
mesh.raycast=acceleratedRaycast;
mesh.updateMatrixWorld(true);
const pt = (u: number, v: number, height = 1.8) => {
  const [x, z] = siteToWorld(site, u, v);
  return new T.Vector3(x, fastTerrain(x, z) + height, z);
};
// The porticus owns no terrain adjustment. Test both survey nodes and
// intervening samples inside and outside the footprint of the vaults.
let samples=0;
for(let u=-80;u<=96;u+=.5)for(let v=-26;v<=14;v+=.5){
  const p=siteToWorld(site,u,v);
  assert.equal(worldTerrain(...p),baseHeight(...p),'altered hillside at '+[u,v]);
  samples++;
}
// Both jambs and the entire passage must stand clear of the hill.
const floorPt=(u:number,v:number,above=1.8)=>{
  const p=pt(u,v,above);
  if(Math.abs(v)<2.1&&u>=-35&&u<=45){
    const ramp=Math.max(0,Math.min(1,(u-30)/11))*1.57;
    const t=Math.min(1,Math.max(0,(-30-u)/5,(u-41)/4));
    p.y=(PORTICUS_FLOOR+ramp+above)*(1-t)+(p.y-.05)*t;
  }else if(v<0&&[8,26].some(x=>Math.abs(x-u)<1.6))p.y=PORTICUS_FLOOR+above;
  return p;
};
let clearance=Infinity;
for(let u=-30;u<=41;u+=.25)for(let v=-1.625;v<=1.625;v+=.125){
  clearance=Math.min(clearance,floorPt(u,v,0).y-pt(u,v,0).y);
  assert(clearance>0,'slope inside main gallery '+[u,v,clearance]);
}
const columns=b.parts.get('marble')!;
assert(columns.some(g=>{
  g.computeBoundingBox();
  const box=g.boundingBox!;
  return box.max.y>PORTICUS_FLOOR+PORTICUS_DECK+6.45 && box.max.x-box.min.x>50;
}), 'tall marble colonnade');
// The natural slope must enter the back wall and rise to the deck
// before the end of the paving, while the outer face looks downhill.
const top=PORTICUS_FLOOR+PORTICUS_DECK;
for(let u=-30;u<=31;u+=.25){
  assert(pt(u,-8,0).y>PORTICUS_FLOOR+.6,'bank misses ribs at '+u);
  assert(pt(u,-19.8,0).y>top,'paving misses hillside at '+u);
  assert(pt(u,2.73,0).y<PORTICUS_FLOOR+1.85,'buried windows at '+u);
}
const ray = new T.Raycaster();
// Follow the inner side of the flight past the jamb to the approach paving.
for(let i=0;i<24;i++){
  const u=31.25+i*.5;
  const origin=pt(u,-2.94,0);
  origin.y=top-i*.18+.1;
  ray.set(origin,new T.Vector3(0,-1,0));
  ray.far=.15;
  const hit=ray.intersectObject(mesh)[0];
  assert(hit && Math.abs(hit.distance-.1)<.025,'gap beside stair tread at '+u);
}
// The upper walk is one worn surface all the way to the rounded lip.
// Allow the vertical side below the turn, but no foldbacks or floating
// second layer just under the landing. Check the actual render triangles.
const paving=new MeshBVH(mergeGeometries(b.parts.get('slab')!,false)!);
const down=new T.Ray(new T.Vector3(),new T.Vector3(0,-1,0));
let lowest=Infinity, highest=-Infinity, landingRays=0;
for(let u=29.317;u<40.61;u+=.047)for(let v=-6.247;v<1.02;v+=.043){
  if(u>31.21 && v< -2.37) continue;
  const [x,z]=siteToWorld(site,u,v);
  down.origin.set(x,top+.15,z);
  const hits=paving.raycast(down,T.FrontSide,0,.34);
  assert.equal(hits.length,1,'missing or folded paving at '+[u,v]);
  const h=hits[0].point.y-top;
  lowest=Math.min(lowest,h);
  highest=Math.max(highest,h);
  landingRays++;
}
assert(highest-lowest>.075 && lowest>-.16 && highest<.07,'check terrace wear');
// Trace the rolled edge beside the stair, excluding the corner radii.
// The remaining flags should project beyond their broken neighbours.
const edge: number[] = [];
const probeCount = 106;
for (let i = 0; i < probeCount; i++) {
  const u = 32.25 + i * .075;
  for (let v = -3.3; v < -2.3; v += .02) {
    const [x, z] = siteToWorld(site, u, v);
    down.origin.set(x, top + .15, z);
    if (paving.raycastFirst(down, T.FrontSide, 0, .34)) {
      edge.push(v);
      break;
    }
  }
}
const rimVariation = Math.max(...edge) - Math.min(...edge);
assert(edge.length === probeCount && rimVariation > .28, 'missing or too regular Porticus rim');
// Test the rendered ribs, which have no colliders. Every edge must be
// shared by two triangles with opposite winding, including the broken ends.
for(const u of [-37,-43,56,62]){
  const centre=pt(u,0,0), edges=new Map<string,number>();
  for(const g of b.parts.get('limestone')!){
    const p=g.attributes.position;
    const vertex=(i:number)=>[p.getX(i),p.getY(i),p.getZ(i)].join(',');
    for(let i=0;i<p.count;i+=3){
      if(Math.hypot(p.getX(i)-centre.x,p.getZ(i)-centre.z)>3)continue;
      const face=[vertex(i),vertex(i+1),vertex(i+2)];
      for(let j=0;j<3;j++){
        const from=face[j],to=face[(j+1)%3];
        const key=from<to?from+'/'+to:to+'/'+from;
        edges.set(key,(edges.get(key)??0)+(from<to?1:-1));
      }
    }
  }
  assert(edges.size>0,'missing arch at '+u);
  assert([...edges.values()].every(balance=>balance===0),'open or reversed arch face at '+u);
}
// Check the chapel at terrace height, independently of the gallery below.
// The new furnishings block the aisles at their own footprints only.
assert((b.parts.get('votive')?.length ?? 0)>=3, 'painted wall and psalter');
for(const u of [24.4,25.6,26,26.4,27.6]){
  const origin=pt(u,-10,0);
  origin.y=PORTICUS_FLOOR+PORTICUS_DECK+.62;
  const dir=pt(u,-11,0).sub(pt(u,-10,0));
  dir.y=0;
  ray.set(origin,dir.normalize());
  ray.far=1.2;
  assert.equal(ray.intersectObject(mesh).length>0,Math.abs(u-26)>1,'chancel at '+u);
}
let rays = 0;
for (const [x, z, endX, endZ] of [
  [-80, 0, 96, 0],
  [-27,-.85,-7,-.85],
  [8, 0, 8, -17],
  [26, 0, 26, -12],
  // Pass through all three doorways below the windows.
  [-15.03, 10, -15.03, 4.3],
  [3.465, 10, 3.465, 4.3],
  [21.405, 10, 21.405, 4.3],
]) {
  for (const side of [-0.35, 0, 0.35])
    for (const height of [0.5, 1.75]) {
      const dx = x === endX ? side : 0,
        dz = z === endZ ? side : 0;
      // The road rises outside both mouths. Follow the player's path
      // over the ground, since an 83 m chord intersects the hillside.
      const steps = Math.ceil(Math.hypot(endX-x,endZ-z));
      let a = floorPt(x+dx,z+dz,height);
      for(let k=1;k<=steps;k++){
        const next = floorPt(x+dx+(endX-x)*k/steps,z+dz+(endZ-z)*k/steps,height);
        const d = next.clone().sub(a);
        ray.set(a,d.clone().normalize());
        ray.far=d.length();
        assert.equal(ray.intersectObject(mesh).length,0,'obstruction at '+[x,z,side,height,k]);
        rays++;
        a=next;
      }
    }
}
// Ensure a vacuous test of empty land is impossible.
for (const [x, z, dx, dz] of [
  [-20, 0, 0, 1],
  [24, 0, 0, -1],
  [8, -4, -1, 0],
  [26, -10, 1, 0],
]) {
  ray.set(
    floorPt(x, z),
    floorPt(x + dx, z + dz)
      .sub(floorPt(x, z))
      .normalize(),
  );
  ray.far = 2;
  assert.ok(ray.intersectObject(mesh).length, 'missing gallery flank at ' + [x, z]);
  ray.set(floorPt(x, z), new T.Vector3(0, 1, 0));
  ray.far = 3.6;
  assert.ok(ray.intersectObject(mesh).length, 'missing roof at ' + [x, z]);
}
const target = { addEventListener() {} },
  stub = { ...target, style: {}, classList: { remove() {} } };
Object.assign(globalThis, {
  ...target,
  location: { search: '' },
  matchMedia: () => ({ matches: false }),
  document: { ...target, getElementById: () => stub },
});
if (!globalThis.navigator) Object.defineProperty(globalThis, 'navigator', { value: {} });
const { Player } = await import('../src/player');
const path = ROADS.find((r) => r.name === 'Semita Porticus')!.pts;
const [gx, gz] = GATES.find((g) => g.id === 'laurentii')!.at;
const start = new T.Vector3(gx, fastTerrain(gx, gz) + 1.95, gz);
const player = new Player(mesh, start, new T.PerspectiveCamera(), stub as unknown as HTMLElement);
for (let i = 0; i < 40; i++) player.update(1 / 60);
let metres = 0;
const destinations = [
  ...path
    .slice()
    .reverse()
    .map(([x, z]) => new T.Vector3(x, 0, z)),
  pt(26, 0),
  pt(26, -12),
  pt(26, 0),
  pt(8, 0),
  pt(8, -16.8),
  pt(8, 0),
  pt(-80, 0),
  pt(48, 0),
  pt(48,-4.65),
  pt(30,-4.65),
  pt(30,-26),
  pt(30,-1.5),
  pt(26,-1.5),
  pt(26,-7.15),
  pt(26,-1.5),
  pt(-9,-1.5),
  pt(-9,-26),
  pt(-9,-1.5),
  pt(-26,-1.5),
  pt(-26,-26),
  pt(-26,-1.5),
  pt(30,-1.5),
  pt(30,-4.65),
  pt(48,-4.65),
  pt(48,0),
  pt(96,0),
];
for (const goal of destinations) {
  player.keys.add('KeyW');
  for (let i = 0; i < 2200; i++) {
    const dx = goal.x - player.pos.x,
      dz = goal.z - player.pos.z;
    if (Math.hypot(dx, dz) < 0.16) break;
    player.yaw = Math.atan2(-dx, -dz);
    player.update(1 / 60);
    assert.ok(player.onGround, 'lost footing toward '+goal.toArray()+' at '+player.pos.toArray());
    metres += Math.hypot(player.vel.x, player.vel.z) / 60;
  }
  if(goal.distanceTo(pt(26,-7.15))<.1 || goal.distanceTo(pt(-26,-1.5))<.1)
    assert.ok(Math.abs(player.pos.y-PORTICUS_FLOOR-PORTICUS_DECK-1.65)<.1,'missed upper floor');
  assert.ok(Math.hypot(goal.x - player.pos.x, goal.z - player.pos.z) < 0.16, 'blocked walking to ' + goal.toArray()+' at '+player.pos.toArray());
}
const tris = [...b.parts.values()].flat().reduce((n, g) => n + g.attributes.position.count / 3, 0);
const teleports = getTeleports();
const arrival = teleports.find((t) => t.name === 'Porticus Romanae');
assert.ok(arrival);
assert.ok(!teleports.some((t) => ['Catacumbae', 'Crypta'].includes(t.name)));
assert.equal(b.props.length, 0);
console.log(
  JSON.stringify(
    {
      triangles: tris,
      materials: b.parts.size,
      lamps: b.lamps.length,
      arrival,
      samples, clearance, rays, landingRays, rimVariation, lowest, highest,
      walked: Math.round(metres),
      destinations: destinations.length,
    },
    null,
    2,
  ),
);
