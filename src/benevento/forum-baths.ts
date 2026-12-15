import { BoxGeometry } from 'three';
import { brickBay } from '../arch/brick-bay';
import { Acc, box, Frame, R, withStream, voussoirs, masonry } from '../arch/kit';
import { bathWall } from './forum-masonry';
import type { Builder } from '../builder';
import { flag } from './worn-stone';

// Same bearings as the standing niches. Keep the cross-street between
// the two groups and the diagonal lane behind the portico open.
export const hall=Frame.facade(-79,-82,.316,-.948,.948,.316);
export function forumBaths(b:Builder) {
  const walls=new Acc(), piers=new Acc(), floor=new Acc();
  const wall=(u:number,v:number,U:number,V:number,h:number,end:number)=>{
    bathWall(b,walls,hall,u,v,U,V,h,end,.87);
  };
  // The surviving vaulted passage between the rooms. Turn the bay
  // across the partition, leaving the original through route open.
  const door=hall.p(-5.5,0,-6.7);
  const frame=Frame.facade(door.x,door.z,.948,.316,-.316,.948);
  brickBay(b,frame,0,0,-.54,4.85,4.87,3.76,2.68,2.96,'rubble');
  for(const side of [-1,1]){
    const p=frame.p(side*1.89,1.88,0);
    b.collide(new BoxGeometry(1.1,4.84,3.76).rotateY(-Math.atan2(.316,.948)).translate(p.x,p.y,p.z));
  }
  // A dressed return around the surviving passage, with the arch
  // bedded into the stone core. Preserve the open throat of the vault.
  withStream(83172,()=>{
    voussoirs(piers,'block',frame,0,2.42,1.36,1.74,1.75,1.948,0,Math.PI,.26);
    for(const side of [-1,1]){
      masonry(piers,'limestone',frame,side*1.35,side,1.89,
        Array.from({length:8},(_,i)=>({y:i*.323-.16,h:.323,width:R(.33,.53)})));
    }
  });
  // The photographed court has an open vault, a shallower blocked
  // arch to the right and two short remnants of piers in front. Carry
  // the deep reveals into a broken rubble core with bands of tile.
  withStream(71289,()=>{
    box(piers,'rubble',frame,0,4.34,0,2.45,.17,1.89,.065);
    for(let i=0;i<10;i++){
      const h=.18+.44*Math.sin(.4*i)**2+R(-.08,.12);
      box(piers,'rubble',frame,-2.2+i*.49,4.38+h/2,.37,.267,h/2+.06,1.46,.065);
    }
    for(const side of [-1,1]){
      box(piers,'rubble',frame,side*1.99,1.53,1.89,.44,1.86,.15,.068);
      for(const y of [.61,1.94,3.24]){
        box(piers,'brick',frame,side*1.99,y,2.03,.47,.076,.13,.018);
      }
    }
    // Rubble infill stands behind the brick jambs. The collapsed upper
    // edge steps down from the passage towards the corner of the court.
    brickBay(b,frame,3.85,1.86,.32,2.98,3.08,1.12,1.96,1.7,'brick','returns');
    box(piers,'rubble',frame,3.85,1.36,1.54,1.5,1.96,.44,.04);
    box(piers,'block',frame,3.85,-.05,2.11,1.53,.47,.4,.04);
    for(let i=0;i<6;i++){
      const h=R(.15,.37)+.095*(5-i);
      box(piers,'rubble',frame,2.62+i*.49,3.3+h/2,1.85,.26,h/2+.06,.57,.043);
    }
    for(const [x,z,h] of [[-2.58,3.74,.94],[1.71,3.24,1.51]]){
      box(piers,'rubble',frame,x,h/2-.18,z,.31,h/2+.18,.36,.056);
      box(piers,'brick',frame,x,h-.18,z,.35,.083,.394,.022);
    }
  });
  // Long side of the aula behind the three surviving niches. Two gaps
  // give access to the hall from the lower forecourt and the cross-lane.
  wall(-11,-1.12,-8.4,-1.12,.74,1.61);
  wall(-11,-1.12,-11,-5.4,.69,1.43);
  wall(-11,-8,-11,-11.5,1.27,.52);
  wall(-11,-11.5,-4.8,-11.5,.56,3.28);
  wall(-4.8,-11.5,5.5,-11.5,3.28,5.13);
  wall(5.5,-11.5,5.5,-8.35,5.13,2.26);
  wall(5.5,-5.7,5.5,-.95,1.06,4.7);
  wall(-5.5,-1.08,-5.5,-4.5,2.82,4.18);
  wall(-5.5,-8.9,-5.5,-11.5,4.18,2.96);
  // The remains at the foot of the range form a low open court.
  wall(-11,-11.5,-11,-17,.56,1.34);
  wall(-11,-17,-4.8,-17,1.34,1.2);
  wall(-11,-11.5,-13.03,-11.5,.56,1.36);
  wall(-13.03,-11.5,-14.72,-5.9,1.36,.5);
  wall(-15.2,-3.6,-15.2,1.9,.69,2.1);
  wall(-15.2,1.9,-9.4,1.9,2.1,.72);
  // Walls of the second heated room continue west of the hall.
  wall(-4.8,-11.5,-4.8,-17,2.87,1.26);
  wall(-4.8,-17,.25,-17,1.26,.48);
  wall(2.9,-17,5.5,-17,.91,1.88);
  wall(5.5,-17,5.5,-11.5,1.88,4.47);
  // Broken walls on the far side of the lane. The two limbs leave
  // the old diagonal free between the polygonal room and the arcade.
  wall(12,2.8,12,-.7,1.32,.64);
  wall(12,2.8,17.7,2.8,1.32,3.84);
  wall(20.3,2.8,24.4,2.8,2.78,.58);
  wall(12,-.7,15.7,-3.7,.64,2.15);
  wall(15.7,-3.7,20.9,-.4,2.15,.76);
  // Long east wall, buttressed on the court side. Its torn end
  // steps back short of the street turning towards the colonnade.
  wall(24.4,2.8,29.9,2.8,.58,5.35);
  wall(29.9,2.8,29.9,1.84,5.35,3.11);
  wall(23.25,2.8,23.25,-1.35,1.44,2.8);
  wall(23.25,-1.35,20.9,-.4,2.8,.76);
  // The western suite shares a rear wall with the basin room.
  wall(23,-9.1,23,-11.2,.93,1.13);
  wall(23,-9.1,25,-6.4,1.23,3.75);
  wall(25,-6.4,29,-3.9,3.75,1.78);
  wall(29,-3.9,34.6,-1.05,1.78,5.42);
  wall(34.6,-1.05,34.6,-5.6,5.42,1.46);
  wall(34.6,-1.05,38,-1.05,5.42,6.52);
  wall(38,-1.05,38,-6.9,6.52,2.38);
  wall(38,-9.4,38,-14.6,1.16,4.37);
  wall(38,-14.6,34.6,-14.6,4.37,2.14);
  wall(23,-11.2,26.4,-14.6,1.13,4.36);
  wall(26.4,-14.6,34.6,-14.6,4.36,2.14);
  wall(34.6,-14.6,34.6,-10,2.14,3.86);
  wall(34.6,-7.5,34.6,-5.6,.67,1.46);
  wall(34.6,-5.6,28.4,-5.6,1.46,3.21);
  wall(28.4,-5.6,23,-9.1,3.21,.93);
  // Behind the reused shops a narrow service passage separates the
  // rooms from the surviving houses. The far corner and oblique end
  // follow the north end of CTR 2248137, short of the market itself.
  wall(38,-1.05,41.1,-1.05,6.52,1.1);
  wall(46.3,1.32,46.3,-1.34,1.27,2.65);
  wall(46.3,-1.34,50.36,-1.87,2.65,.65);
  wall(49.28,1.37,49.28,-1.72,3.58,1.75);
  wall(52.86,-2.22,57.36,-2.81,.72,4.08);
  wall(57.36,-2.81,57.36,1.58,4.08,3.51);
  wall(57.36,-2.81,62.1,-2.68,4.08,1.76);
  wall(64.3,-2.62,67.38,-2.5,1.24,3.67);
  wall(67.38,-2.5,66.44,1.83,3.67,1.96);
  wall(61.7,-2.69,61.7,-.84,1.85,.7);
  // Turn back towards the surviving eastern shoulder. Leave the
  // passage between the high wall and the north stair open.
  wall(51.12,19.71,55.96,17.98,1.16,3.75);
  wall(55.96,17.98,55.96,15.12,3.75,2.21);
  wall(55.96,15.12,58.1,15.12,2.21,.53);
  wall(55.96,17.98,59.03,15.99,3.75,.9);
  wall(61.22,14.46,62.04,13.94,1.25,.64);
  walls.flush(b);
  withStream(78129,()=>{
    for(const [u,h] of [[-4.7,2.78],[-1.2,1.52],[2.1,3.36],[5.05,4.07],[27,3.85],[31.1,2.64],[34.1,1.81]]){
      const v=u>20?-13.94:-10.86;
      box(piers,'rubble',hall,u,(h-.3)/2,v,.48,(h+.3)/2,.58,.027);
      box(piers,'limestone',hall,u,.12,v+.09,.61,.25,.67,.022);
    }
    for(const [u,h] of [[12.55,1.87],[16.8,3.93],[23.2,2.25],[26.3,2.13],[29.52,5.16]]){
      box(piers,'rubble',hall,u,(h-.44)/2,2.25,.58,(h+.44)/2,.65,.038);
      box(piers,'rubble',hall,u,.05,2.18,.71,.47,.79,.034);
    }
    // Hypocaust pilae left exposed where the suspended floor fell in.
    for(let i=0;i<6;i++)for(let j=0;j<3;j++){
      if((3*i+j)%7===0||i===4&&j===1)continue;
      const height=.28+.29*Math.sin(i*4+j*3)**2;
      box(piers,'brick',hall,-3.2+1.09*i,height/2-.06,-15.53+j*1.08,.21,height/2+.06,.21,.016);
    }
    // The basin survives in fragments. Leave a break in the rim.
    for(let i=0;i<7;i++){
      const t=i*Math.PI/4;
      const p=hall.p(29.6+2.06*Math.cos(t),0,-10+2.06*Math.sin(t));
      const q=hall.p(29.6+2.06*Math.cos(t+Math.PI/4),0,-10+2.06*Math.sin(t+Math.PI/4));
      const f=Frame.facade(p.x,p.z,(q.x-p.x)/1.58,(q.z-p.z)/1.58,(p.z-q.z)/1.58,(q.x-p.x)/1.58);
      box(piers,'marble',f,.79,.1,0,.81,.27,.22,.027);
    }
    piers.flush(b,true);
    if(b.mode==='collide'||b.bakedCells)return;
    // Worn limestone paving visible between patches of earth.
    for(const [u,v,n,m] of [[-14.2,-10.4,3,12],[-10,-10,4,10],[-3.8,-9.9,8,10],[13,.4,9,2],[35.6,-13,2,11],[28.9,-10.6,2,2]]){
      for(let i=0;i<n;i++)for(let j=0;j<m;j++){
        if(Math.sin(2*i+3*j+u)>.83)continue;
        flag(floor,'limestone',hall,u+i,v+j*.89,.9,.78,.04,.19);
      }
    }
    floor.flush(b,false,true);
  });
}
