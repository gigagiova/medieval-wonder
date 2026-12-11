import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { loadGltf } from './gltf';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Builder } from './builder';
import { field, SITE, fastTerrain } from './displace';
import { placeWorld } from './builder';
import { shared } from './materials';
import { noiseGLSL, atmosGLSL } from './shaders';
import { MeshoptSimplifier } from 'meshoptimizer/simplifier';

// Photo-scanned CC0 props from Poly Haven (see tools/fetch-props.ts and
// public/models/props/CREDITS.md). Load them once with loadProps(), place them
// anywhere with placeProp(), then commitProps(scene) turns the placements into
// instanced meshes, chunked in space so they can be culled by distance.

export const PROP_IDS = [
  'wine_barrel_01', 'wooden_barrels_01', 'wicker_basket_02', 'wooden_bowl_01', 'carved_wooden_plate',
  'ceramic_pot', 'planter_pot_clay', 'wooden_bucket_01', 'wooden_bucket_02', 'folding_wooden_stool',
  'WoodenTable_01', 'treasure_chest', 'stone_fire_pit', 'wooden_axe', 'wooden_axe_02', 'cross_pein_hammer',
  'wooden_cutting_board', 'marble_bust_01', 'street_rat',
  'rock_moss_set_01', 'rock_moss_set_02',
  'tree_stump_01', 'tree_stump_02', 'dead_tree_trunk', 'dead_tree_trunk_02', 'root_cluster_01',
  'root_cluster_02', 'pine_roots', 'bark_debris_01', 'dry_branches_medium_01', 'nettle_plant', 'fern_02',
  'grass_medium_02', 'shrub_02', 'weed_plant_02',
  // Sketchfab, CC BY 4.0 (see public/models/props/CREDITS.md)
  'medieval_cart', 'food_apple_01',
] as const;
export type PropId = (typeof PROP_IDS)[number];
export const ALL_PROP_IDS: readonly PropId[] = PROP_IDS;

/** How far each kind stays visible (m): small things vanish into the fog early. */
const RANGE: Partial<Record<PropId, number>> = {
  food_apple_01: 9, rock_moss_set_01: 70, rock_moss_set_02: 70,
  tree_stump_01: 90, tree_stump_02: 90, dead_tree_trunk: 100, dead_tree_trunk_02: 100,
  root_cluster_01: 70, root_cluster_02: 70, pine_roots: 70,
  nettle_plant: 32, fern_02: 32, grass_medium_02: 28, shrub_02: 36, weed_plant_02: 28,
  bark_debris_01: 30, dry_branches_medium_01: 40, street_rat: 25,
  // Household things: mostly indoors or at doorsteps, and dense scans.
  treasure_chest: 22, wine_barrel_01: 34, wooden_barrels_01: 38, wooden_bucket_01: 26, wooden_bucket_02: 26, ceramic_pot: 28,
  planter_pot_clay: 28, wicker_basket_02: 28, wooden_bowl_01: 16, carved_wooden_plate: 16, folding_wooden_stool: 22,
  WoodenTable_01: 26, medieval_cart: 40, wooden_cutting_board: 16, wooden_axe: 18, wooden_axe_02: 18, cross_pein_hammer: 16, stone_fire_pit: 34,
};
const DEFAULT_RANGE = 45;

/**
 * One piece of a model, with transforms baked in: base centred in x/z, resting
 * on y = 0. `far`: the same piece simplified (meshoptimizer, error ~1 % of its
 * size, normals and texture coordinates kept), drawn beyond LOD_K radii away.
 */
interface Part { geometry: THREE.BufferGeometry; material: THREE.Material; far?: THREE.BufferGeometry }

/**
 * Level of detail. The scans run to 2-22k triangles each (the chest alone
 * 22k), and a lane holds dozens: beyond LOD_K times its bounding radius (a
 * barrel: ~3 m) a prop is drawn simplified, where the simplification error
 * (1.2 % of the size) is under a pixel on a phone. Pieces under LOD_MIN
 * triangles are not worth an extra draw and keep one level.
 */
const LOD_K = 6, LOD_NEAR = 3, LOD_MIN = 1200, LOD_ERR = 0.012;
function simplified(g: THREE.BufferGeometry): THREE.BufferGeometry | undefined {
  if (!MeshoptSimplifier.supported || !g.index) return undefined;
  const idx = g.index.array, n = idx.length / 3;
  if (n < LOD_MIN) return undefined;
  // Plain arrays (the loader's attributes may be interleaved or quantised).
  const P = g.attributes.position, nv = P.count, Nm = g.attributes.normal, U = g.attributes.uv;
  const pos = new Float32Array(nv * 3), attr = new Float32Array(nv * 5);
  for (let v = 0; v < nv; v++) {
    pos[v * 3] = P.getX(v); pos[v * 3 + 1] = P.getY(v); pos[v * 3 + 2] = P.getZ(v);
    if (Nm) { attr[v * 5] = Nm.getX(v); attr[v * 5 + 1] = Nm.getY(v); attr[v * 5 + 2] = Nm.getZ(v); }
    if (U) { attr[v * 5 + 3] = U.getX(v); attr[v * 5 + 4] = U.getY(v); }
  }
  let out: Uint32Array;
  try {
    [out] = MeshoptSimplifier.simplifyWithAttributes(Uint32Array.from(idx), pos, 3, attr, 5, [0.25, 0.25, 0.25, 1, 1], null, 0, LOD_ERR);
  } catch (e) { console.warn('prop simplification failed', e); return undefined; }
  if (out.length / 3 > n * 0.8) return undefined; // not worth a second level
  const f = new THREE.BufferGeometry();
  for (const [k, a] of Object.entries(g.attributes)) f.setAttribute(k, a);
  f.setIndex(new THREE.BufferAttribute(nv > 65535 ? out : new Uint16Array(out), 1));
  f.boundingSphere = g.boundingSphere;
  return f;
}
interface Variant { parts: Part[]; box: THREE.Box3 }
const variants = new Map<PropId, Variant[]>();

/** Models made of several separate objects (rock sets, plant sets) give one variant per object. */
const SETS: Partial<Record<PropId, true>> = {
  wooden_barrels_01: true, rock_moss_set_01: true, rock_moss_set_02: true, root_cluster_02: true,
  bark_debris_01: true, dry_branches_medium_01: true, nettle_plant: true, fern_02: true,
  shrub_02: true, weed_plant_02: true, wicker_basket_02: true,
};

const fogged = new WeakSet<THREE.Material>();
function fog(m: THREE.Material) {
  if (fogged.has(m)) return m;
  fogged.add(m);
  const sm = m as THREE.MeshStandardMaterial;
  // Scans are lit by dusk and lamps only: keep them matte.
  if ('roughness' in sm) sm.envMapIntensity = 0;
  // Leaves and blades come in as alpha-blended: cut them out instead, so they
  // write depth, sort freely and stay out of every transparency pass.
  if (m.transparent) {
    m.transparent = false;
    m.alphaTest = 0.5;
    m.depthWrite = true;
    m.userData.foliage = true;
  }
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, shared);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPosF;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        #ifdef USE_INSTANCING
          vWPosF = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
        #else
          vWPosF = (modelMatrix * vec4(transformed, 1.0)).xyz;
        #endif`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vWPosF;\n${noiseGLSL}\n${atmosGLSL}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        reflectedLight.directSpecular *= 0.45;
        reflectedLight.indirectSpecular *= 0.45;`)
      .replace('#include <fog_fragment>', 'gl_FragColor.rgb = applyAtmos(gl_FragColor.rgb, vWPosF);');
  };
  m.customProgramCacheKey = () => 'prop-fog';
  return m;
}

function bake(root: THREE.Object3D, rootInv: THREE.Matrix4): Variant {
  const byMat = new Map<THREE.Material, THREE.BufferGeometry[]>();
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const g = mesh.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'tangent'].includes(k)) g.deleteAttribute(k);
    g.deleteAttribute('tangent');
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(rootInv, mesh.matrixWorld));
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const m = fog(mats[0]);
    if (!byMat.has(m)) byMat.set(m, []);
    byMat.get(m)!.push(g.index ? g : g);
  });
  const parts: Part[] = [];
  const box = new THREE.Box3();
  for (const [material, geos] of byMat) {
    const allIdx = geos.every((g) => g.index), noIdx = geos.every((g) => !g.index);
    const list = allIdx || noIdx ? geos : geos.map((g) => (g.index ? g.toNonIndexed() : g));
    const geometry = list.length === 1 ? list[0] : mergeGeometries(list, false)!;
    geometry.computeBoundingBox();
    box.union(geometry.boundingBox!);
    parts.push({ geometry, material });
  }
  // Base centred in x/z, resting on y = 0.
  const c = box.getCenter(new THREE.Vector3());
  const shift = new THREE.Matrix4().makeTranslation(-c.x, -box.min.y, -c.z);
  for (const p of parts) { p.geometry.applyMatrix4(shift); p.geometry.computeBoundingSphere(); }
  box.applyMatrix4(shift);
  for (const p of parts) p.far = simplified(p.geometry);
  return { parts, box };
}

let loading: Promise<void> | null = null;
/** Load (once) the given props from models/props/<id>.json. */
export function loadProps(ids: readonly PropId[] = PROP_IDS): Promise<void> {
  const loader = new GLTFLoader();
  const todo = ids.filter((id) => !variants.has(id));
  const p = Promise.all(todo.map(async (id) => {
    try {
      await MeshoptSimplifier.ready.catch(() => {});
      const gltf = await loadGltf(`models/props/${id}.json`, loader);
      const scene = gltf.scene;
      scene.updateMatrixWorld(true);
      const list: Variant[] = [];
      // Find the level where a set splits into separate objects.
      let level: THREE.Object3D = scene;
      while (level.children.length === 1 && !(level.children[0] as THREE.Mesh).isMesh) level = level.children[0];
      if (SETS[id] && level.children.length > 1) {
        for (const ch of level.children) {
          const inv = new THREE.Matrix4().copy(ch.matrixWorld).invert();
          // Keep the object's own rotation and scale, drop only its placement in the set.
          const pos = new THREE.Vector3().setFromMatrixPosition(ch.matrixWorld);
          inv.identity().makeTranslation(-pos.x, -pos.y, -pos.z);
          list.push(bake(ch, inv));
        }
      } else {
        list.push(bake(scene, new THREE.Matrix4()));
      }
      variants.set(id, list.filter((v) => v.parts.length));
    } catch (e) {
      console.warn('prop failed to load', id, e);
      variants.set(id, []);
    }
  })).then(() => {});
  loading = loading ? loading.then(() => p) : p;
  return p;
}
export const propsLoaded = (id: PropId) => (variants.get(id)?.length ?? 0) > 0;
export const propVariants = (id: PropId) => variants.get(id)?.length ?? 0;
/** Size of a prop variant at scale 1 (after centring): width (x), height (y), depth (z). */
export function propSize(id: PropId, variant = 0) {
  const v = variants.get(id)?.[variant % Math.max(1, variants.get(id)?.length ?? 1)];
  return v ? v.box.getSize(new THREE.Vector3()) : new THREE.Vector3();
}

export interface PlaceOpts {
  /** Add a cheap box collider for this prop to the builder. */
  collide?: Builder;
  /** Lean, radians about x and z (after the yaw). */
  tilt?: [number, number];
  /** Variant of a set (default: picked from the position). */
  variant?: number;
  /** Do not follow the world's displacement field (already on bent geometry). */
  raw?: boolean;
  /** Scale per axis, multiplied with `scale`. */
  stretch?: [number, number, number];
}

interface Placement { id: PropId; variant: number; matrix: THREE.Matrix4; under: boolean }
const pending: Placement[] = [];
const fv = new THREE.Vector3();
const q = new THREE.Quaternion(), e = new THREE.Euler();

/**
 * Place a prop with its base at (x, y, z) (y = 0 is the street level before
 * the world's displacement; the prop follows the bent ground like everything
 * else). Returns the world position used, or null if the prop isn't loaded.
 */
export function placeProp(_scene: THREE.Scene | null, id: PropId, x: number, y: number, z: number, ry = 0, scale = 1, opts: PlaceOpts = {}): THREE.Vector3 | null {
  const list = variants.get(id);
  if (!list || !list.length) return null;
  const vi = (opts.variant ?? Math.abs(Math.floor(x * 7.31 + z * 3.17))) % list.length;
  const p = new THREE.Vector3(x, y, z);
  // Follow the same bend as the ground (and as walls near it) at this point.
  if (!opts.raw) { field(x, y, z, y < 0.5 && y > -0.5 ? 'ground' : 'stone', fv); p.add(fv); }
  // From the site's frame (if any) to the world, onto the terrain.
  const under = y < -2.5;
  placeWorld(p);
  e.set(opts.tilt?.[0] ?? 0, ry + (SITE.on ? SITE.rot : 0), opts.tilt?.[1] ?? 0, 'YXZ');
  q.setFromEuler(e);
  const s = new THREE.Vector3(scale, scale, scale);
  if (opts.stretch) s.multiply(new THREE.Vector3(...opts.stretch));
  const matrix = new THREE.Matrix4().compose(p, q, s);
  pending.push({ id, variant: vi, matrix, under });
  if (opts.collide) {
    const box = list[vi].box;
    const size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
    const g = new THREE.BoxGeometry(size.x * 0.9, size.y, size.z * 0.9).translate(c.x, c.y, c.z).applyMatrix4(matrix).toNonIndexed();
    opts.collide.collideWorld(g);
  }
  return p;
}

/**
 * All placements of one prop variant (above or below ground) share one
 * InstancedMesh per part, whose instance list is refilled with the placements
 * in range and in view whenever the view changes. A few hundred meshes stand
 * for every prop in the world (instead of one mesh per part per 20-64 m patch,
 * tens of thousands of objects), and each kind is at most one draw call.
 */
interface Kind {
  variant: Variant; range2: number; under: boolean;
  n: number; mat: Float32Array; pos: Float32Array; rad: Float32Array;
  buckets: Map<number, number[]>; meshes: THREE.InstancedMesh[]; cap: number;
  /** The far level, one per part (the part's own geometry where it has none); empty when no part has one. */
  far: THREE.InstancedMesh[];
}
const kinds = new Map<string, Kind>();
const PBK = 24; // bucket size (m) for finding placements near the camera
const CHUNK = 64;
/** Small near-only plants used to be grouped finer, so they could be dropped close by. */
const chunkOf = (id: PropId) => ((RANGE[id] ?? DEFAULT_RANGE) < 40 ? 20 : CHUNK);
let ticker: THREE.Object3D | null = null;
const _p = new THREE.Vector3(), _s = new THREE.Vector3(), _q = new THREE.Quaternion();

function grow(a: Float32Array, need: number) {
  if (a.length >= need) return a;
  const b = new Float32Array(Math.max(need, a.length * 2));
  b.set(a);
  return b;
}

/** Turn all pending placements into instances of their kind's meshes. */
export function commitProps(scene: THREE.Object3D) {
  // Placements are in world space: add to the root, not to a site's group.
  while (scene.parent) scene = scene.parent;
  const touched = new Set<Kind>();
  for (const pl of pending) {
    const key = `${pl.id}|${pl.variant}|${pl.under ? 'u' : 'a'}`;
    let k = kinds.get(key);
    if (!k) {
      const v = variants.get(pl.id)![pl.variant];
      // The old per-patch culling kept a patch while its centre was within range + 0.6 patch:
      // the same distance per prop shows about as many, fading in one by one instead of by patch.
      const r = (RANGE[pl.id] ?? DEFAULT_RANGE) + chunkOf(pl.id) * 0.6;
      k = { variant: v, range2: r * r, under: pl.under, n: 0, mat: new Float32Array(16 * 8), pos: new Float32Array(3 * 8), rad: new Float32Array(8), buckets: new Map(), meshes: [], cap: 0, far: [] };
      kinds.set(key, k);
    }
    const i = k.n++;
    k.mat = grow(k.mat, k.n * 16); k.pos = grow(k.pos, k.n * 3); k.rad = grow(k.rad, k.n);
    pl.matrix.toArray(k.mat, i * 16);
    pl.matrix.decompose(_p, _q, _s);
    k.pos[i * 3] = _p.x; k.pos[i * 3 + 1] = _p.y; k.pos[i * 3 + 2] = _p.z;
    // Bounding sphere round the base point: the variant's whole box, scaled.
    const b = k.variant.box;
    const ext = Math.max(Math.abs(b.min.x), Math.abs(b.max.x), Math.abs(b.min.z), Math.abs(b.max.z), Math.abs(b.min.y), Math.abs(b.max.y));
    k.rad[i] = ext * 1.7321 * Math.max(_s.x, _s.y, _s.z);
    const bk = Math.floor(_p.x / PBK) * 65536 + Math.floor(_p.z / PBK);
    let list = k.buckets.get(bk);
    if (!list) k.buckets.set(bk, (list = []));
    list.push(i);
    touched.add(k);
  }
  pending.length = 0;
  for (const k of touched) {
    if (k.cap >= k.n) continue;
    // (Re)allocate the meshes with room for every placement of this kind.
    for (const m of [...k.meshes, ...k.far]) { m.removeFromParent(); m.dispose(); }
    k.cap = k.n;
    const make = (geometry: THREE.BufferGeometry, material: THREE.Material) => {
      const im = new THREE.InstancedMesh(geometry, material, k.cap);
      im.count = 0;
      im.visible = false;
      im.frustumCulled = false; // culled per instance in refill()
      im.receiveShadow = true;
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      im.matrixAutoUpdate = false;
      scene.add(im);
      return im;
    };
    k.meshes = k.variant.parts.map((part) => make(part.geometry, part.material));
    k.far = k.variant.parts.some((part) => part.far) ? k.variant.parts.map((part) => make(part.far ?? part.geometry, part.material)) : [];
  }
  if (!ticker) {
    // A tiny invisible mesh whose onBeforeRender refills the instances from
    // whichever camera renders the scene.
    const empty = new THREE.BufferGeometry();
    empty.setAttribute('position', new THREE.Float32BufferAttribute([], 3));
    ticker = new THREE.Mesh(empty, new THREE.MeshBasicMaterial());
    ticker.frustumCulled = false;
    ticker.onBeforeRender = (_r, _s2, camera) => refill(camera);
    scene.add(ticker);
  }
  lastKey = ''; // refill on the next render
}

const frustum = new THREE.Frustum(), pm = new THREE.Matrix4(), sph = new THREE.Sphere();
const cp = new THREE.Vector3(), cd = new THREE.Vector3();
let lastKey = '', frame = 0;
/** Refill each kind's instances: in range (on the camera's side of the ground) and in view. */
function refill(camera: THREE.Camera) {
  frame++;
  camera.getWorldPosition(cp);
  camera.getWorldDirection(cd);
  // Only when the view has changed (5 cm, about 1°), or every 30 frames.
  const key = `${Math.round(cp.x * 20)},${Math.round(cp.y * 20)},${Math.round(cp.z * 20)},${Math.round(cd.x * 60)},${Math.round(cd.y * 60)},${Math.round(cd.z * 60)}`;
  if (key === lastKey && frame % 30) return;
  lastKey = key;
  pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  frustum.setFromProjectionMatrix(pm);
  const camUnder = cp.y - fastTerrain(cp.x, cp.z) < -2.4;
  for (const k of kinds.values()) {
    if (!k.meshes.length) continue;
    // On the other side of the ground only right by it (the stair mouths).
    const r2 = k.under === camUnder ? k.range2 : 36;
    const r = Math.sqrt(r2);
    const bx0 = Math.floor((cp.x - r) / PBK), bx1 = Math.floor((cp.x + r) / PBK), bz0 = Math.floor((cp.z - r) / PBK), bz1 = Math.floor((cp.z + r) / PBK);
    let n = 0, nf = 0;
    const dst = k.meshes[0].instanceMatrix.array as Float32Array;
    const dstF = k.far.length ? k.far[0].instanceMatrix.array as Float32Array : null;
    const walk = (i: number) => {
      const x = k.pos[i * 3] - cp.x, y = k.pos[i * 3 + 1] - cp.y, z = k.pos[i * 3 + 2] - cp.z;
      const d2 = x * x + y * y + z * z;
      if (d2 > r2) return;
      sph.center.set(k.pos[i * 3], k.pos[i * 3 + 1], k.pos[i * 3 + 2]);
      sph.radius = k.rad[i];
      if (!frustum.intersectsSphere(sph)) return;
      // rad is the box's half-diagonal: about twice the radius of the prop itself.
      const near = Math.max(LOD_NEAR, LOD_K * 0.5 * k.rad[i]);
      if (dstF && d2 > near * near) { dstF.set(k.mat.subarray(i * 16, i * 16 + 16), nf * 16); nf++; return; }
      dst.set(k.mat.subarray(i * 16, i * 16 + 16), n * 16);
      n++;
    };
    // Walk the buckets round the camera, or every placement if that is fewer.
    if ((bx1 - bx0 + 1) * (bz1 - bz0 + 1) < k.buckets.size) {
      for (let bi = bx0; bi <= bx1; bi++) for (let bj = bz0; bj <= bz1; bj++) {
        const list = k.buckets.get(bi * 65536 + bj);
        if (list) for (const i of list) walk(i);
      }
    } else for (let i = 0; i < k.n; i++) walk(i);
    const fill = (list: THREE.InstancedMesh[], src: Float32Array, n: number) => list.forEach((im, j) => {
      if (j > 0 && n) (im.instanceMatrix.array as Float32Array).set(src.subarray(0, n * 16));
      im.count = n;
      im.visible = n > 0;
      if (n) {
        im.instanceMatrix.clearUpdateRanges();
        im.instanceMatrix.addUpdateRange(0, n * 16);
        im.instanceMatrix.needsUpdate = true;
      }
    });
    fill(k.meshes, dst, n);
    if (dstF) fill(k.far, dstF, nf);
  }
}
/** How many prop kinds, placements and drawn instances there are (debug). */
export function propStats() {
  let kindsN = 0, inst = 0, drawn = 0;
  for (const k of kinds.values()) { kindsN++; inst += k.n; drawn += (k.meshes[0]?.count ?? 0) + (k.far[0]?.count ?? 0); }
  return { kinds: kindsN, instances: inst, drawn };
}

/** Is there room for a prop here? (cheap rejection helper for scatterers) */
export function rand01(seed: number) {
  const s = Math.sin(seed * 12.9898) * 43758.5453;
  return s - Math.floor(s);
}

/**
 * Street clutter at the given spots (x, z, facing yaw): barrels, baskets,
 * jars, buckets, a stool, the odd rat. Spots should be against a wall.
 */
export function scatterStreetProps(b: Builder, scene: THREE.Scene, spots: { x: number; z: number; ry: number }[]) {
  spots.forEach((s, i) => {
    const r = rand01(i * 3.7 + s.x);
    const r2 = rand01(i * 9.1 + s.z);
    if (r < 0.25) {
      placeProp(scene, 'wine_barrel_01', s.x, 0, s.z, s.ry + r2 * 6, 0.85 + r2 * 0.2, { collide: b });
      if (r2 < 0.5) placeProp(scene, 'wine_barrel_01', s.x + Math.cos(s.ry) * 0.75, 0, s.z - Math.sin(s.ry) * 0.75, r * 9, 0.8, { collide: b });
    } else if (r < 0.45) {
      placeProp(scene, r2 < 0.5 ? 'planter_pot_clay' : 'ceramic_pot', s.x, 0, s.z, r2 * 6, 1.4 + r2 * 0.5, { collide: b });
    } else if (r < 0.6) {
      placeProp(scene, 'wicker_basket_02', s.x, 0, s.z, r2 * 6, 1.0, { collide: b });
    } else if (r < 0.75) {
      placeProp(scene, r2 < 0.5 ? 'wooden_bucket_01' : 'wooden_bucket_02', s.x, 0, s.z, r2 * 6, 1.0, { collide: b });
    } else if (r < 0.85) {
      placeProp(scene, 'folding_wooden_stool', s.x, 0, s.z, s.ry + r2, 1.0, { collide: b });
    } else if (r < 0.92) {
      placeProp(scene, 'wooden_barrels_01', s.x, 0, s.z, r2 * 6, 1.0, { variant: Math.floor(r2 * 10) });
    } else {
      placeProp(scene, 'street_rat', s.x, 0, s.z, r2 * 6, 1.0);
    }
  });
  commitProps(scene);
}
