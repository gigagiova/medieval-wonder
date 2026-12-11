import * as T from 'three';

// A small dry-brush tile. Fine marks share the same direction as the broad
// strokes. The tile lives on the pattern, so it travels with the fabric.
let strokes: T.DataTexture | undefined;
function brush() {
  if (strokes) return strokes;
  const size = 256,
    pixels = new Uint8Array(size * size * 4).fill(128);
  let state = 918;
  const random = () => (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296;
  const mark = (channel: number, count: number, width: number, length: number, slant: number) => {
    for (let i = 0; i < count; i++) {
      const x = random() * size,
        y = random() * size;
      const w = width * (0.36 + random()),
        h = length * (0.32 + random());
      const rise = slant + (random() - 0.5) * 0.24;
      const strength = (random() - 0.5) * 215;
      for (let j = 0; j < h; j++) {
        const t = j / h,
          u = x + rise * j + Math.sin(t * 4) * w * 0.23;
        const r = w * (0.12 + 3.52 * t * (1 - t));
        for (let k = Math.floor(u - r); k <= u + r; k++) {
          const idx = 4 * ((k & 255) + size * ((y + j) & 255)) + channel;
          const a = Math.max(0, 1 - ((k - u) / r) ** 2) * (0.69 + 0.31 * random());
          pixels[idx] = pixels[idx] * (1 - a) + (128 + strength) * a;
        }
      }
    }
  };
  mark(0, 1250, 6, 30, -0.19);
  mark(1, 3400, 1.6, 18, 0.54);
  mark(2, 5500, 1.05, 11, -0.64);
  mark(3, 1800, 2, 34, 0.05);
  strokes = new T.DataTexture(pixels, size, size);
  strokes.wrapS = strokes.wrapT = T.RepeatWrapping;
  strokes.generateMipmaps = true;
  strokes.minFilter = T.LinearMipmapLinearFilter;
  strokes.magFilter = T.LinearFilter;
  strokes.needsUpdate = true;
  return strokes;
}

// Work in linear colour before fog and the game's final tone map.
// The direction comes from the skinned surface, anchored in world space.
const finish = /* glsl */ `
  vec3 planeN = inverseTransformDirection(normal,viewMatrix);
  float upward = dot(planeN,vec3(-.37,.84,.39));
  float planeValue = upward+.33*paintMarks.r+.15*paintMarks.g;
  float bright=smoothstep(.34,.57,planeValue);
  float hollow=1.-smoothstep(-.36,.08,planeValue);
  vec3 glaze=mix(vec3(1.),vec3(.61,.72,.90),hollow);
  glaze=mix(glaze,vec3(1.35,1.23,1.06),bright);
  float hatching=dot(paintMarks,vec4(.48,.36*hollow,.24*hollow,.24));
  float contour=smoothstep(.58,.94,1.-abs(dot(normal,normalize(vViewPosition))));
  outgoingLight *= mix(vec3(1.),glaze*(1.+hatching)*(1.-.36*contour),pigmentStrength);
`;

const border = /* glsl */ `
  uniform vec3 uThread;
  uniform vec3 uGround;
  uniform vec2 uCut;
  varying vec4 vTailor;
  // Folded lozenges, dots and a pair of running stitches. Filter each
  // repeat by projected width so the narrow bands quieten down at distance.
  float rule(float d,float w,float aa) {
    return 1.-smoothstep(w-aa,w+aa,abs(d));
  }
  vec3 woven(vec3 base, vec2 p, vec2 fw, float shade) {
    float aa=clamp(.59*max(fw.x,fw.y),.012,.24);
    float visible=1.-smoothstep(.13,.56,aa);
    vec2 cell=vec2(fract(p.x)-.5,p.y-.5);
    float edge=abs(cell.y);
    float diamond=abs(cell.x)+edge*1.53;
    float outline=rule(diamond-.414,.046,aa);
    float eye=rule(diamond,.129,aa);
    float seed=rule(length(vec2((abs(cell.x)-.455),cell.y)),.052,aa);
    float cord=rule(edge-.387,.028,aa)+rule(edge-.469,.014,aa);
    float running=rule(edge-.304,.021,aa)*smoothstep(-.58,.05,sin(37.699*p.x));
    float chevron=rule(abs(cell.x)*.89+cell.y*.82-.22,.056,aa);
    float plain=max(running,rule(edge-.151,.031,aa));
    float inlay=uCut.y>2.5?max(outline,max(eye,seed)):uCut.y>1.5?chevron:uCut.y>.5?plain:running;
    if(uCut.y<1.5)cord*=.58;
    float stitch=clamp((inlay+cord)*visible+.18*(1.-visible),0.,1.);
    vec3 thread=mix(uThread,uThread*.54,eye*.46);
    vec3 fabric=mix(.36*base+uGround*shade,thread*shade,stitch);
    return mix(base,fabric,1.-smoothstep(.49-aa,.51+aa,edge));
  }
`;

const ornament = /* glsl */ `
  // Work with the cutting coordinates, before bone deformation.
  float sector=atan(vTailor.x,vTailor.y)*.159154943;
  float zone=vTailor.w;
  vec2 weave=vec2(sector*4.,vFab.y*2.5);
  if(zone<.5) weave=(vFab.xy+.42*vFab.zy)*3.;
  if(zone>1.5 && zone<2.5) weave.x=sector;
  if(zone>3.5 && zone<4.5) weave=vec2(2.*sector,vFab.z*3.);
  vec4 paintMarks=texture2D(tBrush,weave+uCut.x)-.5;
  float pigmentStrength=.89;
  float repeats=zone<1.5?36.:zone<2.5?9.:zone<3.5?34.:zone<4.5?22.:18.;
  float scaleY=uCut.y<.5?2.15:uCut.y<1.5?1.53:1.;
  vec2 selvage=vec2(sector*repeats,zone>6.5?vTailor.z:vTailor.z*scaleY);
  if(zone>6.5)selvage.x=sector*14.;
  vec2 blur=fwidth(selvage);
  vec2 panel=vec2(vFab.y/.05,vFab.x/.047+.5);
  vec2 blurP=fwidth(panel);
  float light=clamp(.23+2.35*dot(diffuseColor.rgb,vec3(.3,.55,.15)),.23,1.04);
  if(zone>.5 && abs(zone-5.)>.1 && abs(selvage.y-.5)<1.){
    diffuseColor.rgb=woven(diffuseColor.rgb,selvage,blur,light);
  }
  if(abs(zone-1.)<.1 && vFab.z>.047 && vFab.y>1.225 && uCut.y>1.5) {
    float open=smoothstep(1.225,1.24,vFab.y)*(1.-smoothstep(1.421,1.44,vFab.y));
    vec3 field=woven(diffuseColor.rgb,panel,blurP,light);
    float slit=rule(vFab.x,.0022,max(.0005,blurP.y*.028))*smoothstep(1.32,1.34,vFab.y);
    diffuseColor.rgb=mix(diffuseColor.rgb,field*(1.-slit*.86),open);
  }
  if(abs(zone-5.)<.1) {
    float seam=rule(abs(vTailor.z-.5)-.295,.018,max(.014,blur.y*.5));
    diffuseColor.rgb+=.18*uThread*seam*smoothstep(-.3,.04,sin(78.54*selvage.x));
  }
  // Field mends on rough working clothes. Lines follow the surface even
  // when the wearer bends. A broken running stitch catches the edge.
  float stitchAA=max(.001,length(fwidth(vFab.xy)));
  if (uCut.y>.5 && uCut.y<1.5 && abs(zone-1.)<.1 && vFab.z>0.){
    vec2 patchCoord = vFab.xy-vec2(uCut.x>.5?-.107:.102,.702+uCut.x*.092);
    patchCoord.x+=patchCoord.y*(uCut.x-.27)*.52;
    patchCoord+=paintMarks.ra*.0035;
    vec2 seam=abs(patchCoord)-vec2(.029,.039);
    float gap=max(seam.x,seam.y);
    float aa=stitchAA;
    float hem=rule(gap+.004,.0012,aa)*smoothstep(-.1,.23,sin(795.*(patchCoord.x+patchCoord.y)));
    vec3 darn=diffuseColor.rgb*.61+uGround*.43+uThread*hem*.43;
    diffuseColor.rgb=mix(diffuseColor.rgb,darn,1.-smoothstep(-aa,aa,gap));
  }
  // A narrow woven stripe around the upper sleeve of richer tunics.
  if(abs(zone-2.)<.1 && uCut.y>2.5) {
    float height=abs(vFab.y-1.296+.006*vTailor.y);
    float selvedge=rule(height-.014,.0021,stitchAA);
    float dye=1.-smoothstep(.012-stitchAA,.012+stitchAA,height);
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.41+light*uGround,dye);
    diffuseColor.rgb+=uThread*light*selvedge*.76;
  }
  float value=dot(diffuseColor.rgb,vec3(.3,.56,.14));
  diffuseColor.rgb *= 1.08+.27*paintMarks.a+.12*paintMarks.b;
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.12,.08,.045),.34*(1.-smoothstep(.08,.34,vFab.y))*(.6+paintMarks.x));
  diffuseColor.rgb+=vec3(.78,.55,.33)*max(0.,paintMarks.g-.22)*.22*sqrt(max(value,0.));
`;

export function tempera(m: T.MeshStandardMaterial, cloth?: { seed: number; trim: number; finish: string; over: number }) {
  const draw = m.onBeforeCompile,
    key = m.customProgramCacheKey();
  m.onBeforeCompile = (shader, renderer) => {
    draw.call(m, shader, renderer);
    shader.uniforms.tBrush = { value: brush() };
    let declarations = 'uniform sampler2D tBrush;';
    let code = `vec4 paintMarks=texture2D(tBrush,vPortrait.xy*.004+vPortrait.zy*.0016)-.5;
        float pigmentStrength=.55;`;
    if (cloth) {
      const { seed, trim, over } = cloth;
      const tier = ['plain', 'work', 'braid', 'court'].indexOf(cloth.finish);
      shader.uniforms.uCut = { value: new T.Vector2(seed, tier) };
      shader.uniforms.uThread = { value: new T.Color(trim).multiplyScalar(tier === 0 ? 0.67 : tier === 1 ? 0.95 : 1.42) };
      shader.uniforms.uGround = { value: new T.Color(over).multiplyScalar(0.32) };
      declarations += border;
      code = ornament;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec4 tailor; varying vec4 vTailor;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTailor=tailor;');
    }
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + declarations)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + code)
      .replace('#include <opaque_fragment>', finish + '\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => key + (cloth ? '-woven' : '-pigment');
}
