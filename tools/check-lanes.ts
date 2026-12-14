import assert from 'node:assert/strict';
import { livestockFolds, pastures } from '../src/animals/haunts';
import { neighbours } from '../src/story/walks';
import { inPoly } from '../src/benevento/geo';
import * as T from 'three';
import { Acc, Frame, voussoirs, masonry } from '../src/arch/kit';
import { readFileSync } from 'node:fs';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { animal, laneAnimals, loadAnimals } from '../src/animals/lanes';
import { walks } from "../src/animals/gait";
import { layoutTown, STREET } from '../src/benevento/layout';
import { traianaRooms } from '../src/benevento/remains';
import { planPlot } from '../src/benevento/plotfill';

// A groove should share its section. A fully bevelled isolated block
// would take 52 triangles and repeat two concealed end faces per joint.
const trim = new Acc();
const facade = Frame.facade(0, 0, 1, 0, 0, 1);
voussoirs(trim, 'brick', facade, 0, 2, 0.7, 0.95, -0.07, 0.05, 0, Math.PI, 0.1);
assert.equal(trim.tris, 0, 'brick openings have no stone rim');
voussoirs(trim, 'block', facade, 0, 2, 0.7, 0.95, -0.07, 0.05, 0, Math.PI, 0.1);
assert(trim.tris <= 27 * 30 && trim.tris >= 25 * 30);
const rows = Array.from({ length: 8 }, (_, i) => ({ y: i * 0.32, h: 0.32, width: i % 2 ? 0.31 : 0.42 }));
const count = trim.tris;
masonry(trim, 'block', facade, 1, 1, 0, rows);
assert.equal(trim.tris - count, 8 * 30);
console.log(count, 'triangles in the ring,', trim.tris - count, 'in eight jamb courses');

const town = layoutTown();
// A gable or doorway belongs to a room, including in the gate yard.
let rooms = 0;
for (const plan of [traianaRooms(), ...town.plots.map((p) => planPlot(p))]) {
  for (const w of plan.ruins) {
    assert(w.L > 0 && w.h > 0 && w.open >= 0 && w.open < w.L);
    if (!w.open) continue;
    assert(w.open >= 1.2 && plan.ruins.length >= 4);
    if (w.profile === 'front') {
      const others = plan.ruins.filter((q) => q.profile === 'return');
      for (const sign of [-1, 1]) {
        const x = w.x + (sign * Math.cos(w.ry) * w.L) / 2,
          z = w.z - (sign * Math.sin(w.ry) * w.L) / 2;
        assert(
          others.some(
            (q) => Math.hypot(x - q.x - (Math.cos(q.ry) * q.L) / 2, z - q.z + (Math.sin(q.ry) * q.L) / 2) < 0.3,
          ),
          'missing wall at a front corner',
        );
      }
      rooms++;
    }
  }
}
console.log(rooms, 'connected room fronts');
let verges = 0;
for (const p of town.plots) {
  if (p.kind !== 'verge') continue;
  const [x, z, r] = p.free!;
  for (let dx = -r; dx <= r; dx += 0.25)
    for (let dz = -r; dz <= r; dz += 0.25) {
      const k = town.r.idx(x + dx, z + dz);
      assert.equal(town.r.grid[k], STREET);
      assert(!town.r.trod[k]);
    }
  const q = planPlot(p);
  assert.equal(q.shells.length + q.trees.length + q.spoil.length + q.woodpiles.length, 1);
  for (const w of q.ruins)
    for (const t of [-1, 1]) {
      const dx = w.x - x + (t * Math.cos(w.ry) * w.L) / 2;
      const dz = w.z - z - (t * Math.sin(w.ry) * w.L) / 2;
      assert(Math.hypot(dx, dz) < r - 0.24, 'wall too close to edge of verge');
    }
  verges++;
}
console.log(verges, 'verges clear of worn paths');
await loadAnimals({
  texture: async () => new T.Texture(),
  model: async (path) => {
    const raw = JSON.parse(readFileSync('public/' + path, 'utf8'));
    const bytes = Uint8Array.from(Buffer.from(raw.buffers[0].uri.split(',')[1], 'base64'));
    return new GLTFLoader()
      .register(() => ({
        name: 'animal-test',
        async loadBufferView(i) {
          const q = raw.bufferViews[i],
            start = q.byteOffset ?? 0;
          return bytes.buffer.slice(start, start + q.byteLength);
        },
      }))
      .parseAsync(raw, '');
  },
});
for (const kind of ['cat', 'dog', 'horse', 'sheep', 'pig', 'boar'] as const) {
  const { mesh, pose } = animal(kind, 0);
  const g = mesh.geometry;
  for (const d of [0, 10, 0]) {
    pose(0, 0, 0, 0, 0, d);
    const geo = mesh.geometry;
    assert(geo.index!.count / 3 <= (d === 0 ? 14000 : 3000));
    const ink = geo.getAttribute('_ink'),
      n = geo.getAttribute('normal'),
      p = geo.getAttribute('position');
    assert(mesh.material instanceof T.MeshLambertMaterial, kind + ' diffuse coat');
    if (kind === 'horse') {
      let longest = Infinity,
        locks = 0;
      for (let i = 0; i < p.count; i++) {
        if (p.getZ(i) < -345) longest = Math.min(longest, p.getY(i) * mesh.scale.y);
        if (ink.getY(i) === 6) locks++;
      }
      assert(longest > 0.4 && longest < 0.51, 'Tail should end near the hocks');
      assert(locks > 150, 'The mane must survive the distance transition');
      // Sample the silhouette across the right foreleg. The muscular
      // forearm must carry more volume than the knee and lower cannon.
      const width = (y: number) => {
        let min = Infinity, max = -Infinity;
        const ix = geo.index!;
        for (let j = 0; j < ix.count; j++) {
          const a = ix.getX(j), b = ix.getX(j % 3 === 2 ? j - 2 : j + 1);
          if (p.getZ(a) < 75 || p.getX(a) < 0 || p.getY(a) >= y || p.getY(b) < y) continue;
          const x = T.MathUtils.lerp(p.getX(a), p.getX(b), (y - p.getY(a)) / (p.getY(b) - p.getY(a)));
          min = Math.min(min, x);
          max = Math.max(max, x);
        }
        return (max - min) * mesh.scale.x;
      };
      const forearm = width(255), knee = width(185), cannon = width(105);
      assert(forearm > .12 && forearm > knee && knee > cannon && cannon > .063,
        'foreleg proportions ' + [forearm, knee, cannon].join(', '));
    }
    for (const side of [-1, 1]) {
      let found = 0;
      for (let i = 0; i < p.count; i++)
        if (
          p.getX(i) * side > 0 &&
          ink.getY(i) === 2 &&
          (kind === 'cat' || kind === 'dog' ? n.getZ(i) > 0.5 : n.getX(i) * side > 0.36)
        )
          found++;
      assert(found > 15, 'Visible iris on both sides');
    }
  }
  // Follow the same surface points throughout a dip. The back between
  // the loin and the blades must round forward while the feet stay put.
  const shoulder = {
    horse: [142,453,117], sheep: [157,349,137], dog: [181,382,128],
    cat: [176,393,121], pig: [137,347,153], boar: [135,343,151],
  }[kind];
  for (const distance of [10,0]) {
    pose(0,0,0,0,0,distance);
    const {rest,position,_ink} = mesh.geometry.attributes;
    const stance = position.clone();
    if (kind === 'horse') {
      const toes = [-1, 1].map(side => {
        let tip = 0;
        for (let i = 0; i < rest.count; i++) {
          if (rest.getY(i) < 30 && rest.getX(i) * side > 0) tip = Math.max(tip, stance.getZ(i));
        }
        return tip;
      });
      assert(Math.abs(toes[1] - toes[0]) > 55, 'forefeet staggered for support');
    }
    // Intersect the back at z=0. Coarse meshes can span this line
    // with a single large triangle, especially on the cat.
    const indices = mesh.geometry.index!;
    let a = -1, b = -1, fraction = 0, height = -Infinity;
    for (let j = 0; j < indices.count; j++) {
      const i0 = indices.getX(j), i1 = indices.getX(j%3===2 ? j-2 : j+1);
      const start = rest.getZ(i0), end = rest.getZ(i1);
      if (start > 0 || end <= 0 || _ink.getY(i0) !== 0) continue;
      const t = -start / (end - start);
      const y = T.MathUtils.lerp(rest.getY(i0), rest.getY(i1), t);
      if (y > height) { a=i0; b=i1; fraction=t; height=y; }
    }
    let blade = 0, eye = -1, best = Infinity;
    const feet: number[] = [];
    for (let j=0;j<rest.count;j++) {
      if (rest.getY(j)<90) feet.push(j);
      if (_ink.getY(j)===2) eye=j;
      const gap = Math.hypot(rest.getZ(j)-shoulder[0],rest.getY(j)-shoulder[1],
        Math.abs(rest.getX(j))-shoulder[2]);
      if (gap<best) { best=gap; blade=j; }
    }
    assert(feet.length && eye>=0 && best<55 && a>=0,kind+' landmarks');
    let previous = position.getY(eye);
    for (let j=1;j<=16;j++) {
      pose(0,0,0,j/16,0,distance);
      for (const point of feet) {
        assert(Math.abs(position.getY(point)-stance.getY(point))<.01,kind+' foot lift');
        assert(Math.abs(position.getZ(point)-stance.getZ(point))<.01,kind+' foot slide');
      }

      assert(position.getY(eye)<previous,kind+' head reversed');
      previous=position.getY(eye);
      const amount=j/16;
      assert(position.getZ(blade)-rest.getZ(blade)>24*amount,kind+' shoulder travel');
      assert(T.MathUtils.lerp(position.getZ(a), position.getZ(b), fraction)>16*amount,kind+' back travel');
      assert(T.MathUtils.lerp(position.getY(a), position.getY(b), fraction)-height>12*amount,kind+' back rise');
    }
  }
  // The face must be carried rigidly in a dip. Measure across the
  // eye rims on the full pose, including when the head turns.
  const ink = g.getAttribute('_ink'),
    pos = g.getAttribute('position');
  const eyes = [-1, 1].map((side) => {
    for (let i = 0; i < pos.count; i++) if (ink.getY(i) === 2 && pos.getX(i) * side > 0) return i;
    throw Error('missing iris');
  });
  const span = () =>
    new T.Vector3()
      .fromBufferAttribute(pos, eyes[0])
      .distanceTo(new T.Vector3().fromBufferAttribute(pos, eyes[1]));
  const start = span();
  for (let j = 0; j <= 20; j++) {
    pose(0, 0, 0, j / 20, Math.sin(j * 0.31));
    assert(Math.abs(span() / start - 1) < 0.015, kind + ' skull deformation');
  }
  console.log(kind, g.index!.count / 3, 'near triangles');
  for (let i = 0; i < 40; i++) {
    pose(i / 40, i * 0.1, i < 30 ? 1 : 0, i >= 30 ? 1 : 0, Math.sin(i) * 0.8);
    const p = g.getAttribute('position');
    assert(p.array.every(Number.isFinite));
    g.computeBoundingBox();
    assert(
      g.boundingBox!.min.y > -4 && g.boundingBox!.min.y < 8,
      `${kind} ${i} grounded stance ${g.boundingBox!.min.y}`,
    );
  }
}
const cam = new T.PerspectiveCamera();
cam.position.set(388, 39, -224);
const pack = laneAnimals(new T.Scene(), {
  streets: town.streets,
  ground: () => 37,
  visible: () => true,
  safe: (x, z) => x > 379 && x < 399 && z < -215 && z > -233,
});
for (let i = 0; i < 1200; i++) {
  pack.update(0.05, cam);
  for (const a of pack.debug()) {
    const { x, z } = a.position;
    assert(x > 379 && x < 399 && z < -215 && z > -233, 'animal entered blocked ground');
  }
}
const visible = pack.debug();
assert(visible.some((a) => a.cat) && visible.some((a) => !a.cat));
assert(visible.every((a) => a.step > 3));
cam.position.set(4000, 0, 0);
for (let i = 0; i < 15; i++) pack.update(0.05, cam);
assert.equal(pack.debug().length, 0);
console.log('Walk, pause, collision and distance checks passed');

const fold = laneAnimals(new T.Scene(), {
  folds: [
    {kind:"sheep",ring:[
      [0, 0],
      [8, 0],
      [8, 7],
      [0, 7],
    ]},
    {kind:"pig",ring:[
      [12, 0],
      [20, 0],
      [20, 7],
      [12, 7],
    ]},
  ],
  streets: [],
  ground: () => 0,
  safe: () => true,
  visible: () => true,
});
for (const [x, z, kind] of [
  [8, 4, 'sheep'],
  [16, 4, 'pig'],
  [411, -249, 'horse'],
  [-383, 455, 'boar'],
] as const) {
  cam.position.set(x, 1.6, z);
  for (let i = 0; i < 240; i++) {
    fold.update(0.05, cam);
    const active = fold.debug();
    assert(active.length <= 8 && active.some((a) => a.kind === kind));
    for (const a of active) {
      if (a.kind === 'pig' || a.kind === 'sheep') {
        const u = a.position.x - (a.kind === 'pig' ? 12 : 0);
        assert(u > 0.75 && u < 7.25 && a.position.z > 0.75 && a.position.z < 6.25);
      }
    }
  }
}
console.log('Livestock, flock containment and woodland checks passed');

// Walk the actual town plan. Gardens have identical hurdles but are planted.
const folds = livestockFolds(town.plots.map(p=>({...p,pens:planPlot(p).pens})));
assert(folds.filter(f=>f.kind==='sheep').length>=10);
assert(folds.filter(f=>f.kind==='pig').length>=2);
const yard = new T.Scene();
const game = laneAnimals(yard,{
  folds,streets:town.streets,ground:()=>0,safe:()=>true,visible:()=>true,
});
const counts: Record<string,number> = {};
for(const h of game.homes) counts[h.kind]=(counts[h.kind]??0)+1;
console.log('Planned homes',counts);
// Open grazing should be visible as a group from both rural approaches
// and town greens, even when the neighbouring pets are active.
for (const [kind,x,z,min] of [
  ['sheep',-623,-312,5], ['sheep',560,-355,5], ['sheep',238,287,4],
  ['sheep',299,-104,5], ['pig',358,-135,4], ['pig',-399,-244,3],
  ['boar',820,168,3], ['horse',647,-397,2],
] as const) {
  cam.position.set(x,1.6,z);
  game.update(.65,cam);
  const active = game.debug();
  assert(active.length<=8);
  assert(active.filter(a=>a.kind===kind && a.visible).length>=min,kind+' group at '+x);
}

for(const {kind,ring} of folds) {
  const flock = pastures([{kind,ring}]).filter(h=>h.kind===kind && inPoly(h.x,h.z,ring));
  assert(flock.length>=3);
  const [a,b]=ring;
  cam.position.set((a[0]+b[0])/2,1.65,(a[1]+b[1])/2);
  for(let j=0;j<100;j++){
    game.update(.06,cam);
    const active=game.debug().filter(h=>h.kind===kind && inPoly(h.home.x,h.home.z,ring));
    assert.equal(active.length,flock.length);
    for(const {position:{x,z}} of active){
      assert(inPoly(x,z,ring));
      for(const [i,[u,v]] of ring.entries()){
        const [w,t]=ring[(i+1)%4];
        assert(Math.abs((x-u)*(t-v)-(z-v)*(w-u))/Math.hypot(w-u,t-v)>.8);
      }
    }
  }
}
for (const [x,z] of [[405,-243.15],[495,-124],[406,-247]]) {
  cam.position.set(x,1.65,z);
  for (let i=0;i<36;i++) game.update(.05,cam);
  const horses = game.debug().filter(a=>a.kind==='horse');
  assert.equal(horses.length,3);
  assert.deepEqual(horses.map(h=>h.coat).sort(),[0,1,2]);
  for (const h of horses) {
    assert.equal(h.step,0);
    const group = yard.children.find(g=>g.position===h.position)!;
    assert.equal(group.scale.x,h.home.held!.size,'size follows the site when reusing a coat');
    for (const p of neighbours.horses!)
      assert(Math.hypot(h.position.x-p.x,h.position.z-p.z)>1.8);
  }
  if(x<420) assert(horses.find(a=>a.coat===2)!.position.x<405);
}
console.log(folds.length,'populated folds, clear merchant positions and persistent coat assignments');

// Compare the same cross-section on both detail meshes. The leading edge
// of the saddle area sits at z=139 in the bind pose. Ignore the mane.
function withers(g: T.BufferGeometry) {
  const rest = g.getAttribute('rest'), ink = g.getAttribute('_ink');
  const p = g.getAttribute('position'), ix = g.index!;
  let top = 0;
  for (let i = 0; i < ix.count; i += 3) {
    for (let j = 0; j < 3; j++) {
      const a = ix.getX(i+j), b = ix.getX(i+(j+1)%3);
      const z = rest.getZ(a), next = rest.getZ(b);
      if (z > 139 || next <= 139 || ink.getY(a) === 6 || ink.getY(b) === 6) continue;
      top = Math.max(top, T.MathUtils.lerp(p.getY(a), p.getY(b), (139-z)/(next-z)));
    }
  }
  return top;
}
const mount = animal('horse', 0);
for (const {x, held} of pastures([]).filter(h => h.kind === 'horse')) {
  const {size, ducal} = held!;
  const metres = mount.mesh.scale.y * size;
  const [low,high] = x > 550 ? [1.40,1.45] : x < 450 ? [1.45,1.50] : [1.53,1.58];
  assert.equal(ducal, x > 450 && x < 550);
  for (const distance of [0,10]) {
    mount.pose(0,0,0,0,0,distance,ducal);
    const g = mount.mesh.geometry;
    const height = withers(g)*metres;
    console.log('withers', x.toFixed(1), distance, height.toFixed(3));
    // Decimation can move the edge of the far mesh by about 2 mm.
    const tolerance = distance ? .002 : 0;
    assert(height >= low-tolerance && height <= high+tolerance, 'working height '+height);
    g.computeBoundingBox();
    const ears = g.boundingBox!.max.y*metres;
    assert(ducal ? ears > 2.05 : ears < 2);
    for (const dip of [0, .5, 1]) {
      mount.pose(0,0,0,dip,.4,distance,ducal);
      g.computeBoundingBox();
      assert(Math.abs(g.boundingBox!.min.y*metres)<.01,'ground contact');
      const p = g.getAttribute('position'), rest = g.getAttribute('rest');
      for(let i=0;i<p.count;i++)
        if (rest.getY(i)<35) assert(Math.abs(p.getY(i)-rest.getY(i))<.01,'hoof drift');
    }
  }
}

// A neck can appear broken even when the muzzle and feet stay in place.
// Compare winding with the transported normals over the entire throat.
const triangle = new T.Triangle(), face = new T.Vector3(), normal = new T.Vector3(), tmp = new T.Vector3();
let poses = 0;
for (const distance of [0,10]) for (const ducal of [false,true]) {
  for (const turn of [-.84,0,.84]) for (let i=0; i<=16; i++) {
    mount.pose(0,1.6,0,i/16,turn,distance,ducal);
    const g = mount.mesh.geometry, ix = g.index!;
    const {position:p,rest,normal:n,_ink:ink} = g.attributes;
    for (let j=0; j<ix.count; j+=3) {
      const a = ix.getX(j), b = ix.getX(j+1), c = ix.getX(j+2);
      if (rest.getY(a)<280 || rest.getZ(a)<0 || ink.getY(a)!==0) continue;
      triangle.a.fromBufferAttribute(p,a);
      triangle.b.fromBufferAttribute(p,b);
      triangle.c.fromBufferAttribute(p,c);
      triangle.getNormal(face);
      normal.fromBufferAttribute(n,a).add(tmp.fromBufferAttribute(n,b)).add(tmp.fromBufferAttribute(n,c));
      assert(face.dot(normal)>0, 'folded horse neck at step '+i+' triangle '+j/3);
    }
    // The muzzle remains at chest height or higher during this idle.
    // The neck and skull must travel as one, even when looking around.
    let lip = Infinity;
    let root = -1, eye = -1;
    for (let j = 0; j < p.count; j++) {
      if (rest.getZ(j) > 430) lip = Math.min(lip, p.getY(j));
      if (ink.getY(j) === 2) eye = j;
      if (ink.getY(j) === 0 && Math.abs(rest.getZ(j) - 245) < 28 && Math.abs(rest.getY(j) - 570) < 35)
        root = j;
    }
    assert(lip > 440, 'horse dipped too low');
    assert(root >= 0 && eye >= 0);
    const length = (a: T.BufferAttribute | T.InterleavedBufferAttribute) =>
      tmp.fromBufferAttribute(a, root).distanceTo(normal.fromBufferAttribute(a, eye));
    assert(Math.abs(length(p) / length(rest) - 1) < .001, 'neck stretch during weight shift');
    poses++;
  }
}
console.log(poses,'horse weight shifts, no inverted neck faces');
// Track the complete contact patch through a stride, including claws
// and heels. Distance here is in world metres, at the model's native size.
for (const kind of Object.keys(walks) as (keyof typeof walks)[]) {
  const { mesh, pose, contacts } = animal(kind, 0);
  for (const distance of [0, 10]) {
    pose(0, 0, 1, 0, 0, distance);
    const { rest, position } = mesh.geometry.attributes;
    const pads = Array.from({length: 4}, () => [] as number[]);
    for (let i = 0; i < rest.count; i++)
      if (rest.getY(i) < 7)
        pads[Number(rest.getX(i)>0) + (rest.getZ(i)<0 ? 2 : 0)].push(i);
    // Sample opposite ends of the spine on the centre line. Loading
    // one pair must not just translate the whole trunk up and down.
    const landmarks = [143,-181].map(z => {
      let best = Infinity, vertex = -1;
      for (let i=0; i<rest.count; i++) {
        const d = Math.hypot(rest.getZ(i)-z, rest.getX(i)) - rest.getY(i)*.3;
        if (d < best) { best = d; vertex = i; }
      }
      return vertex;
    });
    const tilt: number[] = [];
    const last = new Float64Array(rest.count).fill(NaN);
    const lifted = [0, 0, 0, 0], planted = [0, 0, 0, 0];
    for (let j = 0; j <= 48; j++) {
      const phase = j / 48;
      const travel = phase * walks[kind].stride;
      pose(travel, phase, 1, 0, 0, distance);
      tilt.push(position.getY(landmarks[0]) - position.getY(landmarks[1]));
      let support = 0;
      for (const [leg, vertices] of pads.entries()) {
        assert(vertices.length > 0, kind + ' contact patch');
        let bottom = Infinity;
        for (const i of vertices) {
          bottom = Math.min(bottom, position.getY(i));
          const z = position.getZ(i)*mesh.scale.z + travel;
          if (contacts[leg] && Number.isFinite(last[i]))
            assert(Math.abs(z-last[i]) < .0001, kind + ' sliding stance foot');
          last[i] = contacts[leg] ? z : NaN;
        }
        assert(bottom >= -.01, kind + ' toe below ground');
        if (contacts[leg]) {
          assert(bottom < 4, kind + ' suspended foot');
          planted[leg]++;
          support++;
        } else lifted[leg] = Math.max(lifted[leg], bottom);
      }
      assert(support >= 2, kind + ' lost support');
    }
    assert(Math.max(...tilt)-Math.min(...tilt) > 7, kind + ' stiff spine');
    assert(Math.abs(tilt[0]-tilt[48]) < .01, kind + ' discontinuous walk');
    assert(lifted.every(h => h > walks[kind].lift * .65), kind + ' incomplete swing');
    assert(planted.every(count => count >= 28 && count <= 36), kind + ' stance duration');
  }
}
console.log('All 24 feet planted and lifted at both resolutions');

// Simulate beyond the initial pause. Keep the simulation running
// while culled so the route tests do not spend time drawing the coats.
const routes = laneAnimals(new T.Scene(), {
  folds: [], streets: [], ground: () => 0, safe: () => true, visible: () => false
});
const travelled = new Set();
const walkers = new Set<string>();
const directions = new Map<object, Set<number>>();
for (const [x,z] of [[405,-244],[494,-125],[589,-353],[-384,454],[-594,-249],
                     [637,-419],[263,408],[-747,179],[789,22],
                     [647,-397],[820,168],[720,-474],[-99,-533],[280,351],[-623,-312],[358,-135],[381,-218]]) {
  const previous = new Map<object,{x:number,z:number,yaw:number,stride:number}>();
  cam.position.set(x,1.6,z);
  for (let i=0; i<650; i++) {
    routes.update(.05,cam);
    for (const a of routes.debug()) {
      const prev = previous.get(a.home);
      previous.set(a.home,{x:a.position.x,z:a.position.z,yaw:a.yaw,stride:a.stride});
      if (!prev) continue;
      const dx = a.position.x-prev.x, dz = a.position.z-prev.z;
      assert(a.speed >= 0 && a.stride >= prev.stride, a.kind + ' reversed its gait');
      assert(Math.abs(a.yaw-prev.yaw) <= .131, a.kind + ' snapped around');
      if (Math.hypot(dx,dz) > 1e-7) {
        walkers.add(a.kind);
        assert(dx*Math.sin(a.yaw)+dz*Math.cos(a.yaw) > 0, a.kind + ' backed up');
        assert(Math.abs(dx*Math.cos(a.yaw)-dz*Math.sin(a.yaw)) < 1e-6, a.kind + ' slid sideways');
        if (a.home.held) {
          const ends = directions.get(a.home) ?? new Set<number>();
          ends.add(Math.sign(Math.cos(a.yaw-a.home.held.yaw)));
          directions.set(a.home,ends);
        }
      }
      if (a.kind!=='horse' && a.kind!=='boar') continue;
      const delta = Math.hypot(a.position.x-a.home.x, a.position.z-a.home.z);
      if (a.kind==='horse') {
        assert(delta <= Math.abs(a.home.held!.lead) + .001);
        for (const p of neighbours.horses!)
          assert(Math.hypot(a.position.x-p.x,a.position.z-p.z)>1.8,'blocked dealer encounter');
        if (a.step > 1.5) travelled.add(a.home);
      } else {
        assert(delta <= a.home.radius! + .001, 'boar left woods');
        if (a.step > 6 && delta > 2) travelled.add(a.home);
      }
    }
  }
}
const roamers = routes.homes.filter(h=>h.kind==='horse'||h.kind==='boar');
assert.equal(travelled.size,roamers.length,'all horses and boars should walk');
console.log(roamers.length,'horses and wild boars moved inside their ranges');

assert.equal(walkers.size,6,'all species should move forward');
for (const h of roamers) if (h.held)
  assert.equal(directions.get(h)?.size,2,'horse must turn and walk back');

// A 180 degree turn should skip mesh deformation, never the actual walk.
// Face the same herd again between the far pose updates (12.5 Hz).
const pasture = new T.Scene();
const flock = laneAnimals(pasture, {
  folds: [{kind:'sheep', ring:[[0,0],[8,0],[8,7],[0,7]]}],
  streets: [], ground: () => 0, safe: () => true, visible: () => true,
});
cam.position.set(4,1.6,19);
cam.lookAt(4,0,4);
cam.updateMatrixWorld();
flock.update(1/60,cam);
const sheep = pasture.children.filter(g => g.visible && g.children[0]?.name === 'sheep');
assert(sheep.length >= 3);
const versions = () => sheep.map(g => ((g.children[0] as T.Mesh).geometry.getAttribute('position') as T.BufferAttribute).version);
const before = versions(), strides = flock.debug().map(a => a.stride);
cam.rotateY(Math.PI);
cam.updateMatrixWorld();
for (let i=0; i<151; i++) flock.update(1/60,cam);
assert(flock.debug().every(a => !a.inView));
assert(flock.debug().some((a,i) => a.stride > strides[i]));
assert.deepEqual(versions(),before,'animated vertices behind the camera');
cam.lookAt(4,0,4);
cam.updateMatrixWorld();
flock.update(1/60,cam);
assert(sheep.every(g => g.visible));
assert(versions().every((n,i) => n > before[i]),'stale pose on return');
console.log('Camera turn, hidden movement and immediate pose refresh passed');
