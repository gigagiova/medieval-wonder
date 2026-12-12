// The shared finish for portraits, animal faces and fur. The caller supplies
// linear paint, cavity occlusion, and masks for eyes and hair.
export const portraitLight = /* glsl */ `
        vec3 N=inverseTransformDirection(normal,viewMatrix);
        float facing=abs(dot(normal,normalize(vViewPosition)));
        float tilt=dot(N,normalize(vec3(-.41,.78,.47)));
        float wash=smoothstep(-.48,.54,tilt);
        vec3 hue=mix(vec3(.56,.58,.91),vec3(1.12,1.02,.88),wash);
        vec3 light=hue*(.27+.61*reflectedLight.indirectDiffuse)+.93*reflectedLight.directDiffuse;
        vec3 dye=colour*light;
        float gloss=pow(max(0.,dot(normal,normalize(vec3(-.38,.47,.76)))),14.);
        dye+=vec3(.087,.044,.024)*gloss*(1.-occlusion)*(1.-eyes)*(.42+.39*hair);
        float contour=pow(clamp(1.-facing,0.,1.),2.75);
        vec3 edge=mix(vec3(.035,.008,.004),vec3(.061,.109,.178),smoothstep(-.4,.7,N.y-.54*N.x));
        outgoingLight=dye*(.77+.33*wash)+edge*contour*(1.-.95*occlusion)*(1.-.5*hair);
`;

export const portraitPaint = /* glsl */ `
 float spot(vec2 d,vec2 r) {
   vec2 q=d/r;
   return 1.-smoothstep(0.,1.,dot(q,q));
 }
 vec3 paintEye(vec2 detail, vec2 gaze, vec3 irisTint, vec3 sclera, float slit, float shine) {
   // Physical eye shell in lid space. Keep the corneal highlight off
   // the eyelid and let the upper rim cast a warm, soft shadow.
   vec2 q=(detail-gaze)*vec2(.91,1.);
   float r=length(q);
   float width=clamp(fwidth(r),.12,1.);
   float light=1.-smoothstep(-4.,4.,q.y);
   vec3 iris=mix(vec3(.023,.046,.084),irisTint,light);
   iris*=.92+.1*sin(21.*atan(q.y,q.x)+r*.9);
   iris=mix(iris,vec3(.012,.018,.032),smoothstep(3.7,5.1,r));
   iris=mix(vec3(.004,.003,.009),iris,smoothstep(2.55-width*.45,2.55+width*.45,length(q*vec2(slit,1.))));
   vec3 white=mix(sclera,sclera*vec3(.4625,.256,.204),smoothstep(5.,14.,r));
   vec3 paint=mix(iris,white,smoothstep(5.2-width*.5,5.2+width*.5,r));
   paint*=1.-.72*smoothstep(-1.,4.,detail.y);
   float glint=spot(q-vec2(-1.65,1.75),vec2(1.32,1.17));
   glint+=.6*spot(q-vec2(1.2,2.),vec2(.64));
   return paint + vec3(2.,1.92,1.76)*glint*shine;
 }
 vec3 portraitHair(vec3 normal,vec2 fibres,vec3 pigment,float kind,float shade){
     float sheen=dot(normal,normalize(vec3(-.39,.63,.51)));
     float brush=dot(fibres,vec2(.81,.61));
     float grain=smoothstep(.04,.30,brush);
     vec3 locks=pigment*(.84+brush);
     locks+=pigment*(.17+.30*grain)*smoothstep(.36,.99,sheen);
     if(kind>3.5)locks*=kind<4.5?vec3(.56,.53,.60):vec3(.86,.82,.82);
     locks*=1.-.78*shade;
     locks+=vec3(.038,.025,.019)*grain*smoothstep(-.32,.76,sheen)*(1.-shade);
     return locks;
 }
`;
