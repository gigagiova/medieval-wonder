import type { MeshStandardMaterial } from 'three';

// Group diffuse values into cool half-tones and warm lit facets, with a
// broken dry edge in the transition. Marks live on the original pattern
// or the portrait, so neither the camera nor the moving cloth swims in them.
export function paint(m: MeshStandardMaterial, surface: 'wool' | 'face' | 'skin') {
  const draw = m.onBeforeCompile,
    key = m.customProgramCacheKey();
  const coord = surface === 'wool' ? 'vFab' : surface === 'face' ? 'vPortrait*.001' : 'vBindPaint';
  m.onBeforeCompile = (shader, renderer) => {
    draw.call(m, shader, renderer);
    if (surface === 'skin') {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vBindPaint;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBindPaint=position;');
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vBindPaint;',
      );
    }
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      /* glsl */ `
    {
      vec3 p=${coord};
      vec3 n=normalize(mix(nonPerturbedNormal,normal,.42));
      vec3 nw=inverseTransformDirection(n,viewMatrix);
      vec3 viewDir=normalize(vViewPosition);
      float grazing=1.-abs(dot(n,viewDir));
      float cut=dot(nw,uMoonDir)*.64+nw.y*.52;
      vec2 grain=vec2(p.x+.61*p.z,p.y)*${surface === 'wool' ? '1.' : '2.4'};
      vec3 tooth=texture2D(uNoise,vec2(grain.x*.87+grain.y*.49,grain.y*4.3-grain.x*2.07)).rgb;
      float stroke=(tooth.b-.5)+.55*(tooth.r-.5);
      float plane=smoothstep(-.14,.27,cut+stroke*.24);
      float glaze=smoothstep(.47,.82,cut+stroke*.23);
      vec3 sky=reflectedLight.indirectDiffuse;
      vec3 bounce=sky*mix(vec3(.38,.52,.82),vec3(1.19,1.14,1.04),plane);
      bounce+=sky*(.47*glaze+.24*stroke);
      float grey=dot(sky,vec3(.28,.61,.11));
      bounce+=grey*vec3(.15,.28,.48)*(1.-plane);
      vec3 key=reflectedLight.directDiffuse;
      vec3 light=key*(1.09+.12*stroke)+bounce;
      float shade=1.-smoothstep(.19,.44,grazing);
      // Reserve the light-facing contour for a narrow broken stroke.
      float rim=smoothstep(.39,.88,grazing+.12*stroke)*smoothstep(.02,.89,cut);
      vec3 edge=(grey+sky)*vec3(.67,1.12,1.58)+key*.53;
      vec3 pigment=outgoingLight-sky-key+light;
      pigment*=.81+.19*shade;
      pigment+=rim*edge*${surface === 'wool' ? '1.53' : '.71'};
      ${surface === 'wool' ? '' : 'pigment=mix(outgoingLight,pigment*vec3(1.09,1.,.86),.77);'}
      outgoingLight=max(vec3(0.),pigment);
    }
    #include <opaque_fragment>`,
    );
  };
  m.customProgramCacheKey = () => key + '-paint-' + surface;
}
