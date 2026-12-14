import * as T from 'three';
import { reliquary } from './reliquary';
import { cupProfile } from './props';

export type ObjectId='pendant'|'relics'|'key'|'coin'|'lead'|'comb'|'chalice'|'plan'|'dove';
const {sin,cos,PI}=Math;
type Paint=CanvasRenderingContext2D;
function canvas(n:number){
  const c=document.createElement('canvas');
  c.width=c.height=n;
  return c.getContext('2d')!;
}
function random(){
  let n=2941;
  return ()=>((n=Math.imul(1664525,n)+1013904223|0)>>>0)/4294967296;
}
function die(reverse:boolean){
  const g=canvas(768),rand=random();
  g.fillStyle='#333';g.fillRect(0,0,768,768);
  g.translate(384,384);g.scale(3.74,3.74);
  g.lineCap=g.lineJoin='round';
  function stroke(d:string,w=2,color='#bbb'){
    g.strokeStyle=color;g.lineWidth=w;g.stroke(new Path2D(d));
  }
  function pearl(x:number,y:number,r:number,color='#ccc'){
    g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,PI*2);g.fill();
  }
  function legend(text:string,a:number,b:number,size:number){
    g.font='bold '+size+'px Georgia,serif';g.textAlign='center';g.fillStyle='#bbb';
    for(let i=0;i<text.length;i++){
      g.save();g.rotate(a+(b-a)*i/(text.length-1)+rand()*.018);
      g.translate(0,-66+rand()*2);g.rotate((rand()-.5)*.16);g.fillText(text[i],0,0);
      g.restore();
    }
  }
  g.translate(-2,1);
  for(let i=0;i<102;i++){
    const a=i*2*PI/102,r=90+rand()*1.4;
    pearl(cos(a)*r,sin(a)*r,1.9+rand()*.65,'#999');
  }
  if(reverse){
    legend('VICTORIA AVGV',-2.38,2.38,20);
    stroke('M-53 56H53 M-40 52V41H40V52 M-26 39V29H26V39 M-14 29V19H14V29',4);
    stroke('M0 19V-55 M-29 -28H29',7);
    stroke('M-31 -36V-20 M31 -36V-20 M-9 -55H9 M0 -47V16 M-28 -28H28',2.5,'#eee');
    g.font='bold 16px Georgia,serif';g.fillStyle='#bbb';g.textAlign='center';g.fillText('CONOB',0,73);
  }else{
    legend('D N IVSTINI',-2.42,-.29,16);
    legend('ANVS P P AVG',.26,2.51,16);
    // Frontal bust. Cut the folds and the pearl pendants into separate
    // levels of the die, so the relief catches light from either side.
    g.fillStyle='#888';
    g.fill(new Path2D('M-52 66L-44 42L-18 28L-13 15H13L17 28L50 42L56 65Q7 96 -52 66Z'));
    stroke('M-51 64L-44 42L-18 27L17 52L41 39 M-39 69L-35 52L4 77 M-9 31L29 57L48 44 M-12 39L26 69L51 52',3);
    for(let i=0;i<10;i++)pearl(-19+i*4.6,35+i*3.7,1.5);
    for(const side of [-1,1]){
      g.save();g.scale(side,1);
      stroke('M17 -32 Q37 -23 28 17 Q23 27 14 20',9,'#888');
      for(let i=0;i<6;i++)pearl(26+sin(i)*3,-20+7*i,3.9);
      stroke('M31 -25L37 13',1.6);
      for(let i=0;i<6;i++)pearl(32+i,7*i-21,2.6);
      g.restore();
    }
    g.fillStyle='#999';g.beginPath();g.ellipse(0,-3,22,31,0,0,2*PI);g.fill();
    stroke('M-21 -12 Q-20 26 1 30 Q21 24 21 -12',2.3);
    stroke('M-16 -10 Q-9 -15 -2 -10 L-4 5 L2 6 M3 -10Q9 -15 16 -11',3.4,'#eee');
    stroke('M-16 -6 Q-10 -2 -5 -6 M5 -6 Q11 -2 16 -6 M-7 13Q0 10 7 13 M-4 18H4',2,'#555');
    pearl(-10,-7,2.3,'#eee');pearl(10,-7,2.3,'#eee');
    stroke('M-24 -23L-27 -43L-15 -36L0 -46L15 -36L26 -43L24 -23Z',5);
    stroke('M0 -44V-69 M-9 -59H9',4);
    for(let i=-4;i<=4;i++)pearl(i*5.5,-25+.18*i*i,2.1,'#eee');
    pearl(0,-35,5);
    pearl(-48,17,12,'#999');stroke('M-48 5V-14 M-54 -8H-42 M-59 16H-37 M-48 12V28 M-54 31L-42 35L-32 24',3);
    stroke('M39 41L51 -24 M45 -23L58 -21 M47 -16L55 -15',3.1);
  }
  const m=canvas(768);
  m.filter='blur(3.5px)';m.drawImage(g.canvas,0,0);
  m.filter='none';m.globalAlpha=.38;m.drawImage(g.canvas,0,0);
  const data=m.getImageData(0,0,768,768);
  for(let i=0;i<data.data.length;i+=4){
    const l=(rand()-.5)*7;
    for(let j=0;j<3;j++)data.data[i+j]+=l;
  }
  m.putImageData(data,0,0);
  // Darken the recesses of the strike, leaving the high metal polished.
  const patina=canvas(768);
  patina.filter='blur(8px)';patina.drawImage(m.canvas,0,0);
  const pigment=patina.getImageData(0,0,768,768);
  for(let i=0;i<data.data.length;i+=4){
    const h=data.data[i],shading=156+(h-45)*.41+(h-pigment.data[i])*1.6+rand()*21;
    pigment.data[i]=shading; pigment.data[i+1]=shading*.96; pigment.data[i+2]=shading*.83;
  }
  patina.putImageData(pigment,0,0);
  return {relief:new T.CanvasTexture(m.canvas),map:new T.CanvasTexture(patina.canvas)};
}

function flan(){
  const group=new T.Group();
  const face=(reverse:boolean)=>{
    const {relief,map}=die(reverse);
    const geo=new T.RingGeometry(.0001,1,128,36);
    const p=geo.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),a=Math.atan2(y,reverse?-x:x);
      const k=1+.012*sin(7*a)+.007*cos(18*a)+.003*sin(47*a);
      const r=Math.hypot(x,y);
      p.setXYZ(i,x*k,y*k*.975,.049+.006*sin(14*x)*sin(y*8)+.015*r*r-.026*Math.max(0,(r-.97)/.03));
    }
    geo.computeVertexNormals();
    const m=new T.Mesh(geo,new T.MeshStandardMaterial({map,color:0xffca6a,metalness:.7,roughness:.47,
      bumpMap:relief,bumpScale:7,displacementMap:relief,displacementScale:.023,displacementBias:-.005}));
    if(reverse)m.rotation.y=PI;
    group.add(m);
  };
  face(false);face(true);
  const rim=new T.CylinderGeometry(1,1,.085,128,1,true);
  rim.rotateX(PI/2);
  const p=rim.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),a=Math.atan2(y,x);
    const k=1+.012*sin(7*a)+.007*cos(18*a)+.003*sin(47*a);
    p.setXYZ(i,x*k,y*k*.975,p.getZ(i));
  }
  rim.computeVertexNormals();
  group.add(new T.Mesh(rim,new T.MeshStandardMaterial({color:0xd99037,metalness:.55,roughness:.51})));
  return group;
}

function surface(base:string,draw:(g:Paint)=>void){
  const g=canvas(512),rand=random();
  g.fillStyle=base;g.fillRect(0,0,512,512);
  for(let i=0;i<6200;i++){
    g.fillStyle=rand()<.5?'#250e0114':'#ffedc913';
    g.fillRect(rand()*512,rand()*512,rand()*38,.3+rand()*1.7);
  }
  draw(g);
  const map=new T.CanvasTexture(g.canvas);
  map.colorSpace=T.SRGBColorSpace;
  return new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.1,roughness:.7});
}

function leaf(lead:boolean){
  const g=new T.BoxGeometry(1.84,1.23,.045,64,24,1),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const fold=lead ? .075*Math.abs(sin((x+.31)*5)):.065*sin(x*2+y);
    p.setXYZ(i,x+.012*sin(23*y),y+.014*sin(x*18),z+fold+.012*cos(13*x+4*y));
  }
  g.computeVertexNormals();
  const face=surface(lead?'#868786':'#d8b57d',c=>{
    if(lead){
      c.strokeStyle='#28241f';c.font='39px Cardo, serif';c.lineWidth=1.5;
      c.rotate(-.035);c.scale(.86,1.36);
      ['Θ Ε Ο Δ Ω Ρ Α','  Ι Ω Α Ν Ν Η Ϲ','Κ Υ Ρ Ι Ε   Β Ο Η Θ Ε Ι'].forEach((line,i)=>{
        for(let j=0;j<line.length;j++)c.strokeText(line[j],28+j*24,98+i*86+4*sin(j+i));
      });
      for(let i=0;i<40;i++){
        c.strokeStyle='#d6dfeb42';c.beginPath();c.moveTo(i*13,i*67%500);c.lineTo(i*13+12,i*67%500-40);c.stroke();
      }
    }else{
      c.fillStyle='#943120';c.font='32px Cardo';c.fillText('Η  Κ Α Τ Ο Δ Ο Ϲ',96,66);
      c.lineWidth=5;c.strokeStyle='#46291a';
      c.stroke(new Path2D('M53 398V98H440V406H296 M213 399H50 M110 350V150H324A61 90 0 0 1 324 330H298 M213 348H111 M212 334V465 M297 334V465'));
      c.fillStyle='#452410';
      for(let i=0;i<9;i++){
        for(const y of [179,309]){c.beginPath();c.arc(138+22*i,y,6,0,PI*2);c.fill()}
        c.fillRect(212,331+15*i,85,4);
      }
      c.fillStyle='#8a2919';c.font='italic 28px Cardo';c.fillText('scala',320,458);
    }
  });
  const back=surface(lead?'#737471':'#c19d6c',()=>{});
  g.groups.forEach((group,i)=>{group.materialIndex=i===4?0:1});
  return new T.Mesh(g,[face,back]);
}
function wood(dove:boolean){
  const shape=new T.Shape();
  if(dove){
    shape.moveTo(-1,.3);shape.lineTo(-.43,.13);
    shape.bezierCurveTo(.46,.14,.29,.76,.76,.47);
    shape.lineTo(.98,.35);shape.lineTo(.76,.28);
    shape.bezierCurveTo(.74,-.6,-.14,-.48,-.45,-.12);
    shape.lineTo(-.98,-.06);
    const hole=new T.Path();hole.absarc(.605,.373,.033,0,2*PI);shape.holes.push(hole);
  }else{
    shape.moveTo(-.93,-.48);shape.lineTo(-.93,.55);
    shape.bezierCurveTo(-.6,.67,.6,.67,.93,.55);shape.lineTo(.93,-.48);
    for(let i=0;i<23;i++){
      const x=.91-i*.08;
      shape.lineTo(x,-.48);shape.lineTo(x-.011,.11);shape.lineTo(x-.043,.11);shape.lineTo(x-.055,-.48);
    }
  }
  shape.closePath();
  const g=new T.ExtrudeGeometry(shape,{depth:dove ? .24:.05,bevelSize:.006,bevelThickness:.009,bevelSegments:2});
  g.center();
  const uv=g.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/2+.5,uv.getY(i)/1.4+.4);
  return new T.Mesh(g,surface('#b1763a',c=>{
    c.strokeStyle='#492007';c.lineWidth=3;
    if(dove)c.stroke(new Path2D('M151 266 Q251 327 344 256 Q270 209 151 266 M183 265L269 246 M205 275L293 254'));
    else for(let i=0;i<10;i++){
      c.beginPath();c.arc(58+44*i,167,17,0,PI*2);c.stroke();
      c.beginPath();c.arc(58+44*i,167,6,0,PI*2);c.stroke();
    }
  }));
}
// A votive pendant, separate from the struck gold used in the Forum.
// The reverse is legible when turned about its vertical axis.
function pendant(){
  const group=new T.Group(), rand=random();
  const bronze=new T.MeshStandardMaterial({color:0x986139,metalness:.53,roughness:.55});
  const rim=new T.Mesh(new T.CylinderGeometry(.824,.824,.103,80),bronze);
  rim.rotation.x=PI/2;
  group.add(rim);
  const loop=new T.Mesh(new T.TorusGeometry(.127,.043,10,36),bronze);
  loop.position.y=.884;
  group.add(loop);
  for(const reverse of [false,true]){
    const mat=surface('#a96f3d',c=>{
      const disc=(x:number,y:number,r:number)=>{
        c.beginPath();c.arc(x,y,r,0,2*PI);c.fill();
      };
      for(let i=0;i<1700;i++){
        c.fillStyle=rand()<.5?'#21382a30':'#fcd68224';
        disc(rand()*512,rand()*512,rand()**5*17);
      }
      c.lineWidth=9;c.lineCap=c.lineJoin='round';
      for(const [dy,ink] of [[4,'#ecc481'],[0,'#40291b']] as const){
        c.save();c.translate(0,dy);
        c.strokeStyle=c.fillStyle=ink;
        for(let i=0;i<48;i++){
          const a=i*PI/24;
          disc(256+220*cos(a),256+220*sin(a),6+rand());
        }
        if(reverse){
          c.font='bold 89px Georgia,serif';c.textAlign='center';
          c.fillText('ΕΙΡΗΝΗ',256,285,358);
          c.stroke(new Path2D('M256 96V174 M220 128H292 M194 342Q256 385 318 342'));
          for(const side of [-1,1]){
            c.save();c.translate(256,362);c.scale(side,1);
            c.stroke(new Path2D('M26 -3L48 -33 M45 -11L80 -8 M58 -19L74 -49'));c.restore();
          }
        }else{
          c.stroke(new Path2D('M86 207L196 246Q263 251 295 171Q329 108 375 170L413 188L373 197Q354 360 210 317L106 349L121 294L80 281L102 249Z M150 230Q231 89 313 155 M155 231L242 166 M185 241L269 179 M214 245L273 205 M161 265Q239 318 301 240 M246 328L234 361H267 M290 321L285 361H317 M396 171Q433 227 394 280 M409 232L433 211 M403 257L383 234'));
          disc(347,170,7);
        }
        c.restore();
      }
    });
    mat.metalness=.43;mat.roughness=.56;mat.bumpScale=.55;
    const face=new T.Mesh(new T.CircleGeometry(.821,80),mat);
    face.position.z=reverse?-.052:.052;
    if(reverse)face.rotation.y=PI;
    group.add(face);
    const bead=new T.Mesh(new T.TorusGeometry(.798,.024,8,80),bronze);
    bead.position.z=face.position.z;
    group.add(bead);
  }
  group.position.y=-.095;
  return group;
}

export function model(id:ObjectId){
  switch(id){
    case 'pendant':return pendant();
    case 'relics':return reliquary();
    case 'key':{
      const key=new T.Group();
      const iron=new T.MeshStandardMaterial({color:0x796351,metalness:.64,roughness:.69});
      const add=(g:T.BufferGeometry,x:number,y:number)=>{
        const part=new T.Mesh(g,iron);
        part.position.set(x,y,0);
        key.add(part);
      };
      add(new T.TorusGeometry(.24,.058,9,35),0,.67);
      add(new T.CylinderGeometry(.069,.082,1.25,10),0,-.16);
      for(const y of [.38,.31,-.51])add(new T.CylinderGeometry(.099,.099,.044,12),0,y);
      add(new T.BoxGeometry(.34,.09,.12),.18,-.63);
      for(const x of [.17,.31])add(new T.BoxGeometry(.085,.19,.12),x,-.76);
      key.rotation.z=-.67;
      return key;
    }
    case 'coin':return flan();
    case 'lead':case 'plan':return leaf(id==='lead');
    case 'dove':case 'comb':return wood(id==='dove');
    case 'chalice':{
      const profile=cupProfile.map(([r,h])=>new T.Vector2(r/112,(h-39)/112));
      return new T.Mesh(new T.LatheGeometry(profile,64),new T.MeshStandardMaterial({color:0xe6ad56,metalness:.7,roughness:.34}));
    }
  }
}
