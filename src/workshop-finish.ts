import * as T from 'three';
import { MAT, shared, textureSet, type MatName } from './materials';
import { atmosGLSL, noiseGLSL } from './shaders';

// Local pigments and wear on the Officina fittings only. A separate random
// stream keeps a change in the glaze from moving a pot or changing the lights.
const pigment: Partial<Record<MatName,number>> = {
  limestone:0xb59672, marble:0xd6bda1, brick:0x97472e, block:0x826956,
  rubble:0x645451, plaster:0x897365, slab:0x776356, wood:0x81502f,
  bronze:0xc27335, gilt:0xf8bd62, iron:0x50423e, charcoal:0x221c24,
  clay:0xbe5c31, leek:0x546833, straw:0xa77e41, madder:0xa33726,
  cloth:0x954328, linen:0xcdb080, bone:0xffe1ab, ember:0x591c0b,
};
export function stain(g:T.BufferGeometry, m:MatName, seed:number) {
  const p=g.attributes.position;
  const tint=new T.Color(pigment[m] ?? 0xffffff);
  tint.multiplyScalar(.71+.5*seed);
  const col=new Float32Array(p.count*3);
  const finish=new Float32Array(p.count*2);
  for(let i=0;i<p.count;i++){
    tint.toArray(col,i*3);
    finish[2*i]=MAT[m]; finish[2*i+1]=seed;
  }
  g.setAttribute('color',new T.BufferAttribute(col,3));
  g.setAttribute('finish',new T.BufferAttribute(finish,2));
  return g;
}

// Reuse three resident scans. Position is in the workshop frame so the
// grain follows the boards, even when the whole cathedral is rotated.
export function workshopFinish(map?:T.Texture) {
  const m=new T.MeshStandardMaterial({vertexColors:true,map:map??null});
  m.customProgramCacheKey=()=>map?'officina-paint':'officina';
  m.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,shared,{
      cutStone:{value:textureSet('block').a}, grain:{value:textureSet('wood').a},
      lime:{value:textureSet('plaster').m}
    });
    sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
        attribute vec2 finish;
        varying vec2 vFinish,vPot;
        varying vec3 vLocal, vFace, vWPos;`)
      .replace('#include <project_vertex>',`#include <project_vertex>
        vPot=uv; vFinish=finish; vLocal=position+vec3(7.93,0.,62.98);
        vFace=normal; vWPos=(modelMatrix*vec4(transformed,1.)).xyz;`);
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
      varying vec2 vFinish,vPot;
      varying vec3 vLocal,vFace,vWPos;
      uniform sampler2D cutStone,grain,lime;
      ${noiseGLSL}
      ${atmosGLSL}
      float pocket(vec2 d,vec2 r){vec2 f=d/r;return max(0.,1.-dot(f,f));}
      // Projection weights follow GPU Gems 3, chapter 1, section 1.5.
      vec3 rub(sampler2D tex,vec3 q,vec3 w){
        return texture2D(tex,q.zy).rgb*w.x+texture2D(tex,q.xz).rgb*w.y+texture2D(tex,q.xy).rgb*w.z;
      }
    `)
    .replace('#include <color_fragment>',`#include <color_fragment>
      vec3 p=vLocal,n=normalize(vFace);
      vec3 w=n*n; w*=w; w/=max(.001,dot(w,vec3(1.)));
      int id=int(vFinish.x+.5);
      float seed=vFinish.y;
      bool metal=id==18||id==25||id==7;
      bool stone=id==12||id==13||id==14||id==19||id==34||id==10;
      vec3 field=rub(uNoise,p*.63+seed*.18,w);
      vec3 flake=rub(uNoise,p*3.43,w);
      vec3 tooth=rub(lime,p*1.36,w);
      float dab=field.x*.49+field.y*.28+flake.y*.23;
      float wash=smoothstep(.33,.68,dab);
      float pit=smoothstep(.61,.81,flake.b+.16*(field.b-.5));
      float height=tooth.b*.65+flake.g*.23+field.b*.12;
      float gloss=.86;
      vec3 albedo=diffuseColor.rgb;
      #ifdef USE_MAP
        // A thin, powdery wash. Lose some pigment at the arch and at the sill.
        float border=max(abs(p.x),length(vec2(p.x,max(0.,p.y-1.8))));
        float loss=smoothstep(.54,.83,field.g*.54+flake.b*.41+max(0.,border-.67)*1.34);
        albedo=mix(albedo,vec3(.36,.228,.125),.73*loss);
        albedo*=1.06-.54*smoothstep(.73,.87,border);
      #else
        if(stone){
          vec3 rock=rub(cutStone,p*.97+seed*1.7,w);
          float mottling=dot(rock,vec3(.3,.56,.14));
          albedo*=clamp(.33+3.7*mottling,.27,1.48);
          albedo*=mix(vec3(.57,.58,.69),vec3(1.32,1.18,.96),wash);
          height+=mottling*.62;
          // Under the shelf lips and in the wet bottom course.
          albedo*=.6+.4*smoothstep(.03,.52,p.y+.14*field.y);
        } else if(id==3){
          vec3 timber=rub(grain,p*vec3(1.32,1.22,.58)+seed+.034*field,w);
          float vein=sin((p.x+p.y)*164.+field.r*12.+field.g*6.);
          float groove=smoothstep(.46,.89,vein)*(1.-smoothstep(.004,.025,fwidth(p.x+p.y)));
          albedo*=clamp(.26+timber*5.4,.21,1.91)*(.68+.65*wash-.26*groove);
          height+=timber.r*.57-.08*groove;
        } else if(metal){
          float bloom=smoothstep(.55,.69,dab+.065*field.z);
          if(id==18)albedo=mix(albedo,vec3(.034,.155,.119),bloom*.93);
          albedo*=.7+.65*flake.b;
          gloss=.24+.29*bloom;
          height*=.51;
        } else if(id==17){
          // Pool the slip in uneven streaks. Keep the shoulder and lip lighter.
          float slip=smoothstep(.52,.65,field.r*.5+field.g*.32+flake.r*.18);
          albedo*=mix(vec3(.54,.42,.39),vec3(1.31,1.19,.99),wash);
          albedo=mix(albedo,vec3(.076,.12,.081),slip*step(.69,seed)*.84);
          albedo*=.79+.36*max(n.y,0.);
          gloss=.63-.23*slip;
          height*=.65;
        } else if(id==${MAT.linen}){
          // Worn iron-oxide scallops around the slip bands.
          float mark=abs(vPot.y-.5-.26*sin(75.398*vPot.x+seed*6.));
          albedo*=mix(vec3(.34,.12,.06),vec3(.91,.87,.76),smoothstep(.04,.24,mark+.15*(dab-.5)));
          albedo*=.63+.56*wash;
        } else if(id==15)totalEmissiveRadiance+=vec3(1.6,.175,.009)*(.39+.85*wash);
        else if(id==6)totalEmissiveRadiance+=vec3(.125,.058,.009)*(.4+wash);
      #endif
      float edge=clamp((length(dFdx(n))+length(dFdy(n)))*.84,0.,.32);
      albedo*=clamp(.79+(.46*flake.r)+.35*(tooth.b-.5)-.33*pit+edge,.28,1.53);
      // Deep indirect shadows at the wall returns, beneath ledges and where
      // vessels stand on the boards. Heights are local metres.
      float side=smoothstep(1.02,1.62,abs(p.x));
      float shade=1.-.65*side;
      shade*=.47+.53*smoothstep(.0,.31,p.y);
      shade*=1.-side*.76*pocket(vec2(0.,p.y-1.42),vec2(1.,.23));
      shade*=1.-.65*pocket(p.xy-vec2(0.,.57),vec2(.51,.22))*step(p.z,.65);
      shade*=1.-.87*pocket(p.xz-vec2(0.,.36),vec2(.32,.32))*step(p.y,.819);
      shade*=1.-.84*pocket(p.xz-vec2(-1.045,.77),vec2(.25,.26))*step(p.y,.806);
      shade*=1.-.7*pocket(p.xy-vec2(-1.04,1.38),vec2(.58,1.52))*step(p.z,.21);
      if(side>0.) {
        float shelf=min(abs(p.y-1.47),abs(p.y-1.925)+step(p.x,0.));
        if(stone) shade*=1.-side*.88*exp(-shelf*10.);
        // Jar bases and the narrow shadow around their feet.
        if(id==3||id==17||metal) {
          float base=min(abs(p.y-1.54),abs(p.y-1.995)+step(p.x,0.));
          shade*=1.-.79*exp(-base*25.)*smoothstep(1.12,1.31,abs(p.x));
        }
      }
      // Soot gathers on the left return, particularly above the furnace.
      if(stone) {
        float soot=pocket(p.xz-vec2(-1.46,.65),vec2(.36,.84));
        albedo*=1.-soot*smoothstep(.59,1.83,p.y)*(.48+wash*.4);
        shade*=1.-.7*smoothstep(2.32,3.4,p.y);
      }
      diffuseColor.rgb=albedo;
    `)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=gloss;')
    .replace('#include <metalnessmap_fragment>','float metalnessFactor=metal ? .66 : 0.;')
    .replace('#include <normal_fragment_maps>',`
      // Surface-gradient bump mapping, Mikkelsen 2010. Bound the slope when
      // distant cracks collapse to less than one screen pixel.
      vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
      vec3 r1=cross(dy,normal),r2=cross(normal,dx);
      float det=dot(dx,r1);
      vec3 slope=(r1*dFdx(height)+r2*dFdy(height))*sign(det)/max(1.e-8,abs(det));
      normal=normalize(normal-clamp(slope*(stone ? .0056 : .0028),vec3(-.4),vec3(.4)));
    `)
    .replace('#include <opaque_fragment>',`
      // The stove is enclosed on three sides. Stop its light bleaching the
      // objects above the capstone. Cool sky fill reaches in from the slit.
      float high=smoothstep(.82,2.85,p.y);
      float slit=max(0.,dot(n,normalize(vec3(.78,.92,.31))));
      float sky=slit*(.35+high*.81)*(.94+.26*field.g);
      vec3 view=normalize(vViewPosition);
      float grazing=pow(1.-max(0.,dot(normal,view)),3.);
      vec3 fill=vec3(.108,.21,.38)*sky;
      vec3 lit=reflectedLight.directDiffuse+.32*reflectedLight.indirectDiffuse;
      vec3 spark=reflectedLight.directSpecular+reflectedLight.indirectSpecular*.36;
      lit*=1.-.78*smoothstep(.75,.9,p.y)*pocket(p.xz-vec2(-1.045,.77),vec2(.53,.54));
      vec3 warm=lit*vec3(1.,.86,.78);
      vec3 dark=vec3(.036,.032,.067)+fill;
      vec3 body=albedo*dark*shade+warm*(.135+.865*shade);
      body+=vec3(.069,.142,.209)*grazing*sky*(metal ? .45 : .31);
      if(metal){
        float band=smoothstep(.63,.95,abs(reflect(-view,normal).y)+.17*flake.g);
        body*=vec3(1.,.77,.45);
        body+=mix(vec3(.009,.007,.006),vec3(.36,.20,.064),band)*(.41+wash)*albedo;
      }
      outgoingLight=body+totalEmissiveRadiance+spark*(metal ? .87 : .14);
      #include <opaque_fragment>`)
    .replace('#include <fog_fragment>','gl_FragColor.rgb = applyAtmos(gl_FragColor.rgb,vWPos);');
  };
  return m;
}

// The basin is only half a metre across. Reflect the painted niche and its
// two banks of tapers analytically, without rendering a second camera.
export function basinSurface() {
  const phase={value:0};
  const material=new T.ShaderMaterial({
    uniforms:{phase},
    vertexShader:`
      varying vec2 water;
      varying vec3 eye;
      void main(){
        water=position.xy;
        vec4 mv=modelViewMatrix*vec4(position,1.);
        eye=-mv.xyz*mat3(modelViewMatrix);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      varying vec2 water;
      varying vec3 eye;
      uniform float phase;
      void main(){
        vec2 slope=vec2(0.);
        for(int i=0;i<4;i++){
          float t=fract(phase+.25*float(i));
          vec2 d=water-vec2(i==0||i==2 ? -.076 : .063,.098);
          float r=length(d);
          slope+=.11*normalize(d+vec2(.00001))*cos(152.*r-t*92.)*
              exp(-abs(r-t*.61)*31.)*(1.-t);
        }
        vec3 dir=reflect(-normalize(eye),normalize(vec3(slope,1.)));
        // The reflected gold band breaks up where the drops land.
        vec2 q=water+.36*dir.xy+1.25*slope;
        float band=smoothstep(.03,.56,dir.y);
        vec3 col=mix(vec3(.009,.011,.015),vec3(.013,.043,.046),band);
        float stripe=abs(q.y-.32+.23*q.x*q.x);
        col+=vec3(.23,.069,.012)*exp(-stripe*48.)*band;
        col+=vec3(.32,.59,.73)*smoothstep(.017,.122,length(slope));
        for(int i=0;i<2;i++){
          float s=i==0 ? 1. : -1.;
          vec3 candle=normalize(vec3(vec2(s*.56,.17)-water,.23));
          float glint=abs(q.x-s*.151+.011*sin(q.y*72.));
          col+=vec3(1.03,.44,.084)*exp(-glint*87.-abs(q.y-.37)*8.)*band;
          col+=vec3(2.,.91,.19)*pow(max(0.,dot(dir,candle)),60.);
        }
        float rim=smoothstep(.237,.262,length(water));
        col+=vec3(.42,.212,.072)*rim*max(0.,dir.y);
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  return {material,phase};
}
