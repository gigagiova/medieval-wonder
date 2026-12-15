// Remains above the vaulted substructure. Coordinates are metres along
// the aula (u, towards the market) and across it (v, towards the Iseum).
import type { Builder } from '../builder';
import { Acc, box, Frame, R, withStream } from '../arch/kit';
import { bathWall } from './forum-masonry';
import { brickBay } from '../arch/brick-bay';
import { bathPoint, streetHeight } from './forum-levels';

export function upperRooms(b:Builder,hall:Frame) {
  const saved=b.absY;
  const level=(u:number,v:number)=>streetHeight(...bathPoint(u,v));
  // The structural deck replaces the hillside under these walls. Found
  // each piece on its lower end so its toe never hangs over a landing.
  function wall(u:number,v:number,U:number,V:number,h:number,end:number) {
    const a=new Acc();
    b.absY=Math.min(level(u,v),level(U,V))-.08;
    bathWall(b,a,hall,u,v,U,V,h,end,.91);
    a.flush(b);
  }
  // A standing doorway and remains of its stone facing. Support the arch
  // with a pair of jambs, leaving the entire central opening walkable.
  function portal(u:number,v:number,span:number,width:number,height:number,depth:number) {
    const a=new Acc(),jamb=(span-width)/4;
    b.absY=level(u,v);
    brickBay(b,hall,u,v,-.23,span,height+.23,depth,width,2.44,'rubble','returns');
    for(const sign of [-1,1]){
      const x=u+sign*(width/2+jamb);
      box(a,'rubble',hall,x,height/2-.14,v,jamb-.04,height/2+.12,depth/2-.07,0,true);
      box(a,'block',hall,x,.1,v,jamb+.065,.21,depth/2+.093,.015);
    }
    box(a,'rubble',hall,u,height-.02,v,span/2,.104,depth/2+.014,.027);
    for(let j=0;j<8;j++) {
      const h=.14+.48*(1-j/8)**2+R(-.065,.09);
      box(a,'rubble',hall,u+span*((j+.5)/8-.5),height+h/2,v,span/16+.012,h/2,depth*.45,.042,true);
    }
    a.flush(b,true);
  }
  try {
    withStream(70183,()=>{
      // Above the five supporting bays, the wall of the lower aula
      // returns around two rooms. Keep the diagonal to the stairs clear.
      wall(-11.7,4.52,-11.7,10.8,2.65,4.43);
      wall(-11.7,10.8,-9.95,10.8,4.43,4.03);
      portal(-7.65,10.8,4.6,2.62,4.05,1.22);
      wall(-5.35,10.8,-3.6,10.8,3.97,4.07);
      wall(-3.6,10.8,-3.6,7.68,1.68,3.45);
      wall(-3.6,5.38,-3.6,4.47,1.36,2.4);
      wall(-11.7,4.47,-3.6,4.47,4.43,4.21);
      wall(-3.6,4.47,1.82,4.47,4.21,2.14);
      wall(1.82,4.47,1.82,8.9,2.14,.71);
      wall(1.82,8.9,-.69,8.9,1.2,.62);
      // A broken return against the eastern retaining wall. The
      // openings face the road and the flight to the upper quarter.
      wall(-11.66,19.75,-11.66,17.62,3.54,1.81);
      wall(-11.66,17.62,-9.4,17.62,1.81,.54);
      wall(-6.15,19.75,-6.15,17.4,3.78,1.45);
      wall(1.7,19.78,1.7,16.5,4.63,3.94);

      wall(6.46,16.5,6.46,19.79,1.89,2.6);
      wall(6.46,16.5,8.8,16.5,1.79,.43);
      wall(12.37,19.8,12.37,16.7,2.96,1.22);
      wall(12.37,16.7,15.65,16.7,1.22,.43);
      // The southern end of the mapped ruins is oblique to the
      // portico. Leave the column line and both cross lanes continuous.
      wall(13.27,4.56,13.27,8.35,2.92,1.7);
      wall(13.27,8.35,16.45,8.35,1.7,.54);
      wall(19.48,8.35,23.95,8.35,2.03,4.52);
      wall(23.95,8.35,25.2,4.54,4.52,3.35);
      wall(23.95,8.35,26.07,8.8,4.52,2.14);
      wall(29.12,9.42,32.75,10.14,.95,3.18);
      wall(32.75,10.14,33.66,6.92,3.18,1.27);
      wall(36.8,4.54,36.8,8.75,2.87,1.16);
      wall(36.8,8.75,39.12,8.75,1.16,.52);
      // Stepped remains along the eastern edge of CTR 2248137.
      wall(24,15.85,29.32,17.57,.62,3.97);
      wall(29.32,17.57,29.32,19.81,3.97,4.28);
      wall(29.32,17.57,31.03,17.57,3.97,2.46);
      wall(34.03,17.57,36.62,17.57,1.61,2.45);
      wall(36.62,17.57,36.62,19.8,2.45,1.55);
      wall(46.16,19.8,46.16,16.48,2.15,2.89);
      wall(46.16,16.48,47.23,16.64,2.89,.81);
      wall(50.9,16.48,50.9,19.68,1.49,.43);
    });
  } finally { b.absY=saved; }
}
