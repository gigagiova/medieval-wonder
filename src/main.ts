import { sacramentiDoors } from './benevento/sacramenti-doors';
import { streetHeight } from './benevento/forum-levels';
import { ResolutionController } from './resolution';
import { Stage } from './story/stage';
import { visits } from './story/visits';
import { entry, encounters } from './story/encounters';
import { t, selectLanguage } from './story/copy';
import { connectVoice, followSound, voiceBusy } from './story/sound';
import { session } from './session';
import { verge } from './vegetation/verge';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { N8AOPass } from 'n8ao';
import { Glare } from './glare';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { compiled, preloadWorld, restoreTree } from './world-pack';
import { shared, mat, MAT, makeSurfaceMaterial, makeSky, makeSnow, texturesReady } from './materials';
import { makeFire, type FireSource } from './fire';
import { makeBones } from './bones';
import { NLAMP } from './shaders';
import { LightField } from './lightfield';
import { ShaftPass } from './shafts';
import { buildWorld, SPAWN, SPAWN_YAW, STAIR_ZONES, TOWN_TEX, siteGroups, regionName, getTeleports, getMapData, type Teleport } from './world';
import { fastTerrain } from './displace';
import { Acoustics } from './acoustics';
import { home } from './home/site';
import { OX_SITE } from './benevento/sites';
import { burialShelter } from './benevento/burial-light';
import { updateSecrets, isReadingSecret } from './benevento/secrets';
import { Player } from './player';
import { WALK_FOV } from './first-person';
import { Soundscape } from './audio';
import { initMap } from './map';
import { loadProps } from './props';
import { loadForest } from './forest';
import { bookLocations, updateLibrary, pushOutOfSecretDoor } from './library';
import { isReading } from './codex';
import { residentAssets } from './people/assets';
import { livestockFolds } from './animals/haunts';
import { riverAt } from './benevento/geo';
import { laneAnimals, loadAnimals } from './animals/lanes';
import { streetPeople, preparePerformers, loadNpcAssets, spawnTownsfolk, updateTownsfolk, pushOutOfTownsfolk, npcDebug } from './npc';
import { registerPopulationOutfits, populationDirector, popDebug } from './npc/population';
Object.assign(window, { __npc: npcDebug });
import type { Lamp, Cell, PropKind } from './builder';
import { updateWaterlines } from './waterline';
import { fogHides } from './fogcull';
import { clusterStats, clusterFrustum, clusterMask, setClusterMask } from './clusters';
import { poolInfo, setPoolTarget, poolFlush } from './benevento/pool';
import { R_IN } from './benevento/stream';
import { OcclusionBuffer, chunkPrisms, indexLotsFrom, OCC_RANGE } from './occlusion';
import { setKtx2Renderer } from './ktx2';
import { perfT, perfAdd, perfFrame, perfStats, recordBuffers, resetIntervals, initHud, gpuBegin, gpuEnd } from './perf';
import { initHolesView, type HolesView } from './holesview';

const params = new URLSearchParams(location.search);
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = false;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.AgXToneMapping;
renderer.toneMappingExposure = 1.18;
renderer.info.autoReset = false;
const canvas = renderer.domElement;
canvas.id = 'world';
document.body.appendChild(canvas);
let viewWidth = Math.max(1, canvas.clientWidth);
let viewHeight = Math.max(1, canvas.clientHeight);
let ratio = Math.min(devicePixelRatio, 1);
renderer.setDrawingBufferSize(viewWidth, viewHeight, ratio);
setKtx2Renderer(renderer);

const scene = new THREE.Scene();
let animals: ReturnType<typeof laneAnimals> | undefined;
setPoolTarget(renderer, scene);
const camera = new THREE.PerspectiveCamera(WALK_FOV, viewWidth / viewHeight, 0.05, 900);
const sky = makeSky();
scene.add(sky);

// Title card shows progress while the world is built in stages; any failure
// is written on the card instead of leaving it hanging.
const start = document.querySelector<HTMLButtonElement>('#overlay .enter')!;
const enterEl = start.querySelector('span')!;
const languages = document.querySelectorAll<HTMLButtonElement>('.languages button');
function front() {
  document.documentElement.lang = t('en','it');
  for(const id of ['mapbtn','mapov'])document.getElementById(id)!.setAttribute('aria-label',t('Map and stories','Mappa e storie'));
  document.getElementById('film-sound')!.setAttribute('aria-label', t('Music', 'Musica'));
  document.getElementById('film-pause')!.setAttribute('aria-label', t('Pause animation', 'Pausa animazione'));
  languages.forEach(b=>b.setAttribute('aria-pressed',String(b.lang===document.documentElement.lang)));
  if(!start.disabled) enterEl.textContent=t('Explore the city','Esplora la città');
  document.getElementById('capture-hint')!.textContent=t('Mouse capture unavailable. Click to retry or swipe with two fingers to turn.','Puntatore libero. Fai clic per riprovare o scorri con due dita per girarti.');
  document.getElementById('hint')!.textContent=matchMedia('(pointer: coarse)').matches
    ? t('It is dark. Tap the lantern to light it.', 'È buio. Tocca la lanterna per accenderla.')
    : t('Press F to light your lantern','Premi F per accendere la lanterna');
}
languages.forEach(b=>b.onclick=()=>{selectLanguage(b.lang==='it'?'it':'en');front()});
front();
function loadStage(label: string, fraction: number) {
  label=t(label,'Cala la sera');
  enterEl.textContent = label + '… ' + Math.round(100*fraction) + '%';
  start.style.setProperty('--load', (100*fraction)+'%');
}
const progress = async (label: string, frac: number) => {
  loadStage(label, frac);
  await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
};
const packs = preloadWorld();
await progress('Gathering the furnishings', 0);
await Promise.all([loadProps(), loadForest()]);
await progress('Lighting the lamps', 0.01);
const t0 = performance.now();
const { collider, cells, lamps, flames, props, townTex, stream } = await buildWorld(scene, progress, { packs });
const updateVerge = verge(scene,townTex,TOWN_TEX.x0,TOWN_TEX.z0);
shared.uTown.value = townTex;
shared.uTownBox.value.set(TOWN_TEX.x0, TOWN_TEX.z0, 1 / TOWN_TEX.w, 1 / TOWN_TEX.h);
shared.uTownH.value.set(TOWN_TEX.hMin, TOWN_TEX.hMax);
Object.assign(window, { __stream: stream, __scene: scene, __collider: collider });
(window as unknown as { __camera: THREE.Camera }).__camera = camera;
const bvh = await restoreTree(collider.geometry, await packs.take('tree'));
collider.geometry.boundsTree = bvh;
if (params.has('debug')) Object.assign(window, { __compiled: compiled });
const buildMs = performance.now() - t0;
// Hand meshes to the GPU at once, so their CPU copies can go (the builder and
// the stream free each array on upload): a cheap pass into a 1x1 target.
const upRT = new THREE.WebGLRenderTarget(1, 1), upScene = new THREE.Scene();
upScene.overrideMaterial = new THREE.MeshBasicMaterial();
function gpuUpload(meshes: THREE.Mesh[]) {
  if (!meshes.length) return;
  const st = meshes.map((m) => ({ p: m.parent, v: m.visible, f: m.frustumCulled }));
  for (const m of meshes) { m.visible = true; m.frustumCulled = false; upScene.add(m); }
  renderer.setRenderTarget(upRT);
  renderer.render(upScene, camera);
  renderer.setRenderTarget(null);
  meshes.forEach((m, i) => { upScene.remove(m); st[i].p?.add(m); m.visible = st[i].v; m.frustumCulled = st[i].f; });
}
gpuUpload(cells.flatMap((c) => c.meshes as THREE.Mesh[]));

// The key light: the bright, low part of the overcast in the west (~19°),
// shadowed by the town through the light field (lightfield.ts) rather than
// a shadow map, so it costs two texture fetches and no extra pass.
const moon = new THREE.DirectionalLight(0xb5dded, 1.6);
moon.castShadow = false;
scene.add(moon, moon.target);
// Image-based lighting from a real overcast sky over a medieval street (Poly
// Haven 'cobblestone_parish_road', baked to an RGBE PNG): light arrives from
// every direction with the sky's real distribution, walls get bounce from the
// street, and every material gets matching soft reflections. This replaces the
// flat hemisphere light, which lit everything evenly and looked like plastic.
// Now that the light field occludes the sky, a hemisphere (sky above, dark
// earth below) carries most of the sky light again: it lights relief from
// above; the image keeps only a little diffuse and the reflections.
const hemi = new THREE.HemisphereLight(0x8ac4ee, 0x775361, 1.2);
scene.add(hemi);
let envReady = false;
const envLoaded = (async () => {
  try {
    const blob = await (await fetch('textures/env.png')).blob();
    const bmp = await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    const src = new THREE.Texture(bmp as unknown as HTMLImageElement);
    src.flipY = false;
    src.magFilter = src.minFilter = THREE.NearestFilter;
    src.generateMipmaps = false;
    src.colorSpace = THREE.NoColorSpace;
    src.needsUpdate = true;
    // Decode RGBE to linear HDR in a full-screen pass.
    const rt = new THREE.WebGLRenderTarget(bmp.width, bmp.height, { type: THREE.HalfFloatType });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      uniforms: { t: { value: src } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `uniform sampler2D t; varying vec2 vUv;
        void main(){ vec4 c = texture2D(t, vec2(vUv.x, 1.0 - vUv.y));
          gl_FragColor = vec4(c.rgb * 255.0 * exp2(c.a * 255.0 - 128.0) / 256.0, 1.0); }`,
      depthTest: false, depthWrite: false,
    }));
    const qs = new THREE.Scene(); qs.add(q);
    const cam2 = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    renderer.setRenderTarget(rt); renderer.render(qs, cam2); renderer.setRenderTarget(null);
    rt.texture.mapping = THREE.EquirectangularReflectionMapping;
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromEquirectangular(rt.texture).texture;
    scene.environmentIntensity = 1.0;
    pmrem.dispose(); rt.dispose(); src.dispose(); bmp.close();
    envReady = true;
  } catch (e) { console.warn('environment light unavailable', e); }
})();

// A fixed pool of point lights reassigned every frame to the nearest lamps.
const fireTint = new THREE.Color(1, .82, .61);
const pool: THREE.PointLight[] = [];
for (let i = 0; i < NLAMP; i++) {
  const l = new THREE.PointLight(0xffaa66, 0, 16, 2);
  scene.add(l);
  pool.push(l);
}
const lantern = new THREE.PointLight(0xffa860, 0, 14, 2);
scene.add(lantern);
let lanternOn = false;

// One visible batch of flames and sparks, regardless of how many chunks
// intersect the frustum. No materials or buffers per street.
const hearths = new THREE.Group();
scene.add(hearths);
let burning: FireSource[] = [];
const fireFrustum=new THREE.Frustum(), viewProjection=new THREE.Matrix4();
const flameBounds=new THREE.Sphere(new THREE.Vector3(),1.25);
function updateFire(above:boolean, below:boolean){
  fireFrustum.setFromProjectionMatrix(viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  const visible:FireSource[]=[];
  const select=(f:FireSource)=>{
    if(!(f.under ? below : above) || camera.position.distanceToSquared(f.pos)>3600) return;
    flameBounds.center.copy(f.pos).y+=.58;
    if(fireFrustum.intersectsSphere(flameBounds)) visible.push(f);
  };
  flames.forEach(select);
  stream.fires.forEach(chunk=>chunk.forEach(select));
  if(visible.length===burning.length && visible.every((v,i)=>v===burning[i])) return;
  burning=visible;
  hearths.traverse(o=>{
    if(o instanceof THREE.Mesh || o instanceof THREE.Points){o.geometry.dispose();}
  });
  hearths.clear();
  if(visible.length) hearths.add(makeFire(visible));
}

// Bones: sculpted geometry, one instanced draw per kind and zone.
// Two levels of detail; instances are re-sorted into near / far / culled
// every few frames by distance and view direction.
const bonesHi = makeBones(1), bonesLo = makeBones(2.6);
const boneMat = makeSurfaceMaterial(MAT.bone);
boneMat.vertexColors = true;
boneMat.customProgramCacheKey = () => 'bone-vc';
const boneGroups: { kind: PropKind; list: typeof props; pos: THREE.Vector3[]; hi: THREE.InstancedMesh; lo: THREE.InstancedMesh }[] = [];
for (const kind of ['skull', 'femur', 'humerus', 'tibia'] as PropKind[]) {
  const list = props.filter((p) => p.kind === kind);
  if (!list.length) continue;
  const mk = (g: THREE.BufferGeometry) => {
    const im = new THREE.InstancedMesh(g, boneMat, list.length);
    im.count = 0;
    im.frustumCulled = false;
    im.receiveShadow = true;
    scene.add(im);
    return im;
  };
  boneGroups.push({ kind, list, pos: list.map((p) => new THREE.Vector3().setFromMatrixPosition(p.matrix)), hi: mk(bonesHi[kind]), lo: mk(bonesLo[kind]) });
}
const camDir = new THREE.Vector3(), toP = new THREE.Vector3();
function updateBones(showAbove: boolean, showUnder: boolean) {
  camera.getWorldDirection(camDir);
  for (const g of boneGroups) {
    let nh = 0, nl = 0;
    g.list.forEach((p, i) => {
      if (!(p.under ? showUnder : showAbove)) return;
      toP.subVectors(g.pos[i], camera.position);
      const d = toP.length();
      if (d > 26 || (d > 2 && toP.dot(camDir) < -0.3 * d)) return;
      if (d < 5) g.hi.setMatrixAt(nh++, p.matrix);
      else g.lo.setMatrixAt(nl++, p.matrix);
    });
    g.hi.count = nh; g.lo.count = nl;
    // An instanced mesh with no instances still costs a draw call.
    g.hi.visible = nh > 0; g.lo.visible = nl > 0;
    g.hi.instanceMatrix.needsUpdate = true;
    g.lo.instanceMatrix.needsUpdate = true;
  }
}
const snowfall = makeSnow();
scene.add(snowfall);
// Sun shadow and sky occlusion, baked from above around the player.
const lightField = new LightField(renderer, scene, cells, [sky]);
Object.assign(window, { __lf: lightField });

// Townsfolk (monks, peasants, Lombard soldiers) arrive a little after you do:
// their models load and are dressed in the background, never holding up the start.
// A small status line says what the townsfolk are doing (loading, how many,
// or the exact error), so a failure on a phone is visible, not silent.
const npcStatus = document.createElement('div');
npcStatus.id = 'npcstatus';
Object.assign(npcStatus.style, { position: 'fixed', left: '50%', transform: 'translateX(-50%)', top: 'max(64px, calc(env(safe-area-inset-top, 0px) + 58px))',
  font: "italic 13px 'IM Fell English', Georgia, serif", color: '#e6d2a2', textShadow: '0 0 6px #000', pointerEvents: 'none', zIndex: '6',
  maxWidth: '90vw', textAlign: 'center', transition: 'opacity 1.5s' });
npcStatus.hidden = !params.has('debug');
document.body.appendChild(npcStatus);
const say = (t: string, keep = false) => {
  npcStatus.textContent = t; npcStatus.style.opacity = '1';
  if (!keep) setTimeout(() => { npcStatus.style.opacity = '0'; }, 6000);
};
async function waitForTownsfolkRetry() {
  npcStatus.hidden = false;
  npcStatus.style.zIndex='15';
  say(t('Townsfolk could not load. ','Gli abitanti non sono stati caricati. '), true);
  const retry = document.createElement('button');
  retry.textContent = t('Try again','Riprova') + (matchMedia('(pointer: coarse)').matches?'':' (R)');
  retry.style.cssText = 'pointer-events:auto;background:none;border:0;color:inherit;font:inherit;text-decoration:underline;padding:10px;cursor:pointer';
  retry.onpointerdown = event => event.stopPropagation();
  npcStatus.append(retry);
  await new Promise<void>(resolve => {
    const resume = () => {
      window.removeEventListener('online', resume);
      window.removeEventListener('keydown', key);
      retry.remove();
      npcStatus.style.zIndex='6';
      resolve();
    };
    const key = (event: KeyboardEvent) => { if (event.code === 'KeyR') resume(); };
    window.addEventListener('online', resume);
    window.addEventListener('keydown', key);
    retry.onclick = resume;
  });
}
let readyCast!:()=>void;
const castLoaded=new Promise<void>(resolve=>{readyCast=resolve});
const summonTownsfolk = () => setTimeout(async () => {
  const t0 = performance.now();
  try {
    registerPopulationOutfits();
    let animalArt: Promise<boolean>;
    for (;;) {
      say('The townsfolk are coming…', true);
      // Share one recovery download even if both the people and the
      // animals lose their connection. Recreate the loader on retry.
      const assets = residentAssets();
      animalArt = loadAnimals(assets).then(() => true, err => {
        console.warn('Animal assets unavailable', err);
        return false;
      });
      try {
        await loadNpcAssets(assets);
        readyCast();
        break;
      } catch (e) {
        // Only retry the asset stage. Spawning twice would duplicate people.
        console.warn('Townsfolk download interrupted', e);
        await waitForTownsfolkRetry();
      }
    }
    npcStatus.hidden = !params.has('debug');
    say('The townsfolk are dressing…', true);
    // Lanes in the town and roads outside it; who is about is decided near the player as they go.
    const md = cityPlan;
    const phoneLike = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 500;
    // Where a person may stand, from the same collision mesh the player walks
    // against: nothing solid (a well's rim, a basin, a bench, a brazier, a
    // wall) rises 30 cm to 1.6 m above the ground within 60 cm of the feet,
    // and the ground under them is not a hole (a well's shaft).
    const ground = streetHeight;
    const ray = new THREE.Ray(new THREE.Vector3(), new THREE.Vector3(0, -1, 0));
    const top = (x: number, z: number, g: number) => { ray.origin.set(x, g + 1.9, z); const h = bvh.raycastFirst(ray, THREE.DoubleSide, 0, 2.6); return h ? h.point.y : null; };
    const standable = (x: number, z: number) => {
      const g = ground(x, z), c = top(x, z, g);
      if (c !== null && (c > g + 0.3 || c < g - 0.3)) return false;
      // Two rings: at the feet (30 cm) and a stride out (60 cm), so a person
      // cannot stand in the middle of a well wider than the inner ring.
      for (const [n, r] of [[6, 0.3], [10, 0.6]]) for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2, y = top(x + Math.cos(a) * r, z + Math.sin(a) * r, g);
        if (y !== null && y > g + 0.3 && y < g + 1.6) return false;
      }
      // Enclosed by something low all round (the rim of a well or a basin seen
      // from inside it): low solids on more than half of a 90 cm ring.
      let low = 0;
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2, y = top(x + Math.cos(a) * 0.9, z + Math.sin(a) * 0.9, g);
        if (y !== null && y > g + 0.3 && y < g + 1.3) low++;
      }
      if (low > 6) return false;
      return true;
    };
    Object.assign(window, { __standable: standable });
    // Reject fully hidden townsfolk before submitting their skinned parts.
    const sight = new THREE.Ray();
    const visibleFrom = (eye:THREE.Vector3, feet:THREE.Vector3) => {
      sight.origin.copy(eye);
      for (const height of [1.58,.94,.27]) {
        sight.direction.subVectors(feet,eye);
        sight.direction.y+=height;
        const d=sight.direction.length();
        sight.direction.normalize();
        if(!bvh.raycastFirst(sight,THREE.DoubleSide,.02,d-.16)) return true;
      }
      return false;
    };
    spawnTownsfolk(scene, { bvh, visibleFrom, streets: md.streets, ground, standable, lamps, places: md.landmarks, director: populationDirector(scene, md), showDist: phoneLike ? 45 : 60 });
    void animalArt.then(loaded => {
      if (!loaded) return;
      animals = laneAnimals(scene, {
        streets: md.streets, ground, visible:visibleFrom,
        folds: livestockFolds(md.plots),
        safe(x,z,held) {
          const g = ground(x,z);
          const river = riverAt(x,z);
          if (river && g <= river.level+.16) return false;
          if (!held && npcDebug.people.some(p => p.visible && (p.pos.x-x)**2+(p.pos.z-z)**2<.53)) return false;
          for (const [dx,dz] of [[0,0],[.21,0],[-.21,0],[0,.21],[0,-.21]]) {
            const y = top(x+dx,z+dz,g);
            if (y === null || Math.abs(y-g) > .18) return false;
          }
          return true;
        },
      });
      if (params.has('debug')) Object.assign(window,{__animals:animals});
    });
    say(`The townsfolk are about (${((performance.now() - t0) / 1000).toFixed(0)} s)`);
    Object.assign(window, { __pop: popDebug, __npcDebug: npcDebug, __player: player });
  } catch (e) {
    const err = e as Error;
    console.warn('townsfolk unavailable', e);
    npcStatus.hidden = false;
    say('Townsfolk failed: ' + (err?.message ?? String(e)).slice(0, 160), true);
  }
}, 500);

const player = new Player(collider, SPAWN, camera, renderer.domElement);
player.yaw = SPAWN_YAW;
player.pitch = .215;
// Screenshot hooks: ?shot=…&hold waits for a teleport before counting frames.
let held = params.has('hold');
Object.assign(window, {
  __teleports: getTeleports,
  __map: getMapData,
  __setPitch: (p: number) => { player.pitch = p; },
  __groundY: (x: number, z: number) => streetHeight(x, z),
});
/** First floor below (x, y, z) within `depth` m, or null. */
const downRay = new THREE.Ray(new THREE.Vector3(), new THREE.Vector3(0, -1, 0));
function floorBelow(x: number, y: number, z: number, depth: number): number | null {
  downRay.origin.set(x, y, z);
  const h = bvh.raycastFirst(downRay, THREE.DoubleSide, 0, depth);
  return h ? h.point.y : null;
}
// Teleports always land on a floor: the eye goes 1.65 m above the first
// surface under the target. If there is none within 6 m, look a little higher
// and around before giving up (and then stay where you are).
function startPoint(){
  const target = params.get('at')?.toLowerCase();
  const want = target === 'casa campi' ? 'sepulcrum radichis' : target;
  if (!want) return;
  // A speaking distance from the inner post, looking back along the gate.
  if (want === 'ansprand') return { name: 'Ansprand', x: 387.13, y: fastTerrain(387.13,-224.05)+1.65, z: -224.05, yaw: 2.0732 };
  const places = getTeleports();
  return places.find(q=>q.name.toLowerCase()===want) ?? places.find(q=>q.name.toLowerCase().includes(want));
}
Object.assign(window,{__teleport:teleport});
function teleport(t:Teleport) {
  held = false;
  frames = 0;
  let land: [number, number, number] | null = null;
  search: for (const lift of [0.3, 1.5, 3]) for (const [dx, dz] of [[0, 0], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6], [1.2, 1.2], [-1.2, -1.2]]) {
    const f = floorBelow(t.x + dx, t.y + lift, t.z + dz, 6 + lift);
    if (f !== null) { land = [t.x + dx, f + 1.65, t.z + dz]; break search; }
  }
  if (!land) { console.warn('teleport: no floor under', t.name); return; }
  player.pos.set(...land);
  player.resetInput();
  player.yaw = t.yaw;
  player.pitch = t.name.startsWith('Ad Sepulcra') ? -.68 : t.name === 'Iseum' ? .3 : t.name === 'Castellum Aquae' ? .27 : t.name === 'Hortus Curtis' ? .23 : t.name === 'Gradus Muri' ? .32 : t.name === 'Ansprand' ? -.125 : t.name === 'Porta Aurea' ? .32 : t.name === 'Ad Caballum' ? .16 : t.name === 'Nux Sacra' ? .267 : 0;
  shared.uFogBase.value = fastTerrain(land[0],land[2])-1;
  lastSafe.set(...land);
};
// Falls: remember the last place the player stood; if they ever drop below
// anything walkable, put them back there.
const lastSafe = new THREE.Vector3().copy(SPAWN);
let safeTimer = 0;
function guardFall(dt: number) {
  safeTimer += dt;
  if (player.onGround && safeTimer > 0.5) { lastSafe.copy(player.pos); safeTimer = 0; }
  if (player.pos.y - fastTerrain(player.pos.x, player.pos.z) < -25) { player.pos.copy(lastSafe); player.vel.set(0, 0, 0); }
}
Object.assign(window, { __probe: (x: number, y: number, z: number) => floorBelow(x, y, z, 50) });

let audio: Soundscape | null = null;
player.onStep = (run) => audio?.step(run, shared.uUnder.value > .5);

// Post: AO, bloom, ACES, then our own grade / vignette.
// The scene itself is drawn by the AO pass into its own (single-sampled) HDR
// target; the composer's ping-pong targets only carry full-screen passes, so
// multisampling them (as before) anti-aliased nothing and cost two 4x HDR
// buffers. (Multisampling the AO pass's target instead crashed SwiftShader
// at some views, so it stays off.)
const postTarget = new THREE.WebGLRenderTarget(canvas.width, canvas.height, { type: THREE.HalfFloatType, depthBuffer: false });
const composer = new EffectComposer(renderer, postTarget);
// Pass the exact integer buffer dimensions through to every effect.
composer.setPixelRatio(1);
// Ambient occlusion: contact shadows where walls meet the street, under eaves,
// in reveals, between stones. Its absence is what made everything float.
const ao = new N8AOPass(scene, camera, canvas.width, canvas.height);
Object.assign(ao.configuration, { aoRadius: 1.6, distanceFalloff: 1.2, intensity: 2.6, halfRes: true, screenSpaceRadius: false, gammaCorrection: false,
  // Fixed, so N8AO does not walk the whole scene every frame looking for
  // transparent materials and then redraw the scene twice more for them.
  transparencyAware: false });
(ao as { autoDetectTransparency: boolean }).autoDetectTransparency = false;
ao.setQualityMode('Medium');
composer.addPass(ao);
const bloom = new Glare();
// Key light scattered in the mist (shafts), composited together with the
// NaN guard: one bad pixel (NaN/inf) would be smeared over the whole screen
// by the bloom, so non-finite or absurd values are cleared in the same pass.
const shafts = new ShaftPass(camera, () => (ao as { beautyRenderTarget: THREE.WebGLRenderTarget }).beautyRenderTarget.depthTexture!, moon);
composer.addPass(shafts);
shared.uContactTags.value = true;
composer.addPass(bloom);
composer.addPass(new OutputPass());
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uRes: { value: new THREE.Vector2(canvas.width, canvas.height) }, uUnder: shared.uUnder,
    // contrast (S-curve mix), saturation, saturation of warm light, vignette
    uGrade: { value: new THREE.Vector4(0.39, 1.09, 1.13, 1.06) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse; uniform float uTime; uniform vec2 uRes; uniform float uUnder; uniform vec4 uGrade;
    varying vec2 vUv;
    float h(vec2 p){ vec3 p3=fract(vec3(p.xyx)*.1031); p3+=dot(p3,p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
    float lu(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
    // FXAA (the compact 'console' form) on the tone-mapped image: the scene
    // target is not multisampled, and at phone pixel ratios edges would crawl.
    // Flat areas leave after five fetches.
    vec3 fxaa(vec2 uv){
      vec2 px = 1.0 / vec2(textureSize(tDiffuse, 0));
      vec3 m = texture2D(tDiffuse, uv).rgb;
      float nw = lu(texture2D(tDiffuse, uv + vec2(-0.5, -0.5) * px).rgb);
      float ne = lu(texture2D(tDiffuse, uv + vec2(0.5, -0.5) * px).rgb);
      float sw = lu(texture2D(tDiffuse, uv + vec2(-0.5, 0.5) * px).rgb);
      float se = lu(texture2D(tDiffuse, uv + vec2(0.5, 0.5) * px).rgb);
      float lm = lu(m);
      float lMin = min(lm, min(min(nw, ne), min(sw, se)));
      float lMax = max(lm, max(max(nw, ne), max(sw, se)));
      if (lMax - lMin < max(0.03, lMax * 0.125)) return m;
      vec2 dir = vec2(-((nw + ne) - (sw + se)), (nw + sw) - (ne + se));
      float red = max((nw + ne + sw + se) * 0.03125, 1.0 / 128.0);
      dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + red), -8.0, 8.0) * px;
      vec3 a = 0.5 * (texture2D(tDiffuse, uv - dir * 0.1667).rgb + texture2D(tDiffuse, uv + dir * 0.1667).rgb);
      vec3 b = a * 0.5 + 0.25 * (texture2D(tDiffuse, uv - dir * 0.5).rgb + texture2D(tDiffuse, uv + dir * 0.5).rgb);
      float lb = lu(b);
      return (lb < lMin || lb > lMax) ? a : b;
    }
    void main(){
      vec2 c = vUv - 0.5; float r = dot(c,c);
      vec3 col = fxaa(vUv);
      // Split the dusk palette around the warm light. The cool wash is
      // strongest over middle-value stone and recedes inside buildings.
      float l = lu(col);
      col = mix(col, col*col*(3.0-2.0*col), uGrade.x);
      vec3 shadowT = mix(vec3(0.83, 0.99, 1.085), vec3(1.05, 0.92, 0.8), uUnder);
      col *= mix(vec3(1.0), shadowT, 1.0 - smoothstep(0.0, 0.35, l));
      col *= mix(vec3(1.0), vec3(1.05, 1.0, 0.93), smoothstep(0.45, 0.9, l) * 0.6);
      float warm = smoothstep(0.02, 0.15, col.r - col.b);
      col = mix(vec3(lu(col)), col, mix(uGrade.y, uGrade.z, warm));
      float wash=(1.-warm)*(1.-uUnder)*smoothstep(.028,.23,l)*(1.-smoothstep(.38,.74,l));
      col*=mix(vec3(1.),vec3(.89,1.02,1.09),wash);
      col+=vec3(.012,.018,.034)*(1.-smoothstep(.035,.41,l))*(1.-.76*warm);
      col*=mix(vec3(1.),vec3(1.07,1.04,.91),warm*smoothstep(.28,.76,l));
      col *= 1.0 - r * uGrade.w;
      // Dither below one 8-bit step: breaks banding in the fog, invisible as grain.
      col += (h(vUv*uRes) - 0.5) / 255.0;
      gl_FragColor = vec4(max(col, 0.0), 1.0);
    }`,
});
composer.addPass(grade);

// The window can change during world construction or while the map is open.
// Match the actual CSS box before culling, even if no resize event reached us.
function syncViewport() {
  const width = canvas.clientWidth, height = canvas.clientHeight;
  if (!width || !height) return;
  if (width !== viewWidth || height !== viewHeight) {
    viewWidth = width;
    viewHeight = height;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  } else if (ratio === renderer.getPixelRatio()) return;

  renderer.setDrawingBufferSize(width, height, ratio);
  composer.setSize(canvas.width, canvas.height);
  grade.uniforms.uRes.value.set(canvas.width, canvas.height);
}

// UI: title card, pointer lock, region names.
const overlay = document.getElementById('overlay')!;
const regionEl = document.getElementById('region')!;
const hintEl = document.getElementById('hint')!;
// Compile every shader before letting anyone in, without freezing the page.
await progress('Grinding the pigments', 0.9);
await texturesReady;
await envLoaded;
await progress('Building the lanes about you', 0.9);
{
  const landing = entry(params);
  const named = landing && !params.has('shot')
    ? getTeleports().find(p=>p.name===(landing==='grove'?OX_SITE.name:encounters.find(q=>q.id===landing)!.scenes.start.place))
    : startPoint();
  const at = named ? [named.x, 0, named.z] : params.has('shot') ? params.get('shot')!.split(',').map(Number) : [SPAWN.x, 0, SPAWN.z];
  lightField.tiles.prepare(at[0],at[2]);
  stream.update(new THREE.Vector3(at[0], 0, at[2]));
  const pump = setInterval(() => stream.update(new THREE.Vector3(at[0], 0, at[2])), 100);
  await stream.ready(at[0], at[2], Math.min(params.has('shot') ? 44 : 36, R_IN - 4), (f) => { loadStage("Building the lanes",.90+.06*f); });
  clearInterval(pump);
}
await progress('Lighting the candles', 0.97);
try { await renderer.compileAsync(scene, camera); } catch { /* compiled on first frame instead */ }
const gate = sacramentiDoors(siteGroups.arcusSacramenti, mat('joinery'), mat('iron'));
const input = session(player, renderer.domElement, params.has('shot'), gate);
input.door.onclick=async()=>{
  if(input.house.open || input.door.hidden || input.suspended())return;
  input.house.setAttribute('aria-label',t('My home','Casa mia'));
  input.house.textContent=t('Entering…','Entro…');
  input.house.showModal();
  resetIntervals(); // The street profiler is paused until the player leaves home.
  input.suspended();
  try{
    const {enterHouse}=await import('./home/visit');
    if(input.house.open)await enterHouse(input.house, renderer, run => audio?.step(run, false));
  }catch(error){
    console.error(error);
    input.house.close();
  }
};
async function travel(target:Teleport) {
  atlas.clearBearing();
  const veil = input.loading;
  veil.textContent = target.name;
  veil.hidden = false;
  if (document.querySelector('#speech.open')) document.getElementById('talkbtn')?.click();
  let pump: ReturnType<typeof setInterval> | undefined;
  try {
    teleport(target);
    const pos = player.pos.clone();
    await stream.prepareTravel(pos);
    await prepareCast();
    stream.update(pos);
    pump = setInterval(()=>stream.update(pos),80);
    const streets = stream.ready(pos.x,pos.z,R_IN-4);
    await Promise.all([streets, lightField.tiles.travel(pos.x,pos.z,streets)]);
    stream.update(pos);
    // Only the explicit travel shortcut sets a view.
    player.pitch = target.name === 'Tugurium' ? -.19 : -.135;
  } finally {
    clearInterval(pump);
    veil.hidden = true;
  }
}

const cityPlan = getMapData();
summonTownsfolk();
function startSound() {
  if (!audio) {
    try {
      audio = new Soundscape();
      connectVoice(audio.ctx, audio.dialogueOutput);
    } catch (error) {
      console.warn('Unable to start the soundscape', error);
      return;
    }
  }
  if (audio.ctx.state !== 'running') void audio.ctx.resume().catch(()=>{});
}
// A deep link skips the title button. On touchscreens the activation
// gesture is pointerup, and dialogue handlers consume some keys and taps.
// Catch these before propagation stops, including after a phone interruption.
function unlockAudio() {
  if (audio?.ctx.state !== 'running' && !document.hidden && overlay.classList.contains('hidden')) startSound();
}
for (const event of ['keydown', 'pointerup', 'click']) {
  window.addEventListener(event, unlockAudio, { capture: true, passive: true });
}
const stage=new Stage(scene,floorBelow);
let companyReady:Promise<void>|undefined;
function prepareCast() {
  return companyReady ??= castLoaded.then(preparePerformers);
}
let travelling: Promise<void> | undefined;
function storyTravel(target: Teleport) {
  // A second activation must never start a competing stream pump.
  return travelling ??= travel(target).finally(() => { travelling = undefined; });
}
if (params.has('debug')) Object.assign(window, { __travel: storyTravel });
const campaign = visits(player,getTeleports(),storyTravel,startSound,stage,prepareCast);
const atlas = initMap(camera, campaign.travelTo, cityPlan, campaign, {
  people: streetPeople,
  books: siteGroups.episcopium?bookLocations(siteGroups.episcopium.matrixWorld):[],
});
const chapter = entry(params);
start.addEventListener('click', () => {
  startSound();
  void prepareCast();
});
const lanternBtn = document.getElementById('lanternbtn')!;
const setLantern = (v: boolean) => { lanternOn = v; lanternBtn.classList.toggle('on', v); lanternBtn.setAttribute('aria-pressed', String(v)); };
lanternBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
lanternBtn.addEventListener('click', (e) => { e.stopPropagation(); setLantern(!lanternOn); });

let region = '';
let regionTimer = 0;

const tmpDir = new THREE.Vector3();
// The library lives in the Episcopium's frame: give it the camera in that frame.
const libProxy = new THREE.PerspectiveCamera();
libProxy.matrixAutoUpdate = false;
const libInv = new THREE.Matrix4();
function libCam() {
  const g = siteGroups.episcopium;
  if (!g) return camera;
  libInv.copy(g.matrixWorld).invert();
  libProxy.matrix.multiplyMatrices(libInv, camera.matrixWorld);
  libProxy.matrixWorld.copy(libProxy.matrix);
  return libProxy;
}
const noise1 = (t: number) => Math.sin(t * 7.3) * 0.5 + Math.sin(t * 13.1 + 1.3) * 0.3 + Math.sin(t * 23.7 + 2.1) * 0.2;
const tmp = new THREE.Vector3();

// ?shot=x,y,z,yaw,pitch places the camera for screenshots.
if (params.has('shot') && !params.has('at')) {
  const [x, y0, z, yaw, pitch] = params.get('shot')!.split(',').map(Number);
  // y may be left out ('-'): stand on the ground there.
  const y = Number.isFinite(y0) ? y0 : streetHeight(x, z) + 1.65;
  player.pos.set(x, y, z); player.yaw = yaw; player.pitch = pitch ?? 0;
  overlay.classList.add('hidden');
  if (params.has('lantern')) setLantern(true);
}

// ---- Culling ----------------------------------------------------------------
// 1. Zones: the earth is the biggest occluder. Underground cells are hidden
//    above ground and vice versa, except around surviving underground access zones.
// 2. Distance: outdoor cells fade into the sky before removal (see fogcull.ts).
// 3. Occlusion: (a) above ground, the houses and town walls near the eye are
//    drawn into a small software depth buffer every frame and a cell is hidden
//    when its whole box is behind them (conservative, see occlusion.ts);
//    (b) for landmark cells (and for town chunks seen from underground), 28
//    rays from the eye to a lattice over the cell's box against the collision
//    BVH (it knows the monuments and the earth); a cell whose every ray is
//    blocked twice in a row is hidden. Not conservative: kept for the
//    monuments as before, with a denser lattice.
// Three.js frustum-culls each cell's meshes on top of this.
const occBuf = new OcclusionBuffer();
indexLotsFrom([...stream.chunks.values()].flatMap((c) => c.it.lots));
const ray = new THREE.Ray();
const pts: THREE.Vector3[] = Array.from({ length: 28 }, () => new THREE.Vector3());
const cen = new THREE.Vector3(), hit = new THREE.Vector3(), eye = new THREE.Vector3();
let rr = 0;
const cullStats = { visible: 0, occluded: 0, total: cells.length };
function occluded(c: Cell): boolean {
  if (c.box.distanceToPoint(eye) < 3) return false;
  const b = c.box;
  b.getCenter(cen);
  let k = 0;
  // A 3x3x3 lattice over the box (corners, edge and face middles, centre),
  // pulled 8 % in, plus the top centre: a cell seen through a gap between
  // the corner rays (a lane, an open door) keeps at least one clear ray.
  for (const fx of [0, 0.5, 1]) for (const fy of [0, 0.5, 1]) for (const fz of [0, 0.5, 1])
    pts[k++].set(b.min.x + (b.max.x - b.min.x) * fx, b.min.y + (b.max.y - b.min.y) * fy, b.min.z + (b.max.z - b.min.z) * fz).lerp(cen, 0.08);
  pts[27].set(cen.x, b.max.y - 0.3, cen.z);
  for (const p of pts) {
    ray.origin.copy(eye);
    ray.direction.subVectors(p, eye).normalize();
    // Only the path up to the cell's bounds matters, not the cell's own walls.
    const entry = ray.intersectBox(b, hit) ? hit.distanceTo(eye) : eye.distanceTo(p);
    const h = bvh.raycastFirst(ray, THREE.DoubleSide, 0, Math.max(0, entry - 0.2));
    if (!h) return false;
  }
  return true;
}
function cull(isUnder: boolean, camLocal: number) {
  eye.copy(camera.position);
  const nearStair = STAIR_ZONES.some((s) => Math.hypot(eye.x - s.x, eye.z - s.z) < s.r);
  const showUnder = isUnder || nearStair || camLocal < -0.5;
  const showAbove = !isUnder || nearStair || camLocal > -3.5;
  updateVerge(eye,isUnder);
  updateFire(showAbove,showUnder);
  if ((rr & 3) === 0) updateBones(showAbove, showUnder);
  const live: Cell[] = [];
  for (const c of cells) {
    const zoneOk = c.under ? showUnder : showAbove;
    // Past its draw distance, or wholly inside the fog (see fogcull.ts).
    const near = c.box.distanceToPoint(eye) < (c.range ?? 120) && !(zoneOk && !c.under && fogHides(c.box, eye, shared.uUnder.value));
    // The ray test: landmark cells always; town chunks only from underground
    // (above ground they get the conservative buffer alone: the rays can miss
    // a lane seen between two houses and hide a chunk that shows).
    const town = c.key[0] === 'f' || c.key[0] === 'm';
    // A narrow stair can sit between all 28 rays to a chamber. Its end
    // wall remains in the street cell but the landing vanishes. Keep the
    // nearby underground cell eligible for frustum culling at the mouth.
    const landing = nearStair && c.under && c.box.distanceToPoint(eye) < 16;
    if (zoneOk && near && !landing && !c.lod && (!town || isUnder)) live.push(c);
    else c.occluded = 0;
    c.visible = zoneOk && near;
    c.behind = false;
  }
  if (!isUnder) {
    const t = perfT();
    if (occBuf.begin(camera)) for (const it of stream.itemsNear(eye.x, eye.z, OCC_RANGE)) occBuf.drawPrisms(chunkPrisms(it), eye);
    for (const c of cells) if (c.visible && !c.under) c.behind = occBuf.hidden(c.box);
    perfAdd('occl', t);
  }
  // Re-test a slice of the live cells each frame.
  const per = Math.max(4, Math.ceil(live.length / 6));
  for (let i = 0; i < per && live.length; i++) {
    const c = live[(rr++) % live.length];
    c.occluded = occluded(c) ? c.occluded + 1 : 0;
  }
  // Inside the cells drawn: only their clusters in view (see clusters.ts).
  clusterFrustum(camera);
  const fogUnder = shared.uUnder.value;
  let vis = 0, occ = 0;
  for (const c of cells) {
    const show = c.visible && c.occluded < 2 && !c.behind;
    if (c.visible && !show) occ++;
    if (show) vis++;
    const cl = c.clusters;
    const mask = show && cl ? clusterMask(cl, c.under ? null : (b) => (!isUnder && occBuf.hidden(b)) || fogHides(b, eye, fogUnder)) : 0;
    if (c.pool) c.pool.show(mask);
    else if (show && cl) {
      setClusterMask(cl, mask);
      for (const p of cl.parts) p.mesh.visible = p.shown > 0;
    } else for (const m of c.meshes) m.visible = show;
  }
  poolFlush();
  cullStats.visible = vis;
  cullStats.occluded = occ;
}

// Adaptive resolution: keep the frame time near 1/45 s by scaling the internal
// render resolution between 0.55x and 1.5x CSS pixels (never above the screen's).
const resolution = new ResolutionController();
let previousCpu = 0;

// Light levels (also tweakable from the console / screenshot tools via __look).
const look = { key: 1.32, env: 0.083, hemi: 0.68 };
const clock = new THREE.Clock();
const acoustics = new Acoustics(bvh);
const hallAcoustics = { river: 0, pan: 0, room: 0.84, chapel: false };
let speechPanel: HTMLElement | null = null;
if (params.has('debug')) Object.assign(window, { __acoustics: acoustics });
document.addEventListener('visibilitychange',()=>{
  if (!audio) return;
  if (document.hidden) audio.ctx.suspend();
  else audio.ctx.resume().catch(()=>{});
});
let fps = 60;
let frames = 0;
function frame() {
  const rawDt = clock.getDelta();
  if(input.house.open){
    resolution.reset();
    syncViewport();
    audio?.update(Math.min(rawDt, 0.05), 0, home.name, hallAcoustics, 0.73, voiceBusy());
    requestAnimationFrame(frame);
    return;
  }
  // teleport() resets the frame count. Even the first two frames must wait
  // for the new streets and lighting instead of baking a half-built city.
  if (!input.loading.hidden || (!params.has('shot') && frames > 1 && input.suspended())) {
    resetIntervals();
    resolution.reset();
    if (running) requestAnimationFrame(frame);
    return;
  }
  if (!params.has('shot')) ratio = resolution.sample(ratio, Math.min(devicePixelRatio,1.5),rawDt,previousCpu);
  syncViewport();
  frames++;
  const dt = Math.min(rawDt, 0.05);
  const t = fixedTime ?? clock.elapsedTime;
  shared.uTime.value = t;
  grade.uniforms.uTime.value = t;
  fps += (1 / Math.max(rawDt, 1e-3) - fps) * 0.05;
  renderer.info.reset();
  gpuBegin();

  const cpuStart = perfT();
  let pt = cpuStart;
  if (!isReading() && !isReadingSecret()) player.update(dt);
  guardFall(dt);
  pushOutOfSecretDoor(player.pos);
  pushOutOfTownsfolk(player.pos);
  const priorX=player.pos.x, priorZ=player.pos.z;
  gate.update(dt,player.pos,streetPeople);
  camera.position.x+=player.pos.x-priorX;
  camera.position.z+=player.pos.z-priorZ;
  updateLibrary(libCam());
  perfAdd('player', pt); pt = perfT();
  campaign.frame(dt);
  updateTownsfolk(dt, camera, player);
  animals?.update(dt,camera);
  followSound(player, acoustics.room);
  perfAdd('npc', pt); pt = perfT();

  const camY = camera.position.y;
  sky.position.copy(camera.position);
  updateWaterlines(camera.position.x, camera.position.z);
  const groundHere = streetHeight(camera.position.x, camera.position.z);
  const camLocal = camY - groundHere;
  const shelter = burialShelter(camera.position.x, camY, camera.position.z);
  const under = Math.max(shelter, THREE.MathUtils.smoothstep(-camLocal, 1.0, 4.0));
  if(frames === 1) shared.uFogBase.value = groundHere - 1;
  shared.uFogBase.value += (groundHere - 1.0 - shared.uFogBase.value) * Math.min(1, dt * 2);
  shared.uUnder.value = under;
  snowfall.visible = under < 0.15 && shared.uLFBox.value.w > 0;
  moon.intensity = look.key * (1 - under);
  hemi.intensity = (envReady ? look.hemi : 1.2) * (1 - under) + 0.015;
  // The sky was captured by day: dusk is about half of it.
  scene.environmentIntensity = look.env * (1 - under) + 0.004;
  moon.position.copy(camera.position).addScaledVector(shared.uMoonDir.value, 120);
  moon.target.position.copy(camera.position);
  moon.position.x = Math.round(moon.position.x); moon.position.z = Math.round(moon.position.z);

  // Pick the nearest lamps on the same side of the ground as the camera.
  const below = camLocal < -2.2 ? 1 : shelter;
  const isUnder = below >= .5;
  const cand: { l: Lamp; d: number; rank: number }[] = [];
  camera.getWorldDirection(tmpDir);
  const handLight = campaign.lamp;
  if (handLight) {
    handLight.intensity = .115;
    cand.push({l:handLight, d:handLight.pos.distanceToSquared(camera.position), rank:0});
  }
  for (const l of lamps) {
    const weight = l.under ? below : 1-below;
    if (weight <= .001) continue;
    const d = l.pos.distanceToSquared(camera.position);
    if (d < 38 * 38) {
      // Give a lamp seen down the nave a chance over one behind the camera.
      const facing = tmp.subVectors(l.pos,camera.position).dot(tmpDir)/Math.sqrt(d+.01);
      const rank = d * (1.34-facing*.84) / (.6+l.intensity);
      cand.push({l,d,rank:rank / weight});
    }
  }
  cand.sort((a, b) => a.rank - b.rank);
  const maxD = 38;
  for (let i = 0; i < NLAMP; i++) {
    const c = cand[i];
    const light = pool[i];
    if (!c) { light.intensity = 0; shared.uLampCol.value[i].set(0, 0, 0); shared.uLampPos.value[i].set(0, -999, 0); continue; }
    const d = Math.sqrt(c.d);
    const fade = THREE.MathUtils.smoothstep(maxD - d, 0, 10);
    const fl = 0.82 + 0.18 * noise1(t + c.l.seed) + 0.06 * Math.sin(t * 31 + c.l.seed);
    const I = c.l.intensity * fl * fade * (c.l.under ? below : 1-below);
    tmp.copy(c.l.pos);
    tmp.x += Math.sin(t * 9 + c.l.seed) * 0.02;
    tmp.y += Math.sin(t * 11 + c.l.seed * 2) * 0.02;
    light.position.copy(tmp);
    light.color.copy(c.l.color).multiply(fireTint);
    light.intensity = I * 27;
    light.distance = 16 * Math.max(0.4, c.l.intensity);
    shared.uLampPos.value[i].copy(tmp);
    shared.uLampCol.value[i].set(c.l.color.r * I, light.color.g * I, light.color.b * I);
  }
  // The player's own lantern swings slightly with movement.
  const lt = lanternOn ? 1 : 0;
  lantern.intensity += (lt * 9 * (0.9 + 0.1 * noise1(t * 1.3)) - lantern.intensity) * Math.min(1, dt * 8);
  tmp.set(0.35, -0.45 + Math.sin(player.stepPhase * 2) * 0.03 * player.bob, -0.4).applyEuler(camera.rotation);
  lantern.position.copy(camera.position).add(tmp);

  const name = regionName(player.pos);
  if (name !== region) {
    region = name;
    regionEl.textContent = name;
    regionEl.classList.add('show');
    regionTimer = 4;
  }
  regionTimer -= dt;
  if (regionTimer < 0) regionEl.classList.remove('show');
  hintEl.classList.toggle('show', isUnder && !lanternOn);

  perfAdd('misc', pt); pt = perfT();
  stream.update(camera.position, camera.getWorldDirection(tmpDir));
  perfAdd('stream', pt); pt = perfT();
  lightField.update(camera.position, stream.stats.ready, dt);
  perfAdd('light', pt); pt = perfT();
  cull(isUnder, camLocal);
  perfAdd('cull', pt); pt = perfT();
  updateSecrets(camera);
  campaign.update(rawDt);
  input.prompts();
  atlas.update(campaign.objective);
  if(audio){
    acoustics.update(player.pos, player.yaw, audio.ctx.currentTime);
    let heat=0;
    for(const {l,d} of cand) if(l.intensity>.46)
      heat=Math.max(heat,(1-THREE.MathUtils.smoothstep(Math.sqrt(d),1.3,8))*Math.min(1,l.intensity*1.55));
    audio.update(dt, under, region, acoustics, heat, voiceBusy() || !!(speechPanel ??= document.getElementById('speech'))?.classList.contains('open'));
  }
  perfAdd('misc', pt); pt = perfT();
  previousCpu = (pt - cpuStart) / 1000;
  if (holesView) holesView.render(); else composer.render(dt);
  gpuEnd();
  perfAdd('render', pt);
  if (captureNext && frames > 12) { captureNext = false; (window as unknown as { __shot: string }).__shot = renderer.domElement.toDataURL('image/png'); }
  const mi = renderer.info;
  if (debugHud) recordBuffers(poolInfo(), clusterStats, canvas.width, canvas.height);
  perfFrame({ calls: mi.render.calls, tris: mi.render.triangles, textures: mi.memory.textures, geometries: mi.memory.geometries, ratio, chunks: stream.stats.ready, extra: debugHud ? `cells ${cullStats.visible}/${cells.length} · occluded ${cullStats.occluded} · mid ${stream.stats.mid} · light ${lightField.tiles.ready ? "tiles " + lightField.tiles.uploads : "live " + lightField.bakes}` : undefined });
  if (params.has('debug')) document.title = `${fps.toFixed(0)} fps · cells ${cullStats.visible}/${cells.length} · occluded ${cullStats.occluded} · ${renderer.info.render.calls} calls · ${(renderer.info.render.triangles / 1000).toFixed(0)}k tris · chunks ${stream.stats.ready}`;
  if (params.has('shot') && !held && frames > 12) { (window as unknown as { __done: boolean }).__done = true; running = false; return; }
  requestAnimationFrame(frame);
}
// Benchmarks: restart the frame loop after a ?shot run has finished.
let running = true, captureNext = false, fixedTime: number | null = null;
Object.assign(window, { __THREE: THREE, __cells: cells, __cullStats: cullStats, __fixTime: (v: number | null) => { fixedTime = v; }, __renderer: renderer, __perf: perfStats, __resume: (n = 12, capture = false) => { captureNext = capture; (window as unknown as { __done: boolean }).__done = false; frames = 12 - n; if (!running) { running = true; requestAnimationFrame(frame); } } });
// ?holes: the render audit's debug view (see holesview.ts and docs/HOLES-AUDIT.md).
const holesView: HolesView | null = params.has('holes')
  ? initHolesView(renderer, scene, camera, () => shared.uFogBase.value, [sky], STAIR_ZONES)
  : null;
Object.assign(window, { __holes: () => { if (!holesView) return null; holesView.render(); return holesView.count(); } });
const debugHud = params.has('debug');
if (debugHud) initHud(renderer, scene);
// ?at=<teleport name>[&yaw=..&pitch=..]: start at a named place (also for screenshots).
if (params.has('at')) {
  const t = startPoint();
  if (t) {
    (window as unknown as { __teleport: (t: Teleport) => void }).__teleport({ ...t, yaw: params.has('yaw') ? Number(params.get('yaw')) : t.yaw });
    if (params.has('pitch')) player.pitch = Number(params.get('pitch'));
  }
  if (params.has('shot')) overlay.classList.add('hidden');
}
frame();
start.disabled = false;
front();
if (chapter && !params.has('shot')) {
  input.enter();
  campaign.begin(chapter);
}
(window as unknown as { __ready: boolean }).__ready = true;
// Screenshot tools: tweak the look and draw single frames after a shot has settled.
Object.assign(window, {
  __look: { look, shafts, moon, scene, renderer, ao, bloom, grade, shared, lightField, composer },
  __step: () => { frames = 1000; held = false; frame(); },
});
(window as unknown as { __stats: () => string }).__stats = () => `build ${buildMs.toFixed(0)}ms, ${renderer.info.render.triangles} tris drawn, ${renderer.info.render.calls} calls, cells ${cullStats.visible}/${cells.length} visible, ${cullStats.occluded} occluded, chunks ready ${stream.stats.ready} (built ${stream.stats.built}, avg ${(stream.stats.ms / Math.max(1, stream.stats.built)).toFixed(0)} ms), geo ${renderer.info.memory.geometries}, tex ${renderer.info.memory.textures}`;
