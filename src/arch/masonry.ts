// The baked maps are in linear space. Two normal channels, one pigment
// index and a height channel share the same mip chain. See MASONRY.md.
export const masonryGLSL = /* glsl */ `
#if MAT == 12 || MAT == 32 || MAT == 33
uniform sampler2D uLateres;
#if MAT == 32
  varying vec2 vCourse;
  uniform sampler2D uTufelli;
#elif MAT == 33
  uniform sampler2D uSocle;
#endif

// Wall-aligned projection. On a receding wall the second plane is only
// needed at an oblique turn. Rotate slopes into the same tangent frame.
vec4 laid(sampler2D tex, vec3 p, vec3 n, vec2 size, out vec3 slope, vec3 dx, vec3 dy) {
  vec3 w = abs(n);
  w *= w; w *= w; w *= w;
  w /= dot(w, vec3(1.));
  vec4 t = vec4(0.);
  slope=vec3(0.);
  if(w.x>.003){
    vec4 a=textureGrad(tex,p.zy/size,dx.zy/size,dy.zy/size);
    slope.zy += w.x*(a.rg*2.-1.);
    t+=w.x*a;
  }
  if(w.z>.003){
    vec4 a=textureGrad(tex,p.xy/size,dx.xy/size,dy.xy/size);
    slope.xy += w.z*(a.rg*2.-1.);
    t+=w.z*a;
  }
  if(w.y>.003){
    vec4 a=textureGrad(tex,p.xz/size,dx.xz/size,dy.xz/size);
    slope.xz += w.y*(a.rg*2.-1.);
    t+=w.y*a;
  }
  return t;
}

void facing(inout Surf s, vec3 p, vec3 n){
  vec2 wall=vec2(p.x+.79*p.z,p.y);
  vec4 wash=texture2D(uNoise,wall*.031);
  vec3 grit=texture2D(uNoise,wall*.62+p.zx*.21).rgb-.5;
  vec3 q=p+(wash.rgb-.5)*vec3(.17,.054,.19)+grit*.006;
  // Settlement acts across whole bays, with different dips in the
  // courses beside it. World coordinates carry the beds around turns.
  float settling=.054*sin(p.x*1.36+p.z*1.57+.46*p.y)
    +.033*sin(p.z*2.32-p.x*1.86+.82*p.y)+.012*sin(p.x*4.87+p.z*4.16-p.y)
    +.063*(wash.a-.5);
  q.y+=settling;
  vec3 slope, dx=dFdx(q), dy=dFdy(q);
  // Clay ranges from underfired ochre to dark red, lime is cooler
  // and pale in the sheltered recesses. Units are in linear RGB.
  vec3 lo=vec3(.144,.044,.026), hi=vec3(.51,.221,.095);
  vec3 lime=vec3(.38,.326,.24);
  float amount=1.;
  vec4 t;
  #if MAT == 32
    // Use coordinates on the gallery before it settles on the hill.
    // A damaged brick return steps in and out every second course.
    vec2 uv=vCourse+(wash.rg-.5)*vec2(.082,.024)+grit.xy*.004;
    uv.y+=.61*settling;
    float row=floor(uv.y/.066);
    // Eastern addition beyond the three central windows. Line up
    // the final header beds with the two different spring heights.
    float tooth=.14*mod(row,2.);
    float east=step(24.36+tooth,uv.x);
    float pitch=mix(1.188,.99,east);
    float belt=mod(uv.y-mix(.726,.759,east),pitch);
    float edge=min(belt-mix(.198,.396,east),pitch-belt);
    float corner=min(29.61-abs(uv.x),abs(uv.x-24.36)-.19)-tooth;
    // On the window side, carry the reveals into the wall in teeth.
    float win=clamp(floor((uv.x+27.2)/6.1+.5),0.,5.)*6.1-27.2;
    float jamb=min(max(abs(uv.x-win)-.86-tooth,abs(uv.y-2.67)-.69),
                   max(abs(uv.x-27.25)-.96-tooth,abs(uv.y-3.62)-.54));
    float seam=min(min(edge,corner),min(uv.y-.24,5.13-uv.y));
    if(n.z>.5)seam=min(seam,jamb);
    float panel=smoothstep(-.012,.014,seam+.016*grit.r);
    vec4 brick=texture2D(uLateres,uv/vec2(2.95,2.112));
    vec4 tuf=texture2D(uTufelli,uv/2.22);
    t=mix(brick,tuf,panel);
    t.a-=.22*(1.-smoothstep(.0,.018,abs(seam)));
    lo=mix(lo,vec3(.106,.084,.064),panel);
    hi=mix(hi,vec3(.39,.32,.215),panel);
    vec3 tangent=vec3(n.z,0.,-n.x)*sign(n.z)/max(.1,length(n.xz));
    slope=tangent*(2.*t.r-1.) + vec3(0.,2.*t.g-1.,0.);
  #elif MAT == 33
    float h=p.y-terrainY(p.xz);
    vec3 baseSlope;
    vec4 base=laid(uSocle,q,n,vec2(6.65,3.27),baseSlope,dx,dy);
    // Light limestone headers and darker tuff. Expose the upper
    // river cobble in the hollows of a staggered terminal course.
    float bed=1.-smoothstep(1.18,1.52,h-.95*(wash.r-.5)-.71*(base.a-.45));
    float repair=1.-smoothstep(.056,.107,abs(fract(q.y*.48+.13*wash.b)-.5));
    repair*=smoothstep(.50,.66,wash.g+.11*grit.g)*smoothstep(1.55,2.1,h);
    vec4 tile=laid(uLateres,q,n,vec2(2.83,2.14),slope,dx,dy);
    t=mix(tile,base,bed);
    slope=mix(slope,baseSlope,bed);
    lo=mix(lo,vec3(.145,.123,.088),bed);
    hi=mix(hi,vec3(.555,.494,.375),bed);
    // Fine rubble fills the larger interstices between foundation stones.
    float joint=bed*(1.-smoothstep(.21,.46,base.a));
    lime=mix(lime,mix(vec3(.295,.238,.166),s.alb,.56),bed);
    t.a+=.15*joint;
    slope*=1.-.41*joint;
    amount=max(bed,repair)*(1.-smoothstep(.52,.89,abs(n.y)));
  #else
    t=laid(uLateres,q,n,vec2(2.95,2.112),slope,dx,dy);
    // Offset into the relief at glancing angles, fading with distance.
    vec3 eye=cameraPosition-p;
    float fade=1.-smoothstep(2.,6.,length(eye));
    vec3 view=normalize(eye);
    vec3 along=view-n*dot(n,view);
    vec3 offset=along*((t.a-.54)*.022*fade/max(.47,abs(dot(n,view))));
    if(fade>.001)t=laid(uLateres,q+offset,n,vec2(2.95,2.112),slope,dx,dy);
  #endif
  float crown=smoothstep(.24,.46,t.a);
  vec3 clay=mix(lo,hi,clamp(t.b+.16*(wash.a-.5),0.,1.));
  vec3 alb=mix(lime,clay,crown)*(.74+.37*t.a+.39*grit.g);
  // Discontinuous, worn remnants of lime, with mortar in the low spots.
  float scurf=smoothstep(.63,.8,wash.b+.22*grit.r+.12*(.55-t.a));
  alb=mix(alb,lime,.68*scurf);
  slope=slope*(1.32-.55*scurf)+grit*.28;
  s.alb=mix(s.alb,alb,amount);
  s.h=mix(s.h,clamp(t.a,.06,.96),amount);
  s.ao=mix(s.ao,mix(.63,1.,smoothstep(.1,.54,t.a)),amount);
  s.nrm=normalize(mix(s.nrm,normalize(n+slope-n*dot(n,slope)),amount));
  s.rough=mix(s.rough,.96,amount);
}
#endif
`;
