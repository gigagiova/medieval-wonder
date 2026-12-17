import { contactTag } from './masonry-contact';
import { SUN } from './light-grid';
import { oratoryPaint } from './benevento/oratory-paint';
import { synagoguePaint } from './benevento/synagogue-paint';
import { votumPaint } from './benevento/votum-paint';
import { obeliskSigns } from './benevento/iseum-signs';
import { stock, paperGLSL } from './people/paper';
import { FOG } from './fogcull';
import { eveningSky, distantSky } from './atmosphere';
import * as THREE from 'three';
import { NLAMP, noiseGLSL, atmosGLSL, surfaceGLSL } from './shaders';
import { fillTexture } from './ktx2';
import { bankGLSL, riverUniforms, basinUniforms } from './waterline';

// ---------------------------------------------------------------- textures
// Baked basoli and CC0 PBR scans from Poly Haven (see public/textures/CREDITS.md
// and tools/fetch-textures.ts). Each set: _a albedo (sRGB), _n normal
// (OpenGL), _m packed (R ao, G roughness, B height). Loading starts at import.

const loader = new THREE.TextureLoader();
const pending: Promise<unknown>[] = [];
const inBrowser = typeof document !== 'undefined';
function load(path: string, srgb: boolean): THREE.Texture {
  if (!inBrowser) return new THREE.Texture(); // Node tooling (tsx) builds the world without images
  let done: () => void = () => {};
  pending.push(new Promise<void>((res) => { done = res; }));
  // A missing texture must not hold up the world: resolve on error too.
  // World sets come as KTX2 (GPU-compressed) with the WebP as fallback; see ktx2.ts.
  let t: THREE.Texture;
  if (path.endsWith('.webp')) {
    t = new THREE.Texture();
    fillTexture(t, path.slice(0, -5), srgb).then(done, (e) => { console.warn('texture failed', path, e); done(); });
  } else t = loader.load(path, () => done(), undefined, () => { console.warn('texture failed', path); done(); });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 4;
  return t;
}
export interface TexSet { a: THREE.Texture; n: THREE.Texture; m: THREE.Texture }
const sets = new Map<string, TexSet>();
/** A texture set by slot name ('cobble', 'rubble', 'bark', ...). */
export function textureSet(slot: string): TexSet {
  let s = sets.get(slot);
  if (!s) {
    s = { a: load(`textures/${slot}_a.webp`, true), n: load(`textures/${slot}_n.webp`, false), m: load(`textures/${slot}_m.webp`, false) };
    sets.set(slot, s);
  }
  return s;
}
const grass = load('textures/sward_a.webp', true);
// Linear slope, pigment and cavity data, in the baker's +Z row order.
const earth = load('textures/worn-earth.png', false);
earth.flipY = false;
earth.anisotropy = 2;
const lateres = load('textures/lateres.png', false);
const tufelli = load('textures/tufelli.png', false);
const culm = load('textures/culm.jpg',true);
const culmNormal = load('textures/culm-n.jpg',false);
const socle = load('textures/socle.png', false);
const noiseTex = load('textures/noise.png', false);
noiseTex.anisotropy = 1;

export const shared = {
  uContactTags: { value: false },
  uTime: { value: 0 },
  uLampPos: { value: Array.from({ length: NLAMP }, () => new THREE.Vector3(0, -999, 0)) },
  uLampCol: { value: Array.from({ length: NLAMP }, () => new THREE.Vector3()) },
  uFogCol: { value: new THREE.Color(0.028, 0.059, 0.105) },
  uUnder: { value: 0 },
  // The key light: the bright part of the overcast in the west, low (~19°).
  uMoonDir: { value: new THREE.Vector3(...SUN).normalize() },
  uTown: { value: null as THREE.Texture | null },
  uTownBox: { value: new THREE.Vector4(-100, -100, 1 / 200, 1 / 200) },
  uTownH: { value: new THREE.Vector2(-1.5, 2.5) },
  uFogBase: { value: 0 },
  uNoise: { value: noiseTex as THREE.Texture },
  // Light field (see lightfield.ts): baked sun shadow height + mean town heights.
  uLF: { value: new THREE.DataTexture(new Uint8Array(4), 1, 1) as THREE.Texture },
  uLFOffset: { value: new THREE.Vector2() },
  uLFBox: { value: new THREE.Vector4(0, 0, 1, 0) },
  uFogK: { value: new THREE.Vector4(FOG.haze, FOG.dens, FOG.b, FOG.sky) },
};


export const MAT = {
  stone: 0, ground: 1, plaster: 2, wood: 3, roof: 4, rock: 5, bone: 6,
  iron: 7, window: 8, bigstone: 9, slab: 10, cloth: 11,
  brick: 12, rubble: 13, marble: 14, ember: 15, horn: 16, clay: 17, bronze: 18,
  block: 19,
  /** The small untextured materials of a cell in one draw: the material per vertex (attribute matId, see SMALL). */
  misc: 20,
  /** Fine-grained carved marble for the Arch of Trajan's architectural order. */
  carvedMarble: 21,
  /** Image-textured charcoal bed for brazier fuel. */
  charcoal: 22,
  /** Untextured foliage: winter greens in the beds, tussocks of grass, the last leaves on the vines (a noise between dark green and dry brown). */
  leaf: 23,
  /** Weathered stalks, bindings and split timber ends. */
  straw: 24, gilt: 25,
  soil: 26, heart: 27, beet: 28, leek: 29, granite: 30, pool: 31, reticulate: 32, curtain: 33,
  /** Single, worked limestone pieces. No mortar joints in the surface scan. */
  limestone: 34, votive: 35,
  thatch: 36, linen: 37, madder: 38, packedEarth: 39, synagoguePaint: 40, firedBlock: 41, joinery: 42, beddedBasalt: 43, oratoryPaint: 44,
  /** Small reliefs have no pavement contacts between their raised strokes. */
  reliefMarble: 45,
  weatheredBrick: 46,
} as const;
const masonry=new Set<number>([MAT.granite,MAT.carvedMarble,MAT.reticulate,MAT.curtain,MAT.rubble,MAT.brick,MAT.marble,MAT.limestone,
  MAT.stone,MAT.block,MAT.bigstone,MAT.plaster,MAT.firedBlock,MAT.weatheredBrick]);
export type MatName = keyof typeof MAT;
// Only keep a second vertex stream when the town mesh has authored UVs.
export const townUV = (m: MatName) => m === 'thatch' || m === 'synagoguePaint' || m === 'oratoryPaint' || m === 'joinery' || m === 'beddedBasalt';
/** Materials merged into 'misc' in town chunks and landmark cells (their shading needs no textures). */
export const SMALL: Partial<Record<MatName, true>> = { bone: true, iron: true, window: true, cloth: true, linen: true, madder: true, ember: true, horn: true, clay: true, bronze: true, leaf: true, straw: true, gilt:true, heart:true, beet:true, leek:true };

/**
 * Per material: which texture set, metres per repeat, and gains. ALB scales
 * the scanned albedo to sit right under the overcast dusk light; TINT pulls a
 * scan towards the local stone (e.g. the quarry scan towards yellow tuff).
 */
interface MatCfg { set: string; tile: number; alb?: number; rough?: number; nrm?: number; moss?: number; tint?: [number, number, number] }
const CFG: Partial<Record<number, MatCfg>> = {
  0: { set: 'ashlar', tile: 2.0, alb: 0.9, moss: 0.7 },
  1: { set: 'cobble', tile: 3.15 },
  2: { set: 'plaster', tile: 2.3, alb: 0.8, moss: 0.4 },
  3: { set: 'wood', tile: 2.0, alb: 0.9, moss: 0.3 },
  42: { set: 'wood', tile: 2 },
  4: { set: 'coppi', tile: 1.5, alb: 0.9, moss: 0.0 },
  5: { set: 'tuff', tile: 1.8, alb: 0.95, moss: 0.0, tint: [1.06, 1.0, 0.86] },
  9: { set: 'bigstone', tile: 3.0, alb: 0.85, moss: 0.8 },
  10: { set: 'basoli', tile: 2.88, alb: .72, nrm: 1.85, moss: 0.12 },
  33: { set: 'rubble', tile: 2.48, alb: .96, moss: .52 },
  13: { set: 'rubble', tile: 2.7, alb: 1.0, moss: 0.6 },
  // Pale kiln faces with remnants of lime. Use the same joint-free scan as firedBlock.
  46: { set: 'block', tile: .55, alb: 1.35, nrm: .94, moss: 0, tint: [1.50, .83, .52] },
  41: { set: 'block', tile: .76, alb: .93, nrm: .67, moss: 0, tint: [1.36, .38, .21] },
  40: { set: 'plaster', tile: 1.33, nrm: .49, rough: 1.15, moss: 0 },
  35: { set: 'plaster', tile: 1.85, nrm: .65, rough: 1.14, moss: .04 },
  34: { set: 'marble', tile: 1.34, alb: .87, nrm: .91, moss: .38, rough: 1.14 },
  14: { set: 'marble', tile: 1.8, alb: 0.75, moss: 0.5 },
  // One dressed stone: quoins, voussoirs, sills. Greyed towards local limestone.
  19: { set: 'block', tile: 1.4, alb: 0.95, moss: 0.5, tint: [0.98, 0.98, 1.04] },
  // Reuses the resident marble textures; no additional texture allocation.
  21: { set: 'marble', tile: 0.65, alb: 1.0, nrm: 0.30, moss: 0.12 },
  30: { set: 'marble', tile: .38, alb: .92, nrm: .29, moss: .12 },
  // Reuse the earth maps without the street and water layers.
  39: { set: 'mud', tile: 2.2 },
  26: { set: 'mud', tile: 1.13, alb: .84, nrm: .87, moss: 0 },
  22: { set: 'charcoal', tile: 0.70, alb: 0.4, rough: 1.0, nrm: 0, moss: 0 },
};
const f = (x: number) => x.toFixed(4);

/** Every texture any surface material needs, loaded. Await before entering the world. */
export const texturesReady: Promise<void> = (() => {
  for (const c of Object.values(CFG)) textureSet(c!.set);
  textureSet('basoli'); textureSet('mud');
  return Promise.all(pending).then(() => undefined);
})();

export function makeSurfaceMaterial(id: number): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
  const surface = id === MAT.reliefMarble ? MAT.carvedMarble : id === MAT.beddedBasalt ? MAT.slab : id === MAT.oratoryPaint ? MAT.synagoguePaint : id;
  const contact = masonry.has(id) || surface === MAT.slab || surface === MAT.ground || surface === MAT.packedEarth || surface === MAT.soil;
  const cfg = CFG[surface];
  const defines: Record<string, string | number> = { MAT: surface };
  if (id === MAT.beddedBasalt) defines.BEDDED_BASALT = 1;
  const uniforms: Record<string, { value: unknown }> = {};
  if (masonry.has(surface)) defines.CONTACT_MASONRY = 1;
  if (id === MAT.brick || id === MAT.reticulate || id === MAT.curtain)
    uniforms.uLateres = {value: lateres};
  if (id === MAT.reticulate) uniforms.uTufelli = {value: tufelli};
  if (id === MAT.thatch) Object.assign(uniforms,{uCulm:{value:culm},uCulmNormal:{value:culmNormal}});
  if (id === MAT.curtain) uniforms.uSocle = {value: socle};
  if (cfg) {
    const t = textureSet(cfg.set);
    Object.assign(defines, { TILE: f(cfg.tile), ALB_K: f(cfg.alb ?? 0.75), ROUGH_K: f(cfg.rough ?? 1), NRM_K: f(cfg.nrm ?? 1.5), MOSS: f(cfg.moss ?? 0.5) });
    if (cfg.tint) defines.TINT = `vec3(${cfg.tint.map(f).join(',')})`;
    Object.assign(uniforms, { tA: { value: t.a }, tN: { value: t.n }, tM: { value: t.m } });
    if (id === MAT.oratoryPaint) uniforms.uPaint = { value: oratoryPaint() };
    if (id === MAT.synagoguePaint) uniforms.uPaint = { value: synagoguePaint() };
    if (id === MAT.votive) uniforms.uPaint = { value: votumPaint() };
    if (id === MAT.granite) {
      uniforms.uSigns = { value: obeliskSigns() };
    }
    if (id === MAT.plaster) {
      // Lime render that has fallen away in patches shows the rubble beneath.
      const u = textureSet('rubble');
      Object.assign(uniforms, { tA2: { value: u.a }, tN2: { value: u.n }, tM2: { value: u.m } });
    }
    if (id === MAT.ground) {
      defines.BASOLI_TILE = f(CFG[MAT.slab]!.tile);
      defines.BASOLI_ALB = f(CFG[MAT.slab]!.alb!);
      const b2 = textureSet('basoli'), b3 = textureSet('mud');
      Object.assign(uniforms, { tA2: { value: b2.a }, tN2: { value: b2.n }, tM2: { value: b2.m }, tGrass: { value: grass }, tEarth: { value: earth }, tA3: { value: b3.a }, tN3: { value: b3.n }, tM3: { value: b3.m } });
    }
  }
  (m as unknown as { defines: Record<string, string | number> }).defines = defines;
  m.customProgramCacheKey = () => 'surf4-' + id;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, shared, uniforms, basinUniforms, {uPaper:{value:stock}});
    // Read depth at ground vertices. The terrain fragment shader already
    // uses the WebGL2 minimum of 16 samplers on some devices.
    if (id === MAT.ground) {
      Object.assign(sh.uniforms,riverUniforms);
      sh.vertexShader = bankGLSL + '\nvarying vec2 vBank;\n' + sh.vertexShader
        .replace('#include <fog_vertex>', '#include <fog_vertex>\nvBank = bankDepth(vWPos.xz);');
    }
    const misc = id === MAT.misc;
    const mapped = id === MAT.granite || id === MAT.votive || surface === MAT.synagoguePaint || id === MAT.thatch || id === MAT.packedEarth || id === MAT.joinery || id === MAT.beddedBasalt;
    const courses = id === MAT.reticulate;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;\nvarying vec3 vWNrm;' + (courses ? '\nvarying vec2 vCourse;' : '') + (mapped ? '\nvarying vec2 vSignsUv;' : '') + (misc ? '\nattribute float matId;\nvarying float vMat;' : ''))
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>${courses ? '\nvCourse = uv;' : ''}${mapped ? '\nvSignsUv = uv;' : ''}${misc ? '\nvMat = matId;' : ''}
        #ifdef USE_INSTANCING
          vWPos = (modelMatrix * instanceMatrix * vec4(transformed,1.0)).xyz;
          vWNrm = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal);
        #else
          vWPos = (modelMatrix * vec4(transformed,1.0)).xyz;
          vWNrm = normalize(mat3(modelMatrix) * objectNormal);
        #endif`,
      );
    // Expand the current chunk locally so the shared heightfield lighting patch
    // is preserved, while cavity micro-shadowing affects only our western key.
    // Applying this after accumulation also darkened unrelated torch/point lights.
    const lightsBegin = THREE.ShaderChunk.lights_fragment_begin.replace(
      'getDirectionalLightInfo( directionalLight, directLight );',
      `getDirectionalLightInfo( directionalLight, directLight );
       #if UNROLLED_LOOP_INDEX == 0
       directLight.color *= clamp(abs(dot(normal, directLight.direction)) + 2.0 * sAO * sAO - 1.0, 0.0, 1.0);
       #endif`,
    );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vWPos;\nvarying vec3 vWNrm;${misc ? '\nvarying float vMat;' : ''}\n${noiseGLSL}\n${atmosGLSL}\n${surfaceGLSL}\n${contact ? 'uniform bool uContactTags;' : ''}\n${paperGLSL}`,
      )
      .replace(
        '#include <map_fragment>',
        `vec3 nW = normalize(vWNrm);
         Surf S = surface(vWPos, nW);
         diffuseColor.rgb *= S.alb;
         // Occlusion from the scan's AO, deepened in the joints by its height.
         float sAO = clamp(S.ao * mix(0.5, 1.0, smoothstep(0.05, 0.5, S.h)), 0.0, 1.0);
         totalEmissiveRadiance += S.emi;`,
      )
      .replace('#include <metalnessmap_fragment>',misc
        ? 'float metalnessFactor = abs(vMat-25.) < .5 ? .78 : 0.;'
        : '#include <metalnessmap_fragment>')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = S.rough;')
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>\n normal = normalize(mat3(viewMatrix) * mix(nW, S.nrm, .72+.22*S.wet)) * faceDirection;`,
      )
      .replace('#include <lights_fragment_begin>', lightsBegin)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        {
          // Occlusion done the way engines do it (see docs/REALISM.md):
          // Key-only micro-shadowing is applied before direct-light accumulation.
          // Multi-bounce AO on indirect diffuse (Jimenez et al., GTAO), and
          // specular occlusion (Lagarde, Frostbite) on reflections follow here.
          // Wet stone and puddles keep their gloss; dry porous stone does not.
          float specK = mix(SPEC_K, .38, S.wet);
          reflectedLight.directSpecular *= specK;
          #if MAT == 39
            // Light reaching the floor beneath the fixed fittings. The
            // indirect term uses the same visibility in the AO pass below.
            reflectedLight.directDiffuse *= vSignsUv.x;
          #endif
          vec3 alb = diffuseColor.rgb;
          vec3 ga = 2.0404 * alb - 0.3324, gb = -4.7951 * alb + 0.6417, gc = 2.7552 * alb + 0.6903;
          reflectedLight.indirectDiffuse *= max(vec3(sAO), ((sAO * ga + gb) * sAO + gc) * sAO);
          float nv = clamp(dot(normal, geometryViewDir), 0.0, 1.0);
          float so = clamp(pow(nv + sAO, exp2(-16.0 * roughnessFactor - 1.0)) - 1.0 + sAO, 0.0, 1.0);
          reflectedLight.indirectSpecular *= specK * so;
        }`)
      .replace('#include <opaque_fragment>', `
        // Broad colour planes with a cool turning edge. Retain local
        // fire, window emission and the clear glints of the wet stones.
        vec3 shape = normalize(mix(nW,S.nrm,.32));
        float lightSide = dot(shape,uMoonDir)*.72+shape.y*.49;
        float plane = smoothstep(-.12,.26,lightSide);
        vec3 hue = mix(vec3(.62,.84,1.22),vec3(1.24,1.11,.95),plane);
        float warm = smoothstep(.018,.19,outgoingLight.r-outgoingLight.b);
        float facing = abs(dot(normal,normalize(vViewPosition)));
        float edge = pow(max(0.,1.-abs(dot(nW,normalize(cameraPosition-vWPos)))),3.) * smoothstep(-.05,.77,lightSide);
        vec3 body = outgoingLight * mix(hue,vec3(1.08,1.,.87),warm);
        #if MAT == 4
          body *= vec3(1.4,.89,.77);
        #elif MAT == 3
          body *= vec3(1.25,1.025,.88);
        #endif
        // Keep the edge colour in proportion to diffuse irradiance.
        // A long plane viewed at grazing incidence used to turn solid blue.
        float incident = clamp(dot(body, vec3(.8,1.55,.65)),0.,.38);
        vec3 glint = vec3(.045,.098,.12)*edge*sAO*incident*(1.-uUnder);
        #if MAT == 20
          if(abs(vMat-23.)<.5 || (vMat>26.5 && vMat<29.5)){
            // Broad fill on the underside of cupped leaves.
            body+=S.alb*vec3(.024,.041,.053)*sAO*(1.-uUnder);
            glint*=.18;
          }
        #endif
        #if MAT == 0 || MAT == 2 || MAT == 3 || MAT == 9 || MAT == 12 || MAT == 13 || MAT == 14 || MAT == 19 || MAT == 20 || MAT == 21 || MAT == 30 || MAT == 32 || MAT == 33 || MAT == 34 || MAT == 42
          // Signed normal change per metre, before the fine material normal.
          // Rubbed ridges catch local amber light. Concavities hold the wash.
          vec3 dx=dFdx(vWPos),dy=dFdy(vWPos);
          float area=dot(dx,dx)+dot(dy,dy);
          float bend=(dot(dx,dFdx(nW))+dot(dy,dFdy(nW)))/max(.000001,area);
          float roll=bend/(3.5+abs(bend))*(1.-smoothstep(.004,.026,area));
          body *= 1.+.36*min(roll,0.)+.15*max(roll,0.);
          glint += mix(vec3(.029,.055,.087),vec3(.173,.093,.032),warm)
                  *max(0.,roll)*(.24+.76*plane)*sAO*(1.-uUnder)*(.11+incident);
        #endif
        outgoingLight = mix(body+glint,outgoingLight,S.wet*.85);
        outgoingLight = onPaper(outgoingLight,vWPos*.117,facing,.15*(1.-S.wet));
        #include <opaque_fragment>
        ${contact ? contactTag : ''}`)
      .replace('#include <fog_fragment>', 'gl_FragColor.rgb = applyAtmos(gl_FragColor.rgb, vWPos);');
  };
  return m;
}

const cache = new Map<MatName, THREE.MeshStandardMaterial>();
export function mat(name: MatName): THREE.MeshStandardMaterial {
  let m = cache.get(name);
  if (!m) {
    m = makeSurfaceMaterial(MAT[name]);
    cache.set(name, m);
  }
  return m;
}

export function makeSky(): THREE.Mesh {
  const m = new THREE.ShaderMaterial({
    uniforms: { ...shared },
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vWPos;
      void main(){ vec4 w = modelMatrix*vec4(position,1.); vWPos = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */ `
      varying vec3 vWPos;
      #define SKY_DOME
      ${noiseGLSL}
      ${atmosGLSL}
      ${eveningSky}
      ${distantSky}
      void main(){
        vec3 rd=normalize(vWPos-cameraPosition);
        gl_FragColor = vec4(skyRadiance(rd, cameraPosition), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), m);
  sky.frustumCulled = false;
  sky.renderOrder = -1;
  return sky;
}

// One world-space point cloud. Wrap each trajectory past the far fade,
// so changing direction never drags the flakes along with the camera.
export function makeSnow(count = 1320) {
  const g = new THREE.BufferGeometry();
  const seeds = new Float32Array(count * 3);
  let seed = 705;
  for (let i = 0; i < seeds.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    seeds[i] = seed / 4294967296;
  }
  g.setAttribute('position', new THREE.BufferAttribute(seeds, 3));
  const m = new THREE.ShaderMaterial({
    uniforms: { ...shared },
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      uniform float uTime, uUnder;
      uniform sampler2D uLF;
      uniform vec4 uLFBox; uniform vec2 uLFOffset;
      varying vec3 vW;
      varying float vLight, vAngle;
      void main(){
        vec3 box = vec3(22.,12.,22.);
        float mass = fract(position.y * 37.61);
        float phase = position.z * 37.;
        float t = uTime;
        float sway = t * (1.25 - mass*.44) + phase;
        // A common breeze carries the whole flurry, with a little flutter
        // around each flake's own terminal velocity.
        vec3 p = position * box;
        p.y += .022*sin(sway*1.6) - t*(.44 + mass*.54);
        p.x += .29*t + .56*sin(.26*t) + .18*sin(sway);
        p.z += .13*t + .36*sin(.34*t) + .11*cos(sway*1.27);
        vec3 corner = cameraPosition - .5*box;
        p = corner + mod(p-corner,box);
        vec3 delta = p-cameraPosition;
        float range = length(delta);
        float fade = smoothstep(.65,1.9,range)*(1.-smoothstep(6.,10.9,range));
        fade *= 1.-smoothstep(4.4,5.99,abs(delta.y));

        // Reuse the same top-down half-metre roof heights as the sun
        // shadows. Fade at the paving, lintels, awnings and eaves.
        vec2 uv = (p.xz - uLFBox.xy)*uLFBox.z;
        float roof = texture2D(uLF,vec2(uv.x,1.-uv.y)+uLFOffset).g;
        fade *= smoothstep(.08,.47,p.y-roof);
        fade *= uLFBox.w * (1.-step(.46,max(abs(uv.x-.5),abs(uv.y-.5))));
        fade *= 1.-smoothstep(.0,.15,uUnder);
        float gust = .54 + .23*sin(.15*t) + .16*cos(.31*t);
        fade *= smoothstep(-.18,.12,gust-fract(position.x*31.7));
        vAngle = .27*sin(sway*1.4) + .28;
        vW = p;
        vLight = fade*(.33+.38*mass)*(.85+.15*cos(2.*sway));
        vec4 mv = viewMatrix*vec4(p,1.);
        gl_Position = projectionMatrix*mv;
        gl_PointSize = clamp((8.+9.*mass)/max(.5,-mv.z),1.55,7.);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uLampPos[${NLAMP}],uLampCol[${NLAMP}];
      varying vec3 vW;
      varying float vLight, vAngle;
      void main(){
        vec2 q = gl_PointCoord-.5;
        q.x = (q.x + q.y*vAngle)*1.25;
        float alpha = vLight*(1.-smoothstep(.01,.245,dot(q,q)));
        vec3 ice = vec3(.28,.37,.46);
        for(int i=0;i<${NLAMP};i++){
          vec3 d = uLampPos[i]-vW;
          ice += uLampCol[i]*1.9/(.9+dot(d,d));
        }
        gl_FragColor = vec4(ice,alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const flakes = new THREE.Points(g, m);
  flakes.frustumCulled = false;
  flakes.name = 'Flurries';
  return flakes;
}
