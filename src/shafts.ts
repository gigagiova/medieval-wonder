import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { masonryContact } from './masonry-contact';
import { shared } from './materials';
import { FOG } from './fogcull';
import { atmosGLSL } from './shaders';
import { distantSky, eveningSky } from './atmosphere';
import { riverAt } from './benevento/geo';

// Integrate drifting banks in the same quarter-pixel-count march used for
// scattered western light. Reuse the colour target: R sunlit air, G bank
// opacity, B sky illumination in that bank, A distance to the first surface.
// No additional render targets or transparent geometry.

const march = /* glsl */ `
  uniform sampler2D tDepth;
  uniform mat4 uProjInv, uCamWorld;
  uniform vec3 uCam;
  uniform sampler2D uLF; uniform vec4 uLFBox; uniform vec2 uLFOffset;
  uniform vec2 uRiver; // local water level, proximity to the channel
  uniform vec4 uFogK; uniform float uFogBase; uniform float uUnder;
  uniform sampler2D uNoise;
  uniform float uTime;
  varying vec2 vUv;
  void main(){
    float d = texture2D(tDepth, vUv).r;
    vec4 ndc = vec4(vUv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
    vec4 vp = uProjInv * ndc; vp /= vp.w;
    vec3 wp = (uCamWorld * vp).xyz;
    vec3 rd = wp - uCam; float L = length(rd); rd /= max(L,1e-5);
    const float farMist = ${FOG.far.toFixed(1)};
    float tMax = min(L, farMist);
    // Fixed interleaved offsets stratify samples without changing the
    // path length. Each step covers its entire interval, including the last.
    float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    float T = 1.0, acc = 0.0, bankT = 1.0, glow = 0.0;
    float t0 = 0.0;
    vec2 breeze = vec2(.008,.005)*sin(.091*uTime);
    // Constant across the ray, including its jittered sample positions.
    float phaseOffset = .17 + .66*j;
    const int N = 12;
    for (int i = 1; i <= N; i++) {
      float f = float(i) / float(N);
      float t1 = tMax * f * f;
      float tm = mix(t0,t1,phaseOffset), dt = t1 - t0;
      t0 = t1;
      vec3 p = uCam + rd * tm;
      vec2 uv = (p.xz - uLFBox.xy) * uLFBox.z;
      vec2 e = min(uv, 1.0 - uv);
      float inside = smoothstep(0.0, 0.12, min(e.x, e.y)) * uLFBox.w;
      vec3 h = texture2D(uLF, vec2(uv.x,1.-uv.y)+uLFOffset).rgb;
      float sun = mix(.75, smoothstep(h.r - .3, h.r + 1.5, p.y), inside);
      // The same height sample excludes sheltered interiors and cools
      // the mist lying in narrow lanes. Street level follows the slope.
      float openSky = 1. - inside*smoothstep(.4,2.2,h.g-p.y);
      float sky = 1. - .65*inside*smoothstep(.1,6.,h.b-p.y);
      float base = mix(uFogBase + 1., clamp(h.g,uFogBase-6.,uFogBase+7.), inside);
      // Offset the three octaves with height. The broad rolls move with
      // the snow and the thinner filaments shear across their tops.
      float height = p.y - base;
      vec2 wind = p.xz - vec2(.29,.13)*uTime;
      // Swell and sink through the flow instead of extruding it
      // vertically. The broad curl is constant over each ray.
      vec2 q = wind * .0087 + p.y * vec2(.018,-.024) + breeze*height;
      vec3 n = textureLod(uNoise,q,0.).rgb;
      float roll = smoothstep(.414,.606,dot(n,vec3(.56,.29,.15)));
      float pool = exp(-.58*max(0.,height - 2.05*roll));
      float bank = openSky * pool * (.0025 + .051*roll) * smoothstep(2.,9.,tm);
      // Mist drifting off the water also covers the first few metres
      // of the bank. Keep the foreground clear and use the same wind.
      float water = uRiver.y * (1. - smoothstep(.4, 3.6, abs(p.y-uRiver.x)));
      bank += water * openSky * smoothstep(27., 55., tm) * (.012 + .038*roll);
      float sig = uFogK.x + uFogK.y * exp(-uFogK.z * (p.y - uFogBase));
      // Exact transmittance over each constant-density segment keeps a
      // thick pocket from emitting more light than reaches it.
      float through = exp(-bank * dt);
      float total = through * exp(-sig * dt);
      glow += bankT * (1.-through) * sky;
      bankT *= through;
      acc += T * (1.-total) * sun;
      T *= total;
    }
    // The last stretch of moonlight must agree on both sides of the
    // cutoff. A deeper sky ray would otherwise brighten a newly culled tile.
    acc += T * (1. - exp(-uFogK.x * 50.)) * .7 * smoothstep(45., farMist, tMax);
    gl_FragColor = vec4(vec3(acc, 1. - bankT, glow) * (1. - uUnder), tMax);
  }`;

const composite = /* glsl */ `
  uniform sampler2D tDiffuse, tShaft, tDepth;
  #define SKY_DOME
  ${atmosGLSL}
  ${eveningSky}
  ${distantSky}
  uniform vec2 uTexel; uniform vec3 uKey;
  uniform mat4 uProjInv, uCamWorld;
  varying vec2 vUv;
  ${masonryContact}
  void main(){
    vec4 c = texture2D(tDiffuse, vUv);
    if (any(isnan(c)) || any(isinf(c))) c = vec4(0.0, 0.0, 0.0, 1.0);
    c.rgb = min(c.rgb, vec3(64.0));
    // Depth-aware upsampling. Keep distant banks behind rooflines,
    // faces and the edges of open doors rather than blurring across them.
    float depth = texture2D(tDepth,vUv).r;
    vec4 vp = uProjInv * vec4(vUv * 2.0 - 1.0, depth*2.-1., 1.0);
    const float farMist = ${FOG.far.toFixed(1)};
    float L = min(length(vp.xyz) / max(vp.w, 1.e-6), farMist);
    c.rgb = shadeJoint(c,vp.xyz/max(vp.w,1.e-6),L);
    c.a = min(c.a, 1.);
    if (uUnder == 1.) { gl_FragColor = c; return; }
    vec3 rd = mat3(uCamWorld) * normalize(vp.xyz);
    vec2 xy = vUv / uTexel - .5, f = fract(xy);
    vec3 air = vec3(0.);
    float sum = 0.;
    for (int i = 0; i < 4; ++i) {
      vec2 corner = vec2(i & 1,i >> 1);
      vec4 tap = texture2D(tShaft, (floor(xy) + corner + .5) * uTexel);
      vec2 w = mix(1.-f,f,corner);
      float dz = (tap.a - L) / (.6 + .08 * L);
      float weight = (w.x*w.y+.075) / (1. + dz*dz);
      air += tap.rgb * weight;
      sum += weight;
    }
    air /= max(sum,.01);
    float md = dot(rd, uMoonDir);
    // Henyey-Greenstein, g = 0.55, plus an isotropic floor.
    float g = 0.55, hg = (1.0 - g*g) / pow(1.0 + g*g - 2.0*g*md, 1.5) / 12.566;
    float phase = 0.03 + hg;
    vec3 mist = uFogCol * mix(vec3(1.72,1.31,1.08),vec3(1.61,1.97,1.48),pow(max(md,0.),4.));
    // Resolve after AO, before the drifting banks. Fade towards exactly
    // the background revealed when geometry is dropped. The low horizon
    // is mist, rising into the real sky above the crowns. Dense pockets
    // bring the fade forward, never beyond the shared culling distance.
    if (L > 40.) {
      float lift = smoothstep(.005, .18, rd.y);
      float start = mix(47., 60., lift) - 7.*air.g;
      float end = mix(79., farMist, lift) - 6.*air.g;
      float fade = smoothstep(start, end, L) * (1.-uUnder);
      vec3 horizon = mist * mix(.86, 1.18, pow(max(md,0.),4.));
      if (lift > 0.) {
        vec3 sky = depth >= 1. ? c.rgb : skyRadiance(rd, uCamWorld[3].xyz);
        horizon = mix(horizon, sky, lift);
      }
      c.rgb = mix(c.rgb, horizon, fade);
    }
    c.rgb = c.rgb * (1.-air.g) + mist * air.b + uKey * phase * air.r;
    gl_FragColor = vec4(c.rgb, c.a);
  }`;

export class ShaftPass extends Pass {
  private rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
  private mq: FullScreenQuad;
  private cq: FullScreenQuad;
  /** Strength of the scattered key light (multiplies the light's colour × intensity). */
  strength = 0.045;
  constructor(private camera: THREE.PerspectiveCamera, private depth: () => THREE.Texture, private key: THREE.DirectionalLight) {
    super();
    const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
    this.mq = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: {
        tDepth: { value: null }, uProjInv: { value: camera.projectionMatrixInverse }, uCamWorld: { value: camera.matrixWorld },
        uLF: shared.uLF, uLFBox: shared.uLFBox, uLFOffset: shared.uLFOffset, uFogK: shared.uFogK, uFogBase: shared.uFogBase, uUnder: shared.uUnder,
        uCam: { value: new THREE.Vector3() }, uRiver: { value: new THREE.Vector2() }, uNoise: shared.uNoise, uTime: shared.uTime,
      },
      vertexShader: vs, fragmentShader: march, depthTest: false, depthWrite: false,
    }));
    this.cq = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: null }, tShaft: { value: this.rt.texture }, uTexel: { value: new THREE.Vector2() },
        ...shared, uKey: { value: new THREE.Vector3() }, tDepth: { value: null },
        uProjInv: { value: camera.projectionMatrixInverse }, uCamWorld: { value: camera.matrixWorld },
      },
      vertexShader: vs, fragmentShader: composite, depthTest: false, depthWrite: false,
    }));
  }
  setSize(w: number, h: number) {
    this.rt.setSize(Math.max(1, Math.round(w / 2)), Math.max(1, Math.round(h / 2)));
    (this.cq.material as THREE.ShaderMaterial).uniforms.uTexel.value.set(1 / this.rt.width, 1 / this.rt.height);
  }
  render(renderer: THREE.WebGLRenderer, writeBuffer: THREE.WebGLRenderTarget, readBuffer: THREE.WebGLRenderTarget) {
    const m = (this.mq.material as THREE.ShaderMaterial).uniforms, c = (this.cq.material as THREE.ShaderMaterial).uniforms;
    c.tDepth.value = m.tDepth.value = this.depth();
    m.uCam.value.setFromMatrixPosition(this.camera.matrixWorld);
    const k = this.key;
    c.uKey.value.set(k.color.r, k.color.g, k.color.b).multiplyScalar(k.intensity * this.strength);
    // The outdoor contribution is identically zero here. Keep the finite
    // colour guard before bloom, and the complete march throughout fades.
    if (shared.uUnder.value !== 1) {
      const river = riverAt(m.uCam.value.x, m.uCam.value.z, 100);
      m.uRiver.value.set(river?.level ?? 0, river ? 1 - THREE.MathUtils.smoothstep(river.d - river.w/2, 28, 70) : 0);
      renderer.setRenderTarget(this.rt);
      this.mq.render(renderer);
    }
    c.tDiffuse.value = readBuffer.texture;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.cq.render(renderer);
  }
}
