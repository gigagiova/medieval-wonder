import { eveningSky } from '../atmosphere';
import * as THREE from 'three';
import { bankGLSL, riverUniforms } from '../waterline';
import { shared } from '../materials';
import { noiseGLSL, atmosGLSL } from '../shaders';
import { RIVERS } from './geo';
import { ACROSS, riverRibbon } from './river-footprint';
import type { Builder } from '../builder';

// The Calore and the Sabato: ribbons of water following the surveyed courses
// at their own falling level, slow, brown-grey, with a skin of drifting
// ripples and a pale Fresnel sheen from the overcast sky. Mist lies on them
// (the fog is denser low down, so the valleys fill with it).

function riverMaterial() {
  // Lit like any surface (the light field shades it under bridges and banks),
  // but its sheen is our own sky, not the image-based light (a sunny road).
  // Draw immediately after opaque land, before particles. Normal alpha
  // factors with explicit blending keep the river in the height-field bake
  // (which excludes transparent objects) and preserve its surface depth.
  const m = new THREE.MeshStandardMaterial({
    color: 0x1b1d19, roughness: .9, metalness: 0, envMapIntensity: 0,
    blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor,
  });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, shared, riverUniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 flow;\nvarying vec3 vWorldPos;\nvarying vec2 vFlow;\nvarying float vEdge;\nattribute float edge;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvFlow = flow;\nvEdge = edge;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vWorldPos;\nvarying vec2 vFlow;\nvarying float vEdge;\n${bankGLSL}\n${noiseGLSL}\n${atmosGLSL}\n${eveningSky}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        // Slow, silty water: two drifting octaves of the shared noise texture
        // (two fetches, no per-pixel noise maths), flattened towards the banks.
        vec2 rq = vWorldPos.xz - vFlow * uTime * 0.3;
        vec2 rn = (texture2D(uNoise, rq * 0.07 + uTime * 0.004).rg - 0.5) * 0.9
                + (texture2D(uNoise, rq * 0.23 - uTime * 0.006 + 0.37).ba - 0.5) * 0.5;
        float rDeep = columnDepth;
        vec3 rNw = normalize(vec3(rn.x * 0.22 * rDeep, 1.0, rn.y * 0.22 * rDeep));
        normal = normalize((viewMatrix * vec4(rNw, 0.0)).xyz);`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        // The edge of the ribbon usually lies under dry land. Measure
        // water above the bed, letting its lit mud show through at contact.
        vec2 bank = bankDepth(vWorldPos.xz);
        vec3 flecks = texture2D(uNoise, vWorldPos.xz*.31).rgb;
        float broken = .075*(flecks.r-.5) + .032*(flecks.b-.5);
        float depth = max(0., bank.x + broken);
        float margin = smoothstep(0.,.045,1.-vEdge);
        float columnDepth = mix(1.-smoothstep(.55,1.,vEdge),
          smoothstep(.005,.43,depth)*margin, bank.y);
        diffuseColor.a *= mix(1., margin*smoothstep(.006,.24,depth),bank.y);
        vec3 silt = vec3(.071,.056,.035)*(.64+.72*flecks.g);
        diffuseColor.rgb = mix(silt, vec3(.03,.034,.031), columnDepth);
        float foam = smoothstep(.7,.9,texture2D(uNoise,(vWorldPos.xz-vFlow*uTime*.5)*.05).b);
        diffuseColor.rgb += foam*.025*(1.-vEdge)*columnDepth;`)
      .replace('#include <fog_fragment>', `{
          // The overcast in the water: Fresnel (Schlick, F0 0.02) times the
          // sky dome's own gradient and its grey western glow; none in the
          // shallows, where the mud shows through.
          vec3 vdir = normalize(cameraPosition - vWorldPos);
          float fr = 0.02 + 0.98 * pow(1.0 - max(dot(vdir, rNw), 0.0), 5.0);
          vec3 rr = reflect(-vdir, rNw);
          vec3 sky = evening(rr) * worldLight(vWorldPos, rNw).y;
          gl_FragColor.rgb = mix(gl_FragColor.rgb, sky, fr * 0.85 * rDeep);
        }
        gl_FragColor.rgb = applyAtmos(gl_FragColor.rgb, vWorldPos);`);
  };
  m.customProgramCacheKey = () => 'river-shallows';
  return m;
}

export function buildRivers(scene: THREE.Scene, collision?: Builder) {
  const mat = riverMaterial();
  for (const r of RIVERS) {
    const P = r.pts, n = P.length;
    const { pos, flow, edge, idx } = riverRibbon(r);
    // The controller has no swimming state. Give both rivers a
    // submerged wading surface so the camera cannot pass underneath
    // the water and look up at the backs of the waves.
    if (collision) {
      const bed = new THREE.BufferGeometry(), bank:number[]=[];
      for (let k=0; k<n-1; k++) {
        const a=k*(ACROSS+1), b=a+ACROSS, c=a+ACROSS+1, d=c+ACROSS;
        bank.push(a,b,c,b,d,c);
      }
      bed.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
      bed.translate(0,-1.13,0);
      bed.setIndex(bank);
      collision.collideWorld(bed);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('flow', new THREE.Float32BufferAttribute(flow, 2));
    g.setAttribute('edge', new THREE.Float32BufferAttribute(edge, 1));
    g.setIndex(idx);
    g.computeVertexNormals();
    // Split into ~200 m pieces so each can be culled.
    const piece = 16;
    for (let k0 = 0; k0 < n - 1; k0 += piece) {
      const sub = new THREE.BufferGeometry();
      for (const name of ['position', 'flow', 'edge', 'normal']) sub.setAttribute(name, g.attributes[name]);
      const k1 = Math.min(n - 1, k0 + piece);
      sub.setIndex(idx.slice(k0 * ACROSS * 6, k1 * ACROSS * 6));
      const mesh = new THREE.Mesh(sub, mat);
      // Bounds of this piece only.
      const bb = new THREE.Box3();
      for (let k = k0; k <= k1; k++) for (let i = 0; i <= ACROSS; i++) { const o = (k * (ACROSS + 1) + i) * 3; bb.expandByPoint(new THREE.Vector3(pos[o], pos[o + 1], pos[o + 2])); }
      sub.boundingBox = bb;
      sub.boundingSphere = bb.getBoundingSphere(new THREE.Sphere());
      mesh.matrixAutoUpdate = false;
      mesh.renderOrder = 1;
      mesh.userData.river = true;
      scene.add(mesh);
    }
  }
}
