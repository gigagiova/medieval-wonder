// node --import tsx tools/check-cathedral.ts
import './holes/dom-shim';
import assert from 'node:assert/strict';
import * as T from 'three';
import { Builder } from '../src/builder';
import { setSite, worldTerrain } from '../src/displace';
import { SITES, siteToWorld } from '../src/benevento/sites';
import { candle, polykandelon } from '../src/lights';
import { buildLibrary, isSecretDoorOpen, setSecretDoor, pushOutOfSecretDoor, updateLibrary } from '../src/library';
import { Player } from '../src/player';
import { church } from '../src/world';

const site = SITES.episcopium;
setSite(site);
for (const lit of [true, false]) {
  const b = new Builder();
  const place = () => candle(b, -16.46, .755, -62.5, .36, false, lit, 'marble');
  place();
  const flame = b.flames[0].pos;
  const wax = b.parts.get('bone')![0];
  wax.computeBoundingBox();
  const top = wax.boundingBox!.getCenter(new T.Vector3());
  top.y = wax.boundingBox!.max.y;
  assert(flame.distanceTo(top) < .012, 'flame separated from wax');
  assert.equal(b.lamps.length, Number(lit));
  if (lit) assert(Math.abs(b.lamps[0].pos.distanceTo(flame) - .06) < 1e-6);
  assert.equal(b.absY, null);
  b.bakedCells = [];
  place();
  assert(flame.equals(b.flames[1].pos), 'precompiled candle position changed');
}
const ring = new Builder();
polykandelon(ring, -17, 4, -46.5, 10.5, 8);
assert.equal(ring.flames.length, 8);
ring.parts.get('horn')!.forEach((cup, i) => {
  const box = new T.Box3().setFromBufferAttribute(cup.attributes.position as T.BufferAttribute);
  const rim = box.getCenter(new T.Vector3());
  rim.y = box.max.y;
  assert(rim.distanceTo(ring.flames[i].pos) < .012, 'flame separated from oil cup');
});

// Reproduce the cathedral's actual rotation and ground level. The standalone
// library scene alone cannot reveal a world-aligned box spanning the opening.
const scene = new T.Scene(), frame = new T.Group();
const [x,z] = siteToWorld(site,0,0);
frame.position.set(x,worldTerrain(site.x,site.z),z);
frame.rotation.y = site.rot;
scene.add(frame);
frame.updateMatrixWorld();
const b = new Builder();
b.mode = 'collide';
church(b,true);
buildLibrary(b,frame as T.Scene,true);
const workshop=frame.getObjectByName('Officina')!;
assert(workshop);
const fittings=workshop.children.filter((o): o is T.Mesh => o instanceof T.Mesh && !!o.geometry.attributes.finish);
assert.equal(fittings.length,3,'expected one static batch, painted field and removable tube');
for(const mesh of fittings) {
  const a=mesh.geometry.attributes;
  for(const name of ['position','normal','finish','color','uv']){
    assert.equal(a[name].count,a.position.count);
    assert(a[name].array.every(Number.isFinite),name);
  }
}
b.collide(new T.BoxGeometry(6,.2,20).translate(-8,-.1,-55));
setSite(null);
const {collider} = b.build(scene);
document.getElementById = () => document.createElement('div');
const camera = new T.PerspectiveCamera();
const player = new Player(collider,new T.Vector3(),camera,document.body);
player.yaw = site.rot;
const local = () => frame.worldToLocal(player.pos.clone());
const proxy = new T.PerspectiveCamera();
let now = 1000;
Object.defineProperty(performance, 'now', {value: () => now, configurable: true});
function walk(key: string, frames: number) {
  player.keys.clear();
  if (key) player.keys.add(key);
  for (let i=0; i<frames; i++) {
    now += 1000/60;
    player.update(1/60);
    pushOutOfSecretDoor(player.pos);
    proxy.position.copy(local());
    updateLibrary(proxy);
  }
}
for (const sx of [-8,-8.1,-7.9]) {
  player.pos.copy(frame.localToWorld(new T.Vector3(sx,1.65,-56)));
  player.vel.set(0,0,0);
  walk('KeyW',45);
  assert(local().z > -58.3, 'walked through closed press');
  setSecretDoor(true);
  // Test both waiting for the swing and continuing to walk against it.
  const held = sx === -8;
  walk(held ? 'KeyW' : '',110);
  assert(isSecretDoorOpen());
  walk('KeyW',held ? 15 : 70);
  assert(workshop.visible);
  assert(local().z < -60, 'blocked walking into the workshop');
  walk('KeyS',95);
  assert(local().z > -57, 'blocked leaving the workshop');
  setSecretDoor(false);
  walk('',110);
  assert(!isSecretDoorOpen());
  assert(!workshop.visible);
}
console.log('Cathedral candles, hanging cups and three round trips through the moving press passed.');
