import { thickets } from './vegetation/thickets';
import * as THREE from 'three';
import { Builder, rng } from './builder';
import { field, fastTerrain } from './displace';
import { placeProp, commitProps, propsLoaded, propSize, type PropId } from './props';
import { riverAt } from './benevento/geo';
import { inRiverBed } from './benevento/river-footprint';
import { loadTreePack, treePack } from './vegetation/pack';
import { addUnderstory } from './vegetation/understory';
import { TreeField } from './vegetation/field';

// Oak glades on the slopes, poplar and young white willow at the water.
// See docs/benevento/WOODLAND.md for local records and reconstruction limits.

/** Start loading the trees (call before buildForest, alongside loadProps). */
export const loadForest = () => loadTreePack().then(() => undefined);

export const treeSpots: THREE.Vector2[] = [];

/**
 * Plant the wood outside the walls. `inside(x,z)` is true within the town;
 * `keepOut(x,z)` marks clearings (gate, roads, bridges, sites).
 * The returned object updates its own LOD/culling every few frames.
 */
export interface ForestOpts {
  inside: (x: number, z: number) => boolean;
  keepOut: (x: number, z: number) => boolean;
  // Late reservations leave the RNG stream of the rest of the valley intact.
  reserve?: (x:number,z:number,pad:number)=>boolean;
  verge?: (x:number,z:number)=>number;
  saplings?: {x:number;z:number}[];
  /** Small plants may grow closer to a verge than the canopy can. */
  groundKeepOut?: (x: number, z: number) => boolean;
  /** How wooded the land is here (0 open fields .. 1 thick wood). */
  density?: (x: number, z: number) => number;
  bounds?: { x0: number; z0: number; x1: number; z1: number };
  /** Where scanned ground cover is worth placing (near where people walk). */
  cover?: (x: number, z: number) => boolean;
  /** Explicit plantings within a reserved landmark clearing. */
  grove?: { x: number; z: number }[];
  /** Trees planted where given (inside the town: the gardens' fruit and nut trees), small and middling ones. */
  extra?: { x: number; z: number; s: number }[];
}

interface Sp {
  ids: string[];
  ends: number[];
  far: number;
  scale: [number, number];
  /** Clear radius (m at scale 1) kept free of other trunks. */
  room: number;
  /** Leafy (season applies) or bare wood only. */
  leafy: boolean;
  breadth: number;
}
// A zero skips an expensive mesh. Hold a single detailed silhouette through
// walking distance instead of swapping branches several times on approach.
const SPECIES: Record<string, Sp> = {
  large: { ids: ['oakL1','oakL2'], ends: [0,14,24], far: 125, scale: [.61,.77], room: 6, leafy: true, breadth:.68 },
  big: { ids: ['oakB1','oakB3'], ends: [0,0,16,25], far:120, scale: [.69,.88], room:4.4, leafy:true, breadth:.66 },
  medium: { ids: ['oakM1','oakM2','oakM3'], ends:[0,13,22], far:95, scale:[.91,1.22], room:2.5, leafy:true, breadth:.78 },
  small: { ids:['oakS1','oakS2'], ends:[14,24], far:0, scale:[.84,1.36], room:1.6, leafy:true, breadth:.82 },
  poplar: { ids:['poplar'], ends:[0,0,14,22], far:120, scale:[.8,1.16], room:3.8, leafy:true, breadth:.62 },
  willow: { ids:['willow'], ends:[13,47], far:0, scale:[.75,1.32], room:2, leafy:false, breadth:1 },
};

// The pack measures the trunk at chest height. Across all mesh LODs the
// roots spread up to 1.82 times that radius for oaks and 2.74 for poplars.
// Keep at least the usual .65 m clearance for small stems and willow stools.
function wetRoots(x: number, z: number, trunk: number, poplar = false) {
  return inRiverBed(x, z, Math.max(.65, trunk * (poplar ? 3 : 2)));
}

export function buildForest(scene: THREE.Scene, b: Builder, o: ForestOpts): THREE.Object3D {
  const opts = {
    density: (x: number, z: number) => (Math.hypot(x, z) < 225 ? 1 : 0),
    bounds: { x0: -225, z0: -225, x1: 225, z1: 225 },
    cover: (x: number, z: number) => Math.hypot(x, z) < 150,
    ...o,
  };
  const group = new THREE.Group();
  group.name = 'forest';
  const pack = treePack();
  if (!pack) {
    console.warn('forest: the tree pack is not loaded (call loadForest() first); no trees');
    group.userData.stats = () => ({ trees: 0 });
    scene.add(group);
    return group;
  }
  const rand = rng(90210);
  const R = (a: number, b2: number) => a + (b2 - a) * rand();
  const gv = new THREE.Vector3();
  const groundAt = (x: number, z: number) => field(x, 0, z, 'ground', gv).y + fastTerrain(x, z);

  addUnderstory(pack);
  const trees = new TreeField(pack);
  thickets(trees, { ...opts, keepOut: opts.groundKeepOut ?? opts.keepOut,
    density:opts.verge ? (x,z)=>Math.max(opts.density(x,z),opts.verge!(x,z)) : opts.density }, groundAt);
  const ivy = new Map<number,number>();
  const kinds: Record<string, number[]> = {};
  for (const [name, sp] of Object.entries(SPECIES)) {
    kinds[name] = sp.ids.filter((id) => pack.byId.has(id)).map((id) => trees.addKind({ tree: pack.byId.get(id)!, ends: sp.ends, far: sp.far, breadth: sp.breadth }));
    for(const k of kinds[name]){
      const tree = pack.byId.get('ivy-'+trees.treeDef(k).id);
      if(tree!==undefined) ivy.set(k,trees.addKind({tree,ends:[0,12,18],far:0,cover:true,breadth:sp.breadth}));
    }
  }

  // Trunks already planted, on a 16 m hash, for spacing.
  const HB = 16;
  const planted = new Map<number, number[]>(); // x, z, room
  const hk = (i: number, j: number) => (i + 4096) * 8192 + (j + 4096);
  const roomy = (x: number, z: number, r: number) => {
    const i0 = Math.floor((x - r - 8) / HB), i1 = Math.floor((x + r + 8) / HB), j0 = Math.floor((z - r - 8) / HB), j1 = Math.floor((z + r + 8) / HB);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const l = planted.get(hk(i, j));
      if (!l) continue;
      for (let k = 0; k < l.length; k += 3) if (Math.hypot(l[k] - x, l[k + 1] - z) < Math.max(r, l[k + 2]) * 0.85) return false;
    }
    return true;
  };
  const mark = (x: number, z: number, r: number) => {
    const key = hk(Math.floor(x / HB), Math.floor(z / HB));
    let l = planted.get(key);
    if (!l) planted.set(key, (l = []));
    l.push(x, z, r);
  };

  // Scanned ground cover (Poly Haven), when loaded.
  const scan = (id: PropId, x: number, z: number, s: number, ry: number, sink: number) => {
    if(!propsLoaded(id))return false;
    const tilt:[number,number]=[R(-.08,.08),R(-.08,.08)];
    // Cover the full scaled base of a stump or fallen trunk, including its lean.
    let pad = .12;
    if (id.startsWith('tree_stump') || id.startsWith('dead_tree_trunk')) {
      const size = propSize(id);
      pad = (Math.hypot(size.x, size.z) * .5 + size.y * .12) * s;
    }
    if (opts.reserve?.(x,z,.12) || inRiverBed(x,z,pad)) return false;
    return placeProp(null,id,x,sink*s,z,ry,s,{tilt})!==null;
  };

  // Collision: a four-sided prism round the foot of each sizeable trunk.
  const colPos: number[] = [];
  const prism = (x: number, z: number, r: number) => {
    if (r < 0.15) return;
    const y0 = groundAt(x, z) - 0.5, y1 = y0 + 3.5;
    for (let i = 0; i < 4; i++) {
      const a0 = (i / 4) * Math.PI * 2, a1 = ((i + 1) / 4) * Math.PI * 2;
      const x0 = x + Math.cos(a0) * r, z0 = z + Math.sin(a0) * r, x1 = x + Math.cos(a1) * r, z1 = z + Math.sin(a1) * r;
      colPos.push(x0, y0, z0, x1, y0, z1, x1, y1, z1, x0, y0, z0, x1, y1, z1, x0, y1, z0);
    }
  };

  const nearWall = (x: number, z: number, d: number) => {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      if (opts.inside(x + Math.cos(a) * d, z + Math.sin(a) * d)) return true;
    }
    return false;
  };
  /** Room for a crown of radius r: no road, bridge or clearing under most of it. */
  const crownFree = (x: number, z: number, r: number) => {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      if (opts.keepOut(x + Math.cos(a) * r, z + Math.sin(a) * r)) return false;
    }
    return true;
  };

  const plant = (name: string, x: number, z: number, near: boolean) => {
    const sp = SPECIES[name], list = kinds[name];
    if (!list.length) return false;
    const k = list[Math.floor(rand() * list.length)];
    const s = R(sp.scale[0], sp.scale[1]);
    const def = trees.treeDef(k);
    const room = sp.room * s;
    if (!roomy(x, z, room)) return false;
    if (def.crown * s * sp.breadth > 5 && (!crownFree(x, z, Math.min(def.crown * s * sp.breadth * 0.45, 6)) || nearWall(x, z, 12))) return false;
    if (near && def.h * s > 9) return false;
    const y = groundAt(x, z) - 0.12 - 0.04 * def.trunk * s;
    // Late in the year: most oaks keep a few last leaves, many hold dead brown ones (downy oak), some are bare.
    const u = rand();
    const season = sp.leafy && (name === 'poplar' || u<.71) ? 2 : 1;
    const yaw=R(0, Math.PI*2);
    const vine = ivy.get(k);
    // Reject late, after choosing the species. Keep the same random draws
    // and spacing reservations so dry trees elsewhere don't move.
    const trunk = def.trunk * s * sp.breadth;
    const blocked = opts.reserve?.(x,z,.65) || wetRoots(x,z,trunk,name === 'poplar');
    if(vine!==undefined && gr()<.65){
      const breadth=GR(.91,1.23), shade=GR(.23,.78);
      if(!blocked)trees.add(vine,x,y,z,s,yaw,breadth,0,shade);
    }
    const breadth=R(.78,1.08),shade=R(.2,.8);
    mark(x, z, room);
    if(blocked)return true;
    trees.add(k, x, y, z, s, yaw, breadth, season, shade);
    prism(x, z, trunk * 1.05);
    if (name === 'large' || name === 'big' || name === 'poplar') treeSpots.push(new THREE.Vector2(x, z));
    return true;
  };

  // Ground cover draws from its own sequence, so the trees stay where they were.
  const gr = rng(4711);
  const GR = (a: number, b2: number) => a + (b2 - a) * gr();
  const STEP = 3.45, B = opts.bounds;
  for (let gz = B.z0; gz <= B.z1; gz += STEP) for (let gx = B.x0; gx <= B.x1; gx += STEP) {
    const x = gx + R(-0.48, 0.48) * STEP, z = gz + R(-0.48, 0.48) * STEP;
    const wd = opts.density(x, z);
    if (wd <= 0.02 || rand() > wd) continue;
    if (opts.inside(x, z) || opts.keepOut(x, z)) continue;
    const wallNear = nearWall(x, z, 7);
    if (wallNear && rand() < 0.93) continue;
    const coverHere = opts.cover(x, z);
    const rv = riverAt(x, z, 40);
    const bank = rv ? rv.d - rv.w / 2 : 99;
    // Ground cover (scans) where people walk: ferns, nettles, weeds, fallen
    // branches, bark, mossy stones; the fog hides how far it goes.
    if (coverHere) for (let g = 0; g < 2; g++) {
      if (gr() > 0.8) continue;
      const gx2 = x + GR(-1.8, 1.8), gz2 = z + GR(-1.8, 1.8);
      if (opts.inside(gx2, gz2) || opts.keepOut(gx2, gz2)) continue;
      const u = gr();
      if (u < 0.22) scan('fern_02', gx2, gz2, GR(1.0, 1.6), GR(0, 6.28), 0);
      else if (u < 0.4) scan('nettle_plant', gx2, gz2, GR(3.5, 6), GR(0, 6.28), 0);
      else if (u < 0.55) scan('weed_plant_02', gx2, gz2, GR(3, 5), GR(0, 6.28), 0);
      else if (u < 0.68) scan('dry_branches_medium_01', gx2, gz2, GR(1.2, 2.2), GR(0, 6.28), 0);
      else if (u < 0.78) scan('bark_debris_01', gx2, gz2, GR(1.5, 3), GR(0, 6.28), 0);
      else if (u < 0.88) scan('rock_moss_set_02', gx2, gz2, GR(0.3, 0.8), GR(0, 6.28), -0.05);
      else if (u < 0.95) scan('grass_medium_02', gx2, gz2, GR(0.7, 1.1), GR(0, 6.28), 0);
      else scan('shrub_02', gx2, gz2, GR(0.5, 0.9), GR(0, 6.28), 0);
    }
    let dens = 0.84;
    if (nearWall(x, z, 14)) dens = 0.3;
    // Groves and glades: a slow noise modulates the density.
    dens *= 0.55 + 0.75 * (0.5 + 0.5 * Math.sin(x * 0.045 + 1.3) * Math.cos(z * 0.05 - 0.7));
    if (rand() > dens) {
      // Undergrowth and deadwood in the gaps.
      const u = rand();
      if (u < 0.22) scan((['shrub_02', 'nettle_plant', 'weed_plant_02'] as PropId[])[Math.floor(rand() * 3)], x, z, R(0.7, 1.2) * (rand() < 0.5 ? 1 : 3), R(0, 6.28), 0);
      else if (u < 0.28) scan(rand() < 0.5 ? 'dead_tree_trunk' : 'dead_tree_trunk_02', x, z, R(1.0, 1.6), R(0, 6.28), -0.08);
      else if (u < 0.33) { if (scan(rand() < 0.5 ? 'tree_stump_01' : 'tree_stump_02', x, z, R(0.7, 1.15), R(0, 6.28), -0.06)) prism(x, z, 0.5); }
      else if (u < 0.39) scan(rand() < 0.5 ? 'rock_moss_set_01' : 'rock_moss_set_02', x, z, R(0.7, 1.5), R(0, 6.28), -0.1);
      else if (u < 0.47) scan((['fern_02', 'dry_branches_medium_01', 'bark_debris_01', 'root_cluster_02'] as PropId[])[Math.floor(rand() * 4)], x, z, R(0.8, 1.6), R(0, 6.28), 0);
      continue;
    }
    // Willow stools close to gravel bars. White poplars rise through the
    // belt of riparian scrub. The oak canopy takes over on higher banks.
    const u = rand();
    let order: string[];
    if (bank < 11 && u < .64) order=['willow'];
    else if(bank < 24 && u < .75) order=['poplar','willow'];
    else if(u<.052) order=['large','big','medium','small'];
    else if(u<.22) order=['big','medium','small'];
    else if(u<.72) order=['medium','small'];
    else order=['small'];
    for (const name of order) if (plant(name, x, z, wallNear)) break;
  }

  // The gardens' trees: small and middling crowns (fruit and nut trees; the pack's younger
  // deciduous trees stand in for them, see docs/benevento/OPEN-GROUND.md).
  // Their own kinds of the middling trees, drawn as impostors out to 160 m: the town is seen
  // from its walls and towers over the roofs, and a garden's trees must not vanish at 95 m
  // like the wood's in the fog.
  const townKinds = SPECIES.medium.ids.filter((id) => pack.byId.has(id)).map((id) => trees.addKind({ tree: pack.byId.get(id)!, ends: [0, 13, 26], far: 160, breadth:.84 }));
  for (const t of opts.extra ?? []) {
    const name = 'medium', sp = SPECIES[name], list = townKinds;
    if (!list.length) continue;
    const k = list[Math.floor(rand() * list.length)];
    const def = trees.treeDef(k);
    const s = Math.min(sp.scale[1], Math.max(sp.scale[0] * 0.8, t.s * 0.85));
    // No taller than a two-storey house: the crowns of old walnuts and figs, not of forest oaks.
    const sc = def.h * s > 10.5 ? 10.5 / def.h : s;
    const y = groundAt(t.x, t.z) - 0.12 - 0.04 * def.trunk * sc;
    const u = rand();
    // A few sheltered branches retain dry leaves.
    const yaw = R(0, Math.PI * 2), tint = R(0.85, 1.08), hue = R(0.2, 0.8);
    const trunk = def.trunk * sc * .84;
    mark(t.x, t.z, sp.room * sc);
    if (wetRoots(t.x, t.z, trunk)) continue;
    trees.add(k, t.x, y, t.z, sc, yaw, tint, u < .82 ? 2 : 1, hue);
    prism(t.x, t.z, trunk * 1.05);
  }

  for(const {x,z} of opts.saplings ?? []){
    if(opts.keepOut(x,z)||opts.reserve?.(x,z,.68)||opts.inside(x,z))continue;
    if(!plant('medium',x,z,true))plant('small',x,z,true);
  }
  // Append these after the general scatter so the rest of the valley
  // keeps its existing random sequence and trunk colliders.
  for (const { x, z } of opts.grove ?? []) {
    if (!plant('medium', x, z, false)) plant('small', x, z, false);
  }
  // Regeneration in the gaps between old trees. This pass cannot shift
  // a mature trunk or its collider. Keep the old road and river tests.
  const seedling=rng(81277);
  const step=4.6;
  for(let i=B.x0;i<B.x1;i+=step)for(let j=B.z0;j<B.z1;j+=step){
    const x=i+seedling()*step,z=j+seedling()*step;
    if(x>B.x1||z>B.z1)continue;
    const grove=Math.max(0,.45+.38*Math.sin(.061*x+.027*z)+.28*Math.cos(.042*z-.019*x));
    if(seedling()>.81*grove)continue;
    const d=Math.max(opts.density(x,z),opts.verge?.(x,z)??0);
    if(d<=.02 || seedling()>.16+.85*d || opts.inside(x,z) || opts.keepOut(x,z) ||
       nearWall(x,z,9) || opts.reserve?.(x,z,1.1) || !roomy(x,z,2))continue;
    if(seedling()<.32 && plant('medium',x,z,false))continue;
    plant('small',x,z,false);
  }
  commitProps(scene);
  if (colPos.length) {
    const cg = new THREE.BufferGeometry();
    cg.setAttribute('position', new THREE.Float32BufferAttribute(colPos, 3));
    b.collideWorld(cg);
    colPos.length = 0;
  }
  group.add(trees.commit());
  // Populate before Three builds the render list. A dummy mesh callback
  // runs after visibility has been collected, leaving a stale or empty
  // leaf batch for the first frame after travel or a turn across a gate.
  const previous = scene.onBeforeRender;
  scene.onBeforeRender = function (...args) {
    previous.apply(this, args);
    if (group.visible && group.parent) trees.update(args[2]);
  };
  group.userData.update = (camera: THREE.Camera) => trees.update(camera, true);
  group.userData.trees = trees;
  group.userData.stats = () => ({ ...trees.stats });
  Object.assign(window, { __veg: () => ({ ...trees.stats }), __vegNearest: (x: number, z: number, minH = 0) => trees.nearest(x, z, minH), __vegDensest: (x: number, z: number, r: number) => trees.densest(x, z, r) });
  scene.add(group);
  return group;
}
