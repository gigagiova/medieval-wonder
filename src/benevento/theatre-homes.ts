import { SITES, siteToWorld } from './sites';

// Radial rooms entered from the street through three standing Roman bays.
// The middle bay is directly below the central stair of the upper cavea.
export const arcadeBays = 25;
function room(bay:number) {
  return {bay,angle:(bay-12)*Math.PI/arcadeBays, front:43.48, width:3.6, back:34.35};
}
export const lucia = room(12);
export const theatreHomes = [lucia,room(10),room(14)];
export function byDoor(r:number, side=0, a=lucia.angle): [number,number] {
  return [r*Math.cos(a)-side*Math.sin(a), r*Math.sin(a)+side*Math.cos(a)];
}
export function inTheatre(x:number,z:number) {
  return siteToWorld(SITES.theatrum,x,z);
}

export const theatreFootprints = theatreHomes.map(({front,angle,width,back}) =>
  [[front,-width/2],[front,width/2],[back,width/2],[back,-width/2]]
    .map(([r,u])=>inTheatre(...byDoor(r,u,angle))));
