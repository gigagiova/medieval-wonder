import { rng } from '../builder';
import { inRiverBed } from '../benevento/river-footprint';
import type { ForestOpts } from '../forest';
import type { TreeField, CoverPlant } from './field';

// Only cache the foreground. A patch belongs to its six-metre plot, so
// walking back through a clearing restores every cane to the same place.
export function thickets(trees: TreeField, opts: Required<Pick<ForestOpts,'density'|'inside'|'keepOut'|'bounds'>>,
  ground: (x:number,z:number)=>number) {
  const kind = (id:string, ends:number[]) => trees.addKind({tree:trees.pack.byId.get(id)!,ends,far:0,cover:true});
  const bush=[0,1,2].map(i=>kind('scrub'+i,[5,10,24]));
  const grass=kind('tuft',[4.8,9,16]), fern=kind('fronds',[5.5,13]);
  const size=6;
  function patch(i:number, j:number) {
    const out:CoverPlant[]=[];
    const x=i*size+3, z=j*size+3;
    const {x0,x1,z0,z1}=opts.bounds;
    if (x<x0-6 || x>x1+6 || z<z0-6 || z>z1+6 || opts.inside(x,z)) return out;
    const r=rng(Math.imul(i,73856093)^Math.imul(j,19349663)^592741);
    const wood=opts.density(x,z);
    if (wood<=.02) return out;
    // Lower plants grow in sweeps through the gaps in the high canopy.
    const wet=Math.min(1,wood*1.65+.18);
    const wave=.5+.24*Math.sin(.38*x+.19*z)+.26*Math.cos(z*.49-.21*x);
    const density=wet*(.28+.86*wave);
    const place=(kind:number, u:number,v:number,s:number)=>{
      if(u<x0 || u>x1 || v<z0 || v>z1 || opts.inside(u,v)||opts.keepOut(u,v)) return;
      // Test the final offset, retaining the patch's random sequence.
      const yaw=r()*6.28, tint=.77+r()*.5, hue=r();
      if(inRiverBed(u,v,.2)) return;
      const form=kind===grass?0:kind===fern?.5:1;
      const scale=s*(form===0?1.12:form===1?.87:1);
      out.push({kind,form,x:u,y:ground(u,v)-.055,z:v,s:scale,yaw,tint,hue});
    };
    for(let k=0;k<7+Math.floor(wet*6);k++){
      const u=x+6*r()-3,v=z+6*r()-3;
      const a=r()*6.28, cs=Math.cos(a),sn=Math.sin(a);
      const shrub=r() < density;
      const shade=r()<wet*.7;
      if(shrub){
        const species=shade ? 0 : r()<.54 ? 1 : 2;
        const count=2+Math.floor(3*r());
        for(let m=0;m<count;m++) {
          const l=(m-1)*.79;
          place(bush[m>0 && r()<.36 ? 1 : species], u+l*cs+r()*.61, v+l*sn+r()*.59, .72+r()*.66);
        }
      }
      const spread=shrub?1.7:2.35;
      for(let m=0;m<(shrub?7:3+Math.floor(5*density));m++){
        const b=r()*6.28,d=r()*spread;
        const px=u+Math.sin(b)*d,pz=v+Math.cos(b)*d;
        if(!shrub && r()>.26+wet*.74) continue;
        const type=r() < (shade?.28:.14) ? fern : grass;
        place(type,px,pz,(.68+r()*.76)*(shrub?1.15:.9));
      }
    }
    return out;
  }

  const cache = new Map<number,CoverPlant[]>();
  let px=Infinity,pz=Infinity;
  const local:CoverPlant[]=[];
  trees.coverAt=(x,z)=>{
    const a=Math.floor(x/size),b=Math.floor(z/size);
    if(a===px && b===pz) return local;
    px=a;pz=b;
    local.length=0;
    const keep=new Set<number>();
    // Deal out nearby cells first, even on a very wide display.
    for(let ring=0;ring<=5;ring++)
    for(let i=a-ring;i<=a+ring;i++) for(let j=b-ring;j<=b+ring;j++){
      if(Math.max(Math.abs(i-a),Math.abs(j-b))!==ring)continue;
      const id=(i+1024)*4096+j;
      keep.add(id);
      if(!cache.has(id)) cache.set(id,patch(i,j));
      local.push(...cache.get(id)!);
    }
    for(const k of cache.keys()) if(!keep.has(k)) cache.delete(k);
    return local;
  };
}
