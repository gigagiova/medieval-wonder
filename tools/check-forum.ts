import { streetHeight } from '../src/benevento/forum-levels';
// Real street, stair and landmark colliders. Walk in both directions.
import assert from 'node:assert/strict';
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Builder } from '../src/builder';
import { setSite, fastTerrain } from '../src/displace';
import { buildChunk, makeChunks, CHUNK } from '../src/benevento/fabric';
import { PETRUS, SITES, siteToWorld } from '../src/benevento/sites';
import { PACCA_SITE, PACCA, buildPaccaBurials } from '../src/benevento/pacca-burials';
import { arcusSacramenti, forumMarket } from '../src/benevento/monuments';
import { forumAxis, funeraryPath, nave, court, apse } from '../src/benevento/forum-plan';
import { buildForum } from '../src/benevento/forum';
import { inPoly, baseHeight, type P2 } from '../src/benevento/geo';
import { initLayout, groundCollider } from '../src/world';

import { interiorAnchors } from '../src/benevento/interiors';
// Check the entire approach, including the archaeological site west
// of the lane. A narrow interpolated strip once hid the surveyed relief.
for(let x=-100;x<=-25;x+=.5)for(let z=-175;z<=-55;z+=.5)
  assert.equal(fastTerrain(x,z),baseHeight(x,z),'changed survey height at '+[x,z]);
const {lay,holes}=initLayout();
const church=lay.lots.filter(l=>l.explore?.id==='sanctusPetrusForum');
assert.equal(church.length,1);
assert.deepEqual(church[0].c.map(v=>v.toArray()),nave);
for(const lot of lay.lots) {
  if(lot===church[0])continue;
  const poly=lot.c.map(v=>v.toArray() as P2);
  if(poly[0][0]>-80 || poly[0][0]<-230)continue;
  for(const outline of [nave,apse,court]) for(let i=0;i<outline.length;i++){
    const [x,z]=outline[i], [X,Z]=outline[(i+1)%outline.length];
    for(let k=0;k<100;k++)
      assert(!inPoly(x+(X-x)*k/100,z+(Z-z)*k/100,poly),'overlap with house '+lot.id);
  }
}
const chunks=new Map([...makeChunks(lay,holes)].filter(([,c])=>
  c.i*CHUNK>=-224 && c.i*CHUNK<=-32 && c.j*CHUNK>=-224 && c.j*CHUNK<=-32));
const b=new Builder();
b.mode='collide';
for(const it of chunks.values())buildChunk(b,it);
groundCollider(b,chunks,holes);
setSite(PACCA_SITE);buildPaccaBurials(b);
setSite(SITES.arcusSacramenti);arcusSacramenti(b);
setSite(SITES.forum);forumMarket(b);
setSite(null);buildForum(b);
const mesh=new T.Mesh(mergeGeometries(b.colliders,false)!);
const target={addEventListener() {}};
const stub={...target,style:{},classList:{remove(){}}};
Object.assign(globalThis,{...target,location:{search:''},matchMedia:()=>({matches:false}),
  document:{...target,getElementById:()=>stub}});
if(!globalThis.navigator)Object.defineProperty(globalThis,'navigator',{value:{}});
const {Player}=await import('../src/player');
const cells = [...chunks.values()].flatMap(it=>it.lots).filter(l=>l.explore?.id==='dormitoriumPetri');
assert.equal(cells.length,1);
const dorm = interiorAnchors(cells[0]);
const hall=(u:number,v:number):P2=>[-79+.316*u+.948*v,-82-.948*u+.316*v];
const portico=(j:number,offset:number):P2=>[-73.4+1.35*j+.942*offset,-83.9-3.78*j+.336*offset];
const routes:P2[][]=[
  // Walk through both upper rooms, the breach in the northern range
  // and the service room behind the portico, then retrace each path.
  [hall(-7.65,14.6),hall(-7.65,6.53),hall(-1.85,6.53),hall(-1.85,12.55)],
  [hall(4.08,12.6),hall(4.08,18.45)],
  [hall(48.53,13.1),hall(48.53,18.4)],
  [hall(51.64,-4),hall(51.64,-.35),hall(56.1,-.35)],
  // From the open court through two intercolumniations and back.
  [portico(12.5,4),portico(12.5,-1.6),portico(13.5,-1.6),portico(13.5,4)],
  [portico(10,3.9),portico(10,-4.3)],
  // Cross the old bath hall, the breach in its partition and both
  // entrances. The far wing must leave the transverse lane usable.
  [hall(-12.3,-6.7),hall(-8,-6.7),hall(-2,-6.7),hall(7.7,-6.7),hall(9.22,-6.7),hall(9.22,6),hall(-4,19),hall(-4,27.1)],
  [hall(18.9,3.7),hall(18.9,1.6),hall(21.7,1.6)],
  // Cross the nave through each gap in the seating, from aisle to aisle.
  ...[-1.225, 1.245, 3.715].map(x => [siteToWorld(PETRUS,x,-3.89),siteToWorld(PETRUS,x,3.89)]),
  [siteToWorld(PETRUS,-8,0),...funeraryPath.slice(0,3),dorm.outside,dorm.door,dorm.stand,
    [(dorm.stand[0]+dorm.read[0])/2,(dorm.stand[1]+dorm.read[2])/2]],
  [siteToWorld(PETRUS,7.05,0),...funeraryPath,siteToWorld(PACCA_SITE,4,-6),siteToWorld(PACCA_SITE,PACCA.entry.x,PACCA.entry.z)],
  [siteToWorld(SITES.arcusSacramenti,0,4),...forumAxis.slice(0,-1),[-40,-164]],
];
for(const route of routes) {
  const [x,z]=route[0];
  const player=new Player(mesh,new T.Vector3(x,streetHeight(x,z)+1.96,z),new T.PerspectiveCamera(),stub as unknown as HTMLElement);
  for(let i=0;i<60;i++)player.update(1/60);
  for(const [u,v] of [...route.slice(1),...route.slice(0,-1).reverse()]){
    let i=0;
    for(;i<1000;i++){
      const dx=u-player.pos.x,dz=v-player.pos.z;
      if(Math.hypot(dx,dz)<.17)break;
      player.yaw=Math.atan2(-dx,-dz);
      player.keys.add('KeyW');
      player.update(1/60);
    }
    player.keys.clear();
    console.log(u.toFixed(1),v.toFixed(1),i,player.pos.toArray().map(n=>+n.toFixed(2)));
    assert(i<1000 && player.onGround && Math.abs(player.pos.y-streetHeight(u,v)-1.65)<.5,'unreachable waypoint');
  }
}
