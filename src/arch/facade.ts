import { upperFrame, porch } from './lombard';
import { supports, byCourt } from '../benevento/trescene';
import * as THREE from 'three';
import type { Builder } from '../builder';
import type { MatName } from '../materials';
import { Acc, Frame, R, chance, box, masonry, voussoirs, planks, addBent, withStream } from './kit';
import { tiledLeanTo } from './roof';
import { torch, bracketLantern } from '../lights';
import { rng, DETAIL } from '../builder';
import { shelter } from './workshop';
import { thresholds } from './patina';
import { planFront, dressWall, washing, jar, type StairPlan } from './dress';

// A street front, built the way these walls were: a thick wall of rubble or
// reused brick, pierced by a few small openings with deep reveals; arches of
// separate voussoirs or a timber lintel under a relieving arch; projecting
// stone sills and thresholds; plank doors and shutters with iron straps set
// back in the reveals; dressed quoins at the corners; a batter at the foot;
// an upper floor that may jut out on joists, with a gallery on brackets.

type V2 = THREE.Vector2;
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

interface Opening { u0: number; u1: number; v0: number; v1: number; arch: boolean }

function holePath(o: Opening) {
  const p = new THREE.Path();
  const r = (o.u1 - o.u0) / 2, c = (o.u0 + o.u1) / 2;
  p.moveTo(o.u0, o.v0);
  p.lineTo(o.u1, o.v0);
  if (o.arch) {
    p.lineTo(o.u1, o.v1);
    p.absarc(c, o.v1, r, 0, Math.PI, false);
  } else {
    p.lineTo(o.u1, o.v1);
    p.lineTo(o.u0, o.v1);
  }
  p.closePath();
  return p;
}

/** The wall panel itself: a slab from u 0..L, v y0..y1, w -T..0 with the openings cut through. */
function panel(b: Builder, m: MatName, f: Frame, L: number, y0: number, y1: number, T: number, ops: Opening[], wOff = 0) {
  const s = new THREE.Shape();
  s.moveTo(0, y0); s.lineTo(L, y0); s.lineTo(L, y1); s.lineTo(0, y1); s.closePath();
  for (const o of ops) s.holes.push(holePath(o));
  const g = new THREE.ExtrudeGeometry(s, { depth: T, bevelEnabled: false, curveSegments: 8 });
  g.translate(0, 0, -T + wOff);
  const M = new THREE.Matrix4().makeBasis(f.x, f.y, f.z).setPosition(f.o);
  addBent(b, g, m, M);
}

/** A splayed footing or a rolled stringcourse, with buried ends. The seven
 * sections use seven draws each, matching the old jittered box so later
 * details stay on the same seeded stream in both detail levels. */
function course(acc: Acc, m: MatName, f: Frame, u0: number, u1: number, floor?: number) {
  const length = u1 - u0, lip = Math.min(.088, length * .13);
  let prev: THREE.Vector3[] = [];
  for (let i = 0; i <= 6; i++) {
    const end = i === 0 || i === 6;
    const offset = R(-.038, .038);
    const u = i <= 1 ? u0 + i * lip : i >= 5 ? u1 - (6-i) * lip : u0 + length * ((i-1)/4 + offset);
    const top = R(.176, .27), w = R(.093, .13) - (end ? .215 : 0);
    const toe = R(-.39, -.32), rise = R(.053, .079);
    const bevel = R(.029, .05), roll = R(.007, .024);
    if (DETAIL.mid && (i === 2 || i === 4)) continue;
    const row: THREE.Vector3[] = [];
    if (floor === undefined) {
      row.push(f.p(u, toe, w + .012), f.p(u, top-rise, w-roll));
      if (!DETAIL.mid) row.push(f.p(u, top-.018, w-bevel));
      row.push(f.p(u, top, -.118));
    } else {
      const y = floor - .04 + (top - .22)*.53;
      row.push(f.p(u, y-.07, -.135), f.p(u, y-rise+.02, w-roll));
      if (!DETAIL.mid) row.push(f.p(u, y+.035, w-.018));
      row.push(f.p(u, y+bevel+.021, -.135));
    }
    // Right-handed facade frame, increasing u then height faces the street.
    for (let j = 1; j < prev.length; j++) acc.quad(m, prev[j-1], row[j-1], row[j], prev[j]);
    prev = row;
  }
}

// Close the whole reveal just behind the boards. Their lean, bow and gaps
// remain visible against this dark inset. Extend under the jambs and arch
// to accommodate displaced masonry. The facade frame faces the street.
function backDoor(acc: Acc, f: Frame, o: Opening, face: number) {
  const x0 = o.u0 - .04, x1 = o.u1 + .04, y0 = o.v0 - .04;
  const y1 = o.v1 + (o.arch ? (o.u1 - o.u0) / 2 : 0) + .04;
  const z = face - .073;
  acc.quad('iron', f.p(x0,y0,z), f.p(x1,y0,z), f.p(x1,y1,z), f.p(x0,y1,z));
}

/** Planked leaf filling an opening at depth w (arched tops follow the arch). */
function leaf(acc: Acc, f: Frame, o: Opening, w: number, straps = true) {
  const r = (o.u1 - o.u0) / 2, c = (o.u0 + o.u1) / 2;
  const top = (u: number) => (o.arch ? o.v1 + Math.sqrt(Math.max(0, r * r - (u - c) * (u - c))) - 0.02 : o.v1);
  planks(acc, 'wood', f, o.u0 - 0.01, o.u1 + 0.01, o.v0, top, w, 0.05, R(0.13, 0.2));
  if (!straps) return;
  const hgt = o.v1 - o.v0;
  for (const t of hgt > 1.2 ? [0.18, 0.78] : [0.25, 0.75]) {
    const v = o.v0 + hgt * t;
    box(acc, 'iron', f, o.u0 + (o.u1 - o.u0) * 0.38, v, w + 0.012, (o.u1 - o.u0) * 0.36, 0.025, 0.008, 0.002);
  }
}

export interface FacadeSpec {
  a: V2; b: V2; out: V2;       // front edge (a→b) and outward normal
  base: number;                // bottom of the wall (below ground)
  h1: number; h: number;       // ground floor height, eaves height
  lower: MatName; upper: MatName;
  street: number;              // width of the street in front
  lamp: boolean;
  lombard?: boolean;
  /** An outside stair against this front (see dress.ts planFront). */
  stair?: StairPlan | null;
  /** Seed for the decoration stream (full detail only). */
  seed?: number;
}

/** Build one street front. Returns the jetty depth, so the roof can follow it. */
export function facade(b: Builder, acc: Acc, s: FacadeSpec): number {
  let A = s.a, B = s.b;
  let e = B.clone().sub(A);
  const L = e.length();
  e.normalize();
  const out3 = v3(s.out.x, 0, s.out.y);
  // Keep the frame right-handed (u × v = w) so extrusions are not mirrored.
  if (v3(e.x, 0, e.y).cross(v3(0, 1, 0)).dot(out3) < 0) { [A, B] = [B, A]; e = e.negate(); }
  const f = Frame.facade(A.x, A.y, e.x, e.y, s.out.x, s.out.y);
  const T = R(0.5, 0.72);

  // ---- ground floor: a door (arched or under a lintel), maybe a slit or a shop arch
  const ops: Opening[] = [];
  const dw = R(0.92, 1.22);
  let du = THREE.MathUtils.clamp(R(0.55, L - 0.55 - dw), 0.45, Math.max(0.45, L - 0.45 - dw));
  // The outside stair, in this frame: its span along the wall and the landing.
  let st: { s0: number; s1: number; l0: number; l1: number; hL: number } | null = null;
  if (s.stair) {
    const uOf = (q: V2) => (q.x - A.x) * e.x + (q.y - A.y) * e.y;
    const uE = uOf(s.stair.end), uF = uOf(s.stair.foot), dir = Math.sign(uF - uE);
    const uL = uE + dir * s.stair.land;
    st = { s0: Math.min(uE, uF), s1: Math.max(uE, uF), l0: Math.min(uE, uL), l1: Math.max(uE, uL), hL: s.stair.hL };
    // The street door goes beside the flight, never under it.
    if (du + dw > st.s0 - 0.25 && du < st.s1 + 0.25) {
      const left = st.s0 - 0.35 - dw, right = st.s1 + 0.35;
      du = left >= 0.4 ? THREE.MathUtils.clamp(R(0.4, left), 0.4, left) : right + dw < L - 0.4 ? right : du;
    }
  }
  const archDoor = chance(0.65);
  const door: Opening = { u0: du, u1: du + dw, v0: 0, v1: archDoor ? R(1.62, 1.9) : R(1.95, 2.15), arch: archDoor };
  if (door.u1 < L - 0.3) ops.push(door);
  const doorTop = door.arch ? door.v1 + dw / 2 : door.v1;
  // A small barred slit or a second, older arch now walled up.
  const free = (u0: number, u1: number, list = ops) => list.every((o) => u1 < o.u0 - 0.45 || u0 > o.u1 + 0.45) && u0 > 0.4 && u1 < L - 0.4;
  const slitU = R(0.4, L - 0.8);
  const slit: Opening = { u0: slitU, u1: slitU + R(0.16, 0.26), v0: R(1.2, 1.5), v1: 0, arch: false };
  slit.v1 = slit.v0 + R(0.45, 0.7);
  // A workshop front: a wide arch with a masonry counter, its shutter
  // propped up as an awning (the bottega of every later Italian town).
  let shop: Opening | null = null;
  if (s.street >= 2.2 && L >= 4.2 && chance(0.4)) {
    const sw = R(1.5, Math.min(2.3, L * 0.45)), su = R(0.4, L - 0.4 - sw);
    const o: Opening = { u0: su, u1: su + sw, v0: 0, v1: R(1.5, 1.75), arch: true };
    if (free(o.u0, o.u1) && !(st && o.u1 > st.s0 - 0.3 && o.u0 < st.s1 + 0.3) && o.v1 + sw / 2 < s.h1 - 0.25) { ops.push(o); shop = o; }
  }
  const underPassage = supports.has(s.seed ?? -1);
  // Open some of the long blank court fronts onto the street. Use the
  // same furniture plan as collision, allowing room at either jamb.
  if (!shop && !st && !underPassage && s.seed !== undefined && s.street >= 3.6 &&
      L > 7 && s.h1 > 2.81 && byCourt((A.x+B.x)/2, (A.y+B.y)/2)) {
    const { items } = planFront(s, s.street, s.h, s.seed);
    const width = 2.06;
    for (let d = .84; d < L - width - .68; d += .45) {
      const u = du < L/2 ? L - d - width : d;
      const t = A === s.a ? u : L - u - width;
      if (!free(u, u + width) || items.some(i => t < i.u + i.len + .32 && t + width > i.u - .32)) continue;
      shop = { u0: u, u1: u + width, v0: 0, v1: 1.51, arch: true };
      ops.push(shop);
      break;
    }
  }
  if (chance(0.45) && free(slit.u0, slit.u1) && !(st && slit.u1 > st.s0 - 0.2 && slit.u0 < st.s1 + 0.2)) ops.push(slit);
  const lowTop = Math.min(s.h, s.h1 + (s.upper === s.lower ? 0 : 0));
  // Upper floors jut over the lane on joists (timber) or on corbelled beams (masonry): the sky narrows to a strip.
  let jetty = s.upper !== s.lower && chance(s.lombard ? .42 : (s.upper === 'wood' || s.upper === 'plaster') ? 0.8 : 0.45) ? R(0.3, s.street > 2.6 ? 0.8 : 0.5) : 0;
  if (st || underPassage) jetty = 0;
  const oneMass = s.upper === s.lower && jetty === 0;

  // ---- upper floors: small windows at irregular places
  const up: Opening[] = [];
  const floors: number[] = [];
  for (let y = s.h1 + R(0.75, 1.15); y < s.h - 1.0; y += R(2.4, 3.0)) floors.push(y);
  const balcony = !underPassage && floors.length > 0 && jetty === 0 && chance(0.28) && L > 2.6 && !st && s.street > 1.9;
  for (const fy of floors) {
    if(underPassage && fy < 7)continue;
    const n = Math.max(1, Math.round(L / R(1.8, 2.8)));
    for (let i = 0; i < n; i++) {
      if (chance(0.15)) continue;
      const ww = R(0.42, 0.68), wh = R(0.6, 0.92);
      const u0 = R(0.45, L - 0.45 - ww);
      const o: Opening = { u0, u1: u0 + ww, v0: fy, v1: fy + wh, arch: chance(0.5) };
      if (st && o.u1 > st.s0 - 0.3 && o.u0 < st.s1 + 0.3 && o.v0 < st.hL + 2.4) continue;
      if (up.every((q) => q.v0 !== fy || o.u1 < q.u0 - 0.5 || o.u0 > q.u1 + 0.5) && o.v1 + (o.arch ? ww / 2 : 0) < s.h - 0.35) up.push(o);
    }
  }
  if (balcony) {
    const fy = floors[0] - 0.55, bw = R(0.8, 1.0);
    const u0 = THREE.MathUtils.clamp(R(0.5, L - 0.5 - bw), 0.45, L - 0.45 - bw);
    for (let i = up.length - 1; i >= 0; i--) if (up[i].v0 === floors[0] && !(up[i].u1 < u0 - 0.4 || up[i].u0 > u0 + bw + 0.4)) up.splice(i, 1);
    up.push({ u0, u1: u0 + bw, v0: fy, v1: fy + R(1.6, 1.8), arch: false });
  }

  // The upper door the stair leads to, on its landing.
  let stairDoor: Opening | null = null;
  if (st) {
    const w = Math.min(0.95, st.l1 - st.l0 - 0.2), c = (st.l0 + st.l1) / 2;
    stairDoor = { u0: c - w / 2, u1: c + w / 2, v0: st.hL + 0.03, v1: Math.min(st.hL + R(1.7, 1.9), s.h - 0.5), arch: false };
    if (stairDoor.v1 - stairDoor.v0 > 1.5) up.push(stairDoor); else stairDoor = null;
  }

  // ---- putlog holes: the sockets the builders' scaffold poles left, in
  // rows; real holes through the wall panel (a square of dark stone at the
  // back), not boxes stuck on its face.
  const putlogs: Opening[] = [];
  if (s.upper !== 'wood' || oneMass) {
    for (let v = 1.5 + R(-0.2, 0.2); v < s.h - 0.6; v += R(1.3, 1.8)) {
      if (!oneMass && s.upper === 'wood' && v > lowTop) break;
      for (let u = R(0.3, 1.0); u < L - 0.3; u += R(1.1, 2.0)) {
        if (chance(0.5)) continue;
        if (Math.abs(v - lowTop) < 0.25 && !oneMass) continue;
        const clear = [...ops, ...up].every((o) => u < o.u0 - 0.3 || u > o.u1 + 0.3 || v < o.v0 - 0.3 || v > o.v1 + 0.6);
        if (!clear || (st && u > st.s0 - 0.3 && u < st.s1 + 0.3 && v < st.hL + 1)) continue;
        const hs = R(0.05, 0.065);
        putlogs.push({ u0: u - hs, u1: u + hs, v0: v - hs, v1: v + hs, arch: false });
      }
    }
  }
  const lowLogs = putlogs.filter((o) => oneMass || o.v1 < lowTop), upLogs = putlogs.filter((o) => !oneMass && o.v0 > lowTop);
  for (const o of putlogs) box(acc, 'iron', f, (o.u0 + o.u1) / 2, (o.v0 + o.v1) / 2, (lowLogs.includes(o) ? 0 : jetty) - 0.17, (o.u1 - o.u0) / 2 + 0.03, (o.v1 - o.v0) / 2 + 0.03, 0.02, 0, true);

  // ---- the wall panels
  if (oneMass) {
    panel(b, s.lower, f, L, s.base, s.h, T, [...ops, ...up, ...lowLogs]);
  } else {
    panel(b, s.lower, f, L, s.base, lowTop, T, [...ops, ...lowLogs]);
    panel(b, s.upper, f, L, lowTop, s.h, s.upper === 'wood' ? 0.22 : 0.4, [...up, ...upLogs], jetty);
    if (jetty > 0) {
      // Close the projecting floor between the joists. Continuous courses
      // along the street keep the outer lip on the same bend as the facade.
      const n = Math.ceil(L / 1.1);
      const pt = (i:number, v:number, w:number) => f.p(i*L/n, lowTop+v, w);
      for(let i=0;i<n;i++){
        const inside = pt(i+.5, .05, jetty/2);
        acc.quad('wood', pt(i,-.049,-.11),pt(i+1,-.049,-.11),pt(i+1,-.049,jetty),pt(i,-.049,jetty),inside);
        acc.quad('wood', pt(i,-.049,jetty),pt(i+1,-.049,jetty),pt(i+1,.09,jetty),pt(i,.09,jetty),inside);
      }
      for(const i of [0,n]) acc.quad('wood',pt(i,-.049,-.11),pt(i,-.049,jetty),pt(i,.09,jetty),pt(i,.09,-.11),pt(n/2,0,0));
      // Joists carry the jettied floor; their ends show under the overhang.
      for (let u = R(0.1, 0.3); u < L - 0.05; u += R(0.42, 0.55)) box(acc, 'wood', f, u, lowTop - 0.11, jetty / 2 - 0.1, 0.07, 0.1, jetty / 2 + 0.16, 0.012);

      for (const u of [0, L]) box(acc, s.upper, f, u + (u ? -0.06 : 0.06), (lowTop + s.h) / 2, jetty / 2 - 0.05, 0.06, (s.h - lowTop) / 2, jetty / 2 + 0.05);
    } else {
      // A string course or a slight set-back where the build changes.
      course(acc, s.lower === 'brick' ? 'brick' : 'limestone', f, 0, L, lowTop);
    }
  }

  // ---- details around the openings
  const detailOpening = (o: Opening, wFace: number, big: boolean, isDoor: boolean) => {
    const w = o.u1 - o.u0, c = (o.u0 + o.u1) / 2, r = w / 2;
    const brick = s.lower === 'brick' || chance(0.4);
    if (o.arch) {
      // The ring stands a little proud of the wall (the wall is bent on a coarse grid, the
      // voussoirs exactly: flush, the wall swallowed some and left a spiky sunburst), and
      // its depth goes with the opening: deep rings on small windows read as spikes.
      const ring = brick ? THREE.MathUtils.clamp(r * 0.55, 0.15, 0.36) : THREE.MathUtils.clamp(r * 0.5, 0.17, 0.32);
      voussoirs(acc, brick ? 'brick' : 'limestone', f, c, o.v1, r, r + ring * R(0.9, 1.1), wFace - 0.09, wFace + 0.04, 0, Math.PI, brick ? 0.075 : R(0.17, 0.24));
      // Jamb stones up the sides of doorways.
      if (isDoor && !brick) {
        for (const side of [-1,1]) {
          const courses = [];
          for (let y = o.v0, k = 0; y < o.v1 - .1; k++) {
            const h = Math.min(o.v1 - y, R(.26,.36));
            courses.push({y,h,width:k%2 ? R(.22,.3) : R(.34,.46)});
            y+=h;
          }
          masonry(acc,'limestone',f,side<0?o.u0:o.u1,side,wFace,courses);
        }
      }
    } else {
      // Timber lintel (end grain shows past the jambs), or a stone one; relieving arch above.
      const wood = chance(0.6);
      const ext = R(0.2, 0.32);
      box(acc, wood ? 'wood' : 'limestone', f, c, o.v1 + 0.1, wFace - (big ? T / 2 : 0.15) + 0.02, r + ext, 0.1, big ? T / 2 + 0.02 : 0.17, 0.012);
      if (big || chance(0.4)) {
        const rr = r + ext * 0.7;
        voussoirs(acc, 'brick', f, c, o.v1 + 0.2, rr, rr + 0.18, wFace - 0.06, wFace + 0.035, 0.25, Math.PI - 0.25, 0.075);
      }
    }
    // Sill or threshold.
    if (isDoor) box(acc, 'limestone', f, c, -0.06, wFace - T / 2 + 0.06, r + 0.08, 0.08, T / 2 + 0.08, 0.01);
    else box(acc, 'limestone', f, c, o.v0 - 0.06, wFace - 0.12, r + R(0.06, 0.12), 0.06, 0.2, 0.01);
  };

  // Door: planked leaf set back in the deep reveal; sometimes standing ajar.
  if (ops.includes(door)) {
    detailOpening(door, 0, true, true);
    if (chance(0.82)) {
      const face = -T * R(0.4, 0.6);
      leaf(acc, f, door, face);
      backDoor(acc, f, door, face);
      // Ring handle.
      box(acc, 'iron', f, door.u0 + dw * 0.78, 1.0, -T * 0.5 + 0.03, 0.035, 0.05, 0.02);
    } else {
      // Ajar: darkness inside, the leaf swung in against the reveal.
      box(acc, 'iron', f, (door.u0 + door.u1) / 2, (door.v1 + door.v0) / 2 + 0.2, -T + 0.03, dw / 2, (door.v1 - door.v0) / 2 + 0.4, 0.01);
    }
  }
  if (shop) {
    const o = shop, c = (o.u0 + o.u1) / 2, w = o.u1 - o.u0;
    detailOpening(o, 0, true, false);
    // Counter: a parapet of the wall's own stuff, a slab on top reaching out.
    box(acc, s.lower, f, c, 0.4, -T * 0.55, w / 2 + 0.02, 0.48, T * 0.45, 0.01);
    box(acc, 'limestone', f, c, 0.9, -T * 0.4 + 0.12, w / 2 + 0.06, 0.05, T * 0.4 + 0.14, 0.01);
    // The dark shop behind (firelit now and then).
    box(acc, chance(0.25) ? 'window' : 'iron', f, c, (o.v1 + 0.95 + w / 2) / 2, -T + 0.03, w / 2 + 0.02, (o.v1 + w / 2 - 0.95) / 2 + 0.02, 0.01);
    // The shutter, hinged at the springing, propped out over the street on two poles.
    const reach = Math.min(R(0.7, 0.95), s.street * 0.35), drop = R(0.3, 0.45);
    const yH = Math.min(o.v1 + w / 2 + 0.38, s.h1 - 0.1);
    const q = (u: number, v: number, ww: number) => f.p(u, v, ww);
    acc.hexa('wood', [q(o.u0 - 0.05, yH - 0.04, 0.03), q(o.u1 + 0.05, yH - 0.04, 0.03), q(o.u1 + 0.05, yH - drop - 0.04, reach), q(o.u0 - 0.05, yH - drop - 0.04, reach),
      q(o.u0 - 0.05, yH, 0.03), q(o.u1 + 0.05, yH, 0.03), q(o.u1 + 0.05, yH - drop, reach), q(o.u0 - 0.05, yH - drop, reach)], true);
    for (const u of [o.u0 + 0.08, o.u1 - 0.08]) {
      const p0 = q(u - 0.025, 0.93, .146), p1 = q(u + 0.025, 0.93, .146);
      const top = v3(0, yH - drop - .91, 0).addScaledVector(f.z, reach - .24);
      acc.hexa('wood', [p0, p1, p1.clone().add(v3(0, 0, 0)).addScaledVector(f.z, 0.05), p0.clone().addScaledVector(f.z, 0.05), p0.clone().add(top), p1.clone().add(top), p1.clone().add(top).addScaledVector(f.z, 0.05), p0.clone().add(top).addScaledVector(f.z, 0.05)], true);
    }
    // Wares on the counter: jars and bowls (decoration, full detail only).
    if (!DETAIL.mid) {
      const r = rng(Math.floor(o.u0 * 1000 + L * 77 + T * 911));
      for (let u = o.u0 + 0.2; u < o.u1 - 0.15; u += 0.25 + r() * 0.3) if (r() < 0.7) jar(acc, f, u, 0.02 + r() * 0.12, 0.2 + r() * 0.25, 0.08 + r() * 0.06, r, 0.95);
    }
  }
  if (ops.includes(slit)) {
    detailOpening(slit, 0, false, false);
    box(acc, 'iron', f, (slit.u0 + slit.u1) / 2, (slit.v0 + slit.v1) / 2, -T * 0.6, (slit.u1 - slit.u0) / 2 + 0.02, (slit.v1 - slit.v0) / 2 + 0.02, 0.01);
  }
  const upFace = oneMass ? 0 : jetty;
  const upT = oneMass ? T : s.upper === 'wood' ? 0.22 : 0.4;
  for (const o of up) {
    const isDoor = o.v1 - o.v0 > 1.4;
    detailOpening(o, upFace, false, false);
    const w = o.u1 - o.u0, c = (o.u0 + o.u1) / 2;
    const glow = chance(0.3);
    const behind = upFace - upT + 0.02;
    if (isDoor || chance(0.55)) {
      // Closed shutters (two leaves) just inside the reveal.
      const mid = { ...o, u1: c - 0.005 }, mid2 = { ...o, u0: c + 0.005 };
      leaf(acc, f, mid, upFace - 0.1, true);
      leaf(acc, f, mid2, upFace - 0.1, true);
      if (isDoor) backDoor(acc, f, o, upFace - 0.1);
      if (glow) box(acc, 'window', f, c, (o.v0 + o.v1) / 2, behind + 0.06, w / 2, (o.v1 - o.v0) / 2, 0.01);
    } else {
      // One leaf swung open flat against the wall; inside, dark or firelit.
      box(acc, glow ? 'window' : 'iron', f, c, (o.v0 + o.v1) / 2 + (o.arch ? w / 4 : 0), behind, w / 2 + 0.02, (o.v1 - o.v0) / 2 + (o.arch ? w / 2 : 0), 0.01);
      const lw = w / 2;
      planks(acc, 'wood', f, o.u1 + 0.03, o.u1 + 0.03 + lw, o.v0, () => o.v1 - 0.02, upFace + 0.06, 0.04, 0.12);
      box(acc, 'iron', f, o.u1 + 0.03 + lw / 2, o.v0 + (o.v1 - o.v0) * 0.25, upFace + 0.065, lw / 2, 0.02, 0.006);
      box(acc, 'iron', f, o.u1 + 0.03 + lw / 2, o.v0 + (o.v1 - o.v0) * 0.75, upFace + 0.065, lw / 2, 0.02, 0.006);
    }
    if (glow && chance(0.35)) {
      const p = f.p(c, o.v0 + 0.4, upFace + 0.6);
      b.lamp('window', p);
    }
  }

  // tiledLeanTo falls from -Z to +Z. Point +Z into the street so the
  // short roof drains away from the house, with the high board in the wall.
  // Where a projecting storey or the main roof already shelters the door
  // leave the tiles out. Consume the same kit stream for subsequent details.
  const pentice = (u:number, width:number, run:number, high:number, fall:number, limit:number) => {
    const fits = high + .21 < limit && width <= L;
    const pc = f.p(THREE.MathUtils.clamp(u,width/2,L-width/2),0,run/2-.025);
    tiledLeanTo(fits ? acc : new Acc(),width,run,high,high-fall,pc.x,pc.z,Math.atan2(s.out.x,s.out.y));
    return fits;
  };
  // ---- balcony: cantilevered beams on brackets, plank floor, pole railing, a pentice
  if (balcony) {
    const o = up[up.length - 1];
    const u0 = o.u0 - R(0.7, 1.1), u1 = o.u1 + R(0.7, 1.1);
    const bu0 = Math.max(0.1, u0), bu1 = Math.min(L - 0.1, u1);
    const depth = R(0.85, 1.05), fy = o.v0;
    const nB = Math.max(2, Math.round((bu1 - bu0) / 0.75));
    for (let i = 0; i <= nB; i++) {
      const u = bu0 + ((bu1 - bu0) * i) / nB;
      box(acc, 'wood', f, u, fy - 0.12, depth / 2 - 0.15, 0.06, 0.08, depth / 2 + 0.15, 0.01);
      // Diagonal strut from the wall to the beam end.
      const p0 = f.p(u - 0.04, fy - 0.85, 0.02), p1 = f.p(u + 0.04, fy - 0.85, 0.02);
      const p2 = f.p(u + 0.04, fy - 0.2, depth - 0.12), p3 = f.p(u - 0.04, fy - 0.2, depth - 0.12);
      const lift = v3(0, 0.08, 0);
      acc.hexa('wood', [p0, p1, p2, p3, p0.clone().add(lift), p1.clone().add(lift), p2.clone().add(lift), p3.clone().add(lift)]);
    }
    // Floor boards run along the façade.
    for (let w = 0.02; w < depth - 0.05; w += 0.16) box(acc, 'wood', f, (bu0 + bu1) / 2 + R(-0.03, 0.03), fy - 0.02, w + 0.07, (bu1 - bu0) / 2 + R(-0.05, 0.05), 0.025, 0.07, 0.01);
    // Railing of split poles.
    for (let u = bu0 + 0.05; u <= bu1; u += R(0.5, 0.7)) box(acc, 'wood', f, u, fy + 0.45, depth - 0.06, 0.035, 0.45, 0.035, 0.015);
    for (const hv of [0.92, 0.5]) box(acc, 'wood', f, (bu0 + bu1) / 2, fy + hv, depth - 0.06, (bu1 - bu0) / 2 + 0.05, 0.03, 0.03, 0.02);
    if (chance(0.5)) pentice((bu0+bu1)/2,bu1-bu0+.5,depth+.3,fy+2.35,.4,s.h);
  }

  if (s.lombard && !underPassage) upperFrame(acc,f,L,lowTop,s.h,upFace,up,s.seed??1);
  // A house with a landing or a passage already has a roof over its door.
  const tie = Math.max(2.41,doorTop+.34);
  const framedDoor = s.lombard && ops.includes(door) && !st && !underPassage && !balcony && tie+.29 < lowTop;
  const peaked = framedDoor && !jetty && s.street>2.05 && du>.48 && door.u1<L-.48 &&
    !up.some(o=>o.u1>du-.57 && o.u0<door.u1+.57 && o.v0<tie+1.06);
  if (framedDoor) porch(acc,f,du+dw/2,dw/2,tie,peaked ? Math.min(1.18,s.street*.39) : .205,s.seed??1);
  // Reserve clear wall beside the canopy for the hook, chain and bowl.
  const lampSeat = (left:number, right:number) => [right+.38,left-.38].find(u =>
    u>.1 && u<L-.1 && ops.every(o=>u<o.u0-.09 || u>o.u1+.09));
  let lampU: number | undefined;
  let tiledDoor = false;
  // ---- pentice over the street door
  if (!s.lombard && !underPassage && ops.includes(door) && !balcony && chance(0.4) && s.street > 1.5) {
    const c = (door.u0 + door.u1) / 2, run = Math.min(0.85, s.street * 0.4);
    const yTop = doorTop + R(0.5, 0.7);
    const width = dw+.9;
    const centre = THREE.MathUtils.clamp(c,width/2,L-width/2);
    const seatU = lampSeat(centre-width/2,centre+width/2);
    const limit = s.lamp && seatU===undefined ? 0 : jetty ? lowTop-.2 : s.h;
    tiledDoor = pentice(centre,width,run,yTop,.35,limit);
    if (tiledDoor) lampU = seatU;
    const end = run-.12, seat = yTop-.35*(end+.025)/run-.14;
    if (tiledDoor) for (const side of [-1, 1]) {
      const u = centre + side * (dw / 2 + 0.3);
      const p0 = f.p(u - 0.03, yTop - 0.75, 0), p1 = f.p(u + 0.03, yTop - 0.75, 0), p2 = f.p(u + 0.03, seat, end), p3 = f.p(u - 0.03, seat, end);
      const l = v3(0, 0.07, 0);
      acc.hexa('wood', [p0, p1, p2, p3, p0.clone().add(l), p1.clone().add(l), p2.clone().add(l), p3.clone().add(l)]);
    }
  }

  // ---- quoins at the two corners, long and short in turn
  if (s.lower !== 'brick' || chance(0.4)) {
    for (const [u, dir] of [[0, 1], [L, -1]] as const) {
      if (chance(0.25)) continue;
      const qm: MatName = chance(0.15) ? 'marble' : 'limestone';
      const courses = [];
      for(let y=s.base+.3,k=0;y<(oneMass?s.h:lowTop)-.15;k++){
        const h=R(.26,.38);
        courses.push({y,h,width:k%2 ? R(.24,.32) : R(.42,.6)});
        y+=h;
      }
      masonry(acc,qm,f,u,dir,0,courses);
    }
  }

  // ---- batter at the foot, broken by the door
  const segs: [number, number][] = [];
  if (ops.includes(door)) segs.push([0, door.u0 - 0.05], [door.u1 + 0.05, L]); else segs.push([0, L]);
  for (const [u0, u1] of segs) {
    if (u1 - u0 < 0.2) continue;
    course(acc, s.lower === 'brick' ? 'rubble' : 'bigstone', f, u0, u1);
  }

  // ---- a reused Roman block, an old arch walled up
  if (chance(0.22)) {
    const u = R(0.4, L - 1.3), v = R(0.35, Math.max(0.4, lowTop - 0.9));
    if ([...ops].every((o) => u + 1 < o.u0 - 0.1 || u > o.u1 + 0.1)) box(acc, 'marble', f, u + 0.5, v, 0.012, R(0.35, 0.55), R(0.16, 0.26), 0.03, 0.01);
  }
  if (chance(0.18) && L > 3.4) {
    // A wider, older arch, blocked with different stuff.
    const bw = R(1.6, Math.min(2.6, L - 1)), u0 = R(0.4, L - 0.4 - bw);
    const blk: Opening = { u0, u1: u0 + bw, v0: 0, v1: R(1.3, 1.7), arch: true };
    if (free(blk.u0, blk.u1)) {
      voussoirs(acc, 'brick', f, u0 + bw / 2, blk.v1, bw / 2, bw / 2 + 0.32, -0.06, 0.04, 0, Math.PI, 0.09);
      // A single slumped patch of infill. The outer edge turns back into
      // the reveal so there are no overlapping square tips above the arch.
      const mat = s.lower === 'brick' ? 'rubble' : 'brick';
      const radius = bw / 2, centre = u0 + radius;
      const rim: [number,number][] = [];
      for (let i=0; i<=12; i++) {
        const a = i * Math.PI/12;
        rim.push([Math.cos(a)*radius, blk.v1 + Math.sin(a)*(radius-.061)]);
      }
      rim.push([-radius,.7], [-radius,0], [0,0], [radius,0], [radius,.7]);
      const core = f.p(centre, blk.v1*.79, .074);
      const ring = rim.map(([x,y],i) => {
        const u = centre + x + .027*Math.sin(i*7+u0);
        return [f.p(u,y,-.097), f.p(u-.051*x,.95*y+.05*blk.v1,.063+.013*Math.sin(i*3+u0))];
      });
      for (let i=0;i<ring.length;i++) {
        const [a,b]=ring[i], [c,d]=ring[(i+1)%ring.length];
        acc.quad(mat,a,c,d,b);
        acc.tri(mat,b,d,core);
      }
      // Preserve the stream used for the eight discarded masonry boxes.
      for (let i=0; i<8*25; i++) R(0,1);
    }
  }

  // Pegged outriggers over street doors. Leave clear air for balconies,
  // raised landings and jetties. Only the shelter itself needs brackets.
  if(s.seed!==undefined) withStream(s.seed*13+1,()=>{
    if(!tiledDoor&&!s.lombard&&!underPassage&&!st&&!shop&&!balcony&&!jetty&&ops.includes(door)&&s.street>2.1&&L>3&&s.h>3.26&&chance(.69)) {
      const u=du+dw/2;
      const w=Math.min(2*u-.12,2*(L-u)-.12, R(2.32,3.47));
      const seatU = lampSeat(u-w/2,u+w/2);
      if(w>1.64 && (!s.lamp || seatU!==undefined)) {
        lampU = seatU;
        shelter(acc,f,u,Math.max(2.94,doorTop+.61),w,R(.92,1.44),s.seed!);
      }
    }
  });
  // ---- a lamp by the door
  if (s.lamp && ops.includes(door)) {
    const offset = framedDoor ? .64 : .4;
    const right = door.u1 + offset + .05 < L;
    const p = f.p(lampU ?? (right ? door.u1+offset : Math.max(.15,door.u0-offset)), 0, .02);
    const ry = Math.atan2(s.out.x, s.out.y);
    if (chance(0.84) || framedDoor) bracketLantern(b, p.x, framedDoor ? 2.02 : 2.2, p.z, ry);
    else torch(b, p.x, 2.4, p.z, ry);
  }
  // ---- decoration on its own stream, full detail only: lacing courses,
  // render patches, washing out of an upper window.
  if (!DETAIL.mid && s.seed !== undefined) {
    const seed = s.seed;
    withStream(seed * 3 + 1, () => {
      thresholds(acc,f,L,seed,[door.u0,door.u1]);
      dressWall(acc, { f, L, lower: s.lower, upper: s.upper, lowTop, h: s.h, upFace, oneMass, framed:s.lombard, holes: [...ops, ...up, ...(st ? [{ u0: st.s0, u1: st.s1, v0: 0, v1: st.hL + 1 }] : [])] }, seed);
      const r = rng(seed * 5 + 2);
      const wins = up.filter((o) => o !== stairDoor && o.v1 - o.v0 < 1.4);
      if (wins.length && r() < (s.street < 3.2 ? 0.45 : 0.28)) {
        const o = wins[Math.floor(r() * wins.length)];
        washing(acc, f, (o.u0 + o.u1) / 2, o.v0 + 0.05, upFace + 0.02, s.street, r);
      }
    });
  }
  return jetty;
}
