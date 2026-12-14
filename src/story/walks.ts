import { PONS } from '../benevento/pons';
import { modestoFrame, siteToWorld } from '../benevento/sites';
import { centre } from './marks';
import type { Teleport } from '../world';

type Point = [number, number];
function path(points: Point[]) {
  const lengths = points.slice(1).map(([x,z],i)=>Math.hypot(x-points[i][0],z-points[i][1]));
  const length = lengths.reduce((a,b)=>a+b,0);
  function at(metres:number) {
    let i=0, d=Math.max(0,Math.min(length,metres));
    while(i<lengths.length-1 && d>lengths[i]) d-=lengths[i++];
    const [x,z]=points[i], [u,v]=points[i+1], f=d/lengths[i];
    return {x:x+f*(u-x), z:z+f*(v-z), yaw:Math.atan2(u-x,v-z)};
  }
  return {length,at};
}

// Local metre marks on the walkable deck, cloister and lanes. Save arc
// length, so the party can be restored even while this district is unloaded.
export function walks(id:string, mark:Teleport) {
  const {x,z}=centre(mark);
  const routes:Record<string,ReturnType<typeof route>>={};
  function route(keys:string[], points:Point[], leader=0) {
    const lead=path([[x,z],...points]);
    const r={...lead,leader};
    for(const key of keys)routes[key]=r;
    return r;
  }
  if(id==='sara'){
    route(['mare'],[[506.5,-79.5],[489,-78],[481,-70]]);
    route(['tell'],[[503,-91],[492,-104]],1);
  }
  if(id==='horses')route(['wall','out','picture'],[[402,-238.5],[404,-240.5],[406,-246]]);
  if(id==='bridge')route(['wish','mill','alone'],[PONS.at(49,.9),PONS.at(38,1.4)]);
  if(id==='book'){
    const aisle=(u:number,v:number):Point=>siteToWorld(modestoFrame,u,v);
    route(['keep'],[aisle(11.6,19.78),aisle(11.6,16.3),aisle(-.31,16.3)]);
    route(['abbot'],[aisle(-2.85,19.78),aisle(-2.85,23.3)]);
  }
  return routes;
}

export const neighbours:Record<string,{index:number;x:number;z:number;yaw:number;words:readonly [string,string]}> = {
  horses:{index:1,x:407,z:-247.5,yaw:-.6,words:['Mio padre è dall’altra parte dell’arco. Ha ancora la briglia in mano.',
    'My father’s on the far side of the arch. He’s still got the bridle in his hand.']},
  sara:{index:2,x:490.8,z:-104.8,yaw:1,words:['Aspetto Natan. Mi aveva detto di venire qui da solo.',
    'I’m waiting for Nathan. He asked me to come alone.']},
};
