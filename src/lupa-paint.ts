import * as T from 'three';
import { rng } from './builder';

// Like the orans at the Votum, draw directly in plaster coordinates. The
// mason has about five colours, a broad brush and a nail for the compass.
export function paintPia(uncovered: boolean) {
  const c = document.createElement('canvas');
  c.width = c.height = 384;
  const g = c.getContext('2d')!;
  const ink = '#372621', lime = '#dcc398', gold = '#b98740', skin = '#c48a50';
  const red = '#853e2b', blue = '#3d5052', veil = '#513338';
  const path = (color:string, d:string, width=0) => {
    if (!width) { g.fillStyle=color; g.fill(new Path2D(d)); }
    else { g.strokeStyle=color; g.lineWidth=width; g.stroke(new Path2D(d)); }
  };
  const disk = (color:string, x:number,y:number,r:number) => {
    g.fillStyle=color; g.beginPath(); g.arc(x,y,r,0,Math.PI*2); g.fill();
  };
  g.fillStyle=blue; g.fillRect(0,0,384,384);
  g.translate(192,0);
  g.lineJoin='round';
  for (const s of [-1,1]) {
    g.save(); g.scale(s,1);
    path(red,'M169 0H193V384H167Z');
    path(gold,'M164 0L162 384',4);
    // The women leave olive branches at the spring.
    path('#9b995c','M145 325Q123 274 145 228',3);
    for (let j=0;j<4;j++){
      g.save();g.translate(138,252+j*17);
      path('#a19963','M-2 0Q-22 -9 -20 -22Q-5 -16 -2 0M0 4Q4 -11 20 -16Q16 0 0 4');
      g.restore();
    }
    for (const [x,y] of [[113,96],[132,146],[83,166],[148,198]]) {
      g.save();g.translate(x,y);
      path(gold,'M0 -10L2 -2L9 0L2 2L0 10L-2 2L-9 0L-2 -2Z');
      g.restore();
    }
    g.restore();
  }
  disk(red,1,118,86); disk(lime,1,118,81); disk(gold,0,118,77);
  path(ink,'M-45 172L-53 109Q-49 59 -4 56Q51 58 50 112L46 170L78 212L95 349H-89L-77 207Z');
  path(veil,'M-40 173L-48 108Q-41 64 -5 61Q43 63 45 112L41 173L72 213L89 345H-82L-72 212Z');
  path(skin,'M-32 108L-4 85L30 104L29 142L12 166L-4 174L-23 159L-33 135Z');
  path(ink,'M-26 118Q-16 110 -6 117L-8 141L-1 144M4 117Q15 110 26 117M-10 154L-2 151L8 154',3.3);
  for(const x of [-17,14]) {
    disk(lime,x,125,7); disk(ink,x-1,125,4.8);
    path(ink,'M'+(x-11)+' 127q9 -14 21 -2',3);
    path('#473732','M'+x+' 131l-2 19',2);
  }
  // A mother with empty arms. A second hand painted the halo and the name.
  path(gold,'M-43 138Q-50 91 -5 76Q38 85 38 133M-42 181L1 231L44 178M-44 192L0 245L49 185',4);
  for(const s of [-1,1]) {
    g.save();g.scale(s,1);
    path(ink,'M42 192L83 215L112 283L35 315L18 279L66 262L43 237Z');
    path(red,'M45 197L80 219L105 281L38 310L23 282L73 265L52 232Z');
    path(gold,'M32 278L46 308M40 276L54 304',3);
    path(skin,'M25 285L5 280L-12 269L-15 272L1 286L-8 301Q8 308 33 302Z');
    path(ink,'M-3 296L16 291M-2 301L18 296',2);
    g.restore();
  }
  path(red,'M-192 321L192 324V384H-192Z');
  path(gold,'M-192 327L192 330M-192 371L192 368',3);
  g.textAlign='center'; g.fillStyle=lime; g.font='bold 21px serif';
  g.fillText(uncovered?'NON  EST  DEVS':'S A N C T A   P I A',0,357);
  if(!uncovered)for(const s of [-1,1]){
    g.fillRect(s*116-2,339,4,21);
    g.fillRect(s*116-8,345,16,4);
  }
  // Small islands of bare lime, concentrated at the damp edges.
  const rand=rng(719);
  for(let i=0;i<95;i++) {
    const x=(rand()-.5)*384,y=rand()*384;
    if(Math.abs(x)<50 && y<175 || y>324 && Math.abs(x)<114)continue;
    const r=1+rand()**3*15;
    g.globalAlpha=.66;
    g.fillStyle='#aa9271';
    g.beginPath();
    for(let j=0;j<16;j++) {
      const a=j*Math.PI/8, len=r*(.24+.8*rand());
      g.lineTo(x+Math.cos(a)*len*1.5,y+Math.sin(a)*len*.74);
    }
    g.closePath(); g.fill();
  }
  for(let i=0;i<2800;i++){
    g.globalAlpha=rand()*.22;
    g.fillStyle=i%2?lime:ink;
    g.fillRect(rand()*384-192,rand()*384,rand()*3,rand()*3);
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}
