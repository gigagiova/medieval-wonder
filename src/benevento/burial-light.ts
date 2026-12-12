import { MathUtils } from 'three';
import { SITES } from './sites';
import { PACCA_SITE, paccaDatum } from './pacca-burials';
import { triggioBurialDatum } from './triggio-burials';

// Compare the eye to the stair mouth, not to the sloping street overhead.
// Pacca's chamber floor is only 3.3 m below its entrance, so a standing
// visitor never reaches the 2.2 m eye-depth used by the deeper galleries.
export function burialShelter(x:number,y:number,z:number) {
  for (const site of [PACCA_SITE, SITES.triggioBurials]) {
    const dx=x-site.x, dz=z-site.z;
    if (dx*dx+dz*dz>100) continue;
    const co=Math.cos(site.rot), si=Math.sin(site.rot);
    const u=co*dx-si*dz, v=si*dx+co*dz;
    if (u< -2.45 || u>8.45 || v< -5.6 || v>3.82) continue;
    const depth=(site===PACCA_SITE?paccaDatum():triggioBurialDatum())-y;
    const inRoom=MathUtils.smoothstep(u,-.84,.73);
    return MathUtils.smoothstep(depth,.12,1.27)*(.72+.28*inRoom);
  }
  return 0;
}
