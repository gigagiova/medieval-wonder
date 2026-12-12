import { Vector3 as V } from 'three';
import { Acc, Frame, box, withStream } from '../arch/kit';
import { DETAIL, type Builder } from '../builder';
import type { MatName } from '../materials';
import { column } from '../shapes';

// The excavated fragments don't give us the plan or surviving elevation.
// Leave the eastern roof and its columns down, and shelter the later house
// inside the taller western return of a roofless Roman cella.
type Station = [x:number, z:number, height:number];
type Course = [rise:number, radius:number, material:MatName];

export function iseumCella(b:Builder, capital:number) {
  const shell=new Acc(), carving=new Acc();
  // Sweep the masonry as a single skin around the corners. The profile
  // doubles back across the broken crown so the core shows from above.
  function run(path:Station[], section:(h:number)=>Course[]) {
    const tangent=(i:number)=>{
      const [x,z]=path[i], [u,v]=path[i+1];
      return new V(u-x,0,v-z).normalize();
    };
    const rows=path.map(([x,z,h],i)=>{
      const t=tangent(Math.min(i,path.length-2)), prev=tangent(Math.max(0,i-1));
      const n=new V(t.z+prev.z,0,-t.x-prev.x).multiplyScalar(1/(1+t.dot(prev)));
      const profile=section(h);
      const point=([rise,radius]:Course,sign:number)=>{
        const wear=.036*Math.sin(x*1.66+z*5.7+rise*3.2+sign);
        return new V(x,rise+.022*Math.cos(x*3.1+z+radius*4),z).addScaledVector(n,sign*(radius+wear));
      };
      return {profile,l:profile.map(p=>point(p,-1)),r:profile.map(p=>point(p,1))};
    });
    for(let i=0;i<rows.length;i++){
      const {profile,l,r}=rows[i], end=l.length-1;
      const inside=l[0].clone().lerp(r[0],.5);
      if(i===0||i===rows.length-1){
        inside.addScaledVector(tangent(i===0?0:i-1),i===0?.14:-.14);
        for(let j=1;j<=end;j++)shell.quad(profile[j][2],l[j-1],r[j-1],r[j],l[j],inside);
      }
      if(!i)continue;
      const a=rows[i-1];
      const mid=l[0].clone().add(r[0]).add(a.l[0]).add(a.r[0]).multiplyScalar(.25);
      for(let j=1;j<=end;j++){
        mid.y=(l[j-1].y+l[j].y+a.l[j-1].y+a.l[j].y)/4;
        for(const s of ['l','r'] as const)
          shell.quad(profile[j][2],a[s][j-1],rows[i][s][j-1],rows[i][s][j],a[s][j],mid);
      }
      mid.y=(l[end].y+a.l[end].y)*.5-.2;
      shell.quad(profile[end][2],a.l[end],a.r[end],r[end],l[end],mid);
      mid.y=l[0].y+.2;
      shell.quad(profile[0][2],a.l[0],a.r[0],r[0],l[0],mid);
    }
  }
  const wall=(h:number):Course[]=>[
    [1.04,.54,'block'],[1.53,.53,'block'],[1.63,.46,'slab'],
    [1.65+(h-1.9)*.34,.42,'rubble'],[1.77+(h-1.9)*.34,.45,'brick'],
    [1.77+(h-1.9)*.71,.42,'rubble'],[h-.13,.39,'brick'],[h,.28,'rubble']
  ];
  // The doorway is deliberately on axis with the stair. Walls return
  // into the rear gable, with a deep bite out of the eastern flank.
  run([[-23.68,-22.97,3.34],[-23.7,-21.75,3.23],[-23.68,-21.15,2.81],
    [-23.71,-20.54,2.72],[-23.72,-19.85,3.07],[-23.69,-19.16,3.14],
    [-23.67,-18.5,3.72],[-23.64,-17.26,3.79],[-23.67,-16.61,4.31],
    [-23.58,-15.93,4.5],[-23.61,-15.35,5.47],[-23.63,-14.71,5.65],
    [-23.63,-13.92,capital],[-22.7,-13.93,capital-.06],[-22.05,-13.96,capital-.45],
    [-21.25,-13.98,5.43],[-20.53,-13.95,5.33]],wall);
  run([[-17.5,-13.95,5.4],[-16.77,-13.91,5.33],[-16.05,-13.91,4.68],
    [-15.43,-13.94,4.54],[-14.42,-13.95,3.73],[-14.45,-14.95,3.23],
    [-14.45,-15.64,2.42],[-14.41,-16.38,2.3],[-14.4,-17.2,2.14],
    [-14.32,-18.13,2.21],[-14.3,-18.7,2.63],[-14.36,-19.45,2.65],
    [-14.4,-20.24,3.53],[-14.39,-21.18,3.75],[-14.39,-22.8,3.84],
    [-15.93,-22.79,3.42],[-17.53,-22.77,3.34]],wall);

  // A battered architrave and cornice, their two fasciae and drip edge
  // cut into the section. The last bay of the portico still bears a load.
  const cornice=(base:number)=>(h:number):Course[]=>[
    [base-.11,.46,'stone'],[base+.12,.48,'slab'],[base+.18,.54,'marble'],
    [base+.28,.53,'slab'],[base+.33,.45,'stone'],[h-.22,.45,'stone'],
    [h-.17,.58,'slab'],[h-.08,.68,'marble'],[h,.62,'slab']
  ];
  run([[-21.63,-13.94,6.08],[-20.77,-13.94,6.13],[-20.08,-13.94,6.08],
    [-19.18,-13.94,6.07],[-18.29,-13.92,6.11],[-17.37,-13.93,6.06],
    [-16.89,-13.93,6]],cornice(5.25));
  column(b,-23.63,1.09,-9.7,capital-1.09,.39,0,'stone');
  column(b,-14.41,1.09,-9.7,4.94,.39,.19,'stone');
  const high=capital+.97;
  run([[-23.63,-14.3,high-.22],[-23.64,-13.51,high],[-23.65,-12.48,high-.06],
    [-23.6,-11.74,high-.02],[-23.63,-10.83,high],[-23.63,-9.7,high],
    [-22.72,-9.68,high-.03],[-21.83,-9.7,high],[-21.29,-9.72,high-.16]],cornice(capital));
  shell.flush(b,true);
  if(b.mode==='collide'||DETAIL.mid)return;
  withStream(889,()=>{
    const front=Frame.facade(-19,-13.95,1,0,0,1);
    for(const sign of [-1,1]){
      // Dressed stone reveals survive the stripping of the wall veneer.
      for(let i=0;i<5;i++)box(carving,'slab',front,sign*1.69,1.55+.81*i,.04,.24,.43,.54,.011);
      box(carving,'marble',front,sign*1.69,5,.04,.36,.15,.62,.021);
      box(carving,'block',front,sign*1.69,1.37,.04,.38,.26,.67,.02);
    }
    // A few broken teeth survive in the undercut of the moulding.
    for(let i=0;i<18;i++)if(i!==3&&i!==4&&i!==11)
      box(carving,'marble',front,-2.48+i*.26,5.82,.49,.084,.087,.09,.015);
    const side=Frame.facade(-23.63,-9.7,0,-1,-1,0);
    for(let i=0;i<19;i++)if(i!==6&&i!==15&&i!==16)
      box(carving,'slab',side,-.39+i*.267,high-.25,.5,.093,.082,.092,.014);
  });
  carving.flush(b);
}
