import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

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
  const lining=new T.CircleGeometry(.79,88,0,tau);
  const linen=new T.MeshStandardMaterial({color:0xb09a78,roughness:1,side:T.DoubleSide});
  mesh(lining.rotateX(-Math.PI/2),linen).position.y=-.081;
  // Turn the linen back on itself, with a gathered hem around the ashes.
  const folds=new T.RingGeometry(.23,.79,96,23);
  const p=folds.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getY(i),a=Math.atan2(z,x),r=Math.hypot(x,z);
    const k=(r-.23)/.56,wave=.07*Math.sin(a*7+k*4)+.046*Math.sin(a*13-3*k);
    const lift=.24*k+wave*k+.045*Math.sin(k*17+4*a)*k;
    p.setXYZ(i,x*(1-.085*k*k),-.08+lift,z*(1-.085*k*k));
  }
  folds.computeVertexNormals();
  mesh(folds,linen);
  const ashes:T.BufferGeometry[]=[],bone:T.BufferGeometry[]=[];
  for(let i=0;i<360;i++){
    const a=rand()*tau,r=Math.sqrt(rand())*.5,s=.025+.04*rand();
    ashes.push(new T.IcosahedronGeometry(s).scale(1,.63,1)
      .translate(r*Math.cos(a),.078-.39*r*r+rand()*.025,r*Math.sin(a)));
  }
  for(const [x,z,l,w,yaw] of [[-.17,.03,.21,.065,-.32],[.18,.14,.147,.055,1.21],[.08,-.18,.098,.071,.44]]){
    const shard=new T.IcosahedronGeometry(1,1);
    const q=shard.attributes.position;
    for(let i=0;i<q.count;i++){
      const a=q.getX(i),b=q.getY(i),c=q.getZ(i);
      q.setXYZ(i,a*l,b*.034+.022*a*a,c*w+.036*Math.sin(a*4));
    }
    shard.computeVertexNormals(); bone.push(shard.rotateY(yaw).translate(x,.133,z));
  }
  mesh(mergeGeometries(ashes)!,new T.MeshStandardMaterial({color:0x514e4a,roughness:1}));
  mesh(mergeGeometries(bone)!,new T.MeshStandardMaterial({color:0xd6c3a2,roughness:.9}));
  return root;
}
