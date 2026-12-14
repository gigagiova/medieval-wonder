import { byDoor, inTheatre, lucia, theatreHomes } from '../benevento/theatre-homes';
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
  if(id==='theatre')route(['listen','again','more','mill','stay'],[
    inTheatre(47,-3.5),inTheatre(46.6,-1.2),inTheatre(45.4,0),
    inTheatre(...byDoor(lucia.front)),inTheatre(...byDoor(38)),
    inTheatre(...byDoor(lucia.back+2.13,.28)),
  ]);
  if(id==='sara'){
    route(['mare'],[[377,-69],[380,-62],[388,-58],[395,-58]]);
    route(['tell'],[[368,-76],[362,-78.4],[355.4,-80.5]],1);
  }
  // The dealer steps aside to his son for the last two metres so the
  // three speakers are visible straight ahead through the arch.
  if(id==='horses')route(['wall','out','picture','yard'],[
    [402,-238.5],[404,-240.5],[405.3,-244.65],[405.95,-245.46],[407.25,-245.84],
  ]);
  if(id==='bridge')route(['wish','mill','alone'],[PONS.at(49,.9),PONS.at(38,1.4)]);
  if(id==='book'){
    const aisle=(u:number,v:number):Point=>siteToWorld(modestoFrame,u,v);
    route(['keep'],[aisle(11.6,19.78),aisle(11.6,16.3),aisle(-.31,16.3)]);
    route(['abbot'],[aisle(-2.85,19.78),aisle(-2.85,23.3)]);
  }
  return routes;
}

type Neighbour = {index:number;x:number;z:number;yaw:number;words:readonly [string,string]};
function tenant(index:number, room:typeof lucia, r:number, side:number, words:Neighbour['words']):Neighbour {
  const [x,z]=inTheatre(...byDoor(r,side,room.angle));
  const [u,v]=inTheatre(...byDoor(r+2,0,room.angle));
  return {index,x,z,yaw:Math.atan2(u-x,v-z),words};
}
export const neighbours:Partial<Record<string,Neighbour[]>> = {
  theatre:[
    tenant(1,lucia,lucia.back+1.65,-.72,['La mamma dice che è l’eco. Ma io non ho tossito.',
      'Mama says it’s the echo. But I didn’t cough.']),
    tenant(2,theatreHomes[1],lucia.front+1.04,.94,['Sei archi, dice il contratto. In due ci asciughiamo le pelli. In quello col lume ci sta Lucia.',
      'Six arches, the lease says. We hang hides in two of them. Lucia lives in the one with the lamp.']),
    tenant(3,theatreHomes[2],lucia.front+1.04,-.94,['Di giorno batto le pelli e Luca conta i colpi. Di notte li conta anche se ho smesso.',
      'When I beat the hides, Luke counts the strokes. At night he keeps counting after I’ve stopped.']),
  ],
  // Leave the dealer's line through the gate and the player's approach clear.
  horses:[
    {index:1,x:408.12,z:-247.12,yaw:-1.35,words:['Mio padre è dall’altra parte dell’arco. Ha ancora la briglia in mano.',
      'My father’s on the far side of the arch. He’s still got the bridle in his hand.']},
    {index:2,x:405.93,z:-248.52,yaw:-.14,words:['Siamo partiti da Sepino col buio. Cerchi il mercante che viaggia con noi? È andato di là dall’arco a cercare una stalla.',
      'We left Sepino before dawn. Looking for our partner? He went through the arch to find us a stable.']},
    {index:3,x:404.79,z:-248.04,yaw:.83,words:['Piano. La cavalla grigia si spaventa se le passi dietro.',
      'Easy. The grey mare shies if you walk behind her.']},
    {index:4,x:407.04,z:-247.82,yaw:-.95,words:['Ho già pagato la paglia. Ora mi dicono che si paga anche il cortile.',
      'I’ve paid for the straw. Now they want money for the yard too.']},
  ],
  sara:[{index:2,x:354.1,z:-80.7,yaw:1,words:['Aspetto Natan, il padre di Sara. Mi ha chiesto di venire da solo.',
    'I’m waiting for Nathan, Sarah’s father. He asked me to come alone.']}],
};
