import * as T from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { withAtmos } from '../npc/rig';
import type { Rig, Movement } from '../people/rig';

const men = ['lupo', 'orsa', 'leone', 'pietro'],
  women = ['alba', 'livia'];
export const facesFor = (sex: string) => (sex === 'woman' ? women : men);
type Figure = { near: T.BufferGeometry; far: T.BufferGeometry };
const casts = new Map<string, Figure>();
export async function loadCast(get: (url: string) => Promise<GLTF>, shared: Set<T.BufferGeometry>) {
  await Promise.all(
    [...men, ...women].map(async (name) => {
      const { scene } = await get('./models/atelier/' + name + '.json');
      function part(id: string) {
        const m = scene.getObjectByName(id) as T.Mesh;
        const g = m.geometry;
        g.setAttribute('brush', g.getAttribute('_brush'));
        // Preserve glTF target names when constructing a fresh SkinnedMesh.
        for (const [key, index] of Object.entries(m.morphTargetDictionary ?? {})) {
          const target = g.morphAttributes.position?.[index];
          if (!target) throw Error(`Missing expression ${key} on ${name}`);
          target.name = key;
        }
        shared.add(g);
        return g;
      }
      casts.set(name, { near: part('Figure'), far: part('Far') });
    }),
  );
}

function bind(g: T.BufferGeometry, rig: Rig) {
  if (g.hasAttribute('skinWeight')) return;
  const brush = g.getAttribute('brush'),
    n = brush.count;
  const weights = new Float32Array(n * 4),
    indices = new Uint16Array(n * 4);
  const joints = ['Head', 'Neck', 'Spine2'].map((k) => rig.joints.indexOf(rig.bones[k]));
  for (let i = 0; i < n; i++) {
    const f = brush.getY(i);
    const head = 1 - T.MathUtils.smoothstep(f, 0, 0.68),
      chest = T.MathUtils.smoothstep(f, 0.28, 0.98);
    indices.set(joints, 4 * i);
    weights.set([head, 1 - head - chest, chest, 0], 4 * i);
  }
  g.setAttribute('skinWeight', new T.BufferAttribute(weights, 4));
  g.setAttribute('skinIndex', new T.BufferAttribute(indices, 4));
}

// Pigment stays in bind space. The same light groups and edge treatment
// are used for cloth, hands and faces, including the live lantern light.
export function tempera(
  material: T.MeshStandardMaterial,
  surface: 'cloth' | 'figure' | 'hand',
  inks?: Record<string, T.IUniform>,
) {
  const figure = surface === 'figure',
    cloth = surface === 'cloth';
  const previous = material.onBeforeCompile,
    key = material.customProgramCacheKey();
  material.onBeforeCompile = (s, r) => {
    previous.call(material, s, r);
    Object.assign(s.uniforms, inks);
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
    varying vec3 vDrawing;
    ${figure ? 'attribute vec3 brush; varying vec3 vBrush; varying vec2 vIris; uniform float hat;' : ''}`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
   vDrawing=position;
   ${
     figure
       ? `vBrush=brush; vIris=uv;
   if(brush.z>1.5){
     float tuck=smoothstep(1.627,1.692,position.y)*hat;
     transformed.xz*=1.-.21*tuck;
     transformed.y-=.022*tuck;
   }`
       : ''
   }`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
   varying vec3 vDrawing;
   ${figure ? 'varying vec3 vBrush; varying vec2 vIris; uniform vec3 hairInk, irisInk; uniform vec2 glance;uniform float hat;' : ''}`,
      )
      .replace(
        '#include <opaque_fragment>',
        `
   {
    vec3 surfaceInk=diffuseColor.rgb;
    vec3 n=normalize(mix(nonPerturbedNormal,normal,${cloth ? '.23' : '.65'}));
    vec3 nw=inverseTransformDirection(n,viewMatrix);
    float facing=clamp(dot(n,normalize(vViewPosition)),0.,1.);
    vec2 sheet=vec2(vDrawing.x+.73*vDrawing.z,vDrawing.y-.29*vDrawing.x);
    vec3 marks=texture2D(uNoise,sheet*vec2(1.5,3.9)).rgb;
    float grain=(marks.x-.5)*.75+(marks.y-.5)*.46;
    float tooth=texture2D(uNoise,sheet*vec2(5.,17.)+marks.rg*.09).r-.5;
    float iris=0.;float glint=0.;
    ${
      figure
        ? `
    float groom=step(1.5,vBrush.z);
    float dye=mix(clamp(vBrush.x,0.,1.),1.,groom);
    surfaceInk=mix(surfaceInk,hairInk*mix(.75,vBrush.x,groom),dye);
    if(vBrush.z>.5&&vBrush.z<1.5){
      vec2 d=vIris-glance;
      float radius=length(d);
      float aa=clamp(fwidth(radius),.38,1.55);
      iris=1.-smoothstep(6.6-aa,6.6+aa,radius);
      vec3 colour=mix(irisInk*1.58,vec3(.016,.007,.011),smoothstep(4.,5.9,radius));
      colour*=1.1-.13*d.y;
      colour=mix(vec3(.008,.004,.012),colour,smoothstep(3.05-aa,3.15+aa,radius));
      surfaceInk=mix(vec3(.71,.53,.37)*(.85-.036*d.y),colour,iris);
      glint=1.-smoothstep(.35,1.32,length(d-vec2(-1.9,1.34)));
    }
    surfaceInk*=1.-.38*hat*smoothstep(1.609,1.682,vDrawing.y);
    `
        : ''
    }
    ${
      cloth
        ? `// Paint the long planes of the wool, then pick out ridges in the bake.
    float value=dot(surfaceInk,vec3(.25,.64,.11));
    surfaceInk=mix(vec3(value),surfaceInk,1.16)*1.17;
    float crest=smoothstep(.04,.24,slope.x+.6*slope.y+grain*.16);
    surfaceInk*=.80+.28*crest+.19*cavity;
    surfaceInk=max(surfaceInk,vec3(.003));`
        : ''
    }
    // Broad opaque planes with warm reflected colour along shadow edges.
    float tilt=dot(nw,normalize(vec3(-.53,.67,.49)))+.25*grain+.08*tooth;
    float wash=smoothstep(-.24,.04,tilt);
    float lit=smoothstep(.34,.54,tilt);
    float gold=smoothstep(.76,.86,tilt);
    vec3 tone=mix(vec3(.41,.29,.46),vec3(.92,.75,.75),wash);
    tone=mix(tone,vec3(1.15,1.04,.95),lit);
    tone+=vec3(.16,.17,.13)*gold;
    vec3 bounced=reflectedLight.indirectDiffuse/max(vec3(.015),diffuseColor.rgb);
    vec3 localLight=reflectedLight.directDiffuse/max(vec3(.015),diffuseColor.rgb);
    float light=dot(localLight,vec3(.37,.5,.13));
    float cut=smoothstep(.11,.30,light+grain*.13);
    vec3 lightInk=tone*(.44+.77*bounced)+localLight*(.54+.34*cut);
    vec3 result=surfaceInk*lightInk*(1.+grain*.16+tooth*.11);
    ${
      figure
        ? `if(vBrush.z>1.5){
      float fleck=smoothstep(1.18,1.57,vBrush.x+.43*grain+.23*tooth);
      result+=vec3(.061,.033,.009)*fleck*(.35+lit+gold);
    }`
        : ''
    }
    float rim=1.-smoothstep(.03,.31,facing);
    float edge=smoothstep(.13,.6,tilt+grain*.29);
    result*=1.-(.72-.53*edge)*rim;
    result+=rim*edge*(surfaceInk*.27+vec3(.061,.041,.018));
    result+=glint*vec3(1.,.85,.61);
    outgoingLight=result;
   }
   #include <opaque_fragment>`,
      );
  };
  material.customProgramCacheKey = () => key + '-tempera-' + surface;
}

export class Actor {
  readonly mesh: T.SkinnedMesh<T.BufferGeometry, T.MeshStandardMaterial>;
  private readonly shapes: Figure;
  private glance = new T.Vector2();
  private time = 0;
  private blinkAt: number;
  private lead: number;
  constructor(rig: Rig, id: string, seed: number, grey: number, covered: boolean, young: boolean, tone: T.Color) {
    const cast = (this.shapes = casts.get(id)!);
    bind(cast.near, rig);
    bind(cast.far, rig);
    const material = withAtmos(new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: T.DoubleSide }));
    material.color.copy(tone);
    const hair = new T.Color(
      (
        {
          alba: 0x76391e,
          livia: 0x452428,
          pietro: 0x67554b,
          leone: 0x613924,
          orsa: 0x402124,
          lupo: 0x58281a,
        } as Record<string, number>
      )[id],
    )
      .multiplyScalar(0.68 + seed * 0.74)
      .lerp(new T.Color(0xc8ad87), Math.min(1, grey * grey));
    tempera(material, 'figure', {
      hairInk: { value: hair },
      irisInk: { value: new T.Color(seed < 0.3 ? 0x496056 : 0x773b1c) },
      glance: { value: this.glance },
      hat: { value: covered ? 1 : 0 },
    });
    this.mesh = new T.SkinnedMesh(cast.near, material);
    this.mesh.frustumCulled = false;
    this.mesh.scale.x = (young ? 1.09 : 0.97) + 0.065 * seed;
    if (young) {
      this.mesh.scale.y = 0.955;
      this.mesh.position.y = 0.072;
    }
    rig.root.add(this.mesh);
    this.mesh.updateMatrix();
    this.mesh.bind(rig.skeleton, this.mesh.matrix);
    this.blinkAt = 1.35 + seed * 3;
    this.lead = seed > 0.5 ? 1 : -1;
  }
  tick(dt: number, distance: number, m: Movement) {
    this.time += dt;
    const mesh = this.mesh;
    const coarse = distance > (mesh.geometry === this.shapes.far ? 5.3 : 6);
    mesh.geometry = coarse ? this.shapes.far : this.shapes.near;
    if (coarse) return;
    const w = mesh.morphTargetInfluences!;
    if (this.time > this.blinkAt + 0.28) this.blinkAt = this.time + 2.9 + 1.1 * Math.sin(m.time * 4.3);
    const t = this.time - this.blinkAt;
    const blink = (s: number) => T.MathUtils.smoothstep(s, 0, 0.086) * (1 - T.MathUtils.smoothstep(s, 0.105, 0.26));
    this.glance.set(m.gazeX * 0.57, m.gazeY * 0.52 + 0.35);
    w[0] = 0.227 * m.mouth;
    const lid = 0.096 - 0.042 * m.brow + 0.029 * Math.sin(m.time * 0.92);
    w[1] = lid + (1 - lid) * blink(t);
    w[2] = lid + (1 - lid) * blink(t + 0.011 * this.lead);
    const rise = 0.15 * Math.sin(m.time * 1.72) + m.brow * 0.63;
    w[3] = rise + 0.11 * this.lead;
    w[4] = rise - 0.11 * this.lead;
    w[5] = 0.26 + 0.19 * Math.sin(0.94 * m.time) + 0.24 * m.mouth;
  }
}
