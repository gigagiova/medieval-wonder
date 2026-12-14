import * as T from 'three';
import { rng } from '../builder';
import { inRiverBed } from '../benevento/river-footprint';
import { fastTerrain, field } from '../displace';
import { shared } from '../materials';
import { noiseGLSL, atmosGLSL } from '../shaders';

// A small moving window of perennial grass. Stable metre cells keyed by world
// position, rooted in the same displaced surface as the lanes. The blue
// channel of the occupancy map keeps it off paved routes and cultivated beds.
export function verge(scene:T.Scene, terrain:T.DataTexture, x0:number,z0:number) {
  const {width,height,data}=terrain.image;
  const blades:number[]=[], shades:number[]=[];
  const rand=rng(700);
  for(let j=0;j<13;j++){
    const a=rand()*6.283, r=.28*rand(), h=.56+.44*rand();
    const x=r*Math.cos(a), z=r*Math.sin(a), dx=.011*Math.sin(a), dz=-.011*Math.cos(a);
    blades.push(x-dx,0,z-dz,x+dx,0,z+dz,x+.45*x+.04,h,z+.45*z);
    shades.push(.18,.18,.54+.39*rand());
  }
  const g=new T.InstancedBufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(blades,3));
  g.setAttribute('tone',new T.Float32BufferAttribute(shades,1));
  const offset=new T.InstancedBufferAttribute(new Float32Array(4*2200),4).setUsage(T.DynamicDrawUsage);
  g.setAttribute('root',offset);
  const material=new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:shared,
    vertexShader:`attribute vec4 root; attribute float tone; uniform float uTime;
      varying float shade; varying vec3 wp;
      void main(){
        float d=distance(root.xyz,cameraPosition);
        float tip=position.y;
        vec3 v=position*vec3(.88,root.w,.88);
        v.x+=tip*tip*root.w*(.12*sin(uTime*1.6+root.x+root.z*.5)+.19);
        wp=root.xyz+v*(1.-smoothstep(12.,19.,d));
        shade=tone;
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
      }`,
    fragmentShader:`${noiseGLSL}
      ${atmosGLSL}
      varying vec3 wp; varying float shade;
      void main(){
        vec2 light=worldLight(wp,vec3(0,1,0));
        float dry=texture2D(uNoise,wp.xz*.026).r;
        vec3 c=mix(vec3(.048,.060,.018),vec3(.23,.16,.071),smoothstep(.28,.69,dry));
        c*=shade*(light.y*vec3(.5,.56,.66)+light.x*vec3(.45,.39,.32));
        gl_FragColor=vec4(applyAtmos(c,wp),1.);
      }`
  });
  const mesh=new T.Mesh(g,material);
  mesh.name='Verge'; mesh.frustumCulled=false;
  scene.add(mesh);
  const v=new T.Vector3();
  let cx=Infinity,cz=Infinity;
  return (eye:T.Vector3,under:boolean)=>{
    mesh.visible=!under;
    if(under || Math.hypot(eye.x-cx,eye.z-cz)<2) return;
    cx=Math.floor(eye.x);cz=Math.floor(eye.z);
    let count=0;
    for(let j=cz-21;j<=cz+21;j++) for(let i=cx-21;i<=cx+21;i++){
      const col=Math.floor(i-x0), row=Math.floor(j-z0);
      if(col<0||row<0||col>=width||row>=height||(i-cx)**2+(j-cz)**2>441) continue;
      const k=(row*width+col)*4;
      if(Number(data[k+2])<155 || Number(data[k+1])>100) continue;
      const r=rng((i*73856093)^(j*19349663));
      const patch=.52+.24*Math.cos(i*.61+j*.28)+.24*Math.sin(j*.85-i*.32);
      for(let n=0;n<3 && count<offset.count;n++) {
        if(r()>.91*patch) continue;
        const x=i+r(),z=j+r();
        const rough=Number(data[k+2])===193;
        const height=(.11+r()*.26)*(.4+.8*patch)*(rough?1.75:1);
        if(inRiverBed(x,z)) continue;
        const y=fastTerrain(x,z)+field(x,0,z,'ground',v).y;
        offset.setXYZW(count++,x,y-.046,z,height);
      }
    }
    g.instanceCount=count;
    offset.needsUpdate=true;
  };
}
