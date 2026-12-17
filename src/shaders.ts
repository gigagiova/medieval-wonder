import { basinGLSL } from './waterline';
import { masonryGLSL } from './arch/masonry';
// Shared GLSL: noise helpers (still used by fire, forest, monks, palace...),
// the atmosphere (height fog + analytic lamp in-scattering) every material
// runs through, and the surface library: photo-scanned PBR sets sampled with
// biplanar mapping and anti-tiling, plus a few small procedural materials.

export const NLAMP = 7;

export const noiseGLSL = /* glsl */ `
float hash12(vec2 p){ vec3 p3=fract(vec3(p.xyx)*.1031); p3+=dot(p3,p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
float hash13(vec3 p3){ p3=fract(p3*.1031); p3+=dot(p3,p3.zyx+31.32); return fract((p3.x+p3.y)*p3.z); }
vec2 hash22(vec2 p){ vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); p3+=dot(p3,p3.yzx+33.33); return fract((p3.xx+p3.yz)*p3.zy); }
float vnoise(vec3 p){
  vec3 i=floor(p); vec3 f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(hash13(i),hash13(i+vec3(1,0,0)),f.x),mix(hash13(i+vec3(0,1,0)),hash13(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash13(i+vec3(0,0,1)),hash13(i+vec3(1,0,1)),f.x),mix(hash13(i+vec3(0,1,1)),hash13(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float vnoise2(vec2 p){
  vec2 i=floor(p); vec2 f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash12(i),hash12(i+vec2(1,0)),f.x),mix(hash12(i+vec2(0,1)),hash12(i+vec2(1,1)),f.x),f.y);
}
float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vnoise(p); p=p*2.03+vec3(1.7,9.2,3.1); a*=.5; } return s/0.9375; }
// x: F1, y: F2, z: cell hash
vec3 voronoi(vec2 p){
  vec2 i=floor(p); vec2 f=fract(p); float f1=8., f2=8., id=0.;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
    vec2 g=vec2(float(x),float(y)); vec2 o=hash22(i+g)*.85+.075;
    float d=length(g+o-f);
    if(d<f1){ f2=f1; f1=d; id=hash12(i+g); } else if(d<f2){ f2=d; }
  }
  return vec3(f1,f2,id);
}
`;

export const atmosGLSL = /* glsl */ `
uniform float uTime;
uniform vec3 uLampPos[${NLAMP}];
uniform vec3 uLampCol[${NLAMP}];
uniform vec3 uFogCol;
uniform float uUnder;
uniform float uFogBase;
uniform vec3 uMoonDir;
uniform sampler2D uNoise; // tiling low-frequency noise: R 4 cycles, G 8, B 16, A 6 (per tile)
uniform sampler2D uLF;    // light field: R sun shadow height, GBA mean town height within ~0.5/5/12 m
uniform vec2 uLFOffset;
uniform vec4 uLFBox;      // x0, z0, 1/size, valid
uniform vec4 uFogK;       // haze density, ground-mist density, mist falloff (1/m), sky fog distance

// x: key light (1 lit, 0 in the shadow of the town), y: sky visibility.
// p, n in world space. Two fetches of a small texture.
#define WORLDLIGHT
vec2 worldLight(vec3 p, vec3 n){
  if (uLFBox.w < 0.5) return vec2(1.0);
  vec2 uv = (p.xz - uLFBox.xy) * uLFBox.z;
  vec2 e = min(uv, 1.0 - uv);
  float inside = smoothstep(0.0, 0.1, min(e.x, e.y));
  uv.y = 1.0 - uv.y;
  uv += uLFOffset;
  // Normal offset (the standard cure for height-field self-shadowing): a
  // wall must not read the height of its own building, so its lookups step
  // out along the (unperturbed) normal, far enough that the mip footprint
  // clears the wall: 1.2 m for the shadow and cover, 3 m for the open sky.
  // Up-facing surfaces read their own column.
  float side = 1.0 - abs(n.y);
  vec2 nh = vec2(n.x, -n.z) * uLFBox.z;
  vec4 a = texture2D(uLF, uv + nh * 1.2 * side);
  // Soft edge, wider with height above the street (a penumbra from a roof
  // line several metres away), plus a slope bias.
  float sun = smoothstep(a.r - 0.3, a.r + 1.4, p.y + 0.48 + 0.3 * side);
  // Under a roof, a vault or an arch (the town just beside the point is
  // well above it): the sky only gets in sideways, through doors and windows.
  float cover = smoothstep(1.2, 3.5, a.g - p.y);
  vec3 hb = texture2D(uLF, uv + nh * 3.0 * side).gba;
  vec3 occ = max(hb - p.y, 0.0);
  vec3 v = vec3(1.0, 5.0, 14.0);
  v = v / (v + occ * 1.6);
  float sky = dot(v, vec3(0.25, 0.35, 0.4));
  // An exposed surface can never go black: a wall on an open street still
  // sees the sky above the houses opposite and the light they bounce.
  sky = max(sky, 0.36) * (1.0 - 0.71 * cover);
  return mix(vec2(1.0), vec2(sun, sky), inside);
}

vec3 applyAtmosFrom(vec3 col, vec3 wpos, vec3 ro){
  vec3 rd = wpos - ro; float L = max(length(rd), 1e-3); rd /= L;
  // Two media, both integrated in closed form along the ray (no steps, no
  // screen-space noise): a thin even haze, and a dense mist that pools at the
  // ground and thins upward (scale height ~6.5 m). Its base trails the ground
  // under the eye, so from the ridge the valleys lie drowned in it.
  float haze = mix(uFogK.x, 0.05, uUnder);
  float dG = mix(uFogK.y, 0.03, uUnder);
  float b = mix(uFogK.z, 0.05, uUnder);
  float ground = uFogBase - 4.0 * uUnder;
  float k = b * rd.y * L;
  float g0 = dG * exp(-b * (ro.y - ground));
  float odG = abs(k) > 1e-3 ? g0 * (1.0 - exp(-k)) / (b * rd.y) : g0 * L;
  // Only the uniform background extinction belongs to the surface.
  // Cold pockets between viewer and surface are integrated in ShaftPass.
  float od = haze * L + odG;
  // Outdoors the final fade happens after contact shading, in ShaftPass.
  od += uUnder * 4.6 * smoothstep(68.,116.,L);
  // Colour of the mist: lit by the overcast from above, brighter towards the
  // bright west (forward scattering), cooler and darker away from it and
  // towards the ground.
  float md = dot(rd, uMoonDir);
  // (the key light's own glow in the mist is added by the shaft pass, where it reaches)
  float fwd = 0.85 + 0.15 * pow(max(md, 0.0), 4.0);
  vec3 fogC = uFogCol * fwd * mix(vec3(0.93, 0.97, 1.05), vec3(1.38, 1.74, 1.31), pow(max(md, 0.0), 4.));
  fogC *= 0.86 + 0.14 * smoothstep(-0.25, 0.3, rd.y);
  // The mist in a nave or a deep lane is not lit by the open sky: dim it by
  // what the sky can reach a few metres along the ray (one fetch).
#ifndef SKY_DOME
  if (uLFBox.w > 0.5) {
    vec3 q = ro + rd * min(L * 0.5, 6.0);
    vec2 quv = (q.xz - uLFBox.xy) * uLFBox.z; quv.y = 1.0 - quv.y;
    vec2 hq = texture2D(uLF, clamp(quv,0.001,0.999) + uLFOffset).gb;
    float cq = smoothstep(0.8, 3.0, hq.x - q.y);
    float oq = 5.0 / (5.0 + max(hq.y - q.y, 0.0) * 1.6);
    fogC *= (0.35 + 0.65 * oq) * (1.0 - 0.7 * cq);
  }
#endif
  fogC = mix(fogC, vec3(0.010, 0.008, 0.007), uUnder);
  // Closed-form integral of 1/(h^2+t^2) along the view ray for every lamp:
  // cheap volumetric halos that wrap around geometry edges.
  vec3 scat = vec3(0.0);
  float dens = haze + g0;
  for (int i=0;i<${NLAMP};i++){
    if (uLampCol[i].r + uLampCol[i].g < 1e-4) continue;
    vec3 lp = uLampPos[i] - ro;
    float t0 = dot(lp, rd);
    float h = max(length(lp - rd*t0), 0.3);
    float a = (atan((L - t0)/h) - atan(-t0/h)) / h;
    scat += uLampCol[i] * a * exp(-dens*0.8*clamp(t0, 0.0, L));
  }
  scat *= mix(0.012, 0.016, uUnder);
  return mix(col, fogC, 1.0-exp(-od)) + scat;
}
vec3 applyAtmos(vec3 col, vec3 wpos){
  return applyAtmosFrom(col, wpos, cameraPosition);
}
`;

// Surface library. MAT is a per-material #define; textured materials get
// TILE (metres per texture repeat) and the samplers tA (albedo, sRGB), tN
// (normal, OpenGL), tM (R ao, G roughness, B height). The ground also gets
// tA2/tN2/tM2 (Roman basoli) and tA3/tN3/tM3 (mud).
export const surfaceGLSL = /* glsl */ `
${basinGLSL}
#if MAT == 1
varying vec2 vBank;
#endif
struct Surf { vec3 alb; float rough; float ao; vec3 nrm; vec3 emi; float h; float wet; float polish; };

uniform sampler2D uTown; // R Roman paving, G street, B gutter on the street / sward off it, A terrain height
uniform vec4 uTownBox;   // x0, z0, 1/width, 1/depth (metres)
uniform vec2 uTownH;     // terrain height range encoded in A
vec4 townAt(vec2 xz){ return texture2D(uTown, (xz - uTownBox.xy) * uTownBox.zw); }
float terrainY(vec2 xz){ return uTownH.x + townAt(xz).a * (uTownH.y - uTownH.x); }
float groundY(vec3 p){ float g = terrainY(p.xz); return p.y < g - 2.5 ? g - 7.0 : g; }
float underAt(vec3 p){ return step(p.y, terrainY(p.xz) - 2.5); }

// Porous stone, brick, lime, timber and earth scatter light; they do not
// mirror the sky. A grazing sky reflection on them is exactly what reads as
// plastic, so keep only a trace of specular (metals and glazes keep theirs).
#if MAT == 7 || MAT == 8 || MAT == 16 || MAT == 18 || MAT == 15
  #define SPEC_K 1.0
#elif MAT == 1 || MAT == 10
  // Traffic polishes the crowns. Keep the surrounding grit diffuse.
  #define SPEC_K mix(.065, 1., S.polish)
#elif MAT == 20
  #define SPEC_K ((abs(vMat - 6.0) < 0.5 || abs(vMat - 11.0) < 0.5 || abs(vMat - 17.0) < 0.5 || abs(vMat - 23.0) < 0.5 || abs(vMat - 24.0) < 0.5 || vMat>26.5) ? 0.045 : 1.0)
#else
  #define SPEC_K 0.065
#endif
// Scanned roughness maps run as low as ~0.5; dry porous surfaces never are.
#define POROUS(r) mix(0.86, 1.0, clamp(r, 0.0, 1.0))

#ifdef TILE
uniform sampler2D tA; uniform sampler2D tN; uniform sampler2D tM;
#endif
#if MAT == 2
uniform sampler2D tA2; uniform sampler2D tN2; uniform sampler2D tM2;
#endif
#if MAT == 1
uniform sampler2D tA2; uniform sampler2D tN2; uniform sampler2D tM2;
uniform sampler2D tGrass; uniform sampler2D tEarth;
uniform sampler2D tA3; uniform sampler2D tN3; uniform sampler2D tM3;
#endif

// Anti-tiling (after Inigo Quilez, "texture repetition", technique 3): a slow
// noise picks one of 8 random offsets per region and blends between two.
// The same offsets are reused for albedo, normal and packed maps.
struct NT { vec2 uv; vec2 oa; vec2 ob; float f; vec2 dx; vec2 dy; };
NT ntSetupGrad(vec2 uv, vec2 dx, vec2 dy){
  NT t;
  t.uv = uv;
  float k = textureGrad(uNoise, uv*.071, dx*.071, dy*.071).a;
  float l = k*8.0;
  float ia = floor(l);
  t.f = fract(l);
  t.oa = sin(vec2(3.0,7.0)*ia);
  t.ob = sin(vec2(3.0,7.0)*(ia+1.0));
  t.dx = dx; t.dy = dy;
  return t;
}
NT ntSetup(vec2 uv){
  return ntSetupGrad(uv,dFdx(uv),dFdy(uv));
}
// Blend weight between the two offsets; outside the transition band only one
// fetch is needed (most pixels).
vec4 ntGet(sampler2D s, NT t, float w){
  if (w < 0.002) return textureGrad(s, t.uv + t.oa, t.dx, t.dy);
  if (w > 0.998) return textureGrad(s, t.uv + t.ob, t.dx, t.dy);
  return mix(textureGrad(s, t.uv + t.oa, t.dx, t.dy), textureGrad(s, t.uv + t.ob, t.dx, t.dy), w);
}

// One planar projection of a full set.
struct Smp { vec3 a; vec3 n; vec3 m; };
Smp sampleSetNT(sampler2D A, sampler2D Nm, sampler2D M, NT t, float w){
  Smp s;
  s.a = ntGet(A, t, w).rgb;
  s.n = ntGet(Nm, t, w).xyz * 2.0 - 1.0;
  s.m = ntGet(M, t, w).rgb;
  return s;
}
Smp sampleSet(sampler2D A, sampler2D Nm, sampler2D M, vec2 uv){
  NT t = ntSetup(uv);
  return sampleSetNT(A, Nm, M, t, smoothstep(0.3, 0.7, t.f));
}

#ifdef TILE
// Project the gradients of the continuous world position. Taking derivatives
// after the axis switch would average distant texels into a stripe on a bevel.
vec2 projectAxis(vec3 p, int axis){
  return axis == 0 ? p.zy : axis == 1 ? p.xz : p.xy;
}
NT projectedTile(vec3 p, vec3 dx, vec3 dy, int axis){
  #if MAT == 10
    // One continuous bed. Crossfading offset copies would draw joints
    // through solid stones. The world warp and weather break the repeat.
    return NT(projectAxis(p,axis), vec2(0.), vec2(0.), 0., projectAxis(dx,axis), projectAxis(dy,axis));
  #else
    return ntSetupGrad(projectAxis(p,axis), projectAxis(dx,axis), projectAxis(dy,axis));
  #endif
}
// Biplanar mapping (two strongest axes, sharpened weights): no seams on
// curved surfaces, a third cheaper than triplanar. Normals are reoriented
// per projection (UDN) and summed onto the geometric normal.
Smp biplanar(vec3 p, vec3 n){
  // Keep coursed masonry on its world-space grid.
  #if MAT != 0 && MAT != 9 && MAT != 33 && MAT != 19
  vec2 wv = texture2D(uNoise, vec2(p.x + p.z, p.y) * 0.045).rg - 0.5;
  vec2 wv2 = texture2D(uNoise, p.xz * 0.06 + p.y * 0.02).ba - 0.5;
  p += vec3(wv.x, wv.y * 0.6, wv2.x) * 0.09 + vec3(wv2.y, 0.0, wv.x) * 0.03;
  #endif
  vec3 an = abs(n);
  // major axis
  ivec3 ma = (an.x > an.y && an.x > an.z) ? ivec3(0,1,2) : (an.y > an.z) ? ivec3(1,2,0) : ivec3(2,0,1);
  // Compare the two axes left after choosing the major one. Even on
  // exactly diagonal normals this produces two distinct, valid indices.
  int minor = an[ma.y] < an[ma.z] ? ma.y : ma.z;
  int middle = 3 - ma.x - minor;
  // Projection coordinates: (u, v) chosen so that v is world-up on walls.
  vec3 tiled = p / TILE;
  vec3 dx = dFdx(tiled), dy = dFdy(tiled);
  vec2 w = vec2(an[ma.x], an[middle]);
  // Keep weights normalised even at the corners of a bevel. Offset each
  // physical projection consistently when it switches rank across an edge.
  w *= w; w *= w; w *= w;
  w /= max(1e-6,w.x+w.y);
  // Relief on the dominant plane only. Hold the tile choice and texture
  // gradients constant as the offset moves across the scan. Offset limiting
  // avoids a swimming silhouette at a grazing angle and across bevels.
  NT primary = projectedTile(tiled,dx,dy,ma.x);
  float blend = smoothstep(.30,.70,primary.f);
  #if MAT == 0 || MAT == 9 || MAT == 33 || MAT == 13 || MAT == 19 || MAT == 10
    vec3 eye = cameraPosition-p;
    float nearWall = (1.-smoothstep(3.,8.,length(eye)))*smoothstep(.66,.98,w.x);
    if(nearWall>.01) {
      vec3 tangent=normalize(eye);
      tangent-=n*dot(tangent,n);
      vec2 viewUV=ma.x==0?tangent.zy:(ma.x==1?tangent.xz:tangent.xy);
      float height=ntGet(tM,primary,blend).b;
      primary.uv += viewUV*(height-.5)*(.045/TILE)*nearWall;
    }
  #endif
  Smp s1 = sampleSetNT(tA,tN,tM,primary,blend);
  Smp s2 = s1;
  // Flat, axis-aligned faces (most walls, floors) need only one projection.
  if (w.y > 0.02) {
    NT secondary = projectedTile(tiled,dx,dy,middle);
    s2 = sampleSetNT(tA,tN,tM,secondary,smoothstep(.30,.70,secondary.f));
  } else w = vec2(1.0, 0.0);
  // World directions of +u and +v for each projection.
  vec3 U1 = ma.x == 0 ? vec3(0,0,1) : ma.x == 1 ? vec3(1,0,0) : vec3(1,0,0);
  vec3 V1 = ma.x == 0 ? vec3(0,1,0) : ma.x == 1 ? vec3(0,0,1) : vec3(0,1,0);
  vec3 U2 = middle == 0 ? vec3(0,0,1) : middle == 1 ? vec3(1,0,0) : vec3(1,0,0);
  vec3 V2 = middle == 0 ? vec3(0,1,0) : middle == 1 ? vec3(0,0,1) : vec3(0,1,0);
  Smp o;
  o.a = s1.a*w.x + s2.a*w.y;
  o.m = s1.m*w.x + s2.m*w.y;
  o.n = (s1.n.x*U1 + s1.n.y*V1)*w.x + (s2.n.x*U2 + s2.n.y*V2)*w.y;
  o.n -= n * dot(n,o.n);
  return o;
}
#endif

// Low-frequency world variation: a gentle colour/brightness drift, damp and
// grime at the foot of walls, moss on surfaces that face the sky.
void weather(inout Surf s, vec3 p, vec3 n, float mossAmt){
  vec4 nz = texture2D(uNoise, p.xz*0.021 + p.y*0.013);
  vec4 nz2 = texture2D(uNoise, vec2(p.x + p.z, p.y)*0.07);
  // Tone and roughness drift at several scales: no two metres of wall alike.
  float stain = smoothstep(.28,.73,nz.r*.67+nz2.b*.33);
  s.alb *= mix(vec3(.56,.50,.55),vec3(1.25,1.04,.78),stain);
  #if MAT == 3 || MAT == 0 || MAT == 12 || MAT == 32 || MAT == 33 || MAT == 13 || MAT == 14 || MAT == 19 || MAT == 9 || MAT == 34
    // Scoured grain. Advect broad strokes over the surface, using the same
    // swirls for colour, wear and normals across every joint in a course.
    vec3 phase = p + (nz2.gbr-.5)*.14;
    #if MAT == 3
      vec2 gouge = vec2(dot(phase.xz,vec2(.81,.66)),phase.y)*vec2(.74,.065);
    #else
      vec2 gouge = vec2(dot(phase.xz,vec2(.69,.52)),phase.y+.2*phase.z)*vec2(.115,.29);
    #endif
    vec3 grain = texture2D(uNoise,gouge).gbr-.5;
    s.nrm = normalize(s.nrm + .36*(grain-n*dot(grain,n)));
    float rub=smoothstep(.34,.8,s.h+.45*grain.x+.17*grain.y);
    s.alb *= mix(vec3(.72,.68,.7),vec3(1.24,1.17,1.09),rub);
    s.rough = max(.58,s.rough-.085*rub);
  #endif
  #if MAT == 13
    // Surviving lime mortar, eroded first on protruding crowns.
    float lime = smoothstep(.52,.69,nz.r*.64+nz2.g*.36+.22*(.5-s.h));
    s.alb=mix(s.alb,vec3(.38,.325,.247)*(.68+.52*nz2.a),lime*.62);
    s.nrm=normalize(mix(s.nrm,n,lime*.44));
  #endif
  s.alb *= mix(vec3(1.0), vec3(1.06, 1.0, 0.9), nz.g);
  // Stone by stone: the crowns (high in the height map) each take their own
  // tone, the joints stay dark. (~3 cycles per metre.)
  float sv = texture2D(uNoise, (vec2(p.x + p.z * 0.6, p.y + p.z * 0.4) + p.xz * 0.3) * 0.19).b;
  float crown = smoothstep(0.35, 0.65, s.h);
  s.alb *= mix(1.0, 0.78 + 0.44 * sv, crown);
  s.rough = clamp(s.rough + (sv - 0.5) * 0.08 * crown, 0.0, 1.0);
  float y = p.y - groundY(p);
  float under = underAt(p);
  // Height-blended layers: water, dirt and moss fill the joints and pores
  // first and climb onto the crowns only where they are thick.
  float hb = (s.h - 0.5);
  float dampLine = 0.3 + 0.9*nz2.r;
  float damp = (1.0 - smoothstep(0.0, dampLine, y - hb * 0.8)) * (1.0 - under) * (1.0 - smoothstep(0.5, 0.9, n.y));
  s.alb *= mix(1.0, 0.6, damp);
  s.alb = mix(s.alb, s.alb*vec3(0.82, 0.92, 0.72), damp*0.5);
  s.rough = mix(s.rough, 0.76, damp*0.6);
  s.wet = max(s.wet, damp * (1.-smoothstep(.2,.55,s.h)) * 0.22);
  // Grime: soot and dust in every joint, more of it low on the wall.
  float grime = (1.-smoothstep(.1,.45,s.h)) * (0.5 + 0.5 * (1.0 - smoothstep(0.0, 3.0, y)));
  s.alb *= 1.0 - 0.35 * grime;
  // Rain streaks: vertical darkening on walls, strongest in the joints.
  float streak = smoothstep(0.55, 0.9, texture2D(uNoise, vec2((p.x + p.z)*0.45, p.y*0.035)).b) * (1.0 - abs(n.y));
  s.alb *= 1.0 - 0.28*streak*(1.0 - under)*(1.2 - s.h);
  // Moss: on what faces the sky, and in the damp joints at the foot of walls.
  float mossM = max(smoothstep(0.35, 0.8, n.y), damp * 0.8) * smoothstep(0.45, 0.7, nz2.g + (0.5 - s.h) * 0.6);
  float moss = mossM * mossAmt * (1.0 - under);
  s.alb = mix(s.alb, vec3(0.045, 0.055, 0.025)*(0.7 + 0.6*nz.b), moss*0.75);
}

vec3 tintTex(vec3 c, vec3 tint, float k){ return c * mix(vec3(1.0), tint, k); }

// The small untextured materials (iron, horn, embers, shutters...): one function,
// so that a single draw can carry all of them (MAT 20, the id per vertex).
#if MAT == 6 || MAT == 7 || MAT == 8 || MAT == 11 || MAT == 15 || MAT == 16 || MAT == 17 || MAT == 18 || MAT == 20 || MAT == 23 || MAT == 24 || MAT == 25 || MAT == 27 || MAT == 28 || MAT == 29 || MAT == 37 || MAT == 38
void smallSurf(int id, vec3 p, vec3 n, inout Surf s){
  if (id == 6) {
    float g = vnoise(p*40.);
    s.alb = vec3(0.42,0.37,0.27)*(0.75+0.3*g); s.rough = 0.8;
  } else if (id == 7) {
    s.alb = vec3(0.03,0.027,0.024)*(0.8+0.4*vnoise(p*12.)); s.rough = 0.75;
  } else if (id == 8) {
    // Closed shutters: firelight leaks through the cracks between boards.
    vec2 uv = abs(n.x) > abs(n.z) ? p.zy : p.xy;
    float bd = floor(uv.x/0.12); float fx = fract(uv.x/0.12);
    float crack = (1.-smoothstep(0.0,0.08,fx)) + (1.-(1.-smoothstep(.92,1.,fx)));
    crack *= 0.6 + 0.4*vnoise(vec3(uv*vec2(3.,9.), bd));
    float seed = hash13(floor(p*0.5));
    float fl = 0.7 + 0.3*vnoise(vec3(uTime*2.2+seed*40., seed, 0.));
    s.alb = vec3(0.07,0.045,0.025)*(0.7+0.5*vnoise(vec3(uv.x*50., uv.y*1.5, bd)));
    s.emi = mix(vec3(1.0,0.35,0.08), vec3(1.0,0.55,0.2), seed) * crack * fl * 3.0;
    s.rough = 0.9;
  } else if (id == 11) {
    // Heavy undyed linen or faded madder, with a narrow woven border.
    vec2 uv=vec2(p.x+p.z,p.y);
    float yarn=texture2D(uNoise,uv*vec2(2.,4.)).b;
    float dye=texture2D(uNoise,p.xz*.012).r;
    float stripe=1.-smoothstep(.008,.021,abs(fract((uv.x+.03*yarn)*1.75)-.5));
    vec3 cloth=mix(vec3(.35,.225,.116),vec3(.34,.047,.018),smoothstep(.36,.62,dye));
    s.alb=mix(cloth,vec3(.53,.43,.28),stripe*.55)*(.58+.72*yarn);
    vec3 nap=vec3(yarn-.5,.28-yarn*.56,.5-yarn);
    s.nrm=normalize(n+.29*(nap-n*dot(n,nap)));
    s.rough=.98;
  } else if (id == 37 || id == 38) {
    // Triplanar projection as in Geiss, GPU Gems 3, ch. 1, section 1.5.
    // Bed linen turns from the top of the tick over the hem and bolster.
    // Blend the weave in metres on all three planes to keep the yarn
    // density steady on folds. Reuse the noise already bound for cloth.
    vec3 w = n*n;
    w *= w;
    w /= max(dot(w,vec3(1.)),.0001);
    vec3 q = p * 6.;
    vec3 nap = vec3(texture2D(uNoise,q.zy).b,texture2D(uNoise,q.xz).b,
                    texture2D(uNoise,q.xy).b) - .5;
    float yarn = dot(w,nap);
    vec3 dye = id == 38 ? vec3(.31,.072,.036) : vec3(.40,.30,.184);
    s.alb = dye * (1. + .86*yarn);
    vec3 fibre = w.yzx*nap.yzx - w.zxy*nap.zxy;
    s.nrm = normalize(n+.24*(fibre-n*dot(n,fibre)));
    s.rough = .98;
  } else if (id == 15) {
    // The recessed fuel bed supplies subdued heat beneath the charcoal.
    // No cell/vein pattern; fuel geometry or a separate surface supplies detail.
    float heat = smoothstep(0.30, 0.72, vnoise(p * 9.));
    float pulse = 0.90 + 0.10 * vnoise(vec3(p.xz * 6., uTime * 0.65));
    s.alb = vec3(0.012,0.009,0.007);
    s.emi = vec3(0.65,0.025,0.002) * heat * pulse;
    s.rough = 1.0;
  } else if (id == 16) {
    float m = vnoise(p*vec3(30.,8.,30.));
    float fl = 0.75+0.25*vnoise(vec3(uTime*3.+p.x*20., p.z, 0.));
    s.alb = vec3(0.1,0.06,0.02);
    s.emi = vec3(1.0,0.48,0.14)*(0.4+0.8*m)*fl*1.6;
    s.rough = 0.6;
  } else if (id == 17) {
    // Uneven fired slip. Throwing lines die away before they shimmer.
    float fired = texture2D(uNoise,p.xz*.36+p.y*.15).r;
    float bands=sin(341.*p.y+3.*fired)*(1.-smoothstep(.004,.017,fwidth(p.y)));
    s.alb=mix(vec3(.172,.042,.025),vec3(.53,.19,.062),fired)*(.86+.22*vnoise(p*24.)+.09*bands);
    s.rough=.71+.07*bands;
  } else if (id == 18) {
    s.alb = mix(vec3(0.09,0.06,0.03), vec3(0.06,0.09,0.07), smoothstep(0.4,0.7,vnoise(p*12.)));
    s.rough = 0.7;
  } else if (id == 25) {
    float wear = vnoise(p*39.);
    s.alb = mix(vec3(.42,.195,.049),vec3(.92,.564,.146),wear);
    s.rough = .31+.21*wear;
  } else if (id == 23 || id >= 27) {
    // Cool outer leaves, pale hearts and oxblood stems. Keep the curved
    // leaf normals for modelling. Roll only the backs up towards sky fill.
    float pigment = vnoise(p*6.1);
    float flecks = vnoise(p*52.);
    float tip = smoothstep(.05,.4,p.y-groundY(p));
    float fade = smoothstep(.44,.81,vnoise(p*1.3));
    vec3 col = mix(vec3(.042,.108,.059),vec3(.218,.293,.094),pigment);
    col = mix(col,vec3(.296,.168,.058),fade*.45);
    if (id==27) col=mix(vec3(.154,.257,.074),vec3(.446,.485,.198),pigment);
    if (id==28) col=mix(vec3(.172,.024,.036),vec3(.42,.091,.073),pigment);
    if (id==29) col=mix(vec3(.264,.37,.127),vec3(.586,.557,.316),pigment);
    // Light shows through the rolled margins. Tint grazing leaves only,
    // retaining the light level of the garden rather than adding emission.
    if (id==23 || id==27) {
      float lip=1.-smoothstep(.04,.55,abs(dot(n,normalize(cameraPosition-p))));
      col+=vec3(.143,.112,.028)*lip*(.44+.56*tip);
    }
    s.alb=col*(.79+.35*flecks)*(.78+.3*tip);
    s.nrm=normalize(vec3(n.x, max(n.y,.16-.29*n.y), n.z));
    s.ao=.69+.15*tip+.16*flecks;
    s.rough=1.;
  } else if (id == 24) {
    // Weathered straw: stalks running down the stack (streaks long in y), greyed and darker
    // where the rain has got in.
    float st = vnoise(vec3(p.x*38., p.y*3., p.z*38.)), w = vnoise(p*1.3);
    s.alb = mix(vec3(0.24,0.2,0.13), vec3(0.15,0.13,0.1), smoothstep(0.3, 0.8, w)) * (0.72 + 0.45*st);
    s.rough = 1.0;
    s.ao = 0.75 + 0.25*st;
  }
}
#endif
#if MAT == 39 || MAT == 42 || defined(BEDDED_BASALT)
varying vec2 vSignsUv;
#elif MAT == 36
uniform sampler2D uCulm;
uniform sampler2D uCulmNormal;
varying vec2 vSignsUv;
#elif MAT == 35 || MAT == 40
uniform sampler2D uPaint;
varying vec2 vSignsUv;
#elif MAT == 30
uniform sampler2D uSigns;
varying vec2 vSignsUv;
#endif
${masonryGLSL}
// The baked height includes shallow bevels. Light reaches both lips of a
// joint, so skip the deep cavity boost used for rubble on these stones.
void basaltFinish(inout Surf s, float amount){
  float worn = smoothstep(.18,.53,s.h) * (1. - .48 * smoothstep(.5,.94,s.rough));
  s.polish = amount * worn;
  s.rough = max(.34,s.rough - .15 * s.polish);
  s.ao = mix(s.ao,1.,.4 * amount);
  s.h = mix(s.h,.29+.71*s.h,amount);
}
Surf surface(vec3 p, vec3 n){
  Surf s; s.emi = vec3(0.); s.rough = 0.9; s.ao = 1.0; s.nrm = n; s.alb = vec3(0.2); s.h = 0.5; s.wet = 0.0; s.polish = 0.;
#if MAT == 36
  // Metric coordinates baked along the curved coat. Derive the tangent
  // frame here to avoid another per-vertex stream for the roof.
  // Sample square metres at the same scale in both directions. Fine
  // variations in weathering follow individual handfuls of straw.
  // Both sides descend from v=0. The cut tips face the eaves.
  vec2 uv=vec2(vSignsUv.x,-abs(vSignsUv.y))/1.03;
  vec2 dx=dFdx(uv), dy=dFdy(uv);
  vec3 x=dFdx(p), y=dFdy(p);
  vec3 a=cross(y,n), b=cross(n,x);
  vec3 t=a*dx.x+b*dy.x, v=a*dx.y+b*dy.y;
  float inv=inversesqrt(max(1.e-15,max(dot(t,t),dot(v,v))));
  vec3 fibres=texture2D(uCulm,uv).rgb;
  vec2 grooves=texture2D(uCulmNormal,uv).xy*2.-1.;
  float dry=smoothstep(.15,.84,vnoise(p*1.35)*.63+texture2D(uNoise,p.xz*.085).b*.37);
  float sheaf=vnoise2(uv*vec2(10.5,1.9));
  float stalks=vnoise2(uv*vec2(54.,4.3));
  s.alb=fibres*mix(vec3(1.07,.90,.65),vec3(2.63,1.99,1.22),dry)
      *(.60+.49*sheaf+.31*stalks);
  s.nrm=normalize(n+inv*(grooves.x*t+grooves.y*v)*.83);
  s.ao=.79+.21*dry;
  s.rough=1.;
#elif MAT == 12 || MAT == 32
  facing(s,p,n);
  weather(s,p,n,.39);
#elif MAT == 42
  // The same scan as architectural timber, confined to a single board.
  // Follow the grain over the rounded edges using the thatch tangent frame.
  vec2 uv=vSignsUv;
  vec2 dx=dFdx(uv), dy=dFdy(uv);
  vec3 a=cross(dFdy(p),n), b=cross(n,dFdx(p));
  vec3 t=a*dx.x+b*dy.x, v=a*dx.y+b*dy.y;
  float inv=inversesqrt(max(1.e-15,max(dot(t,t),dot(v,v))));
  vec2 grooves=texture2D(tN,uv).xy*2.-1.;
  vec3 pack=texture2D(tM,uv).rgb;
  float swirl=vnoise2(uv*vec2(47.,11.));
  float fibre=texture2D(uNoise,vec2(uv.x*39.+.12*swirl,uv.y*1.2)).b-.5;
  fibre+=.58*(texture2D(uNoise,uv*vec2(12.,.48)).b-.5);
  float rub=smoothstep(.38,.98,n.y);
  s.alb=texture2D(tA,uv).rgb*vec3(1.23,.91,.68)*(.78+.34*rub+.78*fibre);
  s.nrm=normalize(n+inv*((grooves.x+.12*fibre)*t+grooves.y*v));
  s.ao=pack.r;
  s.rough=clamp(pack.g-.16*rub,.46,.92);
  s.h=pack.b;
#elif MAT == 39
  // Reuse the mud scan at grain and clod scales. A compacted, smoother
  // track winds between cooler banks of grit at the foot of the masonry.
  vec4 drift=texture2D(uNoise,p.xz*.074);
  vec2 uv=p.xz/TILE+.048*(drift.xy-.5);
  Smp soil=sampleSet(tA,tN,tM,uv);
  vec2 grit=texture2D(tN,uv*3.83).xy*2.-1.;
  float fines=texture2D(tM,uv*3.83).b;
  float worn=smoothstep(.17,.88,vSignsUv.y+.63*(drift.z-.5)+.37*(soil.m.b-.5));
  float value=dot(soil.a,vec3(.30,.58,.12));
  vec3 dust=mix(vec3(.72,.66,.61),vec3(1.22,1.08,.85),worn);
  s.alb=mix(soil.a,vec3(value),.64)*dust*(.54+.83*drift.r+.52*(fines-.5));
  s.nrm=normalize(n+vec3(soil.n.x,0.,soil.n.y)*mix(1.87,.94,worn)
                   +vec3(grit.x,0.,grit.y)*.68);
  s.h=soil.m.b;
  s.ao=soil.m.r*vSignsUv.x;
  s.rough=mix(.99,.88,worn);
#elif defined(TILE) && MAT != 1 && MAT != 4
  Smp t = biplanar(p, n);
  s.alb = t.a * ALB_K;
  s.ao = t.m.r;
  s.rough = POROUS(t.m.g * ROUGH_K);
  s.nrm = normalize(n + t.n * NRM_K);
  s.h = t.m.b;
  #if MAT == 10
    s.rough = t.m.g;
    basaltFinish(s, 1.);
    #ifdef BEDDED_BASALT
      // Distance from the cut stone edge, in metres. The uncut apse and
      // the vertical sides carry zero in both channels.
      float gap = mix(.31, vSignsUv.x, vSignsUv.y);
      vec2 dust = texture2D(uNoise,p.xz*.97).rg;
      float grout = 1.-smoothstep(.009,.036,gap+.032*(dust.r-.5)+.014*(s.h-.5));
      float contact = exp(-max(0.,gap)*(14.+10.*dust.g));
      float grit = texture2D(uNoise,p.xz*4.5).b;
      s.alb = mix(s.alb,vec3(.18,.14,.10)*(.5+.82*grit),grout);
      s.alb *= 1.-.22*contact;
      s.ao *= 1.-.32*contact;
      s.polish *= 1.-grout;
      s.rough = mix(s.rough,.97,grout);
      s.nrm = normalize(mix(s.nrm,n+vec3(dust.r-.5,0.,grit-.5)*.31,grout));
    #endif
  #elif MAT == 35 || MAT == 40
    // Mineral colours abraded in the same relief as the lime beneath.
    vec2 wash = texture2D(uNoise, vSignsUv*vec2(1.21,.86)).rg;
    float wear = smoothstep(.45,.68, .45*wash.x + .22*wash.y + .33*(1.-t.m.b));
    vec3 paint = texture2D(uPaint,vSignsUv+.003*(wash-.5)).rgb;
    s.alb = mix(paint*(.76+.67*t.m.b),s.alb,.09+.89*wear);
  #endif
  #if MAT == 30
    // Rosy feldspar, dark flecks and worn recessed signs in red granite.
    // Mikkelsen 2010, surface gradient bump mapping. All non-inscribed
    // geometry samples the unmarked margin at UV zero.
    float grain=texture2D(uNoise, vec2(p.x+.72*p.z,p.y-.39*p.z)*1.77).r;
    vec2 signs=texture2D(uSigns,abs(vSignsUv)).rg;
    float signCut=(vSignsUv.x<0. ? signs.g : signs.r)*step(.001,abs(vSignsUv.x));
    s.alb=mix(vec3(.435,.197,.131),s.alb,.20)*(.62+.7*grain);
    s.alb*=1.-.81*signCut;
    s.ao=mix(s.ao,1.,.6)-.24*signCut;
    s.h=.57-.4*signCut;
    vec3 px=dFdx(p),py=dFdy(p);
    vec3 tx=cross(py,n),ty=cross(n,px);
    float det=dot(px,tx);
    vec3 dg=tx*dFdx(signCut)+ty*dFdy(signCut);
    s.nrm=normalize(s.nrm+.004*sign(det)*dg/max(abs(det),.000001));
  #endif
  #if MAT == 34
    // Shallow pits in chalky stone. The mesh already defines each joint.
    float pores = smoothstep(.26,.67,s.h);
    s.alb = mix(vec3(.395,.355,.284),s.alb,.72) * mix(.73,1.09,pores);
    s.ao = mix(1.,s.ao,.73);
    s.h = mix(.55,s.h,.71);
    s.rough = max(.90,s.rough);
  #endif
  #if MAT == 21
    // Carved relief already has geometric depth. The generic masonry scan's
    // deep pits must not overwhelm faces, letters and fine Corinthian mouldings.
    s.alb = mix(vec3(0.52, 0.49, 0.44), s.alb, 0.35);
    s.ao = mix(1.0, s.ao, 0.30);
    s.h = mix(0.62, s.h, 0.25);
    vec2 wash = vec2(dot(p.xz,vec2(.79,.68)),p.y);
    vec3 runoff=texture2D(uNoise,wash*vec2(.15,.021)).rgb;
    float patina=smoothstep(.41,.77,runoff.r*.69+runoff.g*.31);
    s.alb*=mix(vec3(1.),vec3(.51,.45,.4),patina);
  #endif
  #if MAT == 2
  {
    // Decaying render: patches (a metre or two across, more of them low on
    // the wall and where the render is thin) have fallen off, baring the
    // rubble core; a dark broken lip rims each patch. One planar projection.
    vec2 wuv = abs(n.x) > abs(n.z) ? p.zy : p.xy;
    vec4 lz = texture2D(uNoise, wuv * 0.035 + p.y * 0.0);
    float yl = p.y - groundY(p);
    float bare = lz.r * 0.65 + lz.b * 0.35 + (0.5 - t.m.b) * 0.35 + (1.0 - smoothstep(0.0, 2.5, yl)) * 0.18;
    // The rubble backing is a vertical wall projection. On floors and
    // seats it stretches into streaks, so retain the biplanar lime finish.
    float wall = 1.0 - smoothstep(0.48, 0.84, abs(n.y));
    float e = wall * smoothstep(0.56, 0.6, bare);
    Smp r = sampleSet(tA2, tN2, tM2, wuv / 2.12);
    vec3 rN = abs(n.x) > abs(n.z) ? vec3(0.0, r.n.y, r.n.x) : vec3(r.n.x, r.n.y, 0.0);
    s.alb = mix(s.alb, r.a * 0.85, e);
    s.ao = mix(s.ao, r.m.r, e);
    s.rough = mix(s.rough, POROUS(r.m.g), e);
    s.nrm = normalize(mix(s.nrm, normalize(n + rN * 1.6), e));
    s.h = mix(s.h, r.m.b * 0.8, e);
    float lip = wall * smoothstep(0.5, 0.56, bare) * (1.0 - e);
    s.alb *= 1.0 - 0.45 * lip;
    s.h = mix(s.h, 0.15, lip * 0.7);
  }
  #endif
  #ifdef TINT
  s.alb = tintTex(s.alb, TINT, 1.0);
  #endif
  #if MAT == 33
    facing(s,p,n);
  #endif
  #if MAT == 26
    float loam = smoothstep(.12,.78,t.m.b);
    s.alb=mix(s.alb*vec3(.95,.68,.46),vec3(.19,.095,.043),.37)*(.79+.49*loam);
    s.ao*=.87+.13*loam;
    s.rough=1.;
  #elif MAT == 22
    s.rough = 1.0;
    s.wet = 0.0;
    // Restrained red heat follows only the image's darkest gaps. The charcoal
    // remains opaque/matte; live flames provide the visible rising motion.
    float gap = 1. - smoothstep(0.0007, 0.0035, dot(t.a, vec3(0.2126, 0.7152, 0.0722)));
    float pulse = 0.92 + 0.08 * sin(uTime * 1.3);
    s.emi = vec3(0.38, 0.012, 0.001) * gap * max(n.y, 0.) * pulse;
  #else
    weather(s, p, n, MOSS);
  #endif
#elif MAT == 31
  // A shallow cistern. Broad damp patches break the reflection of the
  // lamps, with travelling capillary ripples on the standing water.
  vec2 q=p.xz;
  float ripple=sin(21.*q.x+11.*q.y+uTime*.83);
  float wave=sin(17.*q.y-7.*q.x+uTime*1.24+1.8*ripple);
  float silt=texture2D(uNoise,q*.31).r;
  s.alb=mix(vec3(.011,.027,.026),vec3(.037,.052,.039),silt);
  float rim = 0.;
  if (uBasin.w > 0.) {
    float width = uBasin.w > 2.5 ? .12 : .25;
    rim = 1.-smoothstep(0.,width*(.55+.9*silt),poolMargin(p));
  }
  s.alb=mix(s.alb,vec3(.026,.031,.018)*(.58+silt),rim);
  s.wet=1.-.58*rim; s.rough=.16+.085*silt+.43*rim;
  s.nrm=normalize(n+vec3(ripple,.0,wave)*.039*(1.-.77*rim));
#elif MAT == 4
  // Roof: one projection aligned with the slope, tiles running down it.
  // Stable in world space: interpolated normals multiplied by large
  // world coordinates previously stretched tiles into long dark streaks.
  vec3 A = vec3(1,0,0), B = vec3(0,0,1);
  Smp t = sampleSet(tA, tN, tM, p.xz / TILE);
  s.alb = t.a * ALB_K;
  s.ao = t.m.r;
  s.rough = POROUS(t.m.g * ROUGH_K);
  s.nrm = normalize(n + (t.n.x*A + t.n.y*B) * NRM_K);
  s.h = t.m.b;
  weather(s, p, n, MOSS);
#elif MAT == 1
  // Ground: river cobbles in the alleys, Roman basoli surviving on the main
  // lane. Only earth can cover the selected pavement.
  float under = underAt(p);
  vec4 nz = texture2D(uNoise, p.xz*0.03);
  vec4 wear = texture2D(uNoise, p.xz*.13);
  // Break up metre-grid boundaries at two scales in world space, including
  // across mesh and LOD seams. Never displace elevation or the stones' UVs
  // with the route mask. Clamp the reach to protect narrow alleys.
  vec2 drift = clamp(1.40*(nz.gb-.5) + .84*(wear.ra-.5), -.48, .48);
  vec4 tw = townAt(p.xz + drift);
  float street = smoothstep(.15,.83,tw.g+.30*(nz.b-.5)+.36*(wear.b-.5)) * (1.0-under);
  // Pick a single bed. Worn earth widens and thins between the two kinds
  // of stone, exposing their individual crowns along the ragged edge.
  float boundary = tw.r - .30 + .14*(nz.r-.5) + .18*(wear.g-.5);
  bool basalt = boundary > 0. && under < .5;
  float margin = clamp(.19+.35*(nz.a-.5)+.28*(wear.b-.5),.10,.28);
  street *= smoothstep(.035,margin,abs(boundary));
  float mud = 1.0 - street;
  // Preserve broad forms, separate the finer layer by height and wear.
  vec2 warp = p.xz + .22*(nz.rb-.5);
  vec2 warpDx = dFdx(warp), warpDy = dFdy(warp);
  vec2 bedUV = (p.xz + .091*(nz.ra-.5)) / 2.68;
  vec2 mudDx = dFdx(bedUV), mudDy = dFdy(bedUV);
  vec2 grassUV = (p.xz + .10*(nz.gb-.5)) * .418;
  vec2 grassDx = dFdx(grassUV), grassDy = dFdy(grassUV);
  Surf soilSurface = s;
  if (mud > .01 && under < .5) {
    vec4 earth = textureGrad(tEarth,warp/7.04,warpDx/7.04,warpDy/7.04);
    vec3 bed = textureGrad(tA3,bedUV,mudDx,mudDy).rgb;
    vec2 grain = textureGrad(tN3,bedUV,mudDx,mudDy).xy*2.-1.;
    vec3 maps = textureGrad(tM3,bedUV,mudDx,mudDy).rgb;
    float low=.5-maps.b;
    float wash=vBank.y*smoothstep(-.41,-.025,vBank.x+.21*(nz.b-.5)+.14*low);
    float film=wash*smoothstep(-.15,.025,vBank.x+.09*(nz.g-.5)+.07*low);
    float crown=clamp((earth.b-.09)*1.43,0.,1.);
    float root=earth.a;
    float turf=smoothstep(.24,.77,tw.b*(1.-street)-.115+.60*(min(.78,crown)-.5)+.68*(nz.g-.5)+.42*(nz.r-.5)-.16*low)*(1.-wash);
    float edge=4.*turf*(1.-turf);
    float lift=smoothstep(.28,.72,maps.b);
    vec3 clay=mix(vec3(.086,.050,.033),vec3(.23,.155,.094),.25+.57*crown+.18*nz.b);
    vec3 herb=mix(vec3(.052,.052,.022),vec3(.15,.142,.059),.49*nz.r+.51*crown);
    float range=1.-smoothstep(4.,11.,distance(cameraPosition,p));
    float detail=mix(.12,.32,range);
    // Keep the density of the original grass but impose a winter palette.
    vec3 stalk=textureGrad(tGrass,grassUV,grassDx,grassDy).rgb;
    float straw=clamp(dot(stalk,vec3(.9,1.8,.5)),.06,.97);
    vec3 floorTone=mix(clay,herb,turf)*(.61+.56*root+.19*nz.b);
    vec3 soil=mix(bed,vec3(dot(bed,vec3(.31,.56,.13))),.46)*vec3(1.04,.80,.63);
    float seam=max(edge,.62*wash);
    float scatter=(.29+.40*detail+.17*seam)*(1.-.51*turf);
    vec3 pigment=mix(floorTone,soil,scatter);
    pigment*=1.+turf*(.50+detail)*1.38*(straw-.37);
    pigment*=1.+(.29+.48*detail)*(lift-.55);
    float glint=smoothstep(.83,.99,earth.b)*(1.-turf);
    pigment=mix(pigment,vec3(.221,.193,.149)*(.66+.52*lift),.48*glint);
    s.alb=pigment*mix(vec3(1.),vec3(.49,.55,.54),wash);
    s.h=mix(.39+.26*crown,maps.b,.34+.37*detail);
    s.ao=mix(.79+.25*root,maps.r,.37+.4*detail+.1*seam);
    s.rough=mix(.914+.071*maps.g,.70-.33*film,wash);
    s.wet=.17*wash+.55*film;
    vec2 crest=(earth.rg-.5)*(1.46+.5*turf)*(1.-.54*wash);
    vec2 fine=grain*(.32+.72*detail+.16*seam)*(1.-.31*turf);
    s.nrm=normalize(n+vec3(crest.x+fine.x,0.,crest.y+fine.y)*(1.-.47*film));
    // Avoid sampling any stone textures on unpaved ground.
    if (street <= .02) return s;
    soilSurface = s;
  }
  // A touch of parallax offset for the stones close by (single step: no layers).
  vec3 vd = normalize(cameraPosition - p);
  float near = 1.0 - smoothstep(4.0, 9.0, length(cameraPosition - p));
  // Differential settlement bows the borders of paving patches.
  vec2 uv = p.xz + .126*(nz.rb-.5)+.039*(wear.xy-.5);
  // Branch before sampling. A single projection owns colour, relief and
  // roughness together. Derivatives come from the continuous coordinates.
  vec2 dx = dFdx(uv), dy = dFdy(uv);
  Smp paving;
  if (under > .5) {
    paving = sampleSet(tA3, tN3, tM3, uv / 3.15);
  } else if (basalt) {
    NT flags = NT(uv/BASOLI_TILE,vec2(0.),vec2(0.),0.,dx/BASOLI_TILE,dy/BASOLI_TILE);
    if (near > .01) {
      float height = ntGet(tM2,flags,0.).b;
      flags.uv += vd.xz * (height-.5) * (.036/BASOLI_TILE) * near;
    }
    paving = sampleSetNT(tA2,tN2,tM2,flags,0.);
    paving.a *= BASOLI_ALB;
  } else {
    NT ct = NT(uv/TILE,vec2(0.),vec2(0.),0.,dx/TILE,dy/TILE);
    float hc = ntGet(tM,ct,0.).b;
    ct.uv -= vd.xz / max(vd.y, .3) * (hc - .5) * (.03/TILE) * near;
    paving = sampleSetNT(tA,tN,tM,ct,0.);
    vec3 grey = vec3(dot(paving.a,vec3(.3,.55,.15)));
    paving.a = mix(paving.a,grey*vec3(1.02,1.,.95),.55);
  }
  vec3 a = paving.a, nn = paving.n, m = paving.m;
  float bas = basalt ? 1. : 0.;
  // Dark damp umber between the patches of exposed stone. Break up the
  // broad blue sky reflection in places where the mud has dried.
  float soil=smoothstep(.24,.66,nz.b*.57+nz.a*.43);
  vec3 soilTint=mix(vec3(.51,.36,.31),vec3(1.03,.92,.77),soil);
  s.alb=a*mix(soilTint,vec3(.79+.21*soil),bas*smoothstep(.25,.62,m.b));
  s.ao = m.r;
  s.h = m.b;
  s.rough = mix(POROUS(m.g),m.g,bas);
  s.nrm = normalize(n + vec3(nn.x, 0.0, nn.y) * mix(1.4,2.15,bas));
  // Earth, dung and water lie in the gaps between the stones.
  float gap = (1.-smoothstep(.12,.42,m.b));
  s.alb *= 1.0 - 0.4 * gap * (1.-bas);
  basaltFinish(s, bas);
  s.rough = mix(s.rough, 0.8, gap * 0.5);
  float wash = vBank.y * (1.-under) * smoothstep(-.41,-.025,
    vBank.x + .21*(nz.b-.5) + .14*(.5-m.b));
  // Keep water only in broken pools down in the paved joints.
  // Damp earth absorbs colour but has no sky reflection.
  float rain = smoothstep(.58,.79,nz.g+.16*(nz.a-.5));
  float wet = rain*gap*street*(1.-under);
  s.alb *= (1.-.31*wet)*(1.-.11*rain*mud);
  s.rough = mix(s.rough,.52,wet);
  s.nrm = normalize(mix(s.nrm,n,.14+.44*wet));
  s.wet = wet;
  s.alb *= 0.88 + 0.24*nz.b;
  float film = wash * smoothstep(-.15,.025,vBank.x + .09*(nz.g-.5) + .07*(.5-m.b));
  s.alb *= mix(vec3(1.),vec3(.51,.55,.53),wash);
  s.rough = mix(s.rough,.67-.31*film,wash);
  s.wet = max(s.wet,.16*wash+.52*film);
  s.nrm = normalize(mix(s.nrm,n,.38*film));
  // Keep the same earth through the transition. B encodes the gutter on
  // paved stretches, so taper its influence on turf as paving takes over.
  if (mud > .01 && under < .5) {
    float coverage = smoothstep(.02,.99,street + (s.h-soilSurface.h)*street*mud);
    s.alb = mix(soilSurface.alb,s.alb,coverage);
    s.nrm = normalize(mix(soilSurface.nrm,s.nrm,coverage));
    s.polish *= coverage;
    s.rough = mix(soilSurface.rough,s.rough,coverage);
    s.ao = mix(soilSurface.ao,s.ao,coverage);
    s.h = mix(soilSurface.h,s.h,coverage);
    s.wet = mix(soilSurface.wet,s.wet,coverage);
  }
#elif MAT == 6 || MAT == 7 || MAT == 8 || MAT == 11 || MAT == 15 || MAT == 16 || MAT == 17 || MAT == 18 || MAT == 23 || MAT == 24 || MAT == 25 || MAT == 27 || MAT == 28 || MAT == 29 || MAT == 37 || MAT == 38
  smallSurf(MAT, p, n, s);
#elif MAT == 20
  smallSurf(int(vMat + 0.5), p, n, s);
#endif
#if MAT == 12 || MAT == 13 || MAT == 14 || MAT == 19 || MAT == 34
  // A broken tide mark on the lining, steps and submerged column.
  float height = p.y-uBasin.y;
  if (uBasin.w>0. && abs(height)<.5 && all(lessThan(abs(p.xz-uBasin.xz),vec2(12.)))) {
    float d=poolMargin(p);
    float stain=textureLod(uNoise, (p.xz+vec2(.3,-.6)*p.y)*.49,0.).g;
    float dark=(1.-smoothstep(.01,.11+.19*stain,height))
      *smoothstep(-.5,-.22,height)*smoothstep(-.31,-.06,d);
    s.alb*=mix(vec3(1.),vec3(.41,.51,.43),dark);
    s.rough=mix(s.rough,.46,dark);
    s.wet=max(s.wet,.32*dark);
  }
#endif
  return s;
}
`;
