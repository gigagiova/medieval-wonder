import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

type Ink = CanvasRenderingContext2D;
function texture(width:number, height:number, draw:(ctx:Ink)=>void) {
  const c=document.createElement('canvas');
  c.width=width; c.height=height;
  draw(c.getContext('2d')!);
  const map=new T.CanvasTexture(c);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}

// The top surface is also the boundary of the cut page block. Successive
// gatherings fan out from the sewing and flatten against the wooden boards.
function point(side:number, u:number, v:number, depth:number) {
  const s=Math.sin;
  const curl=.255*(1-Math.exp(-10*u))-.222*u+.015*s(7*u+v*2)*u;
  const lip=.026*u**6*(1+s(6*v+side));
  const x=u*(1.031-depth*.031)+.003*s(13*v+side)*u**4;
  const y=(v-.5)*(1.39-.01*depth)+u*.004*s(u*11+v*4+side);
  const z=-.102+depth*(.149+curl+lip)+.026*u;
  return [side*x,y,z];
}

function surface(n:number,m:number,vertex:(a:number,b:number)=>number[]) {
  const geo=new T.PlaneGeometry(1,1,n,m);
  const {position,uv}=geo.attributes;
  for (let i=0;i<position.count;i++) {
    const [x,y,z]=vertex(uv.getX(i),uv.getY(i));
    position.setXYZ(i,x,y,z);
  }
  geo.computeVertexNormals();
  return geo;
}

export function binding() {
  const book=new T.Group();
  function add(geo:T.BufferGeometry, material:T.Material, x=0,y=0,z=0) {
    const mesh=new T.Mesh(geo,material);
    mesh.position.set(x,y,z); book.add(mesh);
    return mesh;
  }
  let seed=5234;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  const leather=texture(384,512,c=>{
    c.fillStyle='#70331d'; c.fillRect(0,0,384,512);
    for(let i=0;i<30000;i++) {
      c.fillStyle=rand()<.5?'#2b0b0655':'#eb9d4a3a';
      c.fillRect(rand()*384,rand()*512,rand()*3,rand()*2);
    }
    c.strokeStyle='#301305'; c.lineWidth=3;
    for(const d of [10,15,27,32]) c.strokeRect(d,d,384-2*d,512-2*d);
    c.translate(192,256); c.rotate(Math.PI/4);
    for(const d of [60,66,99,105]) c.strokeRect(-d,-d,2*d,2*d);
    c.strokeStyle='#c09351';
    for(let k=0;k<8;k++) {
      c.rotate(Math.PI/4); c.beginPath(); c.ellipse(0,28,12,28,0,0,2*Math.PI); c.stroke();
    }
  });
  const hide=new T.MeshStandardMaterial({map:leather,bumpMap:leather,bumpScale:.002,roughness:.89});
  const gold=new T.MeshStandardMaterial({color:0xcb9140,metalness:.46,roughness:.44});
  const lines=texture(256,256,c=>{
    for (let k=0;k<256;k++) {
      c.fillStyle='hsl(37 43% '+(k%32<4?23:k%7===0?40:60+rand()*22)+'%)';
      c.fillRect(0,k,256,1);
    }
  });
  lines.minFilter=T.LinearMipmapLinearFilter;
  const cut=new T.MeshStandardMaterial({map:lines,side:T.DoubleSide});
  const pages:T.Mesh<T.PlaneGeometry,T.MeshStandardMaterial>[]=[];
  for (const side of [-1,1]) {
    const cover=add(new RoundedBoxGeometry(1.075,1.47,.087,3,.024),hide,side*.533,0,-.134);
    cover.rotation.y=-side*.025;
    for(const end of [-1,1]) {
      const cap=add(new RoundedBoxGeometry(.09,.095,.104,2,.014),gold,1.03*side,.689*end,-.121);
      cap.rotation.y=cover.rotation.y;
      for(const z of [-.068,-.174]) add(new T.SphereGeometry(.014,10,6),gold,1.037*side,.707*end,z);
      add(surface(52,10,(u,d)=>point(side,u,end>0?1:0,d)),cut);
    }
    add(surface(20,10,(v,d)=>point(side,1,v,d)),cut);
    // Slight overhangs break up the silhouette of the stacked gatherings.
    for(const d of [.74,.84,.93,.97]) {
      add(surface(48,10,(x,v)=>{
        const u=side<0?1-x:x;
        const p=point(side,u,v,d);
        p[0]+=side*u*(1-d)*.075;
        p[1]+=(v-.5)*(1-d)*.12;
        return p;
      }),new T.MeshStandardMaterial({color:0xc7a672,side:T.DoubleSide}));
    }
    const geo=surface(64,20,(x,v)=>point(side,side<0?1-x:x,v,1));
    // Soft occlusion where the facing leaves meet, strongest at the sewing.
    const shades=[];
    for (let i=0;i<geo.attributes.uv.count;i++) {
      const u=Math.abs(geo.attributes.position.getX(i));
      const shade=1-.65*Math.exp(-22*u);
      shades.push(shade,shade,shade);
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(shades,3));
    const mat=new T.MeshStandardMaterial({roughness:1,side:T.DoubleSide,vertexColors:true});
    const page=new T.Mesh(geo,mat);
    pages.push(page); book.add(page);
  }
  add(new T.CylinderGeometry(.103,.103,1.46,24),hide,0,0,-.137);
  for (const y of [-.53,-.2,.2,.53]) {
    add(new T.CylinderGeometry(.109,.109,.042,24),new T.MeshStandardMaterial({color:0x4e200d}),0,y,-.137);
  }
  const ribbon=surface(10,18,(u,v)=>[
    .59+.066*u+.028*(1-v),-.862+v*.255+.032*(1-Math.abs(2*u-1))*(1-v),
    v<.52 ? -.12+.26*v : .015+.015*Math.sin((v-.52)*6),
  ]);
  const braid=texture(32,96,c=>{
    c.fillStyle='#922016';c.fillRect(0,0,32,96);
    for(let i=0;i<96;i+=2) {
      c.fillStyle='#66140d';c.fillRect(0,i,32,1);
      c.fillStyle='#de9743';c.fillRect(3,i,2,2);c.fillRect(27,i,2,2);
    }
  });
  add(ribbon,new T.MeshStandardMaterial({side:T.DoubleSide,map:braid}));
  return {book,pages};
}

// One continuous sheet between two turned rods. Two independently
// addressable columns let the reader enlarge either half of the same roll.
export function scroll() {
  const book=new T.Group();
  const pages:T.Mesh<T.PlaneGeometry,T.MeshStandardMaterial>[]=[];
  const wood=texture(128,256,c=>{
    c.fillStyle='#754122'; c.fillRect(0,0,128,256);
    for(let i=0;i<128;i++) {
      c.strokeStyle=i%3 ? '#32150652' : '#ffb45454';
      c.beginPath(); c.moveTo(i,0); c.quadraticCurveTo(i+4*Math.sin(i),125,i,256); c.stroke();
    }
  });
  const timber=new T.MeshStandardMaterial({map:wood,roughness:.64});
  const rim=new T.MeshStandardMaterial({color:0x442313});
  const paper=new T.MeshStandardMaterial({color:0xe7cd98,roughness:1});
  const back=new T.MeshStandardMaterial({color:0xd6b681,side:T.BackSide});
  for(const side of [-1,1]) {
    const geo=surface(56,12,(x,v)=>{
      const u=side<0?1-x:x;
      // Suppress ripples at the rod so that the edge always beds inside
      // the coil, including when viewed along the plane of the sheet.
      const z=.128*u**6+.022*(1-u**4)*Math.cos(u*6)*Math.sin(v*5);
      return [side*u,(v-.5)*1.38,z];
    });
    // Match the normals of the separately textured halves along the centre.
    const {normal,position}=geo.attributes;
    for (let i=0;i<normal.count;i++) if (position.getX(i)===0) {
      const slope=.11*Math.cos(geo.attributes.uv.getY(i)*5)/1.38;
      const scale=1/Math.hypot(1,slope);
      normal.setXYZ(i,0,-slope*scale,scale);
    }
    const page=new T.Mesh(geo,new T.MeshStandardMaterial({roughness:1}));
    pages.push(page);book.add(page,new T.Mesh(geo,back));
    // The paper rises to the front of each coil rather than meeting
    // its centreline. Narrow rings on each end expose the winding.
    const axis=side*1.068;
    function rod(radius:number,length:number,y:number,mat:T.Material) {
      const mesh=new T.Mesh(new T.CylinderGeometry(radius,radius,length,40),mat);
      mesh.position.set(axis,y,.045);book.add(mesh);
    }
    rod(.116,1.38,0,paper);
    rod(.034,1.79,0,timber);
    for (const end of [-1,1]) {
      for(let j=0;j<6;j++) {
        const ring=new T.Mesh(new T.TorusGeometry(.055+j*.011,.0025,4,36),new T.MeshStandardMaterial({color:0xaa8351}));
        ring.rotation.x=Math.PI/2;
        ring.position.set(axis,end*.69,.045); book.add(ring);
      }
      rod(.057,.037,end*.716,timber);
      rod(.047,.014,end*.745,rim);
      rod(.046,.023,end*.862,rim);
      const knob=new T.Mesh(new T.SphereGeometry(.057,20,12),timber);
      knob.scale.y=.65;knob.position.set(axis,end*.897,.045);
      book.add(knob);
    }
  }
  return {book,pages};
}
