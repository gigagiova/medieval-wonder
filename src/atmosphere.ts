// Shared HDR night sky for the dome and both rivers. Use the same direction
// for the moon, its reflection and the key light on the masonry.
export const eveningSky = /* glsl */`
vec3 evening(vec3 rd) {
  float y = max(rd.y,0.);
  float facing = max(0.,dot(rd,uMoonDir));
  float d2 = 2.*(1.-facing);
  float halo = 1./(1.+10.*d2);
  float belt = exp(-y*5.);
  vec3 air = mix(vec3(.009,.013,.064),vec3(.025,.145,.185),belt);
  air += vec3(.095,.39,.32)*halo + vec3(.27,.46,.29)*exp(-d2*21.);

  // Stereographic projection preserves local angles all the way down to
  // the horizon. No grazing-angle plane stretch or radial domain warp.
  // https://mathworld.wolfram.com/StereographicProjection.html
  vec2 p = rd.xz * (.86 / (1. + y)) + vec2(.00073,.00031)*uTime;
  vec3 deck = texture2D(uNoise,p).rgb-.5;
  vec2 q = mat2(.8,.6,-.6,.8)*p;
  vec3 billow = texture2D(uNoise,2.61*q+vec2(.27,.39)).rgb-.5;
  vec3 wisp = texture2D(uNoise,7.27*p-vec2(uTime*.00084,.21)).rgb-.5;
  float lumps = dot(billow,vec3(.21,.115,.065)) + dot(wisp,vec3(.078,.041,.023));
  float cover = .5 + dot(deck,vec3(.46,.255,.135)) + lumps;
  // Leave a break in the bank, with wisps crossing the lower limb.
  cover -= .173*exp(-d2*10.)*smoothstep(.15,.36,y);
  float horizon = smoothstep(.01,.16,y);
  float thickness = smoothstep(.34,.525,cover)*horizon;
  float fold = smoothstep(-.14,.19,.46*deck.g+.24*deck.b+.34*deck.r+1.45*lumps);
  vec3 base = mix(vec3(.034,.036,.11),vec3(.003,.005,.023),fold);
  base += vec3(.008,.026,.047)*belt;
  vec3 rim = vec3(.013,.039,.079)+vec3(.12,.37,.28)*halo;
  float edge = exp(-abs(cover-.405)*27.)*horizon;

  // A deliberately oversized moon. Sample the lunar markings in a fixed
  // tangent frame only on the disc, independent of cloud movement.
  float disc = 1.-smoothstep(.0162,.0176,d2);
  if (disc > 0.) {
    vec3 side = normalize(cross(uMoonDir,vec3(0.,1.,0.)));
    vec2 uv = vec2(dot(rd,side),dot(rd,cross(side,uMoonDir))) * 7.7;
    vec3 rock = textureLod(uNoise,uv*.31+.46,0.).rgb;
    float sea = smoothstep(.445,.595,dot(rock,vec3(.56,.30,.14)));
    vec3 moon = vec3(2.5,2.68,1.49) * (1.-.51*sea) * (1.-.24*dot(uv,uv));
    air = mix(air,moon,disc);
  }
  return mix(air,base,thickness) + rim*edge;
}
`;

// Identical background on the dome and behind a fading silhouette. The
// fullscreen pass supplies the actual eye, not its orthographic camera.
export const distantSky = /* glsl */ `
vec3 skyRadiance(vec3 rd, vec3 eye) {
  float path = uFogK.w * mix(1., .4, smoothstep(0., .5, rd.y));
  return applyAtmosFrom(evening(rd), eye + rd * path, eye);
}
`;
