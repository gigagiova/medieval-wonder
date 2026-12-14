import { attrition } from './benevento/fringe-wear';
import { fringeInk } from './benevento/fringe-plan';
import { ruins, ruinInk, shelterInk } from './benevento/cellarulo-plan';
import { courtPlan, courtLines } from './benevento/triggio';
import { inkRemains, remainsPath } from './cartography';
import { rng as seeded } from './builder';
import type { getMapData } from './world';

// The same strokes on the parchment and in the minimap's cached survey.
// Cull by footprint before generating detailed court or fringe geometry.
export function drawRuins(
  ctx: CanvasRenderingContext2D,
  d: ReturnType<typeof getMapData>,
  P: (x: number,z: number) => [number,number],
  k: number,
  near: (x:number,z:number,radius:number) => boolean = () => true,
  Path = Path2D,
) {
  ctx.save();
  // Earth wash within the broken rooms, red ochre under surviving tiles.
  // Keep the copperplate line at its true footprint and break it at doors.
  // Broken outlines and faded footways distinguish conjectural ruins
  // from the red, inhabited roofs of the traced plan.
  ctx.save();
  ctx.lineCap='round';ctx.lineJoin='round';
  ctx.save();
  ctx.translate(...P(0,0));ctx.scale(k,k);
  // Draw only the footpaths still in use.
  const tracks = new Path();
  for (const [first, ...rest] of d.westPaths) {
    tracks.moveTo(...first);
    for (const point of rest) tracks.lineTo(...point);
  }
  ctx.strokeStyle = '#67462999';
  ctx.lineWidth = 3.3;
  ctx.stroke(tracks);
  ctx.strokeStyle = '#f1d49e';
  ctx.lineWidth = 1.95;
  ctx.stroke(tracks);
  ctx.restore();
  ctx.strokeStyle='#514632cc';ctx.lineWidth=1.05*k;
  for(const r of ruins)for(const [a,b] of ruinInk(r)){
    ctx.beginPath();ctx.moveTo(...P(...a));ctx.lineTo(...P(...b));ctx.stroke();
  }
  ctx.fillStyle='#aa4622';ctx.beginPath();
  for(const q of shelterInk)ctx.lineTo(...P(...q));
  ctx.closePath();ctx.fill();
  for(const p of d.westSites){
    if(!near(p.x,p.z,(p.w+p.d)/2))continue;
    ctx.save();ctx.translate(...P(p.x,p.z));ctx.rotate(-p.ry);ctx.scale(k,k);
    const u=p.w/2-1.21,v=p.d/2-1.21,mark=seeded(p.seed);
    if(p.lots){
      const plots=courtPlan(p.w,p.d,p.lots,p.seed,!!p.inhabited,p.repairs);
      ctx.strokeStyle='#514632af';ctx.lineWidth=.74;ctx.setLineDash([2.6,1.2]);
      for(const [i,q] of plots.entries()){
        if(q.tree){
          ctx.fillStyle='#64652fad';ctx.beginPath();ctx.arc(...q.tree,1.65,0,Math.PI*2);ctx.fill();
        }
        ctx.beginPath();
        for(const [a,b] of courtLines(plots,i)){ctx.moveTo(...a);ctx.lineTo(...b);}
        ctx.stroke();
        if(q.home){
          const w=q.rib-q.x,h=q.roomDepth;
          ctx.fillStyle='#6235236b';ctx.fillRect(q.x+.5,-q.depth/2+.75,w,h);
          ctx.fillStyle='#aa4622';ctx.fillRect(q.x,-q.depth/2,w,h);
          ctx.fillStyle='#f4b46d';ctx.fillRect(q.x,-q.depth/2+h-.63,w,.42);
        }
      }
      ctx.restore();continue;
    }
    if(p.fringe){
      inkRemains(ctx,remainsPath(fringeInk(p), Path),p.kind,k,attrition(p.x,p.z));
      ctx.restore();continue;
    }
    const trace=p.kind==='trace',hand=mark()<.5?-1:1;
    const roof=p.kind==='house' && (p.inhabited ?? mark()<.46);
    ctx.scale(hand,1);
    const line=(...points:number[])=>{
      ctx.beginPath();ctx.moveTo(points[0],points[1]);
      for(let i=2;i<points.length;i+=2)ctx.lineTo(points[i]+mark()*.42-.21,points[i+1]+mark()*.42-.21);
      ctx.stroke();
    };
    // Faint wash in the excavated hollow and short, discontinuous strokes
    // for the masonry. Use the worker’s occupancy decision for each patched bay.
    ctx.setLineDash([2.7,1.4]);ctx.fillStyle='#7469470d';
    ctx.beginPath();ctx.moveTo(-u,v*.77);ctx.lineTo(-u,-v*.65);
    ctx.quadraticCurveTo(-u,-v,u*.4,-v);ctx.lineTo(u,v*(mark()-.2));
    ctx.lineTo(u*.38,v*.74);ctx.fill();
    ctx.lineWidth=(trace?.53:.82)+.37*mark();
    ctx.strokeStyle=trace?'#6b523477':'#514632a6';
    if(trace){
      line(-u,v*mark(),-u,-v,-u*mark(),-v);
      line(u*.73,-v,u,-v,u,v*(mark()-.2));
    }else if(p.kind==='thermal'){
      const a=u*.46;
      ctx.beginPath();ctx.moveTo(-u,v*.78);ctx.lineTo(-u,-v+a);
      ctx.arc(-u+a,-v+a,a,Math.PI,2*Math.PI);ctx.lineTo(-u+2*a,v*.54);ctx.stroke();
      line(0,-v*.62,u,-v*.59,u,v*mark());
    }else if(p.kind==='house'){
      line(-u,v*(mark()+.1),-u,-v*.75,-u*.85,-v,u*.46,-v);
      if(mark()>.25)line(u*.68,-v,u,-v,u,v*.81,u*.6,v);
      if(roof){
        ctx.fillStyle='#92411f99';ctx.beginPath();ctx.moveTo(-u,-v);
        ctx.lineTo(4-u,-v);ctx.lineTo(3.82-u,4.3-v);ctx.lineTo(-u,4-v);ctx.fill();
      }else line(-u*.3,-v,-u*.27,-v*.28);
    }else if(p.kind==='arena'){
      const bays=p.w>15?3:2;
      line(-u,-v,u*.37,-v);
      for(let j=0;j<=bays;j++){
        const x=-u+2*u*j/bays;
        line(x,-v,x,v*(mark()*1.2-.2));
      }
    }else{
      line(-u,v*.08,-u,-v,-u*.28,-v);
      line(u*.18,-v,u,-v,u,v*(mark()-.27));
      for(let x=-u+.27;x<u+.5;x+=2.85)line(x,.04,x+.63,.04);
    }
    ctx.fillStyle='#61401a88';
    for(let i=0;i<5;i++)ctx.fillRect(u*(mark()*2-1),v*(mark()+.18),.69,.54);
    ctx.restore();
  }
  ctx.restore();
  for(const p of d.passages){
    if(!near(p.x,p.z,p.span+p.depth))continue;
    ctx.save();ctx.translate(...P(p.x,p.z));ctx.rotate(Math.atan2(p.ez,p.ex));
    ctx.scale(k,k);
    ctx.fillStyle='#9a4f31';ctx.fillRect(-p.span/2,-p.depth/2,p.span,p.depth);
    ctx.strokeStyle='#f1c089';ctx.lineWidth=.48;ctx.beginPath();
    ctx.moveTo(-p.span/2,0);ctx.lineTo(p.span/2,0);ctx.stroke();ctx.restore();
  }
  const remains=[...d.plots,d.gateRooms];
  for(const plot of remains) for(const room of plot.shells) {
    if(!room.use || !near(room.x,room.z,(room.w+room.d)/2))continue;
    const {x,z,w,d:depth,ry}=room;
    ctx.save();ctx.translate(...P(x,z));ctx.rotate(-ry);ctx.scale(k,k);
    ctx.fillStyle='#69331f77';ctx.fillRect(-w/2+.45,-depth/2+.73,w,depth);
    ctx.fillStyle='#ac4824';ctx.fillRect(-w/2,-depth/2,w,depth);
    ctx.fillStyle='#fac790db';ctx.fillRect(-w/2,depth/2-.63,w,.42);
    ctx.restore();
  }
  // Short broken strokes for the surviving Roman walls. Leave actual
  // gaps in the ink for the openings, and keep the survey legible below.
  ctx.save();
  ctx.strokeStyle='#514632af';ctx.setLineDash([2.6*k,1.2*k]);
  ctx.lineWidth=Math.max(.68,k*.79);
  ctx.lineCap='round';
  ctx.beginPath();
  for(const plot of remains) for(const w of plot.ruins) {
    if(w.rebuilt || !near(w.x,w.z,w.L/2))continue;
    const end=(u:number)=>P(w.x+Math.cos(w.ry)*u,w.z-Math.sin(w.ry)*u);
    ctx.moveTo(...end(-w.L/2));
    if(w.open) {
      ctx.lineTo(...end(-w.open/2));
      ctx.moveTo(...end(w.open/2));
    }
    ctx.lineTo(...end(w.L/2));
  }
  ctx.stroke();
  ctx.restore();
  ctx.restore();
}
