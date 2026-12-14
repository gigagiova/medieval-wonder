import * as T from 'three';

// An open silver pyxis. The forty stamped crosses encircle the mouth.
// The much later scratch is cut into the back of the very same object.
export function reliquary() {
  const root=new T.Group(), tau=Math.PI*2;
  let seed=4762;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  function mesh(g:T.BufferGeometry,m:T.Material){
    const item=new T.Mesh(g,m);
    root.add(item);
    return item;
  }
  function silver(back=false){
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=512;
    const c=canvas.getContext('2d')!;
    c.fillStyle='#aca899';c.fillRect(0,0,512,512);
    c.translate(256,256);
    for(let i=0;i<12000;i++){
      const x=rand()*512-256,y=rand()*512-256;
      c.fillStyle=rand()<.4?'#fffbe026':'#39271124';
      c.fillRect(x,y,rand()*3+.4,rand()*2);
    }
    for(let i=0;i<1200;i++){
      const a=rand()*tau;
      c.beginPath();c.arc(0,0,rand()*256,a,a+.014+rand()*.6);
      c.strokeStyle=rand()<.5?'#3a251426':'#fff7d92b';c.lineWidth=rand()*1.3;c.stroke();
    }
    function incise(d:string,width:number){
      c.lineWidth=width+1.4;
      c.strokeStyle='#fff3ce'; c.stroke(new Path2D(d));
      c.lineWidth=width;
      c.translate(-1,-1);c.strokeStyle='#2c211f';c.stroke(new Path2D(d));c.translate(1,1);
    }
    for(const r of back?[191,196,224]:[207,210,248]){
      c.beginPath();c.arc(0,0,r,0,tau);c.lineWidth=2;c.strokeStyle='#4e4331';c.stroke();
    }
    if(back){
      c.rotate(-.23);
      incise('M-22 -105 L-16 -51 L-14 -2 L-6 97 L-8 115 M-69 -36 L-35 -41 L62 -39',5);
      incise('M-25 -92L-17 12 M-52 -34L30 -36',1.2);
    }else{
      for(let i=0;i<40;i++){
        incise('M0 -241V-217M-8 -232H8M-4 -241H4M-4 -217H4',3.2);
        c.fillStyle='#645642';c.beginPath();c.arc(18,-229,2,0,tau);c.fill();
        c.rotate(tau/40);
      }
    }
    const map=new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;
    return new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.18,roughness:.5,metalness:.47});
  }
  const metal=new T.MeshStandardMaterial({color:0xaaa699,metalness:.63,roughness:.42,side:T.DoubleSide});
  const rings=[[.01,-.268],[.86,-.268],[.88,-.285],[.95,-.285],[.98,-.23],[.97,-.19],
    [.94,-.17],[.94,.108],[.985,.136],[.989,.161],[.971,.186],[.84,.186],[.81,.158],[.80,-.15],[.01,-.15]];
  mesh(new T.LatheGeometry(rings.map(([r,y])=>new T.Vector2(r,y)),96),metal);
  mesh(new T.RingGeometry(.805,.985,96).rotateX(-Math.PI/2),silver()).position.y=.19;
  mesh(new T.CircleGeometry(.955,96).rotateX(Math.PI/2),silver(true)).position.y=-.29;
  const trim=new T.MeshStandardMaterial({color:0xb59355,roughness:.43,metalness:.55});
  for(const [r,h] of [[.96,-.17],[.955,.1],[.81,.187],[.835,-.292]]){
    mesh(new T.TorusGeometry(r,.016,7,96).rotateX(Math.PI/2),trim).position.y=h;
  }
  // A shallow drift of ash. One continuous surface settles below the lip,
  // with fine soot and flakes baked into a single map for the close-up.
  const dust=document.createElement('canvas');
  const size=dust.width=dust.height=384;
  const c=dust.getContext('2d')!;
  const image=c.createImageData(size,size);
  const field=Float32Array.from({length:128*128},()=>rand()-.5);
  const sample=(x:number,z:number)=>field[(x&127)+((z&127)<<7)];
  function noise(x:number,z:number){
    const i=Math.floor(x),j=Math.floor(z);
    const u=T.MathUtils.smootherstep(x-i,0,1),v=T.MathUtils.smootherstep(z-j,0,1);
    return T.MathUtils.lerp(
      T.MathUtils.lerp(sample(i,j),sample(i+1,j),u),
      T.MathUtils.lerp(sample(i,j+1),sample(i+1,j+1),u),v);
  }
  const radius=.805;
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const x=(2*i/size-1)*radius,z=(2*j/size-1)*radius;
    const r=Math.hypot(x,z);
    const grain=36*noise(9*x,9*z)+54*noise(29*x,29*z)+61*noise(74*x,74*z)+65*(rand()-.5);
    const shade=1-.62*T.MathUtils.smoothstep(r,.47,radius);
    const gray=(107+grain)*shade;
    const k=4*(i+j*size);
    image.data[k]=gray;
    image.data[k+1]=gray*1.01;
    image.data[k+2]=gray*1.04;
    image.data[k+3]=255;
  }
  c.putImageData(image,0,0);
  for(let i=0;i<950;i++){
    const a=rand()*tau,r=Math.sqrt(rand())*.44*size,s=.5+rand()**4*3.1;
    c.save();
    c.translate(size/2+r*Math.cos(a),size/2+r*Math.sin(a));
    c.rotate(rand()*tau);
    c.fillStyle=rand()<.68?'#211f1edb':'#b8b6b09c';
    c.beginPath();c.moveTo(-s,0);c.lineTo(-s*.46,-s*.52);
    c.lineTo(s,-s*.2);c.lineTo(s*.35,s*.37);c.fill();
    c.restore();
  }
  const ashMap=new T.CanvasTexture(dust);
  ashMap.colorSpace=T.SRGBColorSpace;
  const mound=new T.RingGeometry(0,radius,96,32).rotateX(-Math.PI/2);
  const p=mound.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i);
    const drift=Math.hypot(x+.072,(z-.041)*1.12)+.098*noise(x*5,z*5);
    const height=.182*(1-T.MathUtils.smoothstep(drift,0,.71));
    const ripple=.042*noise(7*x,7*z)+.021*noise(20*x,20*z);
    p.setY(i,-.112+height+ripple);
  }
  mound.computeVertexNormals();
  mesh(mound,new T.MeshStandardMaterial({map:ashMap,bumpMap:ashMap,bumpScale:.044,roughness:1}));
  return root;
}
