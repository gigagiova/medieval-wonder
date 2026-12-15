// The game's opaque HDR buffer survives the AO pass with alpha intact.
// Mark upward beds and steep masonry separately, before the normal map.
// Values above opaque alpha keep unmarked materials (including people,
// foliage and wood) out of both sides of the contact test.
export const contactTag = /* glsl */ `
  if (uContactTags) {
    if (nW.y > .72) gl_FragColor.a = 2.;
    #ifdef CONTACT_MASONRY
      else if (abs(nW.y) < .64) gl_FragColor.a = 3.;
    #endif
  }
`;

// Resolve in the existing full-resolution atmosphere composite. No scene
// redraw, world atlas or extra render target. Distances below are metres.
export const masonryContact = /* glsl */ `
  float jointTap(vec2 uv, vec3 viewPos, float side, vec2 size) {
    if (any(lessThan(uv,vec2(0.))) || any(greaterThanEqual(uv,vec2(1.)))) return 0.;
    ivec2 ij = ivec2(uv*size);
    float other = texelFetch(tDiffuse, ij, 0).a;
    if (abs(other-(2.5+.5*side)) > .06) return 0.;
    // Use the same pixel for the tag, depth and reconstructed position.
    vec2 ndc = (vec2(ij)+.5)*(2./size)-1.;
    float depth = texelFetch(tDepth, ij, 0).r;
    vec4 q = uProjInv*vec4(ndc,depth*2.-1.,1.);
    vec3 d = mat3(uCamWorld)*(q.xyz/q.w-viewPos)*side;
    // A riser must be above the bed. Reject silhouettes, gaps across
    // doorways and other floors even if they coincide in the image.
    float close = 1.-smoothstep(.158,.276,length(d));
    float gap = side > 0. ? length(d.xz) : d.y;
    return close*smoothstep(-.035,.003,d.y)*(1.-smoothstep(.004,.19,gap));
  }

  vec3 shadeJoint(vec4 c, vec3 viewPos, float distanceToEye) {
    float side = c.a < 2.5 ? 1. : -1.;
    if (abs(c.a-(2.5-.5*side)) > .06 || distanceToEye>12.) return c.rgb;
    vec2 size = vec2(textureSize(tDiffuse,0));
    vec2 scale = -.5/(viewPos.z*vec2(uProjInv[0][0],uProjInv[1][1]));
    // Look up from the pavement and down from the upright. The fan
    // catches the sides of drums as well as obliquely receding walls.
    vec2 stepUV = scale*vec2(1.,side);
    // The strongest nearby plane wins. Counting hits produces bands
    // when successive samples drop off the edge of the same surface.
    float joint = 0.;
    for (int i=0; i<4; ++i) {
      float y = .023+.048*float(i);
      joint = max(joint,jointTap(vUv+stepUV*vec2(0.,y),viewPos,side,size));
    }
    for (int i=0; i<2; ++i) {
      vec2 wing = i==0 ? vec2(.048,.017) : vec2(.119,.046);
      joint = max(joint,jointTap(vUv+stepUV*wing,viewPos,side,size));
      joint = max(joint,jointTap(vUv+stepUV*vec2(-wing.x,wing.y),viewPos,side,size));
    }
    if (joint <= 0.) return c.rgb;
    vec3 p = mat3(uCamWorld)*viewPos+uCamWorld[3].xyz;
    vec2 grit = textureLod(uNoise, (p.xz+p.y*vec2(.43,-.71))*.63, 0.).gb;
    float amount = joint*(1.-smoothstep(7.,12.,distanceToEye));
    amount *= .76+.28*grit.x+.2*grit.y;
    // Fine brown-grey dust uses the local illumination. Preserve the
    // original stone pattern, highlights and colour of the light source.
    float luma = dot(c.rgb,vec3(.30,.59,.11));
    vec3 dusty = mix(c.rgb,luma*vec3(1.09,.95,.82),.21);
    return mix(c.rgb,dusty*.46,amount);
  }
`;
