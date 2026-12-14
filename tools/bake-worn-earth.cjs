// Offline, tileable 7.04-m relief. Uncoloured linear RGBA. No runtime noise generation.
const N=320,step=7.04/N, pixels=Buffer.alloc(N*N*4), h=new Float32Array(N*N),c=new Float32Array(N*N);
const clamp=t=>Math.max(0,Math.min(1,t));
function hash(i,j){
 let h=Math.imul(i,73856093)^Math.imul(j,19349663)^22891;
 h=Math.imul(h^h>>>16,0x7feb352d);h=Math.imul(h^h>>>15,0x846ca68b);return ((h^h>>>16)>>>0)/2147483648-1;
}
function noise(x,y,k){
 const u=(2+x)*k,v=(2+y)*k,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;
 const s=a*a*(3-2*a),t=b*b*(3-2*b),lo=i%k,hi=(i+1)%k,z=j%k,w=(j+1)%k
 return (1-t)*((1-s)*hash(lo,z)+s*hash(hi,z))+t*((1-s)*hash(lo,w)+s*hash(hi,w));
}
function index(x,z){return ((z+N)%N)*N+(x+N)%N}
for(let j=0;j<N;j++)for(let i=0;i<N;i++){
 const x=i/N,z=j/N,u=x+.026*noise(x,z,5)+.006*noise(x,z,19),v=z+.023*noise(z+.4,x,7)+.004*noise(z,x,22)
 const wide=noise(u,v,5),lobe=noise(v+.41,u,11),fold=noise(u+.17,v,22),grain=noise(u,v+.55,35),crumb=noise(v,u,64),tip=noise(x,z,117)
 const k=index(i,j)
 h[k]=.041*wide+.028*lobe+.012*fold+.006*grain+.0025*crumb+.0017*tip
 c[k]=clamp(.5+.22*wide+.23*lobe+.09*fold+.09*grain+.105*crumb+.1*tip)
}
// Embed shallow, smooth limestone fragments in the signed relief. The
// brightest range of the body channel is reserved for their material.
for(let k=0;k<N*N;k++)c[k]=.09+.7*c[k]
for(let i=0;i<49;i++){
 const px=N*(1+hash(i,1045))/2, pz=N*(1+hash(i,2709))/2
 const a=hash(i,48)*Math.PI,cos=Math.cos(a),sin=Math.sin(a),scale=(1+hash(i,130))/2
 const rx=1.34+scale**2*2.6,rz=rx*(.66+.21*hash(i,134))
 for(let j=-6;j<=6;j++)for(let t=-6;t<=6;t++){
  const x=Math.floor(px)+t,z=Math.floor(pz)+j
  const u=((x-px)*cos+(z-pz)*sin)/rx,v=((x-px)*sin-(z-pz)*cos)/rz
  const r=u*u+v*v+.062*hash(x,z)
  if(r>=1.36)continue
  const k=index(x,z), body=clamp(1-r)
  h[k]+=.008*rx*Math.sqrt(body)-.003*clamp(1-Math.abs(r-1)*3)
  c[k]=c[k]*(1-clamp(body*3))+.998*clamp(body*3)
 }
}
for(let j=0;j<N;j++)for(let i=0;i<N;i++){
 const k=index(i,j),y=h[k],read=(x,z)=>h[index(i+x,j+z)]
 let shade=0
 for(const r of [2,5,12])shade+=(4*y-read(r,0)-read(-r,0)-read(0,r)-read(0,-r))/(4*r*step)
 const vals=[.5+(read(-1,0)-read(1,0))/(2*step),.5+(read(0,-1)-read(0,1))/(2*step),c[k],.54+shade*1.43]
 for(let a=0;a<4;a++)pixels[4*k+a]=Math.round(255*clamp(vals[a]))
}
// Preserve the fourth (cavity) channel. Load as linear data without a Y flip.
require('sharp')(pixels, {raw: {width: N, height: N, channels: 4}})
  .png().toFile('public/textures/worn-earth.png')
  .catch(error => { console.error(error); process.exitCode = 1; });
