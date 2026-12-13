import { Vector3 } from 'three';
import { PONS, ponsDeckY } from '../benevento/pons';
import { OX_SITE, OX_LOCAL, SITES, siteToWorld, modestoFrame } from '../benevento/sites';
import { modestoDatum } from '../benevento/san-modesto';
import { fastTerrain } from '../displace';
import type { Teleport } from '../world';

// Arrivals are placed on the camera side of the acting area. Indoor marks
// use the same floor datums as the resident stations in npc/population.
export function meeting(place: Teleport, key: string): Teleport {
  const name = place.name;
  const mark = (x: number, z: number, faceX: number, faceZ: number, floor = fastTerrain(x, z)): Teleport => {
    const yaw = Math.atan2(faceX - x, faceZ - z);
    return { name, x: x + 2.35 * Math.sin(yaw), z: z + 2.35 * Math.cos(yaw), y: floor + 1.65, yaw };
  };
  const inside = (site: typeof modestoFrame, x: number, z: number, u: number, v: number, h?: number) =>
    mark(...siteToWorld(site, x, z), ...siteToWorld(site, u, v), h);
  const datum = (s: { x: number; z: number }) => fastTerrain(s.x, s.z);
  switch (name) {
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
      return mark(513.21, -147.24, 511.35, -147.97, datum(SITES.curtis) + 0.052);
    case 'Sanctus Hilarius':
      return mark(431.45, -286.43, 428.04, -284.87, datum(SITES.sanctusHilarius) + 0.426);
    case 'Sanctus Modestus':
      return inside(modestoFrame, 3.2, 19.6, 5.55, 19.53, modestoDatum());
    case 'Theatrum':
      return inside(SITES.theatrum, -6.8, 0.25, -4.45, 0.17, datum(SITES.theatrum) + 1);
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

// Leave a few steps of playable ground between arrival and earshot.
export function approach(at: Teleport, key: string): Teleport {
  // Aim through the off-centre opening. The blind bay hides the rite from the trail.
  if (at.name === OX_SITE.name) {
    const [x, z] = siteToWorld(OX_SITE, -5.5, 9.36);
    return { ...at, x, z, y: fastTerrain(x, z) + 1.65, yaw: Math.atan2(-5.8, 10.46) };
  }
  const back = key === 'summons' ? 2.55 : key === 'roll' || key === 'gold' ? 2.5 : 0;
  return { ...at, x: at.x + Math.sin(at.yaw) * back, z: at.z + Math.cos(at.yaw) * back };
}
