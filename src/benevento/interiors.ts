import { buildSanPietro } from './san-pietro';
import * as THREE from 'three';
import { Builder, DETAIL, rng } from '../builder';
import type { MatName } from '../materials';
import { arcadeGeo, archRings } from '../shapes';
import { prismWalls } from '../town';
import { household, roomPlan } from './furnishings';
import { openLeaves } from '../arch/patina';
import { Acc, Frame } from '../arch/kit';
import { partyGable, tiledGable } from '../arch/roof';
import type { LotData } from './fabric';
import { buildSynagogue, synagogueLayout } from './synagogue';
import { buildUrbanChurch, urbanChurchLayout } from './urban-church';

// Houses you can walk into. A single tall ground-floor room under a plank
// ceiling on beams, an arched door in a thick street wall, beaten-earth
// floor, a hearth, and furnishings by trade: the forge of a smith, a potter's
// kiln, a loom, a baker's oven, a notary's desk, a physician's jars... Each
// holds one thing worth reading (see lore.ts); its spot comes from
// interiorAnchors(), which the main thread also uses to register it.

const V = (x: number, z: number) => new THREE.Vector2(x, z);
export interface IFrame { burial?: boolean; a: THREE.Vector2; e: THREE.Vector2; inn: THREE.Vector2; L: number; D: number; ry: number; door: number; dw: number; H1: number; T: number }
export function interiorFrame(l: LotData): IFrame {
  const a = V(...l.front!.a), b = V(...l.front!.b);
  const L = a.distanceTo(b);
  const e = b.clone().sub(a).normalize();
  const inn = V(-l.front!.out[0], -l.front!.out[1]);
  const D = Math.min(Math.hypot(l.c[3][0] - l.c[0][0], l.c[3][1] - l.c[0][1]), Math.hypot(l.c[2][0] - l.c[1][0], l.c[2][1] - l.c[1][1]));
  const rand = rng(l.seed + 99);
  const dw = 1.15, door = THREE.MathUtils.clamp(L * (0.3 + rand() * 0.4), 1.0 + dw / 2, L - 1.0 - dw / 2);
  if (l.explore?.id === 'sanctusPetrusForum')
    return {a,e,inn,L,D,ry:Math.atan2(-e.y,e.x),door:L/2,dw:2.56,H1:7.1,T:.74};
  if (l.explore?.kind === 'dormitorium')
    return {a,e,inn,L,D,ry:Math.atan2(-e.y,e.x),door:L/2,dw:1.12,H1:3.32,T:.48};
  const burial = l.explore?.id === 'triggioOratory';
  if (burial) return { a,e,inn,L,D,ry:Math.atan2(-e.y,e.x),door:4.57,dw:1.39,H1:3.5,T:.55,burial };
  return { a, e, inn, L, D, ry: Math.atan2(-e.y, e.x), door, dw, H1: 3.5, T: 0.55 };
}
/** World x/z at (u along the front, w into the house). */
const at = (f: IFrame, u: number, w: number): [number, number] => [f.a.x + f.e.x * u + f.inn.x * w, f.a.y + f.e.y * u + f.inn.y * w];

/** Where the readable thing is (x, y, z, facing yaw) and where to stand. */
export function interiorAnchors(l: LotData) {
  const f = interiorFrame(l);
  const church = urbanChurchLayout(f);
  const prayerRoom = l.explore?.kind === 'synagoga' ? synagogueLayout(f) : undefined;
  const [x, z] = l.explore?.kind === 'dormitorium' ? at(f, f.L / 2, f.D - f.T - .36)
    : l.explore?.kind === 'ecclesia' ? church.at(church.altarU, church.altarW) : prayerRoom?.read ?? at(f, f.L - f.T - 0.55, f.D * 0.55);
  const [sx, sz] = at(f, f.door, f.T + 1.2);
  const [ox, oz] = at(f, f.door, -1.6);
  return { prayerRoom, read: [x, 0.95, z] as [number, number, number], ry: f.ry, stand: [sx, sz] as [number, number], outside: [ox, oz] as [number, number], door: at(f, f.door, 0) };
}

/** Walls with a door gap, for collision only. */
export function interiorCollider(b: Builder, l: LotData) {
  if (l.explore?.id === 'sanctusPetrusForum') return buildSanPietro(b);
  const f = interiorFrame(l);
  const { L, D, T, H1, ry } = f;
  const wall = (u0: number, u1: number, w0: number, w1: number, h = l.h + 0.3) => {
    const [x, z] = at(f, (u0 + u1) / 2, (w0 + w1) / 2);
    b.box('rubble', Math.abs(u1 - u0), h, Math.abs(w1 - w0), x, -0.3, z, ry);
  };
  wall(0, f.door - f.dw / 2, 0, T);
  wall(f.door + f.dw / 2, L, 0, T);
  { const [x, z] = at(f, f.door, T / 2); b.box('rubble', f.dw, l.h - 2.1, T, x, 2.1, z, ry); }
  wall(0, T, T, D);
  wall(L - T, L, T, D);
  wall(T, L - T, D - T, D);
  // The ceiling stops anyone climbing out through the roof.
  { const [x, z] = at(f, L / 2, D / 2); b.box('wood', L, 0.2, D, x, H1, z, ry); }
  if (l.explore?.kind === 'synagoga') buildSynagogue(b, f, true);
  if (l.explore?.kind === 'ecclesia' && !f.burial) buildUrbanChurch(b, f, true);
  if (l.explore && l.explore.kind !== 'synagoga' && l.explore.kind !== 'ecclesia') {
    const { jars, ...pieces } = roomPlan(f, l.explore.kind);
    for (const item of [...Object.values(pieces), ...jars]) {
      if (!item) continue;
      const [u, w, width, depth, height] = item;
      const [x, z] = at(f, u, w);
      b.box('wood', width, height, depth, x, 0, z, ry);
    }
  }
}

const KIND_MATS: Record<string, MatName> = { fabrica: 'rubble', figulina: 'brick', pistrinum: 'brick', oratorium: 'plaster', scola: 'plaster', medicus: 'plaster', synagoga: 'plaster', ecclesia: 'plaster' };

export function buildInterior(b: Builder, l: LotData) {
  if (l.explore?.id === 'sanctusPetrusForum') return buildSanPietro(b);
  const f = interiorFrame(l);
  const rand = rng(l.seed + 7);
  const R = (a: number, c: number) => a + (c - a) * rand();
  const { L, D, T, H1, ry } = f;
  const kind = l.explore!.kind;
  const wm: MatName = KIND_MATS[kind] ?? (rand() < 0.6 ? 'rubble' : 'brick');
  const inner: MatName = rand() < 0.6 ? 'plaster' : wm;
  const box = (m: MatName, w: number, h: number, d: number, u: number, y: number, ww: number, rot = 0, rx = 0, rz = 0) => {
    const [x, z] = at(f, u, ww);
    b.box(m, w, h, d, x, y, z, ry + rot, false, rx, rz);
  };
  // Street wall: solid either side of an arched door.
  const dl = f.door - f.dw / 2 - 0.35, dr = f.door + f.dw / 2 + 0.35;
  box(wm, dl, l.h + 0.3, T, dl / 2, -0.3, T / 2);
  box(wm, L - dr, l.h + 0.3, T, (dr + L) / 2, -0.3, T / 2);
  {
    const [x, z] = at(f, f.door, T / 2);
    // Keep the extruded arch intact. Subdividing adjacent triangles at
    // different rates opens cracks when the wall is displaced. Bed the
    // panel slightly inside the worn edges of both neighbouring walls.
    // Cut behind the middle of the full stone surround, including the jambs.
    const spring = 1.75;
    const panel = arcadeGeo(dr - dl + .16, l.h + .3, T - .06, 1, f.dw + .36, spring);
    b.geo(wm, panel, x, -.3, z, ry, false, 0, 0, true);
    archRings(b, 'block', x, -0.3, z, ry, T, f.dw, spring, 0.34, 0.24);
    box('block', f.dw + 0.4, 0.12, T + 0.25, f.door, -0.1, T / 2);
  }
  const front = Frame.facade(f.a.x, f.a.y, f.e.x, f.e.y, -f.inn.x, -f.inn.y);
  openLeaves(b,front,L,f.door,f.dw,l.seed);
  // Side and back walls, rendered thick (both faces).
  box(wm, T, l.h + 0.3, D - T, T / 2, -0.3, (D + T) / 2);
  box(wm, T, l.h + 0.3, D - T, L - T / 2, -0.3, (D + T) / 2);
  box(wm, L - 2 * T, l.h + 0.3, T, L / 2, -0.3, D - T / 2);
  // Inner plaster skin, fallen in patches.
  const sacred = kind === 'ecclesia' || kind === 'synagoga';
  if (kind === 'ecclesia' && inner === 'plaster') {
    box('plaster', 0.05, H1 - 0.2, D - 2 * T - 0.1, T + 0.03, 0, D / 2);
    box('plaster', 0.05, H1 - 0.2, D - 2 * T - 0.1, L - T - 0.03, 0, D / 2);
    box('plaster', L - 2 * T - 0.1, H1 - 0.2, 0.05, L / 2, 0, D - T - 0.03);
  }
  // Ceiling: beams and boards; the storey above is only its outer walls.
  const nb = Math.max(2, Math.round((L - 2 * T) / 1.1));
  for (let i = 0; i < nb; i++) {
    const lean = R(-0.02, 0.02);
    // Domestic rooms use shaped timbers in the close mesh (furnishings.ts).
    if (sacred || DETAIL.mid) box('wood', 0.2, 0.24, D - 2 * T + 0.3, T + ((i + 0.5) * (L - 2 * T)) / nb, H1 - 0.24, D / 2, lean);
  }
  box('wood', L - 2 * T, 0.08, D - 2 * T, L / 2, H1, D / 2);
  if (l.h > H1 + 0.6) b.add(prismWalls(l.c.map(([x, z]) => V(x, z)), H1, l.h - H1, 0.8), rand() < 0.5 ? 'plaster' : wm, undefined, false, true);
  // Roof.
  {
    const acc = new Acc();
    const [cx, cz] = at(f, L / 2, D / 2);
    tiledGable(b, acc, L, D, D * 0.22, cx, l.h, cz, ry, 0.4, { party: partyGable(l, ry), gableMat: wm, pitch: 0.4, course: 0.6 });
    acc.flush(b);
  }
  // A small barred window high in the back wall, and a slit beside the door.
  if (kind !== 'synagoga') box('iron', 0.5, 0.6, T + 0.05, L * 0.4, 2.3, D - T / 2);
  box('window', 0.22, 0.6, T + 0.04, Math.min(L - 0.5, dr + 0.5), 1.5, T / 2);

  if (kind === 'ecclesia') {
    if (f.burial) {
      // The continuous sanctuary and its altar belong to the burial mesh.
      box('limestone',.082,.55,.106,f.door,2.47,-.038);
      box('limestone',.364,.089,.11,f.door,2.786,-.04);
    } else buildUrbanChurch(b, f);
    return; // Worship room, without a domestic hearth, bed or workshop fixtures.
  }

  if (kind === 'synagoga') {
    buildSynagogue(b, f);
    return; // Prayer room has its own furnishings, without domestic hearth/bed.
  }

  household(b, f, l.seed, kind, l.explore!.id);
}
