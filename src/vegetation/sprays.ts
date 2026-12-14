import * as T from 'three';
import { shared } from '../materials';
import { atmosGLSL, noiseGLSL } from '../shaders';
import type { CoverPlant } from './field';

// Two opaque, depth-writing draws. The outer fans retain the first four
// shoots of the nearby mesh. No alpha cards, textures or per-root matrices.
export function groundSprays(group: T.Group) {
  const material = new T.ShaderMaterial({
    side: T.DoubleSide, uniforms: shared,
    vertexShader: `
      uniform float uTime;
      attribute vec4 root, form;
      attribute vec2 blade;
      varying vec3 wp, pigment;
      void main() {
        float d=distance(cameraPosition,root.xyz);
        float t=position.y, angle=form.x*6.283185;
        mat2 yaw=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
        float woody=step(.7,form.y), fern=step(.25,form.y)-woody;
        float rise=.51+.37*woody+.08*fern;
        float width=.95+.36*woody+.21*fern;
        float fan=1.-smoothstep(5.6,7.5,d)*blade.y;
        float wind=.07*sin(1.6*uTime+root.x*.81+root.z*.52);
        vec2 off=yaw*position.xz*width+vec2(.11+wind,.025)*t*t;
        off+=vec2(.13*form.z-.04,.16*form.w-.08)*t;
        rise*=.72+.36*form.w;
        vec3 v=vec3(off.x,rise*t,off.y);
        wp=root.xyz+v*root.w*fan*(1.-smoothstep(19.,24.,d));
        vec3 straw=mix(vec3(.056,.085,.028),vec3(.22,.147,.058),smoothstep(.22,.76,form.z));
        vec3 green=mix(vec3(.026,.061,.024),vec3(.125,.112,.043),form.z);
        pigment=mix(straw,green,max(woody,fern))*(.94+.55*form.w)*blade.x*(.32+.94*t);
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
      }`,
    fragmentShader: `${noiseGLSL}
      ${atmosGLSL}
      varying vec3 wp, pigment;
      void main(){
        vec2 light=worldLight(wp,vec3(0.,1.,0.));
        vec3 c=pigment*(light.y*vec3(.5,.56,.66)+light.x*vec3(.45,.39,.32));
        gl_FragColor=vec4(applyAtmos(c,wp),1.);
      }`,
  });
  function band(near:boolean, capacity:number) {
    const g=new T.InstancedBufferGeometry();
    const xyz:number[]=[], blade:number[]=[], faces:number[]=[];
    // The first four shoots must match on either side of the 8 m switch.
    // Only the five extra shoots bend and shrink back to the root.
    for(let i=0;i<(near?9:4);i++){
      const steps=i<4?1:2;
      const a=i*2.4, c=Math.cos(a), s=Math.sin(a);
      const reach=.29+.22*Math.sin(1.43*i), height=.87+.31*Math.cos(2.6*i);
      const base=.21+.16*Math.sin(2.1*i+.4);
      for(let j=0;j<=steps;j++){
        const t=j/steps, radius=base+reach*t*t;
        const w=(i<4?.04:.019)*(1-.91*t);
        const k=xyz.length/3;
        for(const sign of [-1,1]){
          xyz.push(c*radius-s*sign*w,height*t*(1.8-(.89+.48*Math.sin(2.14*i))*t),s*radius+c*sign*w);
          blade.push(.93+.16*Math.sin(i)+.12*sign, i<4?0:1);
        }
        if(j) faces.push(k-2,k-1,k,k,k-1,k+1);
      }
    }
    g.setIndex(faces);
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    g.setAttribute('blade',new T.Float32BufferAttribute(blade,2));
    const root=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage);
    const form=new T.InstancedBufferAttribute(new Uint8Array(capacity*4),4,true).setUsage(T.DynamicDrawUsage);
    g.setAttribute('root',root);
    g.setAttribute('form',form);
    const mesh=new T.Mesh(g,material);
    mesh.name=near?'Understory close':'Understory distant';
    mesh.frustumCulled=false;
    mesh.visible=false;
    group.add(mesh);
    let n=0;
    return {
      add(p:CoverPlant) {
        if(n===capacity)return;
        root.setXYZW(n,p.x,p.y,p.z,p.s);
        form.setXYZW(n++,p.yaw/6.29,p.form,p.hue,(p.tint-.77)*2);
      },
      flush() {
        mesh.visible=n>0;
        g.instanceCount=n;
        if(n)for(const a of [root,form]){
          a.clearUpdateRanges();
          a.addUpdateRange(0,n*4);
          a.needsUpdate=true;
        }
        n=0;
        return g.instanceCount;
      }
    };
  }
  return {close:band(true,384), distant:band(false,2688)};
}
