import { parchment } from './codex';
import { headpiece, finis, rule } from './floret';
import { bronze } from './benevento/malies';
import type { Lore } from './benevento/lore';

const pictures=new Map<string,Promise<HTMLImageElement>>();
function illustration(svg:string) {
  if (!pictures.has(svg)) {
    const img=new Image();
    img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" '));
    pictures.set(svg,img.decode().then(()=>img));
  }
  return pictures.get(svg)!;
}

export async function inscription(c:CanvasRenderingContext2D,l:Pick<Lore,'id'|'language'|'greek'|'kind'|'latin'>,index:number,title:string,gloss:string,trail:string,face:boolean) {
  const lang=l.language ?? (l.greek?'el':'la');
  const original=index===(lang==='he'?1:0);
  const display=l.kind==='inscription'||l.kind==='graffito'||lang!=='la'?'Cardo':'Uncial Antiqua';
  const [vine,flower,divider,coin]=await Promise.all([
    illustration(headpiece),illustration(finis),illustration(rule),
    original&&l.id==='malies'?illustration(bronze(face)):null,
    document.fonts.load('40px "'+display+'"',l.latin).catch(()=>[]),
    document.fonts.load('40px "IM Fell English"',title).catch(()=>[]),
  ]);
  c.scale(1.6,1.6);
  parchment(c,0,0,500,690,173+index+title.length,index===0,l.kind==='scroll');
  if (l.kind!=='scroll') {
    c.strokeStyle='#8c431880'; c.lineWidth=1;
    c.strokeRect(43,54,414,582);c.strokeRect(48,59,404,572);
    for(const x of [45.5,454.5]) for(const y of [56.5,633.5]) {
      c.save();c.translate(x,y);c.rotate(Math.PI/4);
      c.fillStyle='#922815';c.fillRect(-6,-6,12,12);
      c.fillStyle='#e0b145';c.fillRect(-2,-2,4,4);c.restore();
    }
    for(let y=76;y<625;y+=22) {
      c.fillStyle='#56280d99';c.fillRect(original?23:475,y,2,2);
    }
  } else {
    c.strokeStyle='#88502080';
    for (const y of [83,88,602,607]) {
      c.beginPath(); c.moveTo(index===0?52:0,y);c.lineTo(index===0?500:448,y);c.stroke();
    }
  }
  // Fit complete paragraphs on the leaf, including author-supplied line
  // breaks. Measure after loading the Greek and Hebrew faces.
  function block(text:string,size:number,font:string,height:number,color:string,center=true) {
    let lines:string[]=[];
    for(;;size--) {
      c.font=size+'px "'+font+'",Cardo,serif';
      lines=[];
      for (const para of text.split('\n')) {
        let line='';
        for(const word of para.trim().split(/\s+/)) {
          const next=line?line+' '+word:word;
          if(line&&c.measureText(next).width>362) {lines.push(line);line=word;}
          else line=next;
        }
        lines.push(line);
      }
      if(lines.length*size*1.32<=height || size<=12)break;
    }
    const fontStyle=c.font, pitch=size*1.32;
    return {
      height:lines.length*pitch,
      draw(y:number) {
        c.font=fontStyle;c.textAlign=center?'center':'left';c.fillStyle=color;
        lines.forEach((line,i)=>c.fillText(line,center?250:69,y+i*pitch+size,362));
      }
    };
  }
  if(original) {
    c.direction=lang==='he'?'rtl':'ltr';
    if (lang==='he') {
      const hebrew=block(l.latin,50,display,410,'#291605');
      hebrew.draw((690-hebrew.height)/2);
      return;
    }
    const text=block(l.latin,33,display,coin?150:362,'#321708');
    const y=(690-text.height-(coin?228:0)-172)/2;
    c.drawImage(vine,72,y,356,81);
    if(coin)c.drawImage(coin,146,y+106,208,208);
    text.draw(y+111+(coin?228:0));
    c.drawImage(flower,229,690-y-33,42,42);
  } else {
    const heading=block(title,39,'IM Fell English',114,'#87290f');
    const note=trail?block(trail,21,'IM Fell English',118,'#782413'):null;
    const fixed=heading.height+58+(note?note.height+26:0);
    const text=block(gloss,30,'IM Fell English',535-fixed,'#271509',false);
    const y=(690-fixed-text.height)/2;
    heading.draw(y);
    c.drawImage(divider,165,y+heading.height+18,170,20);
    text.draw(y+heading.height+58);
    if(note)note.draw(690-y-note.height);
  }
}
