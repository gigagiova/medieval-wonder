// Compare the actual game coordinates, including the quantised deformation,
// with the map references. Run with tsx from the project root.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { SITES, GATES } from '../src/benevento/sites';
import { REGISTERED_WALL_TOWERS } from '../src/benevento/tower-sites';
import { WALL700, RAW_WALL700, distPolyline, baseHeight, DATUM, RIVERS, GEO_STREETS, type P2 } from '../src/benevento/geo';
import { planPoint } from '../src/benevento/plan-registration';
import { terrain } from '../src/benevento/geo.json';
import controls from './benevento/landmark-controls.json';
import survey from './benevento/curtain-survey.json';

const rad=Math.PI/180;
const round=(n:number)=>Math.round(n*100)/100;
// WGS84 ECEF chord distance at sea level, independent of game projection.
// The arc/chord discrepancy at these metre-scale baselines is sub-millimetre.
function xyz(lon:number,lat:number) {
  const a=lat*rad,b=lon*rad,e2=0.00669437999014;
  const N=6378137/Math.sqrt(1-e2*Math.sin(a)**2);
  return [N*Math.cos(a)*Math.cos(b),N*Math.cos(a)*Math.sin(b),N*(1-e2)*Math.sin(a)];
}
const distance=(a:number[],b:number[])=>Math.hypot(...a.map((v,i)=>v-b[i]));
const points=Object.entries(controls).map(([id,{lon,lat,way}])=>{
  const {x,z}=SITES[id]??REGISTERED_WALL_TOWERS.find(t=>t.id===id)!;
  const target=[(lon-14.7745)*111320*Math.cos(rad*41.1305),(41.1305-lat)*110574];
  return {id,way,x,z,target,reference:xyz(lon,lat),offset:round(distance(target,[x,z])),elevation:round(baseHeight(x,z)+DATUM)};
});
const baselines=points.flatMap((a,i)=>points.slice(i+1).map(b=>({
  pair:[a.id,b.id],reference:distance(a.reference,b.reference),game:Math.hypot(a.x-b.x,a.z-b.z)
}))).filter(l=>l.reference>=200);
const ratio=baselines.reduce((s,l)=>s+l.game*l.reference,0)/baselines.reduce((s,l)=>s+l.reference**2,0);
const stats=(arr:number[])=>{
  arr.sort((a,b)=>a-b);
  return {mean:round(arr.reduce((s,n)=>s+n,0)/arr.length),p90:round(arr[Math.floor(arr.length*.9)]),max:round(arr.at(-1)!)};
};
function dimensions(ring:P2[]){
  const span=(i:number)=>Math.max(...ring.map(p=>p[i]))-Math.min(...ring.map(p=>p[i]));
  let area=0,length=0;
  ring.forEach(([x,z],i)=>{
    const b=ring[(i+1)%ring.length];
    area+=x*b[1]-z*b[0];length+=distance([x,z],b);
  });
  return {eastWest:round(span(0)),northSouth:round(span(1)),length:round(length),hectares:round(Math.abs(area)/20000)};
}
let surveyed=0;
const lines=Object.values(survey);
const sample=lines.flatMap(v=>{
  const d=[0];
  for(let i=1;i<v.length;i++)d.push(d[i-1]+distance(v[i],v[i-1]));
  const len=d.at(-1)!,n=Math.floor(len/6)+1;
  surveyed+=len;
  let k=1;
  return Array.from({length:n+1},(_,i)=>{
    const s=len*(i/n);
    while(d[k]<s)k++;
    const t=(s-d[k-1])/(d[k]-d[k-1]);
    return v[k].map((val,j)=>val*t+v[k-1][j]*(1-t));
  });
});
const gap=(ring:P2[])=>stats(sample.map(([x,z])=>distPolyline(x,z,ring,true)));
// A bilinear cell's Jacobian determinant is affine, so its minimum is at a corner.
let minDet=Infinity;
for(let x=-550;x<710;x+=10)for(let z=-420;z<270;z+=10){
  const [a,b,c,d]=[planPoint([x,z]),planPoint([x+10,z]),planPoint([x,z+10]),planPoint([x+10,z+10])];
  for(const [p,q] of [[a,b],[c,d]])for(const [r,s] of [[a,c],[b,d]])
    minDet=Math.min(minDet,((q[0]-p[0])*(s[1]-r[1])-(q[1]-p[1])*(s[0]-r[0]))/100);
}
const report={
  positions:points.map(({id,way,x,z,offset,elevation})=>({id,way,x,z,offset,elevation})),
  baselines:baselines.length,scale:+ratio.toFixed(5),
  absoluteDistanceError:stats(baselines.map(l=>Math.abs(l.game-l.reference))),
  longest:baselines.sort((a,b)=>b.reference-a.reference).slice(0,5).map(l=>({...l,game:round(l.game),reference:round(l.reference)})),
  lines:lines.length,surveyLength:round(surveyed),samples:sample.length,
  before:{...dimensions(RAW_WALL700),gap:gap(RAW_WALL700)},
  after:{...dimensions(WALL700),gap:gap(WALL700)},minDet:round(minDet),
};
console.log(JSON.stringify(report,null,2));
const snapshot={report,lines,points,terrain,raw:RAW_WALL700,wall:WALL700,
  sites:Object.values(SITES).map(({id,x,z,name})=>({id,x,z,name})),gates:GATES,rivers:RIVERS,roads:GEO_STREETS.filter(s=>s.main)};
assert(minDet>.3 && Math.abs(1-ratio)<.01);
assert(report.after.gap.mean<2.5 && report.after.gap.p90<5);
assert(points.every(p=>p.offset<(p.id==='quadraginta'?12:10)));

const target=process.argv[2];
if(target?.endsWith('.html')){
  const template=readFileSync(target,'utf8');
  const old=JSON.parse(readFileSync('docs/benevento/terrain-audit/tinitaly/candidate-terrain.json','utf8'));
  const data=JSON.stringify({...snapshot,old}).replaceAll('<','\\u003c');
  const slot=/^const D=.*?(?=, G=D\.terrain,)/m;
  assert(slot.test(template));
  writeFileSync(target,template.replace(slot,()=> 'const D='+data));
}else if(target) writeFileSync(target,JSON.stringify(snapshot));
