import { LatheGeometry, Vector2, Vector3 } from 'three';
import { Builder, DETAIL, wornBox } from '../builder';
import { Acc } from '../arch/kit';
import { sweep } from '../arch/carve';
import { stroke } from '../arch/workshop';
import { fastTerrain, toWorldXZ } from '../displace';
import type { MatName } from '../materials';

const top = 1.15;

// A course is a loop of eased corners. Offset intermediate sections of the
// long edges together so the projecting lip never cuts back into its bed.
function dressed(a: Acc, m: MatName, x: number, z: number, w: number, d: number, profile: number[][]) {
  const rings = profile.map(([y, ledge]) => {
    const r = Math.min(.063, w*.13, d*.13);
    const u = w/2 + ledge, v = d/2 + ledge;
    const loop: Vector3[] = [];
    for (const [sx,sz] of [[1,1],[-1,1],[-1,-1],[1,-1]]) {
      const point = (dx: number, dz: number) => {
        const warp = .008*Math.sin(5*dx+4*dz+z+2*y);
        loop.push(new Vector3(x+dx+warp, y, z+dz+.006*Math.cos(7*dx+dz+x)));
      };
      const corner = [[u,v-r],[u-.27*r,v-.27*r],[u-r,v]];
      if (sx !== sz) corner.reverse();
      for (const [dx,dz] of corner) point(sx*dx,sz*dz);
      if (sx === sz && w > .6) point(0,sz*v);
      if (sx !== sz && d > .6) for (const k of [.5,0,-.5]) point(sx*u,k*sz*v);
    }
    return loop;
  });
  // Fan the ends from the centre so the rim can undulate.
  sweep(a,m,rings,false);
  for (const ring of [rings[0],rings.at(-1)!]) {
    const centre = new Vector3(x,ring[0].y,z);
    const core = new Vector3(x,(profile[0][0]+profile.at(-1)![0])/2,z);
    ring.forEach((p,i) => a.tri(m,centre,p,ring[(i+1)%ring.length],core));
  }
}

function screen(a: Acc, side: number) {
  dressed(a,'marble',6.62,side*2.68,.22,2.86,[
    [.045,0],[.17,.017],[.215,-.008],[.876,-.012],[.91,.021],[.974,.026],[.997,.004],
  ]);
  for (const z of [1.24,4.11]) {
    dressed(a,'block',6.62,side*z,.289,.29,[
      [.04,.025],[.287,.025],[.345,0],[.987,-.004],[1.03,.02],[1.07,.026],[1.092,.006],
    ]);
    dressed(a,'limestone',6.62,side*z,.36,.36,[
      [1.081,-.015],[1.11,.012],[1.156,.012],[1.196,-.029],[1.208,-.067],
    ]);
  }
}

function codex(b: Builder, a: Acc) {
  const x = 8.31, z = .11;
  // Two boards, a rolled spine and slightly uneven gatherings of parchment.
  function layer(m: MatName, y: number, w: number, h: number, d: number, r: number, offset = 0) {
    const g = wornBox(w,h,d,r,.22);
    const p = g.attributes.position;
    for (let i=0; i<p.count; i++) {
      const u = p.getX(i), v = p.getZ(i);
      p.setY(i,p.getY(i)+.002*Math.sin(12*u+7*v) + .004*(v/.16)**2);
    }
    g.computeVertexNormals();
    b.add(g.translate(x,top+y,z+offset),m,undefined,false,true,true);
  }
  for (const y of [.008,.081]) layer('madder',y,.414,.021,.313,.008);
  for (let i=0;i<4;i++) layer('bone',.024+i*.0137,.386+.004*Math.sin(i*4),.014,.288,.003,.002*i);
  layer('madder',.044,.411,.086,.042,.019,-.142);
  const onCover = (u: number,v: number) => new Vector3(x+u,top+.092+.002*Math.sin(12*u+7*v)+.004*(v/.16)**2,z+v);
  // A small cross and four domed bosses on the binding.
  stroke(a,'gilt',[onCover(-.115,0),onCover(0,0),onCover(.116,0)],.009,.009,7);
  stroke(a,'gilt',[onCover(.034,-.073),onCover(.034,.073)],.009,.009,7);
  for (const u of [-.166,.166]) for (const v of [-.107,.107]) {
    const p = onCover(u,v);
    stroke(a,'bronze',[p.clone().add(new Vector3(0,-.005,0)),p.clone().add(new Vector3(0,.008,0))],.016,.009,9);
  }
}

function lights(b: Builder, a: Acc) {
  function turned(m: MatName, x: number, z: number, profile: number[][]) {
    const g = new LatheGeometry(profile.map(([r,h])=>new Vector2(r,h)),16);
    b.add(g.translate(x,top,z),m,undefined,false,true,true);
  }
  // Keep the three flames on their wicks, independent of the wall field.
  function wick(kind: 'oil'|'candle', x: number, h: number, z: number) {
    const tip = new Vector3(x,top+h,z);
    stroke(a,'iron',[new Vector3(x,top+h-.019,z),tip],.004,.003);
    b.lamp(kind,tip);
    const [wx,wz] = toWorldXZ(x,z,[]);
    tip.set(wx,tip.y+(b.absY ?? fastTerrain(wx,wz)),wz);
    b.flames.at(-1)!.pos.copy(tip);
    b.lamps.at(-1)!.pos.copy(tip).y += kind === 'oil' ? .05 : .06;
  }
  for (const sign of [-1,1]) {
    const x = 8.26, z = sign*.67, h = sign>0 ? .351 : .32;
    turned('bronze',x,z,[[0,0],[.083,0],[.091,.011],[.087,.026],[.047,.036],[.029,.053],
      [.017,.075],[.013,.141],[.027,.151],[.024,.168],[.016,.175],[.021,.203],
      [.063,.223],[.067,.237],[.061,.24],[.054,.232],[.031,.224],[0,.224]]);
    turned('bone',x,z,[[0,.221],[.027,.221],[.024,h-.013],[.026,h-.004],[.02,h],[0,h-.006]]);
    wick('candle',x,h+.011,z);
  }
  const x = 8.53, z = -.351;
  turned('clay',x,z,[[0,0],[.044,0],[.072,.021],[.074,.032],[.058,.046],[.026,.054],
    [.023,.061],[.016,.062],[.015,.042],[0,.033]]);
  stroke(a,'clay',[new Vector3(x-.042,top+.021,z),new Vector3(x-.097,top+.036,z)],.029,.016,10);
  wick('oil',x-.094,.059,z);
}

export function sanctuary(b: Builder) {
  const a = new Acc();
  a.creaseDegrees = 66;
  for (const side of [-1,1]) screen(a,side);
  dressed(a,'limestone',8.13,0,3.44,5.58,[[.034,0],[.171,0],[.203,-.016],[.225,-.055]]);
  dressed(a,'block',8.41,0,.719,1.35,[
    [.217,.054],[.29,.055],[.325,.039],[.361,.003],[.868,-.006],[.906,.027],[.94,.02],[.988,.074],
  ]);
  dressed(a,'marble',8.41,0,1.02,1.84,[
    [.976,-.051],[1.01,-.013],[1.04,0],[1.104,0],[1.137,-.014],[top,-.044],
  ]);
  if (!DETAIL.mid) codex(b,a);
  lights(b,a);
  a.flush(b,false,true);
}
