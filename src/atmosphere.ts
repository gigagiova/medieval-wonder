// Shared HDR sky radiance. The reflected view from the rivers and the dome
// use the same sunset, including the same drifting cloud deck.
export const eveningSky = /* glsl */`
vec3 evening(vec3 rd) {
  float y = max(rd.y,0.);
  float sun = max(0.,dot(rd,uMoonDir));
  float west = pow(sun,3.);
  float belt = exp(-y*5.);
  vec3 air = mix(vec3(.016,.039,.135),vec3(.16,.265,.395),belt);
  // A wedge of last light against a high, wind-sheared cloud bank.
  float horizon=exp(-abs(y-.135)*4.25);
  air+=vec3(2.15,.39,.039)*west*horizon;
  vec2 p=rd.xz/(y+.18)*vec2(.093,.146)+vec2(.00065,.00018)*uTime;
  vec2 flow=texture2D(uNoise,p*.75).rg-.5;
  vec2 q=p+.22*vec2(flow.y,-flow.x);
  vec3 cloud=texture2D(uNoise,q).rgb;
  float detail=texture2D(uNoise,q*3.7-vec2(uTime*.00037,0)).b;
  float cover=.49*cloud.r+.32*cloud.g+.12*cloud.b+.07*detail;
  float thickness=smoothstep(.382,.568,cover)*smoothstep(.012,.14,y);
  vec3 shadow=mix(vec3(.019,.033,.092),vec3(.133,.043,.109),west);
  vec3 silver=mix(vec3(.054,.211,.34),vec3(1.47,.38,.046),west);
  float curl=exp(-abs(cover-.446)*24.);
  vec3 light=vec3(1.,.53,.15)*(1.9*pow(sun,33.)+5.0*pow(sun,380.));
  return mix(air*.54+light*.32,shadow*.32,thickness*.97)+silver*curl*(.1+.36*horizon);
}
`;
