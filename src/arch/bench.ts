import { BoxGeometry, BufferGeometry, CylinderGeometry, Vector3 } from 'three';
import { Builder, DETAIL, wornBox } from '../builder';
import { field } from '../displace';

// Cut each timber out of the interior of a single board in wood_a.
// Omit the black gaps and both lines of nails in the architectural scan.
const boards = [113, 228, 346, 458, 573, 690, 805, 919];
type Cut = 'seat' | 'trestle' | 'rail' | 'cross';
export function timber(cut: Cut, seed: number, length: number, thickness: number, width: number, mid: boolean) {
  const seat = cut === 'seat', leg = cut === 'trestle';
  const radius = Math.min(.024, thickness * .23);
  const spacing = leg ? .136 : seat ? .228 : .48;
  // Beyond 40 m retain the bowed seat, splay, foot cutouts and lower rail.
  const g = mid ? new BoxGeometry(length, thickness, width, seat ? 3 : leg ? 2 : 1, 1, leg ? 2 : 1)
    : wornBox(length, thickness, width, radius, spacing);
  const { position: p, uv } = g.attributes;
  const phase = seed * 2.41;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const u = 2*x/length, v = 2*z/width;
    // The grain wraps onto the lip. Change the cut from bay to bay.
    uv.setXY(i, (boards[seed % boards.length] + 39*v + 5*y/thickness)/1024,
      .5 + .31*x/length + .012*Math.sin(phase));
    if (leg) {
      // After turning upright, +x carries the seat. Relieve the bottom
      // between two broad feet and hollow the sides with a drawknife.
      x += .082 * Math.max(0, -u)**3 * Math.max(0, 1-2.8*v*v)**2;
      z *= .78 + .22*u*u - .046*u;
      y *= .89 + .11*u*u;
    } else {
      const bow = 1-u*u;
      y -= bow * (seat ? .012 + .006*(1-v*v) : .004);
      y += .0026 * Math.sin(phase + 6*u + v);
      z += .006 * Math.cos(phase + 4*u + 1.7*v) + .002*Math.sin(12*u + phase);
      // Soften a little more at the exposed ends.
      x -= u**5 * v**4 * (.013 + .005*Math.sin(phase+v));
    }
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
}

// One local assembly, also used by the separately lit home interior.
// Keep the end joinery at hand scale. Add supports for long communal seats.
export function benchParts(length: number, depth: number, height: number, seed: number, mid: boolean) {
  const parts: { geometry: BufferGeometry; metal: boolean }[] = [];
  const add = (geometry: BufferGeometry, metal = false) => {
    geometry.scale(1, height/.48, depth/.38);
    parts.push({geometry, metal});
  };
  const span = length/2 - Math.min(.217, length*.165);
  add(timber('seat', seed, length, .084, .374, mid).translate(0, .438, 0));
  add(timber('rail', seed+3, 2*(span+.127), .081, .075, mid).translate(0, .184, 0));
  const bays = Math.ceil(span*2/2.42);
  for (let i=0; i<=bays; i++) {
    const end = i===0 ? -1 : i===bays ? 1 : 0;
    const at = (2*i/bays-1)*span;
    add(timber('trestle', seed+1+i, .422, .103, .321, mid)
      .rotateZ(Math.PI/2 + end*.106).translate(at, .198, 0));
    if (mid) continue;
    if (end) {
      // A key locks the protruding through-tenon.
      add(timber('rail', seed+5, .136, .031, .039, false)
        .rotateZ(Math.PI/2 + end*.11).translate(at+end*.082, .185, 0));
    }
    for (const s of [-1, 1]) {
      const peg = new CylinderGeometry(.011, .014, .018, 8).translate(at-end*.022, .466, s*.099);
      add(peg, true);
    }
  }
  return parts;
}

interface BenchFit {
  base?: number;
  seed?: number;
  // Some rooms and street plans already supply their own collision boxes.
  collide?: boolean;
  // On sloping lanes match the wall's shift in plan, but seat the feet
  // on the ground. Earthen indoor floors also follow the vertical field.
  fit?: 'street' | 'earth';
}

export function bench(b: Builder, x: number, z: number, yaw: number, length: number, depth: number, height: number, options: BenchFit = {}) {
  const {base=0, seed=Math.round(31*x+73*z), collide=true, fit} = options;
  if (fit === 'street') {
    const offset = field(x, base, z, 'stone', new Vector3());
    x += offset.x;
    z += offset.z;
  }
  if (collide && b.mode !== 'render')
    b.collide(new BoxGeometry(length,height,depth).rotateY(yaw).translate(x,base+height/2,z));
  if (b.mode === 'collide' || b.bakedCells) return;
  // Pegs and planks must move as one on an uneven earthen floor.
  b.fitting(() => {
    for (const {geometry,metal} of benchParts(length,depth,height,Math.abs(seed)%8,DETAIL.mid)) {
      geometry.rotateY(yaw).translate(x,base,z);
      b.add(geometry,metal ? 'bronze' : 'joinery',undefined,false,true,fit !== 'earth');
    }
  });
}
