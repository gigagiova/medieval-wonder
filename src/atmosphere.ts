// Shared HDR sky radiance. The reflected view from the rivers and the dome
// use the same sunset, including the same drifting cloud deck.
export const eveningSky = /* glsl */`
vec3 evening(vec3 rd) {
  float y = max(rd.y,0.);
  float sun = max(0.,dot(rd,uMoonDir));
  float west = pow(sun,4.);
  float belt = exp(-y*5.);
  vec3 air = mix(vec3(.088,.147,.236),vec3(.54,.48,.43),belt);
  air += vec3(.97,.37,.091)*west*exp(-abs(y-.14)*4.);
  vec2 p=rd.xz/(y+.13)*vec2(.07,.105)+vec2(.00065,.00018)*uTime;
  vec2 q=p+texture2D(uNoise,p*.64).rg*.17;
  vec3 cloud=texture2D(uNoise,q).rgb;
  float detail=texture2D(uNoise,q*3.7-vec2(uTime*.00037,0)).b;
  float cover=.46*cloud.r+.33*cloud.g+.13*cloud.b+.08*detail;
  float thickness=smoothstep(.32,.64,cover)*smoothstep(.018,.2,y);
  vec3 shadow=vec3(.052,.078,.122)+vec3(.108,.095,.12)*belt;
  vec3 rim=vec3(.78,.335,.15)*west*exp(-abs(cover-.429)*18.);
  vec3 light=vec3(1.,.59,.25)*(1.6*pow(sun,37.)+5.0*pow(sun,380.));
  // A low afterglow under a cold bank of cloud, after the sun has set.
  return mix(air*.39+light*.22, shadow*.29, thickness*.98)+rim*.33;
}
`;
