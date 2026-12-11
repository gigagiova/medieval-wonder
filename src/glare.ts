import * as T from 'three';
import { Pass, FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

// Three downsampled bands of light diffusion. No full-size bloom ping-pong
// chain on tile GPUs. All three bands are combined directly in the HDR scene.
export class Glare extends Pass {
  private levels = [2,4,8].map(()=>new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false}));
  private filter = new T.ShaderMaterial({
    uniforms:{tex:{value:null as T.Texture|null}, first:{value:true}},
    vertexShader: vertex, depthTest:false, depthWrite:false,
    fragmentShader:`varying vec2 vUv; uniform sampler2D tex; uniform bool first;
    vec3 tap(vec2 uv){
      vec3 c=texture2D(tex,uv).rgb;
      if(!first) return c;
      float l=max(c.r,max(c.g,c.b));
      return c * smoothstep(.48,2.1,l) * (1.0/(1.+.24*l));
    }
    void main(){
      vec2 t=.82/vec2(textureSize(tex,0));
      vec3 c=4.*tap(vUv)+tap(vUv+t)+tap(vUv-t)+tap(vUv+vec2(t.x,-t.y))+tap(vUv+vec2(-t.x,t.y));
      gl_FragColor=vec4(c*.125,1.);
    }`
  });
  private add = new T.ShaderMaterial({
    vertexShader:vertex, depthTest:false,depthWrite:false, blending:T.AdditiveBlending,transparent:true,
    uniforms:{a:{value:this.levels[0].texture},b:{value:this.levels[1].texture},c:{value:this.levels[2].texture}},
    fragmentShader:`varying vec2 vUv;uniform sampler2D a,b,c;
      void main(){gl_FragColor=vec4(texture2D(a,vUv).rgb*.09+texture2D(b,vUv).rgb*.16+texture2D(c,vUv).rgb*.28,1.);}`
  });
  private quad = new FullScreenQuad(this.filter);
  constructor(){super();this.needsSwap=false;}
  setSize(w:number,h:number){this.levels.forEach((rt,i)=>rt.setSize(Math.max(1,w>>(i+1)),Math.max(1,h>>(i+1))));}
  render(r:T.WebGLRenderer,_write:T.WebGLRenderTarget,read:T.WebGLRenderTarget){
    this.quad.material=this.filter;
    let input=read;
    for(const rt of this.levels){
      this.filter.uniforms.tex.value=input.texture;
      this.filter.uniforms.first.value=input===read;
      r.setRenderTarget(rt); this.quad.render(r);
      input=rt;
    }
    const clear=r.autoClear;
    this.quad.material=this.add;
    try { r.autoClear=false; r.setRenderTarget(read); this.quad.render(r); }
    finally {r.autoClear=clear;}
  }
  dispose(){this.levels.forEach(r=>r.dispose());this.quad.dispose();this.filter.dispose();this.add.dispose();}
}
const vertex='varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
