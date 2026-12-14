import * as T from 'three';

// One small sheet for the painted lunette, the reading roll and the two
// bench finds. The mineral wear uses the same plaster shader as the oratory.
export function synagoguePaint() {
  if (typeof document === 'undefined') return new T.Texture();
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=512;
  const c=canvas.getContext('2d')!;
  const gold='#d5a152', cream='#f6df9e', wine='#7f3525', earth='#442519';
  function rect(col:string,x:number,y:number,w:number,h:number) {
    c.fillStyle=col; c.fillRect(x,y,w,h);
  }
  function dot(col:string,x:number,y:number,r:number) {
    c.fillStyle=col; c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fill();
  }
  function ink(col:string,d:string,w=0) {
    const p=new Path2D(d);
    if(w){c.lineWidth=w;c.strokeStyle=col;c.stroke(p);}
    else {c.fillStyle=col;c.fill(p);}
  }
  rect('#243e47',0,0,512,512);
  // Seven lamps on a tripod, framed by two fruiting branches.
  for (const r of [236,228,219]) {
    c.beginPath(); c.arc(256,248,r,Math.PI,2*Math.PI);
    c.strokeStyle=r===228 ? wine : gold;
    c.lineWidth=r===228 ? 12 : 4; c.stroke();
  }
  for(let i=0;i<=46;i++){
    const t=i*Math.PI/46;
    dot(cream,256+228*Math.cos(t),248-228*Math.sin(t),2);
  }
  for(const s of [-1,1]){
    c.save(); c.translate(256,0); c.scale(s,1);
    ink(gold,'M6 262 Q99 279 173 245 Q205 222 165 165 Q128 123 97 96',4);
    for(let i=0;i<12;i++){
      const t=i/11;
      c.save(); c.translate(107+79*Math.sin(t*1.77),106+130*t);
      c.rotate(.09-.83*t);
      c.scale(i%2===0 ? 1 : -1,1);
      ink(i%3===0 ? cream : '#9d9e64','M0 0 Q25 -1 29 -25 Q5 -22 0 0');
      ink('#515331','M2 -2 L25 -21',1.4);
      c.restore();
    }
    for(const [x,y] of [[140,172],[150,222],[84,241]]){
      ink(gold,`M${x} ${y} Q${x+7} ${y-20} ${x===84?148:180} ${y-29}`,2);
      dot(gold,x,y,13); dot('#ac472e',x,y,11); dot(cream,x-4,y-5,2);
      ink(wine,`M${x-6} ${y-10} l-1 -7 7 5 7 -5 -2 8Z`);
    }
    for(let k=1;k<=3;k++){
      const x=k*31;
      const path=`M0 ${125+k*23} Q${x} ${125+k*20} ${x} 105`;
      ink(earth,path,14); ink(gold,path,10); ink(cream,path,3);
    }
    ink(gold,'M0 215 Q9 235 42 252 L42 260 L0 241Z');
    c.restore();
  }
  rect(gold,249,98,14,162);rect(cream,254,97,4,161);
  for(let i=-3;i<=3;i++){
    c.save(); c.translate(256+i*31,105);
    ink(gold,'M-14 -9 H14 L8 3 H-8Z');rect(cream,-14,-10,28,3);
    ink(cream,'M0 -12 Q-10 -17 1 -33 Q0 -28 4 -22 Q10 -13 0 -12');
    dot(wine,0,0,2); c.restore();
  }
  for(const y of [123,148,171,193,213]){dot(gold,256,y,10);dot(cream,254,y-2,4);}
  rect(wine,0,275,512,36);
  for(let i=0;i<32;i++)ink(i%2 ? gold : cream,`M${i*16} 290 l8 -9 8 9 -8 9Z`);
  // Small losses of pigment in the painted lime, concentrated on the perimeter.
  let seed=137;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<420;i++) {
    const x=rand()*512, y=rand()*310;
    if(Math.hypot(x-256,Math.min(y-248,0))<153 && rand()<.81) continue;
    for(let j=0;j<17;j++) {
      c.globalAlpha=.07+.38*rand();
      dot(j%3===0?'#745a45':'#c7a886',x+rand()*14,y+rand()*10,.22+rand()*1.94);
    }
  }
  c.globalAlpha=1;
  // Written in reading order, held upright from the entrance.
  rect('#d7b77e',0,316,512,196);
  c.fillStyle=earth;c.textAlign='center';c.direction='rtl';c.font='bold 38px serif';
  ['שמע ישראל','יהוה אלהינו','יהוה אחד'].forEach((t,i)=>c.fillText(t,151,367+51*i));
  c.direction='ltr';c.font='20px serif';c.fillText('ΘΕΚΛΑ',405,361);c.fillText('THECLA',405,392);
  for(let i=0;i<10;i++)for(let j=0;j<32;j++) {
    const n=Math.sin(i*517+j*1213);
    if(n>-.78) rect(earth,325+j*5,421+i*8,3,3+2*n);
  }
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=4;
  return texture;
}
