// Stonework of the extramural baths. All dimensions are local to SITES.thermae.
import { CylinderGeometry } from 'three';
import { Builder } from '../builder';
import { Acc, Frame, masonry, voussoirs, withStream } from './kit';
import { cornice, shaft, sweep } from './carve';
import { brazier } from '../lights';

const { sin, cos, PI, abs, hypot } = Math;

/**
 * The section rotates from a buried jamb through the arch into the opposite
 * jamb. The outer arris can retain its full load or shed its shoulders.
 * Both faces and the intrados belong to one solid, even at a breach.
 */
export function bathArch(b: Builder, f: Frame, half: number, spring: number, r: number,
                         top: number, depth: number, seed: number, broken = false, blind = false) {
  const shell = new Acc(), skin = new Acc();
  const w = depth / 2;
  const section = (x: number, y: number, u: number, v: number) => {
    const length = hypot(u - x, v - y);
    const heel = .105 / length, edge = (.13 + .046 * cos(u * 3 + v)) / length;
    const p = (t: number, side: number) => {
      const a = x + (u - x) * t, h = y + (v - y) * t;
      const belly = .043 * sin(h * 1.12 + seed) + .035 * sin(a * 1.88 + .74 * h);
      return f.p(a, h, side * (w + belly));
    };
    return [p(0, -.76), p(heel, -1), p(.47, -1.04), p(1-edge, -1), p(1, -.68),
            p(1, .68), p(1-edge, 1), p(.47, 1.04), p(heel, 1), p(0, .76)];
  };
  const pier = (side: number, t: number) => {
    const y = -.12 + (spring + .12) * t;
    const base = .16 * (1 - t) ** 3;
    const lean = .042 * sin(t * PI * 2 + side * seed);
    return section(side * (r + lean - base), y, side * (half + base), y);
  };
  const rings = Array.from({ length: 6 }, (_, i) => pier(-1, i / 5));
  // Outer rays meet the vertical edge before turning onto the crown.
  for (let i = 1; i < 24; i++) {
    const t = PI * i / 24, dx = -cos(t), dy = sin(t);
    const crown = top - spring + .08 * cos(5 * t + seed)
      - (broken ? .8 + .57 * sin(seed + 3 * t) + .22 * cos(11 * t) : 0);
    const outer = Math.min(half / abs(dx), Math.max(crown, r + .75) / dy);
    const inner = r + .032 * sin(t * 4 + seed);
    rings.push(section(dx * inner, spring + dy * inner, dx * outer, spring + dy * outer));
  }
  for (let i = 5; i >= 0; i--) rings.push(pier(1, i / 5));
  sweep(shell, 'brick', rings);
  shell.flush(b, true);
  if (b.mode === 'collide') return;

  withStream(seed, () => {
    for (const face of blind ? [1] : [-1, 1]) {
      const front = new Frame(f.o, f.x, f.y, f.z.clone().multiplyScalar(face));
      voussoirs(skin, 'brick', front, 0, spring, r + .16, r + .62, w - .31, w + .125, 0, PI, .43);
      for (const s of [-1, 1]) {
        const at = new Frame(front.p(s * (r + .32), 0, 0), front.x, front.y, front.z);
        cornice(skin, at, 'limestone', spring - .06, w - .025, .47, .2, .26, seed + s);
        const n = Math.ceil(spring / .73);
        masonry(skin, 'block', front, s * (r + .09), s, w + .045,
          Array.from({ length: n }, (_, j) => ({
            y: j * spring / n, h: spring / n, width: .48 + .1 * sin(seed + j * 4 + s)
          })));
      }
    }
    skin.flush(b);
  });
}

/** Clipped spandrels on the old thermal windows used to cut through the
 * lights. Sweep a real ring over the mullions and break it BETWEEN them. */
export function thermalWindow(b: Builder, f: Frame, r: number, depth: number, broken: number) {
  if (b.mode === 'collide') return;
  const a = new Acc(), w = depth / 2;
  const arc = (i: number) => {
    const t = PI * i / 30;
    const p = (R: number, z: number) => f.p(R * cos(t), R * sin(t), z * w);
    const outside = r + .14 + .08 * sin(t * 7 + r);
    const inside = r - .54 + .04 * sin(t * 8);
    return [p(inside, -.82),p(inside + .096,-1),p(outside - .1,-1),p(outside,-.74),
            p(outside,.76),p(outside - .1,1),p(inside + .09,1),p(inside,.81)];
  };
  const stop = broken === 0 ? 0 : broken > .5 ? 15 : 7;
  sweep(a, 'brick', Array.from({length:31 - stop}, (_,i) => arc(i + stop)));
  cornice(a, f, 'brick', .1, 0, r + .06, .42, w + .12, 106);
  for (const sign of [-1,1]) {
    const x = sign * .29 * r, brokenBar = sign > 0 && stop > 12;
    const h = brokenBar ? 1.18 : Math.sqrt((r-.24)**2 - x*x);
    const leg = [0,.32,.52,.68,h*.72,h].map((v,i) => {
      const width = i === 1 || i === 2 ? .34 : .23;
      const p = (u:number,d:number) => f.p(x + u * width + .035*sin(v*1.8),
        v + (i === 5 && brokenBar ? .12 * u + .065 * d : 0), d * w * .89);
      return [p(-1,-.8),p(-.66,-1),p(.66,-1),p(1,-.8),p(1,.8),p(.66,1),p(-.66,1),p(-1,.8)];
    });
    sweep(a, 'brick', leg);
  }
  a.flush(b);
}

/** Broad, shallow worn steps fanning out from the east threshold. The
 * previous straight flight rose 28 cm per tread, beyond walking height. */
export function bathSteps(b: Builder, floor: number, flight: 'entrance'|'end'|'side' = 'entrance') {
  const a = new Acc();
  const f = flight === 'entrance' ? Frame.facade(-19.9,29.5,0,1,1,0)
    : flight === 'end' ? Frame.facade(-42.5,33.6,1,0,0,-1)
    : Frame.facade(-37.43,28.8,0,1,-1,0);
  for (let i = 0; i < 8; i++) {
    const reach = (flight === 'entrance' ? .385 : .345) * (8 - i);
    const top = floor * (i + 1) / 8;
    const half = flight === 'entrance' ? 1.87 + .28 * reach
      : flight === 'end' ? 4.43 + .11 * reach : 1.38 + .145 * reach;
    const rings = Array.from({length:13}, (_,j) => {
      const t = j / 6 - 1, u = t * half;
      const front = reach * (1 - .17*t*t) + .024*sin(6*t+i);
      const y = top - .018*(1-t*t) + .009*sin(4.2*t+i);
      return [f.p(u,-.23,front-.55), f.p(u,-.23,front), f.p(u,y-.052,front),
              f.p(u,y,front-.065),f.p(u,y,front-.55)];
    });
    sweep(a,'marble',rings);
  }
  a.flush(b,true);
}

export function bathEntrance(b: Builder) {
  const f = Frame.facade(-18.56,29.5,0,1,1,0);
  bathArch(b, f, 6.25, 5.6, 2.21, 9.52, 1.48, 309);
  thermalWindow(b, Frame.facade(-18.56,29.5,0,1,1,0,9.41), 4.78, 1.34, .3);
  // Paired engaged orders once carried the pediment. One stolen shaft
  // leaves its footing and the scar under the impost clearly visible.
  const a = new Acc();
  for (const s of [-1,1]) {
    const x = 3.65 * s, h = s < 0 ? 9.27 : 3.34;
    shaft(a, f, x, 1.04, h, .57, 70 + s, s > 0, 'marble');
    if (b.mode !== 'render') {
      const p = f.p(x,0,1.04);
      b.collide(new CylinderGeometry(.57,.68,h,10).translate(p.x,h/2,p.z));
    }
  }
  cornice(a, f, 'limestone', 9.3, .82, 4.97, .31, .64, 136);
  a.flush(b);
  brazier(b, -16.92,32.13,0);
}

/** Continuous caldarium drum. The old ring of intersecting upright boxes
 * had slots at the dome spring and a serrated exterior. */
export function hotDrum(b: Builder, cx:number, cz:number, r:number, spring:number) {
  const a = new Acc(), f = Frame.facade(cx,cz,1,0,0,1);
  const sections = Array.from({length:43}, (_,i) => {
    const t = -PI + .54 + (PI - .54) * i / 21;
    const bite = Math.exp(-((t - 1.07)**2) * 3.5);
    const h = spring + .34 - 3.8 * bite + .11*cos(9*t) + .085*sin(16*t);
    const p = (dr: number, y: number) => f.p((r + dr)*cos(t),y,(r+dr)*sin(t));
    return [p(.04,-.32),p(1.2,-.32),p(1.12,2),p(1.09,h*.65),p(1.06,h-.15),
            p(.84,h),p(.21,h-.055),p(.054,h-.22),p(.024,h*.64),p(.015,1.92)];
  });
  // Second breach aligns with the warm room. Both ends of the wall
  // expose the complete thickness, not a pair of back-facing sheets.
  sweep(a,'brick',sections.slice(0,32));
  sweep(a,'brick',sections.slice(38));
  a.flush(b,true);

  // The alveus is a hollow carved oval. Its worn rolled rim turns down
  // inside the basin and one side has lost a piece of the lip.
  const basin = new Acc();
  const alcove = Frame.facade(cx,cz,cos(1.05),-sin(1.05),sin(1.05),cos(1.05));
  const lip = Array.from({length:25}, (_,i) => {
    const t = PI * i / 12;
    const loss = .14 * Math.max(0,sin(t*3))**5 + .04*sin(5*t);
    const p = (radius:number,h:number) => alcove.p(-.4+1.11*radius*cos(t),1.4+h,2.73+.56*radius*sin(t));
    return [p(.79,-.1),p(.87,.11),p(.93,.56),p(1,.69-loss),p(.97,.78-loss),
            p(.85,.81-loss),p(.76,.74-loss),p(.7,.34),p(.57,.21)];
  });
  for (let i=1;i<lip.length;i++) {
    const prev=lip[i-1],cur=lip[i];
    for(let j=1;j<cur.length;j++) basin.quad('marble',prev[j-1],prev[j],cur[j],cur[j-1]);
    basin.tri('marble',prev[8],cur[8],alcove.p(-.4,1.58,2.73),alcove.p(-.4,1.4,2.73));
  }
  basin.flush(b,true);
}
