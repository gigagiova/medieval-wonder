import * as T from 'three';
import { folds } from './pattern';

// Keep yarn detail on the original cutting pattern. The scan supplies the
// fibres, and the scene lights determine the value of both fabric and trim.
const border = /* glsl */ `
  uniform sampler2D uFolds;
  varying vec3 vFold;
  uniform vec3 uThread;
  uniform vec3 uGround;
  uniform vec3 uCut;
  varying vec4 vTailor;
  float rule(float d,float w,float aa) {
    return 1.-smoothstep(w-aa,w+aa,abs(d));
  }
`;
const ornament = /* glsl */ `
  // Differentiate the periodic coordinates before atan to avoid a
  // false coarse mip and a tangent flip along the stitched seam.
  vec2 tangentU=vec2(vFold.y,-vFold.x)*.159154943;
  vec2 dx=vec2(dot(dFdx(vFold.xy),tangentU),dFdx(vFold.z));
  vec2 dy=vec2(dot(dFdy(vFold.xy),tangentU),dFdy(vFold.z));
  vec2 pattern=vec2(atan(vFold.x,vFold.y)*.159154943+.5/256.,vFold.z);
  vec3 folded=textureGrad(uFolds,pattern,dx,dy).rgb;
  float hasBake=step(.0001,vFold.z);
  vec2 slope=(folded.xy-128./255.)*2.04*hasBake;
  float cavity=mix(1.,folded.b,hasBake);
  // Muted earth pigments. Preserve the scanned yarn's local value.
  float value=dot(diffuseColor.rgb,vec3(.29,.59,.12));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(value)*vec3(1.08,.99,.91),.06);
  float zone=vTailor.w;
  // Dull the dye where the skirt picks up dust at ground level.
  if(abs(zone-1.)<.1 || abs(zone-6.)<.1){
    float dust=(1.-smoothstep(.14,.39,vFab.y))*smoothstep(.17,.78,texture2D(uNoise,vFab.xz*3.+vFab.y*4.).b);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.106,.074,.048),.38*dust);
  }
  float sector=atan(vTailor.x,vTailor.y)*.159154943;
  float repeats=zone<1.5?(vFab.y>1.32?21.:60.):zone<2.5?15.:zone<3.5?46.:28.;
  vec2 uv=vec2(sector*repeats,vTailor.z);
  // Small self-coloured lozenges in figured wool, fading out before
  // they alias. Stay in the cutting pattern as the wearer turns.
  vec2 loom=vec2(sector*24.,vFab.y*19.);
  vec2 weaveAA=fwidth(loom);
  if(uCut.z>.5 && uCut.y>2.5 && abs(zone-1.)<.1 && vTailor.z>0.) {
    vec2 cell=abs(fract(loom)-.5);
    float weft=max(weaveAA.x,weaveAA.y);
    float motif=rule(cell.x+cell.y-.32,.043,max(.02,weft*.6))+.6*rule(length(cell),.085,max(.02,weft*.4));
    diffuseColor.rgb*=1.+(motif-.24)*(1.-smoothstep(.13,.44,weft))*.29;
  }
  float band=uCut.y>2.5?.81:uCut.y>1.5?.59:.31;
  if(abs(zone-3.)<.1)band=uCut.y>1.5?.84:.46;
  if(abs(zone-1.)<.1 && vFab.y>1.32)band=.56;
  if(abs(zone-5.)<.1)band=1.;
  uv.y/=band;
  vec2 blur=fwidth(uv);
  float px=max(.00035,length(fwidth(vFab.xy)));
  float aa=max(.007,blur.y*.48);
  float visible=1.-smoothstep(.18,.64,max(blur.x,blur.y));
  vec3 cloth=diffuseColor.rgb;
  vec3 thread=mix(cloth,uThread,.74);
  if(abs(zone-9.)<.1){
    // A continuous winding on each shin. Differentiate the circular
    // coordinate before wrapping so the rear seam lights like the front.
    float hand=sign(vFab.x);
    vec2 around=vec2(vTailor.y,-vTailor.x)*.159154943*hand;
    dx=vec2(0.,dFdx(vTailor.z)-dot(around,dFdx(vTailor.xy)));
    dy=vec2(0.,dFdy(vTailor.z)-dot(around,dFdy(vTailor.xy)));
    float lap=fract(vTailor.z-hand*sector);
    float detail=1.-smoothstep(.12,.42,length(vec2(dx.y,dy.y)));
    float crease=rule(lap-.39,.036,.082);
    float lip=rule(lap-.52,.052,.075);
    cavity=1.-.49*crease*detail;
    diffuseColor.rgb*=1.+(.16*lip-.24*crease)*detail;
    slope.y=(.26*rule(lap-.30,.056,.083)-.48*rule(lap-.46,.042,.068))*detail;
  } else if(abs(zone-7.)<.1){
    // Hand-closed heel and a narrow line of saddle stitching. Measure
    // from the last so the stitches stay fixed as the foot flexes.
    float row=vTailor.z;
    float side=abs(sector)*32.;
    float grain=max(.02,fwidth(row));
    float seam=rule(side-15.95,.14,max(.03,fwidth(side)));
    float bite=rule(row-5.8,.135,grain*.52);
    float dash=smoothstep(-.4,.1,sin(6.283185*sector*84.));
    float toeWear=smoothstep(.157,.21,vFab.z)*smoothstep(4.,8.,row);
    diffuseColor.rgb*=1.+.21*toeWear-.39*seam*smoothstep(4.,6.,row);
    diffuseColor.rgb+=uThread*.105*bite*dash*(1.-smoothstep(.25,1.3,grain));
  } else if(zone>.5 && zone<6.5 && uv.y<1.5){
    float seam=abs(uv.y-.5);
    float edge=rule(seam-.357,.038,aa);
    float dash=smoothstep(-.7,-.15,sin(uv.x*25.13274));
    if(abs(zone-5.)<.1) {
      diffuseColor.rgb+=thread*edge*dash*visible*.36;
    } else {
      float braid=rule(abs(fract(uv.x)-.5)*.8+seam-.25,.052,max(aa,blur.x*.44));
      float chevron=abs(fract(uv.x)-.5)*2.;
      float linked=rule(seam-abs(chevron-.5)*.44,.045,max(aa,blur.x*.55));
      float interlace=uCut.x<.46?linked:braid;
      float detail=edge*(.44+.56*dash)+(uCut.y>1.5?interlace*.98:0.);
      if(abs(zone-3.)<.1 && uCut.y>.5){
        detail+=.46*linked;
        thread=mix(thread,vec3(.47,.265,.116),.27);
      }
      vec3 facing=mix(cloth*.52,uGround,.22);
      vec3 yarn=mix(facing,thread,clamp(detail*visible,0.,1.));
      diffuseColor.rgb=mix(cloth,yarn,rule(seam,.5,aa)*(uCut.y>1.5?.98:.72));
    }
  }
  if(uCut.z<.5 && abs(zone-1.)<.1 && vFab.y>1.35 && vTailor.z<.16){
    float roll=rule(vTailor.z-.061,.062,aa*.3);
    diffuseColor.rgb=mix(cloth*.58,cloth*.8+uThread*.15,roll);
  }
  if(uCut.z<.5 && abs(zone-1.)<.1 && vFab.z>.05) {
    float y=smoothstep(1.30,1.315,vFab.y)*smoothstep(.13,.26,vTailor.z);
    float opening=mix(.0009,.005,smoothstep(1.32,1.46,vFab.y));
    float slit=rule(vFab.x,opening,px);
    float facing=rule(vFab.x,opening+.007,px);
    float threadLine=rule(abs(vFab.x)-opening-.004,.00085,px)*smoothstep(-.4,.3,sin(780.*vFab.y));
    vec3 seam=mix(cloth,cloth*.64+thread*threadLine*.66,facing);
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(seam,.21*cloth,slit),y*facing);
    if(uCut.y>.5 && uCut.y<1.5) {
      vec2 patchPos=vFab.xy-vec2(uCut.x>.5?-.107:.102,.702+uCut.x*.092);
      patchPos.x+=patchPos.y*(uCut.x-.27)*.52;
      vec2 seam=abs(patchPos)-vec2(.029,.039);
      float gap=max(seam.x,seam.y);
      float hem=rule(gap+.004,.0012,px)*smoothstep(-.1,.23,sin(795.*(patchPos.x+patchPos.y)));
      vec3 darn=cloth*.71+uGround*.26+thread*hem*.34;
      diffuseColor.rgb=mix(diffuseColor.rgb,darn,1.-smoothstep(-px,px,gap));
    }
  }
  roughnessFactor=max(roughnessFactor,.94);
`;

export function woven(
  m: T.MeshStandardMaterial,
  cloth: { female: boolean; seed: number; trim: number; finish: string; over: number },
) {
  const draw = m.onBeforeCompile,
    key = m.customProgramCacheKey();
  m.onBeforeCompile = (shader, renderer) => {
    draw.call(m, shader, renderer);
    shader.uniforms.uFolds = { value: folds };
    shader.uniforms.uCut = {
      value: new T.Vector3(cloth.seed, ['plain', 'work', 'braid', 'court'].indexOf(cloth.finish), Number(cloth.female)),
    };
    shader.uniforms.uThread = { value: new T.Color(cloth.trim).multiplyScalar(0.82) };
    shader.uniforms.uGround = { value: new T.Color(cloth.over).multiplyScalar(0.53) };
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute vec3 foldUV; varying vec3 vFold; attribute vec4 tailor; varying vec4 vTailor; attribute vec3 drape, drapeNormal;',
      )
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTailor=tailor; vFold=foldUV;')
      .replace('#include <skinning_vertex>', '#include <skinning_vertex>\ntransformed+=drape;')
      .replace('#include <skinnormal_vertex>', '#include <skinnormal_vertex>\nobjectNormal+=drapeNormal;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + border)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + ornament)
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        {
          vec3 r1=cross(dFdy(-vViewPosition),normal);
          vec3 r2=cross(normal,dFdx(-vViewPosition));
          vec3 tangent=r1*dx.x+r2*dy.x;
          vec3 warp=r1*dx.y+r2*dy.y;
          normal=normalize(normal+faceDirection*(slope.x*tangent/max(length(tangent),1.e-10)
                                    +slope.y*warp/max(length(warp),1.e-10)));
        }`,
      )
      // The garment batches all dyes as vertex colours on one white
      // material. Three otherwise uses that white for every fibre highlight.
      .replace(
        '#include <lights_physical_fragment>',
        `#include <lights_physical_fragment>
        #ifdef USE_SHEEN
          material.sheenColor *= diffuseColor.rgb * (.48 * cavity);
        #endif`,
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        reflectedLight.indirectDiffuse*=mix(.68,1.22,cavity);
        reflectedLight.directDiffuse*=.84+.16*cavity;
        reflectedLight.indirectSpecular*=cavity;
      `,
      );
  };
  m.customProgramCacheKey = () => key + '-draped-wool';
}
