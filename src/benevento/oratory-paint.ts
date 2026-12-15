import * as T from 'three';

// Two paintings on one small lime ground. Oxides, charcoal and yellow
// earth under the mineral abrasion pass also used in the synagogue.
export function oratoryPaint() {
  if(typeof document==='undefined')return new T.Texture();
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=512;
  const c=canvas.getContext('2d')!;
  const gold='#edb653', lime='#f6dfb0', lake='#89342a', dark='#402e28',green='#455a49';
  function ink(d:string,color:string,width=0) {
    const p=new Path2D(d);
    if(width){ c.strokeStyle=color;c.lineWidth=width;c.stroke(p); }
    else { c.fillStyle=color; c.fill(p); }
  }
  function dot(x:number,y:number,r:number,col:string) {
    c.beginPath(); c.arc(x,y,r,0,2*Math.PI); c.fillStyle=col; c.fill();
  }
  c.fillStyle=lake;c.fillRect(0,0,512,512);
  c.fillStyle='#284451';c.fillRect(18,15,476,356);
  for(const w of [4,9,15]){
    c.strokeStyle=w===9?dark:gold;
    c.lineWidth=w===9?6:3;
    c.strokeRect(18+w,16+w,476-2*w,355-2*w);
  }
  for(let i=0;i<48;i++){
    const t=Math.PI*i/47;
    dot(256+207*Math.cos(t),273-221*Math.sin(t),2.9,gold);
  }
  // A jewelled cross above a two-handled basin.
  dot(256,145,79,lake);dot(256,145,73,gold);dot(256,145,69,green);
  ink('M239 82H273L265 134L315 125V158L265 150L272 207H240L248 150L197 159V125L248 134Z',gold);
  for(let i=-3;i<=3;i++){
    dot(256+15*i,142,4,lime);dot(256,142+16*i,4,lime);
  }
  dot(256,142,11,lake);dot(256,142,6,lime);
  ink('M196 242Q205 286 245 290L248 314L214 329V337H298V329L264 314L267 290Q307 286 316 242Z',gold);
  ink('M199 252Q168 235 178 259Q184 271 211 272M311 252Q344 235 334 259Q328 271 301 272',gold,6);
  ink('M212 258Q253 277 299 258M227 327H285',lake,5);
  ink('M191 243H321',lime,6);
  for(const side of [1,-1]) {
    c.save(); if(side<0){c.translate(512,0);c.scale(-1,1);}
    // Sloping backs and folded wings, one bird dipping to drink.
    c.translate(0,side===1?0:-6);
    ink('M120 285L121 320L103 324M141 288L146 322L132 327',gold,4);
    ink('M50 316L87 263Q108 226 151 231Q162 195 190 210L201 225L182 232Q173 286 133 297Q113 302 93 285L62 322Z',lime);
    ink('M198 222L217 236L191 231Z',gold);
    dot(183,219,5,dark);dot(184,218,1.8,lime);
    ink('M161 245Q127 235 91 277Q137 283 161 245Z','#997547');
    for(let i=0;i<4;i++)ink('M'+(100+10*i)+' 274l20 -19',gold,3);
    ink('M49 302Q108 221 107 155',gold,4);
    for(let i=0;i<5;i++){
      const x=103-i*i*1.65,y=163+20*i;
      for(const sign of [-1,1]){
        c.save(); c.translate(x,y);c.scale(sign,1);
        ink('M0 0Q6 -22 28 -21Q20 -1 0 0',i%2?green:'#a2944c');
        c.restore();
      }
    }
    c.restore();
  }
  // A simple titulus flanked by vine scrolls, no invented date.
  c.fillStyle='#d5b387';c.fillRect(0,386,512,126);
  c.strokeStyle='#84613f';c.lineWidth=2;c.strokeRect(11,395,490,107);
  c.font='49px serif';c.fillStyle='#5e4130';c.textAlign='center';
  [...'BARBATVS'].forEach((letter,i)=>{
    c.save(); c.translate(119+39*i,465+Math.sin(i*5)*1.7);
    c.rotate(.044*Math.sin(i*7));c.fillText(letter,0,0);c.restore();
  });
  for(const x of [65,447]){
    dot(x,449,30,'#9f724f');dot(x,449,27,'#b19068');
    c.translate(x,449);ink('M-19 -6L-5 -4L-7 -21H7L5 -4L19 -6V6L5 4L7 21H-7L-5 4L-19 6Z',lime);
    c.translate(-x,-449);
  }
  // Exposed plaster and worn-through pigment, larger losses near edges.
  for (let i=0;i<840;i++){
    const x=256+256*Math.sin(994*i),y=256+256*Math.sin(51.16*i);
    c.globalAlpha=.19+.11*Math.sin(i);
    for(let j=0;j<13;j++)dot(x+6*Math.sin(j*i),y+4*Math.cos(13*j+i),1.22+Math.sin(i+j),'#ae9279');
  }
  const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
