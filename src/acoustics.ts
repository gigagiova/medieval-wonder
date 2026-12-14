import { DoubleSide, MathUtils, Ray, Vector3 } from 'three';
import type { MeshBVH } from 'three-mesh-bvh';
import { riverAt, type P2 } from './benevento/geo';
import { SITES, PORTICUS_FLOOR, PORTICUS_DECK, modestoFrame, siteToWorld, type Frame2 } from './benevento/sites';
import { PACCA_SITE } from './benevento/pacca-burials';
import { inRiverBed } from './benevento/river-footprint';

const directions = Array.from({length: 8}, (_, i) => {
  const angle = Math.PI * i / 4;
  return new Vector3(Math.cos(angle), 0, Math.sin(angle));
});

// Region names include streets, monastery yards and the library. Use the
// walkable nave and aisle bounds in each builder's own coordinates instead.
function nave(site: Frame2, left: number, right: number, back: number, front: number) {
  const [cx, cz] = siteToWorld(site, (left + right) / 2, (back + front) / 2);
  const c = Math.cos(site.rot), s = Math.sin(site.rot);
  const width = (right - left) / 2, depth = (front - back) / 2;
  return (eye: Vector3) => {
    const dx = eye.x - cx, dz = eye.z - cz;
    return Math.abs(c * dx - s * dz) < width && Math.abs(s * dx + c * dz) < depth;
  };
}
const churches = [
  ...[SITES.episcopium, SITES.sanctusPetrus].flatMap(site => [
    nave(site, -21, -13.6, -64, -41), nave(site, -13.6, -9.85, -64, -44),
  ]),
  nave(modestoFrame, -5, 13, -3.8, 3.8),
  nave(SITES.sanctusHilarius, -6.59, 7.53, -3.54, 3.54),
  nave(SITES.caballus, 1.9, 13.4, .21, 5.79),
  nave(SITES.nux, 0, 9, -11.55, -6.45),
  nave(SITES.triggioBurials, -2.72, 2.72, -7.34, 3.97),
  nave(PACCA_SITE, -2.72, 2.72, -7.34, 3.97),
];
const terrace = nave(SITES.quadraginta, 23.3, 28.7, -14, -4);

// Use the static walking collider. Several roofs are decorative, so also
// listen for enclosing walls. A single wall or tree gives little shelter.
export class Acoustics {
  private ray = new Ray();
  private last = new Vector3(Infinity, 0, 0);
  private nearest: P2 = [0, 0];
  private rightX = 0;
  private rightZ = 0;
  private next = 0;
  river = 0;
  room = 0;
  pan = 0;
  chapel = false;

  constructor(private bvh: MeshBVH) {}

  update(eye: Vector3, yaw: number, time: number) {
    if (time < this.next) return;
    this.next = time + .1;
    // Check thresholds even when the last step was shorter than the ray probe interval.
    this.chapel = churches.some(contains => contains(eye)) ||
      (eye.y > PORTICUS_FLOOR + PORTICUS_DECK && terrace(eye));
    // Reorient the sound on turns, but only trace the surroundings after
    // moving 75 cm. View bob cannot retrigger the probe while standing.
    if (this.last.distanceToSquared(eye) > .75 ** 2) {
      this.last.copy(eye);
      this.ray.origin.copy(eye);
      this.ray.direction.set(0, 1, 0);
      const roof = this.bvh.raycastFirst(this.ray, DoubleSide, .02, 12);
      let walls = 0;
      for (const dir of directions) {
        this.ray.direction.copy(dir);
        const hit = this.bvh.raycastFirst(this.ray, DoubleSide, .02, 10);
        if (hit) walls += 1 - .65 * MathUtils.smoothstep(hit.distance, 4, 10);
      }
      this.room = Math.min(1, .86 * MathUtils.smoothstep(walls, 2.5, 7.5) + (roof ? .48 : 0));

      const reach = riverAt(eye.x, eye.z, 130, this.nearest);
      this.river = 0;
      if (reach) {
        // Include the flooded winter meanders beyond the nominal width.
        let bank = Math.max(0, reach.d - reach.w / 2);
        const dx = this.nearest[0] - eye.x, dz = this.nearest[1] - eye.z;
        // Approximate the wet edge to within a few metres, including
        // approaches from dry ground to a flooded bend. Indexed lookups only.
        let dry = 0;
        for (let i = 0; i < 5 && bank - dry > 2; i++) {
          const mid = (bank + dry) * .5;
          if (inRiverBed(eye.x + dx * mid / reach.d, eye.z + dz * mid / reach.d)) bank = mid;
          else dry = mid;
        }
        const height = Math.max(0, eye.y - reach.level - 2);
        const distance = Math.hypot((bank + dry) * .5, height);
        this.river = 1 - MathUtils.smoothstep(distance, 2, 42);
        // Broad and centred when crossing the channel.
        const spread = .58 / Math.max(reach.w * .65, reach.d);
        this.rightX = dx * spread;
        this.rightZ = dz * spread;
      }
    }
    this.pan = this.river ? this.rightX * Math.cos(yaw) - this.rightZ * Math.sin(yaw) : 0;
  }
}
