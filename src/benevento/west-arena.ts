// Conjectural tabernae along the arena approaches. One shop still has a
// strip of its brick barrel, the others have been quarried for walling.
// The embedded dolium is a southern Italian parallel (Pompeii, Regio V).
import { BoxGeometry, Vector3 } from 'three';
import { Acc, Frame } from '../arch/kit';
import { DETAIL, rng, type Builder } from '../builder';
import type { MatName } from '../materials';
import type { WestSite } from './west-plan';

const bell = (x: number) => Math.exp(-x * x);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function arenaYard(b: Builder, p: WestSite) {
  const rand = rng(p.seed), near = !DETAIL.mid, show = b.mode !== 'collide';
  const c = Math.cos(p.ry), s = Math.sin(p.ry);
  const f = Frame.facade(p.x,p.z,c,-s,s,c);
  const a = new Acc();
  const flank = p.w / 2 - 1.32, rear = 1.24 - p.d / 2, front = -rear;
  const bays = p.w >= 15 || (p.w > 14 && rand() < .5) ? 3 : 2;
  const x = Array.from({length:bays+1}, (_,i) =>
    mix(-flank,flank,i/bays) + (i && i<bays ? (rand()-.5)*.55 : 0));
  const bay = Math.floor(rand()*bays), spring = 2.35 + .46*rand();
  const passage = (bay + 1 + Math.floor(rand()*(bays-1))) % bays;
  const phase = rand()*Math.PI*2, roof = rand() < .74;
  const d = front - rear, v0 = rear + d*(.08+.29*rand()), v1 = front - d*(.04+.16*rand());
  const n = near ? 8 : 3, half = .37;
  const rearGap = mix(x[passage],x[passage+1],.43+.14*rand());
  const ivy: NonNullable<WestSite['ivy']> = [];
  if (show) p.ivy = ivy;

  function proxy(u:number,v:number,w:number,h:number,depth:number) {
    if (b.mode === 'render') return;
    const q = f.p(u, (h-.35)*.5, v);
    b.collideShape(new BoxGeometry(w,h+.35,depth).rotateY(p.ry).translate(q.x,q.y,q.z),'stone');
  }

  // Shared party walls, with a worn crown along each exposed stretch.
  // A seated stretch ends exactly at the intrados and extrados, sharing
  // both curves' samples. There is no buried top face under the barrel.
  function wall(axis:number, start:number, end:number, height:number,
                cross:boolean, seated:boolean, material:'brick'|'rubble') {
    const len = end-start;
    const phi = phase+axis, centre = .24+.45*rand(), drop = .4+.45*rand();
    const crest = (t:number) => {
      const q = start+t*len;
      const high = height*(.88+.15*Math.cos(t*4+phi)-drop*bell((t-centre)/.21));
      const worn = Math.max(.48, high+.077*Math.sin(q*3.4+phi)+.055*Math.sin(q*5.2));
      if (!seated) return worn;
      const loss = q<v0 ? (v0-q)/(v0-start) : q>v1 ? (q-v1)/(end-v1) : 0;
      return mix(spring,worn,loss*(2-loss));
    };
    if (cross) proxy((start+end)/2,axis,len,height,half*2);
    else proxy(axis,(start+end)/2,half*2,Math.max(height,seated?spring:0),len);
    if (!show) return;
    if (cross || Math.abs(axis)===flank) {
      const t = seated ? (.5*(v0+v1)-start)/len : centre>.5 ? .23 : .77;
      const q = start+t*len;
      const width = seated ? v1-v0 : len*.35;
      const side = Math.sign(axis);
      if (width>1.25) ivy.push({
        u:cross?q:axis+side*half, v:cross?axis-half:q, nx:cross?0:side,nz:cross?-1:0,
        h:Math.min(crest(t),crest(t-.13),crest(t+.13))*.89,width
      });
    }
    const at = (q:number,y:number,w:number) => cross ? f.p(q,y,axis+w) : f.p(axis-w,y,q);
    const section = (q:number,seat:boolean) => {
      const t=(q-start)/len, h=seat?spring:crest(t);
      const edge=.073*Math.sin(q*3.61+phi);
      const roll=seat ? 0 : Math.min(.14+edge*.46,h*.24);
      // The end of a wall has lost its corners. Roll the two skins
      // into a narrower scar rather than cutting through the full bed.
      const endWear = near && (q===start || q===end) ? .127+edge*.26 : 0;
      const side=(dir:number) => {
        const base=at(q,-.39,dir*(half+.044-endWear));
        const retreat=endWear*(q===start ? 1 : -1)*(.39+dir*edge);
        const top=at(q+retreat,h,dir*(half-roll-endWear*.74));
        if(!near)return [base,top];
        return [base, at(q,.14+edge,dir*(half+.022-endWear)), at(q,h-(seat ? .27 : roll),dir*(half+.29*edge-endWear)),top];
      };
      return [side(1),side(-1)];
    };
    type Pair = Vector3[][];
    const cap = (line:Pair, first:boolean) => {
      const [l,r]=first?[1,0]:[0,1];
      for(let j=1;j<line[l].length;j++)
        a.quad(material,line[l][j-1],line[r][j-1],line[r][j],line[l][j]);
    };
    let last=section(start,false);
    cap(last,true);
    function strip(from:number,to:number,covered=false) {
      const lo=near && from===start ? from+.114 : from;
      const hi=near && to===end ? to-.114 : to;
      const count=covered?n:Math.max(1,Math.ceil((hi-lo)/(near ? .57 : 1.56)));
      const steps=Array.from({length:count},(_,i)=>mix(lo,hi,(i+1)/count));
      if(lo!==from)steps.unshift(lo);
      if(hi!==to)steps.push(to);
      for(const [i,q] of steps.entries()) {
        const next=section(q,covered || (seated && i===steps.length-1 && to===v0));
        const top=next[0].length-1;
        for(let j=0;j<top;j++) {
          const m=near && j===0?'soil':material;
          a.quad(m,last[0][j],next[0][j],next[0][j+1],last[0][j+1]);
          a.quad(m,next[1][j],last[1][j],last[1][j+1],next[1][j+1]);
        }
        if(!covered)a.quad('rubble',last[0][top],next[0][top],next[1][top],last[1][top]);
        last=next;
      }
    }
    if (seated) {
      strip(start,v0);
      strip(v0,v1,true);
      strip(v1,end);
    } else strip(start,end);
    cap(last,false);
  }

  const brick = rand()<.67;
  wall(rear,-flank-.1,rearGap-.96,1.75+rand()*2.12,true,false,brick?'brick':'rubble');
  wall(rear,rearGap+.96,flank+.1,1.31+rand()*1.9,true,false,brick?'brick':'rubble');
  for(let i=0;i<=bays;i++){
    const seat=roof && (i===bay || i===bay+1);
    const end=seat?front:front-rand()*d*.24;
    const h=seat?1.28+rand()*1.48:1.25+rand()*2.44;
    // The partition of the stripped room has been robbed down to soil.
    if(!seat && i>0 && i<bays) {
      wall(x[i],rear,end*(rand()-.5),h,false,false,'rubble');
    } else wall(x[i],rear,end,h,false,seat,seat||brick?'brick':'rubble');
  }

  const counter = rand() < .54;
  const endBay = bay===0?bays-1:0;
  const side = endBay===0 ? 1 : -1;
  const bench = x[endBay===0?0:bays]+side*1.22;
  const edge = front-d*.28;
  if(counter) proxy(bench,edge,1.78,.78,.89);
  const drumX=x[bay]+1.03;
  proxy(drumX,rear+1.85,.65,.54,1.36);
  if(!show)return;

  if(roof){
    // The near springing, where water drips off the open end.
    const side=bay===0?-1:1;
    ivy.push({u:x[side<0?bay:bay+1]+side*half,v:v1-.85,nx:side,nz:0,h:spring,width:1.54});
    const centre=(x[bay]+x[bay+1])/2, radius=centre-x[bay]-half;
    const slices=near?20:9;
    const bow = .79+.18*rand();
    // Loss propagates from each open end, leaving longer tongues on the
    // haunches. The irregular cut through the core is visible from above.
    function arch(i:number) {
      const t=i*Math.PI/slices, X=-Math.cos(t), Y=Math.sin(t);
      const back=v0+Y*(.56+.43*Math.sin(4*t+phase));
      const fore=v1-Y*(.87+.34*Math.cos(3*t-phase)+.13*Math.sin(9*t));
      const curve=(k:number,outer:boolean) => {
        const z=mix(back,fore,k);
        const loss = .19+.071*Math.cos(2*z+phase)+.046*Math.sin(7*t);
        const r=radius+(outer?half*2:0);
        const rise=Y*(r*bow-(outer?loss:0)+.059*Math.sin(5*t+phase));
        return f.p(centre+X*r,spring+rise,z+(outer?Y*.13*Math.sin(7*t+phase):0));
      };
      return Array.from({length:n+1},(_,k)=>[curve(k/n,false),curve(k/n,true)]);
    }
    let prev=arch(0);
    for(let i=1;i<=slices;i++) {
      const next=arch(i);
      for(let j=0;j<n;j++){
        a.quad('brick',prev[j][0],next[j][0],next[j+1][0],prev[j+1][0]);
        a.quad('rubble',prev[j][1],prev[j+1][1],next[j+1][1],next[j][1]);
      }
      a.quad('brick',prev[0][0],prev[0][1],next[0][1],next[0][0]);
      a.quad('brick',prev[n][0],next[n][0],next[n][1],prev[n][1]);
      prev=next;
    }
  }
  if(counter) dolium(a,f,bench,edge,phase);
  spoil(a,f,drumX,rear+1.85,phase);
  if(near){
    // Fans of chips by the broken jambs, with clear tracks down the middle.
    for (const [u,v,sign] of [[drumX,rear+2,1],[x[bay+1],front-.5,-1],[bench,edge-.54,side]]) {
      for(let i=0;i<12;i++) {
        const r=.066+rand()**2*.21;
        const cx=u+sign*(.27+rand()*.84), cz=v-rand()*1.23;
        const crest=f.p(cx+.13*r,r*(.45+rand()*.44)+.095,cz-.18*r);
        const m=i%3?'limestone':'marble';
        const ring=Array.from({length:5},(_,j)=>{
          const t=j*Math.PI*.4+i;
          return f.p(cx+Math.sin(t)*r,-.13,cz+Math.cos(t)*r*(1+.6*rand()));
        });
        const cap=ring.map((q,j)=>q.clone().lerp(crest,.59+.105*Math.sin(j*2+i)));
        for(let j=0;j<5;j++){
          const k=(j+1)%5;
          a.quad(m,ring[j],ring[k],cap[k],cap[j]);
          if(j>0 && j<4)a.tri(m,cap[0],cap[j],cap[j+1]);
        }
      }
    }
  }
  a.flush(b);
}

// One continuous surface from the foot of the counter into the jar.
// Most of its rim is gone, with compacted earth at the bottom.
function dolium(a:Acc,f:Frame,u:number,v:number,phase:number) {
  const n=DETAIL.mid?9:24;
  const centre=f.p(u,.34,v);
  function profile(i:number) {
    const t=2*Math.PI*i/n, x=Math.sin(t), z=Math.cos(t);
    const out=1/Math.pow(x**4+z**4,1/4);
    const h=.79+.06*Math.sin(t+phase)-.22*bell((x+.85)/.27);
    const point=(r:number,y:number) => f.p(u+x*r*.89*out,y,v+z*r*.445*out);
    if(DETAIL.mid)return [point(1,-.23),point(.95,h)];
    const round=(r:number,y:number) => f.p(u+.09+x*r,y,v+z*r);
    const chip=.102*bell((Math.sin(1.5*t+phase)+1)*2.3);
    return [point(1,-.23),point(.96,h-.14),point(1,h-.075),point(.94,h),
      round(.26,.79),round(.25,.855-chip),round(.204,.86-chip),round(.177,.816-chip),round(.23,.39)];
  }
  const layers:MatName[]=['brick','marble','marble','marble','clay','clay','clay','clay'];
  let prev=profile(0);
  for(let i=1;i<=n;i++) {
    const next=profile(i);
    for(let j=1;j<prev.length;j++)a.quad(layers[j-1],prev[j-1],next[j-1],next[j],prev[j]);
    const k=prev.length-1;
    a.tri('soil',prev[k],next[k],centre);
    prev=next;
  }
}

// A chipped length of fluted shaft on its side, awaiting reuse.
function spoil(a:Acc,f:Frame,u:number,v:number,phase:number) {
  const n=DETAIL.mid?9:36;
  function section(i:number) {
    const t=2*Math.PI*i/n, x=Math.cos(t), y=Math.sin(t);
    const r=.32-(DETAIL.mid||i%2?0:.025), cut=.71-.19*bell((x+.34)/.48)+.04*Math.sin(t*4+phase);
    const at=(k:number,z:number) => f.p(u+k*r*x,.203+k*r*y+.08*z,v+z);
    return DETAIL.mid?[at(1,-.68),at(.94,cut)]:[at(.95,-.69),at(1,-.63),at(.94,cut-.06),at(.82,cut)];
  }
  const butt=f.p(u,.15,v-.69), snap=f.p(u,.24,v+.54);
  let prev=section(0);
  for(let i=1;i<=n;i++){
    const next=section(i), k=prev.length-1;
    for(let j=0;j<k;j++)a.quad('marble',prev[j],next[j],next[j+1],prev[j+1]);
    a.tri('marble',butt,next[0],prev[0]);
    a.tri('marble',snap,prev[k],next[k]);
    prev=next;
  }
}
