// npx tsx tools/check-ridge.ts
// Independent slope signs. The OSM rise labels are never used in the bake.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3} from 'three';
import {baseHeight, DATUM, type P2} from '../src/benevento/geo';
import { terrain } from '../src/benevento/geo.json';
import {SITES,siteToWorld} from '../src/benevento/sites';
import {field, fastTerrain, worldTerrain} from '../src/displace';

const old = JSON.parse(readFileSync('docs/benevento/terrain-audit/tinitaly/candidate-terrain.json','utf8'));
const dm = Buffer.from(old.dm,'base64');
function before(x:number,z:number) {
  const u=(x-old.x0)/old.step,v=(z-old.z0)/old.step;
  const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;
  const at=(i:number,j:number)=>dm.readInt16LE(2*(j*old.nx+i))/10;
  // Sample the archived grid with the same Catmull–Rom interpolant as baseHeight.
  function cubic(t:number,f:(k:number)=>number,k:number){
    const p=f(k-1),q=f(k),r=f(k+1),s=f(k+2);
    return q+.5*t*((r-p)+t*((2*p-5*q+4*r-s)+t*(-p+3*q-3*r+s)));
  }
  return cubic(b,row=>cubic(a,col=>at(col,row),i),j);
}
const controls: Record<string,number[]> = JSON.parse(readFileSync('docs/benevento/terrain-audit/ridge/inclines.json','utf8'));
let previous=0, now=0;
for (const [way,[x,z,u,v]] of Object.entries(controls)) {
  if(before(x,z)<before(u,v)) previous++;
  if(baseHeight(x,z)<baseHeight(u,v)) now++;
  else console.log('Unresolved grade on OSM way',way);
}
console.log('Steps facing uphill as marked',previous,'→',now,'of',Object.keys(controls).length);
// Treat signs as a diagnostic. Street tags are independent checks,
// never a height constraint on a terrain model.
const data = Buffer.from(terrain.dm,'base64');
assert.equal(terrain.step,5);
assert.equal(terrain.unitsPerMetre,100);
assert.equal(data.length,terrain.nx*terrain.nz*2);
let samples=0;
const d = new Vector3();
for(let i=0;i<terrain.nx*terrain.nz;i++){
  const x=terrain.x0+(i%terrain.nx)*terrain.step;
  const z=terrain.z0+Math.floor(i/terrain.nx)*terrain.step;
  const height=data.readInt16LE(2*i)/terrain.unitsPerMetre;
  const base=baseHeight(x,z)+DATUM;
  assert.equal(base,height);
  assert.equal(worldTerrain(x,z),baseHeight(x,z));
  assert.equal(fastTerrain(x,z),baseHeight(x,z));
  assert.equal(field(x,0,z,'ground',d).lengthSq(),0);
  // Also sample between nodes, where narrow adjustments can be hidden.
  if(i%terrain.nx!==terrain.nx-1 && i<terrain.nx*(terrain.nz-1)){
    const sum=[i,i+1,i+terrain.nx,i+terrain.nx+1].reduce((s,n)=>s+data.readInt16LE(2*n),0);
    const expected=sum/(4*terrain.unitsPerMetre)-DATUM;
    for(const sample of [worldTerrain,fastTerrain])
      assert(Math.abs(sample(x+2.5,z+2.5)-expected)<1e-12);
    samples++;
  }
}
console.log({surveyNodes:data.length/2,cellCentres:samples});
// Sample both the DTM and the displaced surface. Follow the measured
// street to the left after leaving Porta Summa. No significant reverse
// ridge should appear along the northward descent.
const street:P2[] = [[682.3,87.5],[677.6,40.2],[676.5,26],[675.5,14.8],
  [671.1,-44.5],[670.4,-76.7],[674.2,-105],[680.7,-132.9],[686.6,-158.1]];
const sample=(x:number,z:number)=>{
  const d=field(x,0,z,'ground',new Vector3());
  return {x,z,old:before(x,z),grid:baseHeight(x,z)+DATUM,world:worldTerrain(x,z)+DATUM,
    ground:fastTerrain(x+d.x,z+d.z)+d.y+DATUM};
};
const points=street.map(([x,z])=>sample(x,z));
console.table(points.map(p=>Object.fromEntries(Object.entries(p).map(([k,v])=>[k,+v.toFixed(2)]))));
const last=points[points.length-1];
console.log("Fall along Viale dei Rettori", points[0].ground-last.ground);
assert(points[0].ground>points[1].ground);
for(const p of points)assert(Math.abs(p.grid-p.ground)<.001);
let worst=0, low=Infinity;
for(let i=1;i<street.length;i++){
  const [x,z]=street[i-1],[u,v]=street[i];
  const steps=Math.ceil(Math.hypot(u-x,v-z)/.5);
  for(let k=0;k<=steps;k++){
    const h=sample(x+(u-x)*k/steps,z+(v-z)*k/steps).ground;
    low=Math.min(low,h);
    worst=Math.max(worst,h-low);
  }
}
console.log('Largest local uphill variation along the descent',worst.toFixed(3),'m');
// Check the survey along the full exit axis, including the approach.
for(const distance of [-10,-5,0,5,10,15,20,25,30,45,60,80]){
  const p=sample(...siteToWorld(SITES.arcusSacramenti,0,distance));
  console.log('Sacramenti',distance,p.grid.toFixed(2),p.ground.toFixed(2));
  assert.equal(p.grid,p.ground);
}
for(const id of ['castellumAquae','episcopium','arcusTraiani','arcusSacramenti','curtis','sanctusHilarius','sanctusPetrus']) {
  const s=SITES[id];
  assert(Math.abs(fastTerrain(s.x,s.z)-baseHeight(s.x,s.z))<.1,id+' footing mismatch');
}
