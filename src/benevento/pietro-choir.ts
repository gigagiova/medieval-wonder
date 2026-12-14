import { Vector3 } from 'three';
import { Builder, DETAIL } from '../builder';
import { field } from '../displace';
import { bench, timber } from '../arch/bench';

export function choir(b: Builder) {
  // Face the altar (+X). Keep even the outer ends inside the nave, clear
  // of the widest bases, with a 1.16 m aisle and 1.70 m between rows.
  for (const side of [-1, 1]) for (let row = 0; row < 4; row++) {
    const x = 1.245 + (row - 1.5)*2.08, z = side*1.09;
    bench(b, x, z, Math.PI/2, 1.02, .38, .48, { base: .08, seed: row + (side > 0 ? 4 : 0) });
  }
}

export function apseCross(b: Builder) {
  // The cross sits against the leaning plaster. Anchor both timbers
  // at the same joint, with the crossbar housed in the upright.
  const anchor = new Vector3(12.67, 4.21, 0);
  anchor.add(field(anchor.x, anchor.y, anchor.z, 'stone', new Vector3()));
  const post = timber('cross', 2, 2.72, .31, .23, DETAIL.mid).rotateZ(Math.PI/2).translate(0, -.44, 0);
  const arm = timber('cross', 5, 1.66, .213, .188, DETAIL.mid).rotateY(Math.PI/2).translate(-.086, 0, 0);
  for (const g of [post, arm]) {
    g.rotateX(-.017).translate(anchor.x, anchor.y, anchor.z);
    b.add(g, 'joinery', undefined, false, true, true);
  }
}
