import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { encounters, entry, read } from '../src/story/encounters';
import { selectLanguage } from '../src/story/copy';
import { approach, centre, meeting } from '../src/story/marks';
import { getTeleports, setLayoutForTools } from '../src/world';
import { layoutTown } from '../src/benevento/layout';

import { inPoly, distPolyline, WALL700, type P2 } from '../src/benevento/geo';
import { plotSolids, PLANNED } from '../src/benevento/plotfill';

const layout=layoutTown();
setLayoutForTools(layout);
const solids=layout.lots.map(l=>l.c.map(p=>[p.x,p.y] as P2));
for(const p of layout.plots)if(PLANNED.has(p.kind))solids.push(...plotSolids(p));
const sites = new Map(getTeleports().map(p => [p.name,p]));
Object.assign(globalThis,{document:{documentElement:{}}});
assert.equal(encounters.length,14);
assert.equal(new Set(encounters.map(q=>q.id)).size,encounters.length);
assert.equal(new Set(encounters.map(q=>q.scenes.start.place)).size,encounters.length);
assert.equal(entry(new URLSearchParams('chapter=grove')),'grove');
for (const language of ['it','en'] as const) {
  selectLanguage(language);
  let ends=0, pages=0;
  for (const q of encounters) {
    if(q.id==='naples'){
      const {start,count,petition}=q.scenes;
      assert.deepEqual([start.place,count.place,petition.place],['Domus Graeca','Horreum','Curtis Ducis']);
      const endings=petition.replies!.map(({to})=>q.scenes[q.scenes[to].replies![0].to]);
      assert.equal(new Set(endings.map(e=>read(e.revisit!))).size,3);
      for(const end of endings)assert(end.place===start.place && !end.replies?.length && read(end.revisit!));
    }
    if(q.id==='benedettine'){
      const {start,hand,ear}=q.scenes;
      assert.equal(start.place,'Sanctus Petrus ad Forum');
      assert.deepEqual(start.replies?.map(r=>r.to),['hand','ear']);
      assert(hand.revisit && ear.revisit && read(hand.revisit)!==read(ear.revisit));
      for(const scene of [start,hand,ear])assert(scene.lines.every(l=>l.actor===undefined));
    }
    const seen=new Set<string>();
    assert.equal(entry(new URLSearchParams({chapter:q.id})),q.id);
    assert(read(q.hook)&&read(q.title));
    const walk=(key:string,path=new Set<string>())=>{
      assert(!path.has(key),'cycle at '+key);
      const scene=q.scenes[key],here=q.id+'/'+key;
      seen.add(key);
      assert(scene.lines.length,here);
      const site=sites.get(scene.place);
      assert(site,here);
      const mark=meeting(site,q.id),goal=centre(mark),from=approach(mark);
      const range=Math.hypot(goal.x-from.x,goal.z-from.z);
      if(q.id==='naples'){
        assert(inPoly(goal.x,goal.z,WALL700),here);
        if(key==='start'||key==='count'){
          for(let step=0;step<=24;step++){
            const x=goal.x+(from.x-goal.x)*step/24,z=goal.z+(from.z-goal.z)*step/24;
            assert(!solids.some(b=>inPoly(x,z,b)||distPolyline(x,z,b,true)<.45),here+' blocked approach');
          }
        }
      }
      assert(range>5 && range<16 && Number.isFinite(from.y),here);
      assert(scene.cast.length>0 && scene.cast.length<=(q.id==='horses'?5:q.id==='theatre'?4:3),here);
      for(const l of scene.lines){
        assert(l.sound==='audience'||read(l.words).trim().length,here);
        if(l.sound)assert(existsSync('public/sound/'+l.sound+'.mp3'),here);
        if(l.actor!==undefined)assert(l.latin && read(scene.cast[l.actor].name),here);
      }
      if(!scene.replies?.length){ends++;return}
      assert(scene.replies.length<=3,here);
      for (const r of scene.replies){
        assert(read(r.label)&&q.scenes[r.to],here);
        walk(r.to,new Set(path).add(key));
      }
    };
    walk('start');
    assert.equal(seen.size,Object.keys(q.scenes).length);
    pages+=seen.size;
    if(q.id==='dianare')assert(!q.scenes.start.lines.some(l=>/toro|bull/i.test(read(l.words))));
  }
  console.log(language,encounters.length,'encounters,',pages,'scenes,',ends,'routes');
}
