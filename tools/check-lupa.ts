// node --import tsx tools/check-lupa.ts
import './holes/dom-shim';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { mystery } from '../src/lupa';
import { selectLanguage } from '../src/story/copy';

const here = new Vector3(-7.99,1.65,-61.34);
const targets = [
  new Vector3(-7.93,1.74,-62.98),
  new Vector3(-6.86,.91,-60.97),
  new Vector3(-8.99,.77,-61.87),
];
const aim = targets.map(p => p.sub(here).normalize());
for (const lang of ['it','en'] as const) {
  for(const order of ['012','021','102','120','201','210']) {
    const storage = new Map<string,string>();
    Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
      getItem:(k:string)=>storage.get(k),setItem:(k:string,x:string)=>storage.set(k,x),
    }});
    selectLanguage(lang);
    let removed = 0, page = '';
    const start = () => mystery(()=>{removed++},async text=>{page = text.body;});
    const focus = start();
    assert(!focus(new Vector3(-8,1.65,-58),aim[0]));
    for(const i of order) {
      assert.notEqual(focus(here,aim[0])?.verb,lang==='it'?'Stacca':'Pull out');
      const item=focus(here,aim[Number(i)])!;
      item.activate();
      assert(page.length>100);
    }
    assert.equal(removed,0);
    const detach = focus(here,aim[0])!;
    assert.equal(detach.verb,lang==='it'?'Stacca':'Pull out');
    detach.activate();
    assert.equal(removed,1);
    const resumed=start();
    assert.equal(removed,2);
    resumed(here,aim[0])!.activate();
    assert(page.startsWith(lang==='it'?'Dio non esiste.':'There is no God.'));
  }
}
console.log('Lupa: all six discovery orders and reloads in Italian and English passed.');
