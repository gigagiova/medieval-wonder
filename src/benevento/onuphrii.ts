import * as THREE from 'three';
import { Acc } from '../arch/kit';
import { Builder, rng } from '../builder';
import { fastTerrain } from '../displace';
import type { MatName } from '../materials';

// The old crossing by Porta Gloriosa. The pre-modern account gives six
// openings. Sizes, slope, masonry and cutwaters are a reconstruction.
// s follows the highway out of town, u points upstream (east).
const L = Math.hypot(27, 98), X = -27 / L, Z = -98 / L;
const at = (s: number, u: number): [number,number] => [-73 + s * X - u * Z, -326 + s * Z + u * X];
const ground = (s: number) => fastTerrain(...at(s, 0));
const apertures = [[10,17], [20.4,30.4], [34,45.6], [49.4,60.6], [64.2,73.4], [76.6,83.2]];
export const ONUPHRII = { length:L, at, apertures };

export function ponsOnuphrii(b: Builder) {
  const seed = rng(663);
  const old = b.absY;
  b.absY = 0;
  try {
    const mass = new Acc(), carving = new Acc();
    const near = ground(0) - .16, far = ground(L) - .17, crest = Math.max(near,far) + 3.35;
    const smooth = THREE.MathUtils.smoothstep;
    const deck = (s: number) => near + (crest-near) * smooth(s,0,39)
      + (far-crest) * smooth(s,45,L) + .047 * Math.sin(.47*s) + .032 * Math.sin(1.13*s);
    const floor = 8.1, width = 2.93;
    // Share the same gradual settlement across the paving, coping, arch
    // rings and vaults. Width drift is small enough for carts to pass.
    const p = (s:number, u:number, y:number) => {
      const [x,z] = at(s, u + .118*Math.sin(.19*s) + .046*Math.sin(.65*s+.28*y) + .016*u*Math.cos(.47*s-.55*y));
      return new THREE.Vector3(x, y + .033*Math.sin(.87*s+.77*u) - .008*u*u, z);
    };
    type V = THREE.Vector3;
    const strip = (a:Acc,m:MatName,l:V[],r:V[],flip:boolean) => {
      for(let i=1;i<l.length;i++) {
        if(flip) a.quad(m,l[i-1],l[i],r[i],r[i-1]);
        else a.quad(m,l[i-1],r[i-1],r[i],l[i]);
      }
    };
    const across = (s:number, y:number) => [-width,-1.5,0,1.5,width].map(u=>p(s,u,y));
    const pavement = (s:number) => [-2.42,-1.5,0,1.5,2.42].map(u=>p(s,u,deck(s)));
    const curb = (s:number,side:number) => {
      const h=deck(s), top=h+.8+.073*Math.sin(.83*s+side)+.032*Math.cos(2.4*s);
      // A single folded lip, worn coping and inner curb. The face at
      // the spring of the lip belongs to both wall and parapet.
      return [[width,h-.5],[3.06,h-.42],[3.08,h-.24],[2.98,h-.17],
        [2.95,top-.18],[3.036,top-.115],[2.985,top+.047],[2.83,top+.1],
        [2.448,top+.07],[2.374,top-.018],[2.42,top-.135],[2.42,h]].map(([u,y])=>p(s,u*side,y));
    };
    const face = (s:number, side:number,y:number) => {
      const top=deck(s)-.5;
      return [0,.34,.66,1].map(t=>p(s,width*side,y+(top-y)*t));
    };
    // One cross section grid runs all the way from bank to bank. Lower
    // sills are used only on solid piers. There is no exposed box end
    // between the ramp and the horizontal vaults.
    const interval = (s:number,t:number,ys:number,yt:number,solid:boolean) => {
      strip(mass,'slab',pavement(s),pavement(t),true);
      for (const side of [-1,1]) {
        strip(mass,'bigstone',face(s,side,ys),face(t,side,yt),side<0);
        strip(mass,'limestone',curb(s,side),curb(t,side),side<0);
        if(solid) mass.quad('bigstone',p(s,side*width,floor),p(t,side*width,floor),
          p(t,side*width,yt),p(s,side*width,ys),p((s+t)/2,0,ys));
      }
      strip(mass,solid?'bigstone':'brick',across(s,solid?floor:ys),across(t,solid?floor:yt),false);
    };
    const bays = apertures.map(([a,z])=>{
      const c=(a+z)/2,r=(z-a)/2;
      return {a,z,c,r,y:deck(c)-r-1.77};
    });
    // Dressed stones set radially around the exposed ring. Recessed
    // joints share their lips, with the inner edge returned into the
    // barrel. A slightly deeper keystone in each arch catches the light.
    for (const {a,z,c,r,y} of bays) {
      const n = Math.round(Math.PI*r/.67)|1;
      const angle = (k:number) => Math.PI * (1-k/n);
      const ring = (k:number,side:number,d:number,thickness:number) => {
        const cs=Math.cos(angle(k)),sn=Math.sin(angle(k));
        return [[.024,-.2],[-.039,d-.052],[.025,d],[thickness-.072,d+.02],[thickness,d-.046],[thickness+.022,-.17]]
          .map(([e,h])=>p(c+(r+e)*cs,side*(width+h),y+(r+e)*sn));
      };
      for (let i=0;i<n;i++) {
        const si=angle(i),ti=angle(i+1);
        interval(c+r*Math.cos(si),c+r*Math.cos(ti),y+r*Math.sin(si),y+r*Math.sin(ti),false);
        const key = i===(n-1)/2;
        const d=(key ? .244 : .15)+seed()*.052;
        const h=(key?1.04:.68)+seed()*.127;
        for(const side of [-1,1]) {
          // Let the lips weather independently while both stones still
          // share a single seam and meet the same undisturbed vault.
          const wear = Math.sin(i*5.3 + side + c);
          const rows=[ring(i,side,.058,.726),ring(i+.11+.035*wear,side,d,h),
                      ring(i+.884+.027*wear,side,d+.025*wear,h-.043*wear),ring(i+1,side,.058,.726)];
          for(let j=1;j<rows.length;j++) strip(carving,'limestone',rows[j-1],rows[j],side<0);
          for(const j of [0,3]) if((j===0 && i===0)||(j===3 && i===n-1)) {
            const q=rows[j],ctr=p(j===0?a-.3:z+.3,side*width,y+.7);
            for(let k=2;k<q.length;k++) carving.tri('limestone',q[0],q[k-1],q[k],ctr);
          }
        }
      }
      strip(mass,'bigstone',across(a,floor),across(a,y),false);
      strip(mass,'bigstone',across(z,y),across(z,floor),false);
    }
    for(let i=0;i<=bays.length;i++) {
      const left=bays[i-1],right=bays[i];
      const a=left?.z??0,z=right?.a??L, y0=left?.y??right.y,y1=right?.y??left.y;
      const n=Math.ceil((z-a)/1.04);
      for(let j=0;j<n;j++) interval(a+(z-a)*j/n,a+(z-a)*(j+1)/n,
        y0+(y1-y0)*j/n,y0+(y1-y0)*(j+1)/n,true);
      if(!left||!right) continue;
      // Rounded downstream buttress, longer prow upstream. A triangular
      // sloping weather cap sheds the flood, with a dressed drip course.
      const centre=(a+z)/2, half=(z-a)/2-.145, top=Math.max(y0,y1,15.28);
      for(const side of [-1,1]) {
        const nose=side===1?2.03:.93;
        const section = (h:number,k:number) => [[-1,-.43],[-1,.125],[-.882,.3],[-.15,nose-.063],
          [.032,nose],[.203,nose-.125],[.86,.34],[1,.11],[1,-.43]]
          .map(([x,u])=>p(centre+half*x*k,side*(width+u*k),h));
        const foot=section(floor,.995);
        let prev=foot;
        for(const [h,k] of [[top-.55,.97],[top-.465,1.06],[top-.27,1.06],[top-.21,.996],[top-.14,.95],[top+.96,.155]]) {
          const next=section(h,k);
          const m=h===top-.55?'bigstone':'limestone';
          strip(mass,m,prev,next,side>0);
          mass.quad(m,prev[8],prev[0],next[0],next[8],p(centre,side*width,h));
          prev=next;
        }
        const inner=p(centre,side*width,top-.55);
        for(const end of [prev,foot]) for(let k=2;k<end.length;k++) mass.tri('limestone',end[0],end[k-1],end[k],inner);
      }
    }
    // Close the buried abutments and cap both low parapet returns.
    for(const s of [0,L]) {
      const inside=p(s===0?2:L-2,0,deck(s)-.45);
      for(const side of [-1,1]) {
        const profile=curb(s,side);
        const centre=p(s,side*2.705,deck(s)+.175);
        for(let j=1;j<profile.length;j++) mass.tri('limestone',centre,profile[j-1],profile[j],inside);
        mass.tri('limestone',centre,profile[profile.length-1],profile[0],inside);
        mass.quad('limestone',profile[0],profile[profile.length-1],p(s,0,deck(s)),p(s,0,deck(s)-.5),inside);
      }
      strip(mass,'bigstone',across(s,floor),across(s,deck(s)-.5),s===0);
    }
    mass.flush(b,true,true);
    carving.flush(b,false,true);
  } finally { b.absY=old; }
}
