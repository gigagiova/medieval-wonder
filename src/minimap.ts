import { home } from './home/site';
import { illustrate, landmark } from './map-landmarks';
import type { getMapData } from './world';
import { drawRuins } from './map-ruins';
import { drawMonuments } from './map-monuments';
import { PONS } from './benevento/pons';

type Point = { x: number; z: number };
export type Interests = { people:()=>Point[]; books:Point[] };
type Plan = ReturnType<typeof getMapData>;

// Keep one local patch of the survey. Turning only rotates this small bitmap.
// The full parchment, including its labels and hit targets, stays lazy.
export function minimap(canvas: HTMLCanvasElement, plan: Plan, interests?: Interests) {
  const ink = document.createElement('canvas');
  ink.width = ink.height = 320;
  const paper = ink.getContext('2d')!;
  const c = canvas.getContext('2d')!;
  canvas.width = canvas.height = 224;
  let cx = Infinity, cz = Infinity;
  function redraw(x: number, z: number) {
    cx = x;
    cz = z;
    paper.setTransform(2, 0, 0, 2, 160 - x * 2, 160 - z * 2);
    paper.fillStyle = '#948055';
    paper.fillRect(x - 80, z - 80, 160, 160);
    paper.lineJoin = paper.lineCap = 'round';
    function line(points: number[][], width: number, color: string, closed = false) {
      paper.beginPath();
      for (const [u, v] of points) paper.lineTo(u, v);
      if (closed) paper.closePath();
      paper.strokeStyle = color;
      paper.lineWidth = width;
      paper.stroke();
    }
    for (const r of plan.rivers) line(r.pts, r.w, '#415d60');
    for (const r of plan.roads) line(r.pts, r.w, '#ddbf89');
    for (const s of plan.streets) {
      paper.beginPath();
      for (const p of s.pts) paper.lineTo(p.x, p.y);
      paper.lineWidth = s.w;
      paper.strokeStyle = s.main ? '#efd49d' : '#d7b77e';
      paper.stroke();
    }
    line([PONS.ne, PONS.sw], 6, '#efd49d');
    const near = (u:number,v:number,r:number) => Math.max(Math.abs(u-x), Math.abs(v-z)) <= 80+r;
    drawMonuments(paper,near);
    paper.fillStyle = '#62452e';
    for (const [index,house] of plan.houses.entries()) {
      const [u, v] = house[0];
      if (Math.abs(u - x) > 115 || Math.abs(v - z) > 115) continue;
      if (plan.ruined[index]) {
        paper.setLineDash([2.7,1.6]);
        line(house, .85, '#514632', true);
        paper.setLineDash([]);
        continue;
      }
      line(house, .65, '#392719', true);
      paper.fill();
    }
    drawRuins(paper,plan,(u,v)=>[u,v],1,near);
    line(plan.wall, 4, '#3c3025', true);
    for (const g of plan.gates) {
      paper.fillStyle = '#e6c38b';
      paper.beginPath();
      paper.arc(g.at[0], g.at[1], 3.5, 0, Math.PI * 2);
      paper.fill();
    }
  }
  // Reuse the parchment illustrations at the same travel points. Never
  // rotate the buildings themselves or turn ordinary house labels into pins.
  const landmarks = plan.teleports.map(t => ({ t, id:landmark(t.name) }))
    .filter(({id,t}) => id !== 'house' && t.name !== 'Tugurium');
  const objects=[...plan.readables,...plan.explorables,...interests?.books??[]];
  let last=-Infinity;
  let px = Infinity, pz = Infinity, angle = Infinity;
  let gx: number | undefined, gz: number | undefined, site: string | undefined;
  return (pos: Point, heading: number, goal?: Point & {name:string;follow?:boolean}) => {
    const { x, z } = pos;
    const now=performance.now();
    if (now-last<100 && Math.hypot(x - px, z - pz) < .12 && Math.abs(heading - angle) < .005 &&
        gx === goal?.x && gz === goal?.z && site === goal?.name) return;
    last=now;
    px = x; pz = z; angle = heading;
    gx = goal?.x; gz = goal?.z; site = goal?.name;
    if (Math.max(Math.abs(x - cx), Math.abs(z - cz)) > 24) redraw(x, z);
    c.setTransform(2, 0, 0, 2, 112, 112);
    c.save();
    c.rotate(-heading);
    const scale = 1.8; // About 31 m to the rim. Keep short approaches legible.
    c.scale(scale, scale);
    c.drawImage(ink, (cx - x) - 80, (cz - z) - 80, 160, 160);
    c.restore();
    c.lineJoin = 'round';
    // Paint beneath the player, people and object dots. Keep the icon
    // beside the arrow on arrival, even before a destination is selected.
    const pins: number[][] = [];
    for (const { t, id } of landmarks) {
      const dx = t.x - x, dz = t.z - z;
      const distance = Math.hypot(dx,dz)*scale;
      if (distance > 54 || (goal && !goal.follow && goal.name === t.name && distance >= 40)) continue;
      const a = distance < 1 ? Math.PI : Math.atan2(dx,-dz)-heading;
      const r = Math.max(20,Math.min(43,distance));
      const u = r*Math.sin(a), v = -r*Math.cos(a);
      if (pins.some(([b,h])=>Math.hypot(b-u,h-v)<20)) continue;
      pins.push([u,v]);
      illustrate(c,id,u,v,id.endsWith('theatrum') ? .46 : .63);
    }
    // Reserve a little room for each neighbour on the small disc. Separate
    // family groups and adjacent manuscripts without burying the player.
    const used:number[][]=[];
    function dot(p:Point,person:boolean){
      const dx=p.x-x,dz=p.z-z,d=Math.hypot(dx,dz)*scale;
      if(d>52)return;
      const a=Math.atan2(dx,-dz)-heading;
      const r=Math.max(11,d);
      const u=r*Math.sin(a),v=-r*Math.cos(a);
      for(let i=0;i<28;i++){
        const radius=4*Math.sqrt(i);
        const X=u+Math.sin(i*2.4)*radius,Y=v+Math.cos(i*2.4)*radius;
        const rr=X*X+Y*Y;
        if(rr<95||rr>2750||used.some(([b,h])=>(X-b)**2+(Y-h)**2<41))continue;
        used.push([X,Y]);
        c.beginPath();
        c.arc(X,Y,person?3.05:2.8,0,2*Math.PI);
        c.fillStyle=person?'#ffdb35':'#e32a17';
        c.strokeStyle='#291309';c.lineWidth=1.15;
        c.fill();c.stroke();
        break;
      }
    }
    const distanceHome=Math.hypot(home.x-x,home.z-z)*scale;
    if(distanceHome<50){
      const angle=Math.atan2(home.x-x,z-home.z)-heading;
      const u=Math.max(16,distanceHome)*Math.sin(angle),v=-Math.max(16,distanceHome)*Math.cos(angle);
      c.save();c.translate(u,v);
      c.fillStyle='#f9d789';c.strokeStyle='#391e0a';c.lineWidth=1.7;
      c.beginPath();c.moveTo(-6,0);c.lineTo(0,-6);c.lineTo(6,0);c.lineTo(5,0);
      c.lineTo(5,5);c.lineTo(-5,5);c.lineTo(-5,0);c.closePath();c.fill();c.stroke();
      c.fillStyle='#4a2b14';c.fillRect(-1.5,1,3,4);c.restore();
      used.push([u,v]);
    }
    for(const p of interests?.people()??[])dot(p,true);
    for(const p of objects)dot(p,false);
    c.lineWidth = 1.8;
    c.strokeStyle = '#211812';
    c.fillStyle = '#fff6de';
    c.beginPath();
    c.moveTo(0, -9);
    c.lineTo(6, 6);
    c.lineTo(0, 3);
    c.lineTo(-6, 6);
    c.closePath();
    c.fill();
    c.stroke();
    if (!goal) return;
    // One upright drawing for the tracked destination. A red nib points
    // further along the bearing while the building is outside the disc.
    const dx = goal.x - x, dz = goal.z - z;
    const distance = Math.hypot(dx, dz) * scale;
    const bearing = Math.atan2(dx, -dz) - heading;
    const offset = Math.min(33, Math.max(23, distance));
    c.save();
    c.rotate(bearing);
    if(goal.follow||distance<40){
      const at=Math.max(11,Math.min(42,distance));
      c.beginPath();
      c.moveTo(-5,-at-9);c.lineTo(0,-at-5);c.lineTo(5,-at-9);
      c.strokeStyle='#281207';c.lineWidth=4;c.stroke();
      c.strokeStyle='#fff3b9';c.lineWidth=2;c.stroke();
      c.restore();
      return;
    }
    if(distance > 43) {
      c.beginPath();
      c.moveTo(0,-52); c.lineTo(7,-42); c.lineTo(0,-45); c.lineTo(-7,-42);
      c.closePath();
      c.fillStyle='#942c18'; c.strokeStyle='#ffe6a5'; c.lineWidth=1.4;
      c.fill();c.stroke();
    }
    c.translate(0,-offset);
    c.rotate(-bearing);
    const id=landmark(goal.name);
    illustrate(c,id,0,0,id.endsWith('theatrum') ? .54 : .7);
    c.restore();
  };
}
