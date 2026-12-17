import { Vector3 } from 'three';
import { PONS, ponsDeckY } from '../benevento/pons';
import { GISULF, PORTICUS_FLOOR, PORTICUS_DECK, OX_SITE, OX_LOCAL, PETRUS, SITES, siteToWorld, modestoFrame } from '../benevento/sites';
import { modestoDatum } from '../benevento/san-modesto';
import { fastTerrain } from '../displace';
import type { Teleport } from '../world';

// Arrivals are placed on the camera side of the acting area. Indoor marks
// use the same floor datums as the resident stations in npc/population.
type StoryMark = Teleport & { arrival?: Teleport };
export function meeting(place: Teleport, key: string): StoryMark {
  const name = place.name;
  const mark = (x: number, z: number, faceX: number, faceZ: number, floor = fastTerrain(x, z)): Teleport => {
    const yaw = Math.atan2(faceX - x, faceZ - z);
    return { name, x: x + 2.35 * Math.sin(yaw), z: z + 2.35 * Math.cos(yaw), y: floor + 1.65, yaw };
  };
  const inside = (site: typeof modestoFrame, x: number, z: number, u: number, v: number, h?: number) =>
    mark(...siteToWorld(site, x, z), ...siteToWorld(site, u, v), h);
  const datum = (s: { x: number; z: number }) => fastTerrain(s.x, s.z);
  switch (name) {
    // The household pins are on narrow lanes. Meet beside the door,
    // with the approach running along the lane rather than across a wall.
    case 'Domus Graeca':
    case 'Horreum': {
      // Leave both doorways free. The open lane runs in opposite
      // directions at the two houses.
      const yaw = place.yaw + (name==='Domus Graeca' ? -1 : 1)*Math.PI/2;
      const dx = Math.sin(yaw), dz = Math.cos(yaw);
      return mark(place.x+dx, place.z+dz, place.x+2*dx, place.z+2*dz);
    }
    case 'Synagoga':
      // At the fork beyond the door, leaving room for the resident and visitors.
      return mark(372, -72, 373, -70);
    case 'Medicus': {
      const yaw = place.yaw + Math.PI / 2;
      return { ...place, yaw, x: place.x + 2.35 * Math.sin(yaw), z: place.z + 2.35 * Math.cos(yaw) };
    }
    case 'Porticus Romanae':
      if(key==='xli')return inside(SITES.quadraginta,26,-9.5,26,-4,PORTICUS_FLOOR+PORTICUS_DECK);
      return place;
    case 'Forum':
      if (key === 'gold') {
        // Meet Menas down the aisle, within earshot of the argument.
        const { front, right } = axes(place.yaw);
        const x = place.x + front.x * 2.6 - right.x * 1.65;
        const z = place.z + front.z * 2.6 - right.z * 1.65;
        return mark(x, z, x + front.x, z + front.z);
      }
      return place;
    case 'Curtis Ducis':
      return mark(...GISULF.at, ...GISULF.face, GISULF.floor(...GISULF.at));
    case 'Sanctus Hilarius':
      return mark(431.45, -286.43, 428.04, -284.87, datum(SITES.sanctusHilarius) + 0.426);
    case 'Sanctus Modestus':
      return inside(modestoFrame, 3.2, 19.6, 5.55, 19.53, modestoDatum()-4.86);
    case 'Theatrum':
      if(key==='theatre'){
        const mark=inside(SITES.theatrum,47,-7,47,-13);
        const [x,z]=siteToWorld(SITES.theatrum,47,-13.3);
        return {...mark,arrival:{...mark,x,z,y:fastTerrain(x,z)+1.65}};
      }
      return inside(SITES.theatrum, -6.8, 0.25, -4.45, 0.17, datum(SITES.theatrum) + 1);
    case 'Sanctus Petrus ad Forum':
      // Stand to one side between the column bases, facing the west door.
      return { ...inside(PETRUS, -5.95, -.84, -11, -.84, datum(PETRUS) + .08), arrival: place };
    case 'Sanctus Petrus':
      return inside(SITES.sanctusPetrus, -35, -57.08, -37, -54);
    case 'Sancta Maria':
      return inside(SITES.episcopium, -17.3, -55, -17.6, -51, datum(SITES.episcopium) + 0.25);
    case 'Nux Sacra':
      return mark(-332.3, 477.7, -330.2, 478.4);
    case OX_SITE.name:
      return inside(OX_SITE, OX_LOCAL.x, OX_LOCAL.z, OX_LOCAL.x, 2, datum(OX_SITE));
    case 'Pons Leprosus':
      return mark(...PONS.at(53, 1.45), ...PONS.at(48, 0.67), ponsDeckY(53));
    default:
      return place;
  }
}
export function axes(yaw: number) {
  return {
    right: new Vector3(Math.cos(yaw), 0, -Math.sin(yaw)),
    front: new Vector3(Math.sin(yaw), 0, Math.cos(yaw)),
  };
}

// The acting area is 2.35 m beyond the listening mark (see Stage.direct).
// Use its centre even before the actors load, so the bearing never jumps.
export function centre(at: Teleport) {
  return { name: at.name, x: at.x - 2.35 * Math.sin(at.yaw), z: at.z - 2.35 * Math.cos(at.yaw) };
}

// Distances from the actors and turns off the listening axis. Walked with
// the player capsule: the theatre needs a side aisle, the hall is shallow.
const approaches: Record<string, [metres: number, degrees: number]> = {
  'Porticus Romanae': [8, 0],
  'Curtis Ducis': [9, 0],
  'Domus Graeca': [6, 0],
  'Horreum': [6, 0],
  'Synagoga': [8, 0],
  'Medicus': [7, 0],
  'Coemeterium Langobardorum': [8, 0],
  'Forum': [13, -60], // Stay off the planted beds behind Menas.
  'Aurifices': [13, -15],
  'Sanctus Hilarius': [13, -15],
  'Sanctus Modestus': [8.3, 3],
  'Theatrum': [9, 90],
  'Iseum': [13, 60],
  'Nux Sacra': [13, -15],
};
export function approach(at: StoryMark): Teleport {
  if(at.arrival)return at.arrival;
  // Aim through the off-centre opening. The blind bay hides the rite from the trail.
  if (at.name === OX_SITE.name) {
    const [x, z] = siteToWorld(OX_SITE, -5.5, 9.36);
    return { ...at, x, z, y: fastTerrain(x, z) + 1.65, yaw: Math.atan2(-5.8, 10.46) };
  }
  const [metres, degrees] = approaches[at.name] ?? [13, 0];
  const yaw = at.yaw + degrees * Math.PI / 180;
  const { x, z } = centre(at);
  return { ...at, x: x + Math.sin(yaw) * metres, z: z + Math.cos(yaw) * metres, yaw };
}
