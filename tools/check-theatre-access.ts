// Run with node --import tsx tools/check-theatre-access.ts. Test the actual
// walking controller against the same lightweight collision build as the game.
import './holes/dom-shim';
import assert from 'node:assert/strict';
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Builder } from '../src/builder';
import { Player } from '../src/player';
import { EYE } from '../src/first-person';
import { fastTerrain, setSite } from '../src/displace';
import { groundCollider, initLayout } from '../src/world';
import { CHUNK, makeChunks } from '../src/benevento/fabric';
import { SITES } from '../src/benevento/sites';
import { arcadeBays, byDoor, inTheatre, theatreHomes } from '../src/benevento/theatre-homes';
import { caveaRows, THEATRE, theatrum } from '../src/benevento/theatrum';

const site = SITES.theatrum;
const { lay, holes } = initLayout();
const nearby = new Map([...makeChunks(lay, holes)].filter(([, q]) =>
  Math.hypot((q.i + .5) * CHUNK - site.x, (q.j + .5) * CHUNK - site.z) < 80));
const b = new Builder();
b.mode = 'collide';
groundCollider(b, nearby, holes);
setSite(site);
theatrum(b);
setSite(null);

const el = document.createElement('div');
document.getElementById = () => el;
const player = new Player(new T.Mesh(mergeGeometries(b.colliders)), new T.Vector3(), new T.PerspectiveCamera(), el);
const radius = () => Math.hypot(player.pos.x - site.x, player.pos.z - site.z);
const height = () => player.pos.y - EYE - fastTerrain(player.pos.x, player.pos.z);
const failures: string[] = [];
const rows = caveaRows();
const landing = rows.find(row => row.kind === 'walk')!;
for (const fps of [20, 60]) {
  function start(angle: number, r: number, y = 0) {
    player.resetInput();
    player.onGround = false;
    const [x,z] = inTheatre(...byDoor(r, 0, angle));
    player.pos.set(x, fastTerrain(x,z) + EYE + y + .5, z);
    for (let i=0; i<fps; i++) player.update(1/fps);
    assert(player.onGround, 'No ground at ' + [angle, r]);
    player.yaw = site.rot - Math.PI / 2 - angle;
  }
  function walk(key: string, seconds: number, stop: () => boolean = () => false) {
    player.keys.add(key);
    for (let i=0; i<seconds*fps && !stop(); i++) player.update(1/fps);
    player.keys.delete(key);
  }

  // The three households have real vaulted rooms behind the ring.
  // Every other bay must end at the wall, even in the roofless sectors.
  for (let i=0; i<arcadeBays; i++) {
    const home = theatreHomes.find(h => h.bay === i);
    start(((i+.5)/arcadeBays-.5)*Math.PI, THEATRE.RO-2);
    walk('KeyS', 2);
    const r = radius();
    if (home ? r < home.back || r > home.back+1.6 : r < THEATRE.RC || r > THEATRE.RC+2)
      failures.push(fps+' Hz bay '+i+' stopped at '+r.toFixed(2));
  }
  // Probe the worn lip between aisles as well. A walkable coping stone
  // used to let the player drop through to the vaults on the far side.
  for (let i=0; i<96; i++) {
    start(((i+.5)/96-.5)*Math.PI, THEATRE.RC-2, rows.at(-1)!.y);
    walk('KeyW', 1);
    if (radius() > THEATRE.RC+.3 || height() < 12)
      failures.push(fps+' Hz parapet '+i+' escaped at '+[radius(),height()].map(n=>n.toFixed(2)));
  }
  // Five aisles start at the orchestra. Six more branch from the first
  // walkway. Walk to the parapet, or to the collapse in the two ruined
  // sectors, then retrace the route without falling into the structure.
  for (let i=1; i<12; i++) {
    const r = i%2 ? landing.r + landing.d/2 : THEATRE.RI-1;
    start((i-6)*Math.PI/12, r, i%2 ? landing.y : .5);
    const slump = i===2 ? 17 : i===9 ? 25 : null;
    walk('KeyW', 9, () => slump !== null && radius() >= slump);
    const reached = slump === null
      ? radius() >= THEATRE.RC-2 && radius() <= THEATRE.RC && height() >= 12
      : radius() >= slump && height() >= (i===2 ? 2.5 : 6);
    if (!reached)
      failures.push(fps+' Hz aisle '+i+' climbed to '+[radius(),height()].map(n=>n.toFixed(2)));
    walk('KeyS', 10, () => radius() <= r);
    if (radius() > r+.2) failures.push(fps+' Hz aisle '+i+' blocked descending at '+radius().toFixed(2));
  }
}
assert.deepEqual(failures, []);
console.log('20 and 60 Hz: 25 arcade bays, 96 parapet sections, 11 stair routes up and down');
