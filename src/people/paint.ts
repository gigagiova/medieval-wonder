import { stock, paperGLSL } from './paper';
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
    shader.uniforms.uPaper = { value: stock };
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\n' + paperGLSL);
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
      // Broken half-tones on the shadow side of the turning plane.
      float grainAxis=grain.x*58.-grain.y*89.+tooth.x*2.;
      float nib=1.-smoothstep(.09,.26,abs(fract(grainAxis)-.5));
      float marks=(1.-smoothstep(.16,.51,fwidth(grainAxis)))*nib*tooth.z;
      float plane=smoothstep(-.095,.21,cut+stroke*.38);
      float glaze=smoothstep(.47,.82,cut+stroke*.23);
      vec3 sky=reflectedLight.indirectDiffuse;
      vec3 bounce=sky*mix(vec3(.29,.41,.67),vec3(1.32,1.18,1.04),plane);
      bounce+=sky*(.51*glaze+.36*stroke);
      float grey=dot(sky,vec3(.28,.61,.11));
      bounce+=grey*vec3(.15,.28,.48)*(1.-plane);
      vec3 key=reflectedLight.directDiffuse;
      vec3 light=key*(1.09+.12*stroke)+bounce;
      float shade=1.-smoothstep(.19,.44,grazing);
      // Reserve the light-facing contour for a narrow broken stroke.
      float rim=smoothstep(.39,.88,grazing+.12*stroke)*smoothstep(.02,.89,cut);
      vec3 edge=(grey+sky)*vec3(.67,1.12,1.58)+key*.53;
      vec3 pigment=outgoingLight-sky-key+light;
      // Let the key-facing edge catch light. Reserve a broken ink
      // edge for grazing surfaces turned away from the key.
      float edgeWidth=fwidth(grazing);
      float contour=smoothstep(.56,.86,grazing+min(.18,edgeWidth*.56)+stroke*.21);
      pigment*=.83+.17*shade;
      pigment*=1.-(.59*contour+.31*marks)*(1.-.84*plane);
      pigment+=rim*edge*${surface === 'wool' ? '1.53' : '.71'};
      ${surface === 'wool' ? '' : 'pigment=mix(outgoingLight,pigment*vec3(1.09,1.,.86),.77);'}
      ${
        surface === 'face'
          ? `// Preserve the middle values in a painted face, especially
      // around the eyelids. Use soft indirect light and keep the live key.
      vec3 soft = diffuseColor.rgb * (.45 + .38*max(nw.y,0.));
      pigment = mix(outgoingLight,pigment,.24) + soft * (.36+.18*cover);`
          : ''
      }
      vec3 contourLight=mix(vec3(.015,.035,.065),vec3(.091,.205,.298),smoothstep(-.34,.72,nw.y-.56*nw.x));
      pigment+=contourLight*pow(clamp(grazing,0.,1.),3.1);
      outgoingLight=onPaper(max(vec3(0.),pigment),p,1.-grazing,${surface === 'wool' ? '.46' : '.18'});
    }
    #include <opaque_fragment>`,
    );
  };
  m.customProgramCacheKey = () => key + '-paint-' + surface;
}
