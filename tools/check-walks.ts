import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { layoutTown } from '../src/benevento/layout';
import type { Player } from '../src/player';
import { encounters } from '../src/story/encounters';
import { Household, type Progress } from '../src/story/household';
import { centre, meeting } from '../src/story/marks';
import type { Stage } from '../src/story/stage';
import { getTeleports, setLayoutForTools } from '../src/world';

setLayoutForTools(layoutTown());
Object.assign(globalThis,{document:{documentElement:{}}});
const sites=getTeleports();
for(const [id,key] of [['theatre','listen'],['theatre','again'],['theatre','stay'],['theatre','mill'],['sara','tell'],['sara','mare'],['bridge','wish'],['horses','wall'],['horses','out'],['horses','yard'],['horses','picture'],['book','keep'],['book','abbot']]){
  const q=encounters.find(e=>e.id===id)!;
  const mark=meeting(sites.find(s=>s.name===q.scenes.start.place)!,id);
  const start=centre(mark);
  const actors:Vector3[]=[];
  const stage={
    occupied:false, clear(){this.occupied=false},direct(){this.occupied=true},
    floorAt(){return mark.y-1.65},
    place(i:number,p:{x:number;z:number},floor:number){actors[i]=new Vector3(p.x,floor,p.z)},
  };
  const player={pos:new Vector3(start.x,mark.y,start.z)} as Player;
  let p:Progress={scene:key,line:0,metres:0};
  const create=()=>new Household(q,stage as unknown as Stage,mark,'start',()=>p);
  let home=create(),writes=0;
  const tick=(track=true)=>home.tick(player,.05,track,()=>writes++);
  const {yaw}=home.route.at(0);
  player.pos.x-=4*Math.sin(yaw);
  player.pos.z-=4*Math.cos(yaw);
  let closest=Infinity;
  for(let i=0;i<200;i++){
    tick();
    if(id==='sara')closest=Math.min(closest,actors[0].distanceTo(actors[1]));
  }
  const paused=home.distance;
  assert(home.waiting&&home.walking&&paused>=4);
  for(let i=0;i<20;i++)tick();
  assert.equal(paused,home.distance);
  const guide=actors[home.guide].clone();
  player.pos.x+=200;
  tick();
  assert(!stage.occupied);
  p=JSON.parse(JSON.stringify(p));
  home=create();
  const arrival=home.arrival();
  player.pos.set(arrival.x,arrival.y,arrival.z);
  tick(false);
  assert(actors[home.guide].distanceTo(guide)<.01);
  for(let i=0;home.walking&&i<800;i++){
    const old=actors[home.guide];
    player.pos.copy(old);
    tick();
    assert(old.distanceTo(actors[home.guide])<.14);
    if(id==='sara')closest=Math.min(closest,actors[0].distanceTo(actors[1]));
  }
  assert(!home.walking&&writes>3&&stage.occupied);
  assert(closest>.65);
  const end=actors[home.guide].clone();
  p.done=true;
  tick(false);
  assert(stage.occupied&&end.distanceTo(actors[home.guide])<.01);
  if(home.neighbours.length&&key!=='mare')assert(end.distanceTo(actors[home.neighbours[0].index])<2);
  if(id==='theatre'){
    assert.equal(actors.length,4);
    assert.equal(home.neighbours.length,3);
    const saved=actors.map(a=>a.clone());
    for(const guest of home.neighbours){
      const at=actors[guest.index];
      assert.equal(at.x,guest.x);
      assert.equal(at.z,guest.z);
      assert(guest.index===1?at.distanceTo(end)>1:at.distanceTo(end)>10);
    }
    player.pos.x+=200;
    tick(false);
    assert(!stage.occupied);
    actors.length=0;
    delete p.metres;
    player.pos.copy(saved[2]);
    tick(false);
    assert.equal(actors.length,4);
    saved.forEach((a,i)=>assert(a.distanceTo(actors[i])<.01));
  }
  if(id==='horses'){
    assert.equal(actors.length,5);
    for(const guest of home.neighbours){
      const a=actors[guest.index];
      assert.equal(a.x,guest.x);
      assert.equal(a.z,guest.z);
      for(const b of actors)if(a!==b)assert(a.distanceTo(b)>1);
    }
    const speakers=q.scenes.wall.lines.map(l=>l.actor);
    assert.deepEqual(speakers,[2,3,4]);
    assert.deepEqual(q.scenes.wall.replies!.map(r=>r.to),['out','yard','picture']);
  }
  console.log(id,key,home.distance.toFixed(1)+'m',id==='sara'?'spacing '+closest.toFixed(2):'');
}
