import { Vector2 } from 'three';
import type { P2 } from './geo';
import type { Layout } from './layout';
import type { PlotPlan } from './plotfill';

// Hypothetical households, on low-gradient shelves off the reconstructed
// road axes. Local +v points from the door to the road. Reserve the strip
// between them for the farmer and for people coming in from the road.
const households = {
  appia: ['Felix', 'Casa Felicis'],
  latina: ['Ursus', 'Casa Ursi'],
  rufina: ['Leo', 'Casa Leonis'],
  traiana: ['Petrus', 'Casa Petri'],
  summa: ['Martinus', 'Casa Martini'],
} as const;

function farm(id: keyof typeof households, x: number, z: number, ax: number, az: number,
              w: number, d: number, h: number, seed: number) {
  const length = Math.hypot(ax, az), nx = ax / length, nz = az / length;
  const point = (u: number, v: number): P2 => [x + u * nz + v * nx, z - u * nx + v * nz];
  return { id, owner: households[id][0], name: households[id][1], x, z, nx, nz, w, d, h, seed, point, yard: point(0, 8) };
}

export const FARMS = [
  farm('appia', -639.37, -305.71, 32, 40, 7.1, 5.2, 3.05, 2016000101),
  farm('latina', -130.67, -471.15, 52, -20, 6.3, 4.7, 2.91, 2016000203),
  farm('rufina', 218.91, 333.88, 100, 14, 7.8, 5.4, 3.21, 2016000307),
  farm('traiana', 596.07, -350.95, -48, -62, 6.7, 4.8, 2.88, 2016000413),
  farm('summa', 750.44, 192.49, 32, -50, 5.8, 4.4, 2.78, 2016000521),
];
export type FarmId = typeof FARMS[number]['id'];

export function addFarmsteads(lay: Layout, nextId: number) {
  for (const f of FARMS) {
    const { point, nx, nz, seed, h } = f;
    const x = f.w / 2, z = f.d / 2;
    const c = [point(-x,z), point(x,z), point(x-.13,-z), point(-x+.08,-z+.11)]
      .map(([u,v]) => new Vector2(u,v));
    // Use the same front dressing, weathered roof, LOD, collision hull
    // and inked footprint as the inhabited houses inside the walls.
    // Only a footpath reaches the door. A street frontage would grow
    // a shop shutter or a tiled canopy through these low eaves.
    lay.lots.push({ id: nextId++, c, h, front: { a:c[0], b:c[1], out:new Vector2(nx,nz) }, street: 1.5, parcel: 0 });
    const pts = [point(-12,-4.8), point(-5,-7.8), point(8,-8.7), point(12,-4.4),
      point(11.2,9.6), point(3.2,11), point(-8.9,10.6), point(-12.4,5)];
    lay.plots.push({pts, cx:f.x, cz:f.z, kind:f.id==='latina'?'pomarium':f.id==='summa'?'stabulum':'orto', seed, farm:f.id});
  }
}

// Both passes build from this plan. The worker receives just the farm ID.
export function farmPlan(id: FarmId, out: PlotPlan) {
  const f = FARMS.find(q => q.id === id)!;
  const side = id === 'rufina' || id === 'traiana' ? -1 : 1;
  const angle = Math.atan2(f.nx,f.nz);
  const at = (u:number,v:number) => {
    const [x,z] = f.point(side*u,v);
    return { x,z };
  };
  const tree = (u:number,v:number,s:number) => out.trees.push({ ...at(u,v), s });
  const vessel = (id:string,u:number,v:number,turn:number,s:number) =>
    out.props.push({id,...at(u,v),ry:angle+turn,s});

  // The cart shed faces diagonally into the work yard. Keep a walkable
  // gap between the posts and the cut wood stacked beside the dwelling.
  out.huts.push({ ...at(-8.1,1.5), kind:'shed', w:id==='appia'?4.4:3.6, d:2.8,
    h:2.2, seed:f.seed+17, ry:angle+side*1.13 });
  out.woodpiles.push({...at(-4.98,-1.26), ry:angle+1.51});
  vessel('wooden_bucket_01',-6.5,3.6,.15,.93);
  tree(-8.6,-4.45,1.06);
  tree(-9.3,7.3,.84);
  if (id === 'summa') {
    // An open yard and a small fold on the uphill road.
    out.pens.push([f.point(4.7,-3.3), f.point(10.8,-3.9), f.point(10.2,4.1), f.point(5.1,3.3)]);
    tree(8,6.8,.94);
    vessel('ceramic_pot',4.5,5.6,.23,.91);
  } else if (id === 'traiana') {
    // Leave room for the garden path between the beds and fruit trees.
    for (const u of [-5.3,-6.8]) out.beds.push({a:f.point(u,-3),b:f.point(u+.43,6.1)});
    tree(9.8,-3.2,.85);
    tree(9.5,2.1,1.08);
    tree(8.2,7.8,.91);
    vessel('wicker_basket_02',5.4,6.9,-.25,.94);
  } else if (id === 'latina') {
    // Small orchard with a cart set crosswise for carrying fruit.
    for(const [u,v,s] of [[6.2,-4.5,.81],[9.8,-2.4,1.12],[7.1,1.2,.92],[9.8,4.8,.94],[6.4,7.1,1.08]])
      tree(u,v,s);
    out.carts.push({...at(-5.88,7.1),ry:angle+.68});
    vessel('wicker_basket_02',5.1,5.4,-.4,1.05);
  } else {
    // A narrow night fold behind the house. Its open end faces the
    // passage beside the shed. Keep the front path and beds clear.
    out.pens.push([f.point(-3.4*side,-3.55),f.point(-3.4*side,-7.65),
      f.point(4.25*side,-7.65),f.point(4.25*side,-3.55)]);
    tree(8.5,-4.6,1.02);
    const rows = id === 'appia' ? 3 : 4;
    for (let i=0; i<rows; i++) {
      const u = side*(5.38+1.57*i);
      out.beds.push({a:f.point(u,-.82+i*.35),b:f.point(u+side*.28,7.4-.21*i)});
    }
    vessel('wicker_basket_02',5.51,8.36,-.4,.99);
    vessel('ceramic_pot',4.7,8.63,.23,1.24);
    if (id==='appia') out.carts.push({...at(-5.91,7.2),ry:angle-.36});
  }
  // Ragged growth at the uncultivated rear edge.
  for(let i=0;i<29;i++) {
    const p = at(-7+.51*i,-5.41+.48*Math.sin(i*1.71));
    out.tufts.push(p.x,p.z,1.24+.45*Math.cos(i*2.75));
  }
  return out;
}
