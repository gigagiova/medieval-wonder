// Generate a deterministic, auditable set of lost-building envelopes once,
// off-device. The angles of the fronts come from the lanes, not a city grid.
import {writeFileSync} from 'node:fs';
import {ROADS, SITES} from '../src/benevento/sites';
import {WALL700, RIVERS, inPoly, baseHeight, type P2} from '../src/benevento/geo';
import {westPaths, type WestSite} from '../src/benevento/west-plan';
import {rng} from '../src/builder';

const random=rng(700057), range=(a:number,b:number)=>a+(b-a)*random();
const sites:WestSite[]=[];
type Box=Pick<WestSite,'x'|'z'|'w'|'d'|'ry'>;
const axis=(a:Box)=>[[Math.cos(a.ry),-Math.sin(a.ry)],[Math.sin(a.ry),Math.cos(a.ry)]];
function gap(a:Box,b:Box){
  const bound=(a.w+a.d+b.w+b.d)*.5+2;
  if(Math.abs(a.x-b.x)>bound || Math.abs(a.z-b.z)>bound)return Infinity;
  const A=axis(a),B=axis(b);
  return Math.max(...[...A,...B].map(([u,v])=>{
    const projection=(r:Box,axes:number[][])=>.5*(r.w*Math.abs(u*axes[0][0]+v*axes[0][1])+r.d*Math.abs(u*axes[1][0]+v*axes[1][1]));
    return Math.abs((a.x-b.x)*u+(a.z-b.z)*v)-projection(a,A)-projection(b,B);
  }));
}
const barriers:Box[]=[];
function protect(path:P2[],padding:number){
  for(let i=1;i<path.length;i++) {
    const [x,z]=path[i-1],dx=path[i][0]-x,dz=path[i][1]-z;
    const n=Math.ceil(Math.hypot(dx,dz)/18);
    for(let j=0;j<n;j++){
      const t=(j+.5)/n;
      barriers.push({x:x+dx*t,z:z+dz*t,w:Math.hypot(dx,dz)/n+2*padding,d:2*padding,ry:Math.atan2(-dz,dx)});
    }
  }
}
for(const r of ROADS)protect(r.pts,r.w/2+2.1);
// Preserve the random sequence for the original rows of lots, including
// speculative frontages that die at the later curtain. Only the paths
// in west-plan are actually walked or painted. Clip to these after packing.
const paths=westPaths.slice();
paths.splice(8,0,[[-390,-310],[-405,-269],[-413,-234],[-405,-209],[-397,-176]]);
paths.splice(13,0,[[-405,-269],[-378,-255],[-358,-227],[-370,-199],[-382,-162]]);
paths[9]=[[-489,-372],[-494,-387],...paths[9].slice(3)];
paths[3]=paths[3].map(([x,z])=>x===-450?[-445,z]:[x,z]);
for(const r of paths)protect(r,1.85);
for(const r of RIVERS)protect(r.pts,r.w/2+10);
protect([...WALL700,WALL700[0]],11);
const S=SITES;
const exclusions:[number,number,number][]=[
  [S.theatrum.x,S.theatrum.z,54],[S.thermae.x,S.thermae.z,32],
  [S.amphitheatrum.x,S.amphitheatrum.z,61],[-517,-27,20],[-639.37,-305.71,18],
  [-692,2,22],[-715,-165,19],
];
// Vault and its known side branches together with the older court plans.
function fits(p:WestSite){
  const c=Math.cos(p.ry),s=Math.sin(p.ry);
  if(p.x < -698 || p.z < -455 || p.z>55 || p.x> -143 || inPoly(p.x,p.z,WALL700))return false;
  for(const [x,z,r] of exclusions) {
    const u=(x-p.x)*c-(z-p.z)*s, v=(x-p.x)*s+(z-p.z)*c;
    if(Math.hypot(Math.max(0,Math.abs(u)-p.w/2),Math.max(0,Math.abs(v)-p.d/2))<r)return false;
  }
  if(Math.hypot(p.x+548,p.z+392)<85 && gap(p,{x:-546,z:-392,w:119,d:43,ry:-.38})<=0)return false;
  if(barriers.some(k=>gap(p,k)<=0) || sites.some(k=>gap(p,k)<1.75))return false;
  let min=Infinity,max=-Infinity;
  for(const a of [-.5,0,.5])for(const b of [-.5,0,.5]){
    const x=p.x+c*a*p.w+s*b*p.d,z=p.z-s*a*p.w+c*b*p.d;
    const h=baseHeight(x,z);
    min=Math.min(min,h);max=Math.max(max,h);
  }
  return max-min<(p.kind==='trace'?1.7:1.62);
}

type Kind=WestSite['kind'];
function row(path:P2[],side:number,offset:number,skip:number,palette:Kind[]) {
  const lengths=path.slice(1).map(([x,z],i)=>Math.hypot(x-path[i][0],z-path[i][1]));
  const end=lengths.reduce((a,b)=>a+b,0);
  function point(dist:number){
    let i=0;
    while(i<lengths.length-1 && dist>lengths[i])dist-=lengths[i++];
    const [x,z]=path[i], [u,v]=path[i+1];
    return [x+(u-x)*dist/lengths[i],z+(v-z)*dist/lengths[i]];
  }
  let t=range(1,6);
  while(t<end-5){
    const kind=palette[Math.floor(random()*palette.length)],small=kind==='trace';
    const w=small?range(7,11):range(13,19.8), d=small?range(5,9):range(10,14.9);
    if(random()<skip){t+=range(6,19);continue;}
    const at=t+w/2, [x,z]=point(at),[x0,z0]=point(t),[x1,z1]=point(t+w);
    const ry=Math.atan2(z0-z1,x1-x0)+(side>0?Math.PI:0)+range(-.064,.064);
    const seed=Math.floor(random()*1e8);
    let ok=false;
    for(const setback of [0,2.9,6.1]){
      const back=offset+d/2+range(-.5,1.4)+setback;
      const p={x:x-Math.sin(ry)*back,z:z-Math.cos(ry)*back,w,d,ry,kind,seed};
      if(fits(p)){sites.push(p);ok=true;break;}
    }
    t+=ok?w+range(2.2,4.8):range(3.6,6.3);
  }
}
const appia=ROADS[0].pts.filter(([x])=>x>=-700), bridge=ROADS[1].pts.filter(([x])=>x<=-168&&x>=-690);
const A:Kind[]=['arena','arena','house','gallery','trace'];
const B:Kind[]=['thermal','house','gallery','trace','house'];
const C:Kind[]=['gallery','gallery','house','arena','trace'];
const D:Kind[]=['house','house','house','arena','trace'];
for(const side of [-1,1]){
  row(paths[0],side,2.3,.04,A);
  row(paths[7],side,2.8,.1,D);
  row(paths[9],side,3,.12,C);
  row(appia,side,4.9,.16,C);
  row(bridge,side,4.6,.14,D);
  row(ROADS.find(q=>q.name==='Semita Porticus')!.pts,side,4.4,0,C);
}
for(const side of [-1,1])for(const i of [3,4,5,1,2,6,8])row(paths[i],side,2.7,.13,i<3?A:i===6?C:B);
for(const side of [-1,1]){
  row(paths[0],side,21,.32,A);
  row(bridge,side,24,.38,D);
  row(appia,side,24,.32,C);
  for(const i of [7,3,4,6,8,2,9])row(paths[i],side,21,.36,i===7?D:i===9?C:B);
}
for(const side of [-1,1])for(const i of [10,11,12,13,14])row(paths[i],side,2.75,.2,i===12?C:i===14?D:B);
// A small number of higher surviving arcaded rooms rising over the gallery.
row([[-613,-441],[-579,-431],[-544,-419],[-516,-409]],1,1.9,.1,C);
// A narrow dogleg beside an existing shop proved impassable. Omit
// intrusions into the new verge without reshuffling the rest of the city.
barriers.length=0;
for(const path of westPaths)protect(path,1.76);
for(let i=sites.length-1;i>=0;i--)if(barriers.some(k=>gap(sites[i],k)<0))sites.splice(i,1);
console.log(Object.fromEntries(['arena','house','thermal','gallery','trace'].map(k=>[k,sites.filter(p=>p.kind===k).length])),sites.length);
const packed=sites.map(({kind,x,z,ry,w,d,seed})=>[kind,+x.toFixed(2),+z.toFixed(2),+ry.toFixed(4),+w.toFixed(2),+d.toFixed(2),seed]);
writeFileSync('src/benevento/west-sites.json','[\n'+packed.map(p=>JSON.stringify(p)).join(',\n')+'\n]\n');
