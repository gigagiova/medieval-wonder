import { Vector3 as V } from 'three';
import { Acc } from '../arch/kit';
import { stroke } from '../arch/workshop';
import { DETAIL, rng, type Builder } from '../builder';
import type { WestSite } from './west-plan';

type Wall = Pick<WestSite,'x'|'z'|'ry'|'w'|'d'|'seed'|'ivy'|'inhabited'>;
type Anchor = NonNullable<WestSite['ivy']>[number];

// Five lobes of a juvenile climbing shoot, reduced from the Hedera profile
// in vegetation/understory. All the veins start at the petiole. Unlike a
// tree, the town batch has no blade UVs, so fold each lobe in the mesh.
const half = [[.94, -.048], [.56, .24], [.71, .58], [.29, .52]];

function ivyLeaf(a: Acc, bud: V, along: V, out: V, pitch: number, size: number, twist: number) {
  const axis = along.clone().multiplyScalar(Math.sin(pitch));
  axis.y = -Math.cos(pitch);
  axis.addScaledVector(out, .17 + .24 * twist).normalize();
  const wing = new V().crossVectors(out, axis).normalize();
  const normal = new V().crossVectors(axis, wing);
  const blade = (x: number, y: number) => {
    const u = x * (.89 + twist * .12) * (1 + .09 * x * twist);
    const bend = .29 * u * u + .26 * u * y * twist - .11 * y * y;
    const point = bud.clone().addScaledVector(axis, y * size)
      .addScaledVector(wing, u * size).addScaledVector(normal, bend * size);
    point.y -= .085 * size * (u * u + y * y);
    return point;
  };
  for (const sign of [-1, 1]) {
    let last = blade(0, 1);
    for (let i = half.length - 1; i >= 0; i--) {
      const [x, y] = half[i];
      const point = blade(sign * x, y * (1 + sign * twist * .15));
      if (sign === 1) a.tri('leaf', bud, point, last);
      else a.tri('leaf', bud, last, point);
      last = point;
    }
  }
}

// A local tangent frame on a known patch of solid wall. Anchor points,
// woody runners and leaves pass through the same bend and lift as the ruin.
function face(p: Wall, q: Anchor) {
  const c = Math.cos(p.ry), s = Math.sin(p.ry);
  const out = new V(c*q.nx + s*q.nz, 0, -s*q.nx + c*q.nz).normalize();
  const along = new V(out.z, 0, -out.x);
  const point = (t: number, h: number, depth: number) =>
    new V(p.x + c*q.u + s*q.v, h, p.z - s*q.u + c*q.v)
      .addScaledVector(along, t).addScaledVector(out, depth);
  return { out, along, point };
}

// Secondary runners share the masonry draw. The spine follows the host
// face, with hanging tips lifted away from it. Retain a broken silhouette
// at the coarser city level without emitting hundreds of separate leaves.
export function runners(a:Acc, seed:number, width:number, height:number,
    facePoint:(t:number,y:number,depth:number)=>V) {
  const r=rng(seed^0x5fc41);
  const span=Math.min(2.8,width*.46), h=height*(.7+.26*r());
  const bend=r()-.5, side=r()<.5?-1:1;
  const n=DETAIL.mid?5:10;
  const shoots=span>1.15?5:3;
  for(let i=0;i<shoots;i++){
    const dir=(i%2?1:-1)*side, reach=dir*Math.floor((i+1)/2)/((shoots-1)/2);
    const start=i?.19+.32*r():0, top=i?.62+.34*r():1;
    const droop=i>2?.34+r()*.32:.04;
    const broad=(.12+.13*r())*Math.min(1,span*1.5);
    let left:V,mid:V,right:V;
    for(let j=0;j<=n;j++){
      const f=j/n, t=start+(top-start)*f;
      const x=span*(bend*t*.45+reach*.78*f+.065*Math.sin(11*t+i));
      const y=h*(t-droop*f**5)-(i===0&&!j?.35:0);
      const d=.06+.045*i+.04*Math.sin(19*t)+droop*.42*f**3;
      const w=broad*(.71+.4*Math.sin(i+27*f))*(1-.88*f**5);
      const l=facePoint(x-w,y+.073*Math.cos(41*t),d);
      const m=facePoint(x,y,d+.087);
      const q=facePoint(x+w,y+.067*Math.sin(34*t),d+.015);
      if(j){
        if(DETAIL.mid)a.quad('leaf',left!,right!,q,l);
        else{
          a.quad('leaf',left!,mid!,m,l);
          a.quad('leaf',mid!,right!,q,m);
          const sign=j%2?-1:1;
          const bud=sign<0?l:q;
          const tip=facePoint(x+sign*(w+.10),y-.14,d+.083);
          a.tri('leaf',bud,tip,m);
          a.tri('leaf',bud,facePoint(x+sign*(w+.145),y+.028,d+.025),tip);
        }
      }
      left=l;mid=m;right=q;
    }
  }
}

function climb(a: Acc, p: Wall, q: Anchor, index:number) {
  const r = rng(p.seed ^ 0x665c0 ^ Math.imul(7919,index));
  const { along, out, point } = face(p, q);
  const h = Math.min(q.h - .18, 3.45 + r() * .88);
  if(!p.inhabited){
    // A broad runner replaces the high-poly forks on secondary anchors.
    runners(a,p.seed+index,q.width,h,point);
    if(DETAIL.mid || index>0)return;
  }
  const span = Math.min(1.13, q.width * .41) * (r() < .5 ? -1 : 1);
  const lean = .18 + r() * .49, flare = .42 + r() * .35;
  const lift = .09 + r() * .1;
  const leader = [
    point(-.38*span, -.37, .12), point(-.31*span, .08*h, .025),
    point(-.47*span, .27*h, .066), point(-.17*span, .44*h, .055),
    point(-.29*span, .62*h, .082), point(.04*span, .75*h, .037),
    point(lean*span, .87*h, .071), point((lean-.12)*span, h, .05),
  ];
  const fork = [
    leader[2], point(.02*span, .34*h, .034), point(flare*span, .49*h, .089),
    point((flare-.18)*span, .61*h, .044), point(.94*span, (.68+.17*r())*h, .071),
  ];
  const tip = h * (.3 + .24*r());
  const trail = [
    leader[4], point(-.56*span, .72*h, lift), point(-.91*span, .68*h, lift+.13),
    point(-.85*span, (.68*h+tip)*.5, lift+.17), point(-.94*span, tip, lift+.12),
  ];

  // At 40 m the crowns read as overlapping sprays. Retain the folds,
  // root and fork in silhouette with four faces per span before doubling.
  if (DETAIL.mid) {
    for (const path of [[leader[0],leader[2],leader[3],leader[4],leader[6],leader[7]], fork, trail]) {
      let left = path[0], right = path[0];
      for (let i=1; i<path.length; i++) {
        const v = path[i], base = path[i-1];
        const reach = i === path.length-1 ? .081 : .153;
        const l = v.clone().addScaledVector(along, -reach*(.79+.41*r())).addScaledVector(out,.07*r());
        const t = v.clone().addScaledVector(along, reach*(.83+.52*r())).addScaledVector(out,.1*r());
        l.y -= .07*r();
        t.y += .088*r();
        if (i>1) {
          a.tri('leaf', left, base, l);
          a.tri('leaf', base, right, t);
        }
        a.tri('leaf', base, v, l);
        a.tri('leaf', base, t, v);
        left = l; right = t;
      }
    }
    return;
  }

  // The streaked, rain-darkened stems and the blades use the same
  // packed misc draw. Only the thin blades need back faces.
  const shoot = (path: V[], count: number, radius: number, hanging: boolean) => {
    stroke(a, 'straw', path, radius, .006, 3);
    const start = path === leader ? 1 : 0;
    const side = r() < .5 ? 1 : -1;
    for (let i = 0; i < count; i++) {
      const f = (i + .7*r()) / count;
      const k = start + (path.length-1-start)*f;
      const j = Math.floor(k);
      const bud = path[j].clone().lerp(path[j+1], k-j);
      const pitch = (i%2 ? side : -side) * ((hanging ? .12 : .46) + 1.46*r());
      const size = (.145+.078*r()) * (1-.42*f**5);
      ivyLeaf(a, bud, along, out, pitch, size, r()*2-1);
    }
  };
  shoot(leader, 23, .043, false);
  shoot(fork, 14, .021, false);
  shoot(trail, 10, .016, true);
}

// Evergreen butcher's broom in the lee of the wall and a winter bramble
// arching back down to the soil. See docs/benevento/WOODLAND.md.
function thicket(a: Acc, p: Wall, q: Anchor, seed: number) {
  const r = rng(seed);
  const { along, out, point } = face(p, q);
  const width = Math.min(.89, q.width * .38);
  const height = .47 + .38*r();
  const root = point(-.8*width, -.39, .22);
  const arch = [
    root, point(-.85*width, height*.57, .26), point(-.57*width, height*.91, .28),
    point(-.01*width, height, .33), point(.65*width, height*.69, .24),
    point(width, -.29, .31)
  ];
  stroke(a, 'straw', arch, .019, .007, 3);
  for (const i of [1,3]) {
    const side = i === 1 ? -1 : 1;
    const spur = arch[i].clone().addScaledVector(along,side*.086).addScaledVector(out,.05);
    spur.y += r()*.13;
    const end = spur.clone().addScaledVector(along,side*.057);
    end.y += .08+r()*.12;
    stroke(a, 'straw', [arch[i],spur,end], .009, .002, 3);
  }
  for (let i=0; i<3; i++) {
    const t = width * (r()-.4);
    const h = height * (.58 + .55*r());
    const stem = [point(t,-.32,.19), point(t,.32*h,.26), point(.47*(i-1)*width,h,.32+.11*r())];
    stroke(a, 'straw', stem, .014, .005, 3);
    for (let j=0; j<6; j++) {
      const bud = stem[1].clone().lerp(stem[2], (j+.57*r())/6);
      const len = .12 + .11*r();
      const dir = along.clone().multiplyScalar(j%2 ? .86 : -.86).addScaledVector(out, .88*r());
      dir.y = .16 + .85*r();
      dir.normalize();
      const right = new V().crossVectors(dir,out).normalize();
      const tip = bud.clone().addScaledVector(dir,len);
      const mid = bud.clone().lerp(tip,.43);
      const rib = mid.clone().addScaledVector(out,.024);
      for (const sign of [-1,1]) {
        const wing = mid.clone().addScaledVector(right,sign*len*.24);
        a.tri('leaf',bud,rib,wing);
        a.tri('leaf',rib,tip,wing);
      }
    }
  }
}

export function overgrow(b: Builder, p: Wall | WestSite) {
  if (b.mode === 'collide') return;
  const a = new Acc();
  const anchors = p.ivy?.filter(q => q.width > .68 && q.h > .96) ?? [];
  const r = rng(p.seed ^ 0x190c);
  const first = Math.floor(r()*anchors.length);
  // Colonies favour outside corners but also run a little way into
  // shelter. Let a few of the drier courts keep their exposed brick.
  const count=Math.min(anchors.length, p.inhabited ? 1 : 2);
  for(let i=0;i<count;i++)climb(a,p,anchors[(first+i)%anchors.length],i);
  if (!DETAIL.mid) {
    const foot = anchors[first] ?? { u: -.32*p.w, v: -.34*p.d, nx: 0, nz: 1, h: 1, width: 2 };
    thicket(a,p,foot,p.seed^0x1dc);
    if (!p.inhabited && anchors.length>1) thicket(a,p,anchors[(first+1)%anchors.length],p.seed^0x2aa);
  }
  a.flush(b);
}
