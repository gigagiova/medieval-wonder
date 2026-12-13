import { Vector3 as V } from 'three';
import { Acc, Frame, box, withStream } from '../arch/kit';
import { DETAIL, type Builder } from '../builder';
import type { MatName } from '../materials';
import { papyrus } from './iseum-order';

// The excavated fragments don't give us the plan or surviving elevation.
// This reconstruction keeps a tetrastyle porch and part of a hypostyle
// hall. The eastern flank has been robbed down to its foundations.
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
    [1.04,.54,'block'],[1.53,.53,'block'],[1.63,.46,'limestone'],
    [1.65+(h-1.9)*.34,.42,'rubble'],[1.77+(h-1.9)*.34,.45,'brick'],
    [1.77+(h-1.9)*.71,.42,'rubble'],[h-.13,.39,'brick'],[h,.28,'rubble']
  ];
  // The walls wrap around the deep naos at the rear. A stone mantle
  // for the entrance presents a cavetto and a winged solar disk.
  run([[-17.5,-13.95,5.4],[-16.77,-13.91,5.33],[-16.05,-13.91,4.68],
    [-15.43,-13.94,4.54],[-14.42,-13.95,3.73],[-14.45,-14.95,3.23],
    [-14.45,-15.64,2.42],[-14.41,-16.38,2.3],[-14.4,-17.2,2.14],
    [-14.32,-18.13,2.21],[-14.3,-18.7,2.63],[-14.36,-19.45,2.65],
    [-14.4,-20.24,3.53],[-14.39,-21.18,3.75],[-14.39,-22.8,4.43],
    [-15.2,-22.92,4.37],[-16.21,-22.99,5.12],[-16.96,-22.97,5.24],
    [-17.48,-22.95,6.94],[-18.12,-22.98,7.75],[-18.93,-23.01,7.94],
    [-19.74,-22.96,7.87],[-20.68,-22.91,8.05],[-21.86,-22.94,7.86],
    [-22.63,-22.99,7.88],[-23.67,-22.96,7.62],[-23.7,-21.75,7.12],[-23.68,-21.15,6.91],
    [-23.71,-20.54,6.72],[-23.72,-19.85,6.07],[-23.69,-19.16,5.14],
    [-23.67,-18.5,5.02],[-23.64,-17.26,4.96],[-23.67,-16.61,5.31],
    [-23.58,-15.93,5.5],[-23.61,-15.35,5.47],[-23.63,-14.71,5.65],
    [-23.63,-13.92,capital],[-22.7,-13.93,capital-.06],[-22.05,-13.96,capital-.45],
    [-21.25,-13.98,5.43],[-20.53,-13.95,5.33]],wall);

  // A battered architrave and cornice, their two fasciae and drip edge
  // cut into the section. The last bay of the portico still bears a load.
  const cornice=(base:number)=>(h:number):Course[]=>[
    [base-.11,.46,'limestone'],[base+.12,.48,'limestone'],[base+.18,.54,'marble'],
    [base+.28,.53,'limestone'],[base+.33,.45,'limestone'],[h-.22,.45,'limestone'],
    [h-.17,.58,'limestone'],[h-.08,.68,'marble'],[h,.62,'limestone']
  ];
  // Concave cornice above the door and at the head of the inner shrine.
  const cavetto=(y:number)=>(h:number):Course[]=>[
    [y-.16,.48,'block'],[y+.01,.61,'carvedMarble'],[y+.09,.62,'carvedMarble'],
    [y+.18,.51,'granite'],[y+.49,.53,'granite'],[y+.66,.63,'granite'],
    [h-.14,.85,'granite'],[h-.10,.9,'carvedMarble'],[h,.85,'carvedMarble']
  ];
  run([[-21.63,-13.94,6.24],[-20.77,-13.94,6.27],[-20.08,-13.94,6.25],
    [-19.18,-13.94,6.24],[-18.29,-13.92,6.27],[-17.37,-13.93,6.23],
    [-16.89,-13.93,6.2]],cavetto(5.25));
  run([[-22.24,-22.95,8.83],[-21.57,-22.91,8.93],[-20.96,-22.97,8.91],
    [-20.01,-22.99,8.89],[-19.12,-22.97,8.85],[-18.06,-22.95,8.81]],cavetto(7.8));

  // The four-column porch fronts the processional stair. Only one
  // entablature turns the corner. Inside, a second row of stalks and
  // wind-worn stumps makes a tall lantern of the open chamber.
  papyrus(b,-23.63,-9.7,capital,.374);
  papyrus(b,-21.55,-9.7,capital,.371);
  papyrus(b,-16.4,-9.7,capital-.04,.37);
  papyrus(b,-14.41,-9.7,5.47,.373,true);
  papyrus(b,-21.46,-16.56,7.16,.39);
  papyrus(b,-16.54,-16.56,7.13,.388);
  papyrus(b,-21.38,-19.07,7.16,.38);
  papyrus(b,-16.56,-19.07,3.47,.386,true);
  run([[-21.45,-19.56,7.94],[-21.4,-19.03,8.04],[-21.43,-18.12,8.08],
    [-21.48,-17.28,8.13],[-21.44,-16.58,8.12],[-20.89,-16.56,8.03],
    [-19.87,-16.57,8.06],[-19.05,-16.6,8.11],[-18.12,-16.59,8.09],
    [-17.13,-16.56,8],[-16.46,-16.6,8.02],[-16.12,-16.58,7.96]],cornice(7.16));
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
      for(let i=0;i<5;i++)box(carving,'limestone',front,sign*1.69,1.55+.81*i,.04,.24,.43,.54,.011);
      box(carving,'marble',front,sign*1.69,5,.04,.36,.15,.62,.021);
      box(carving,'block',front,sign*1.69,1.37,.04,.38,.26,.67,.02);
    }
    solarDisk(carving,front,5.68,.69,1);
    const rear=Frame.facade(-19,-22.95,1,0,0,1);
    for(const sign of [-1,1]){
      for(let i=0;i<7;i++){
        if(sign===1&&i>4)continue;
        box(carving,'block',rear,sign*1.33,1.62+.75*i,.41,.31,.405,.37,.024);
      }
      box(carving,'granite',rear,sign*1.33,5.18,.41,.38,.157,.46,.024);
    }
    box(carving,'carvedMarble',rear,0,5.57,.45,1.81,.29,.43,.025);
    solarDisk(carving,rear,5.59,.92,.86);
    const side=Frame.facade(-23.63,-9.7,0,-1,-1,0);
    for(let i=0;i<19;i++)if(i!==6&&i!==15&&i!==16)
      box(carving,'limestone',side,-.39+i*.267,high-.25,.5,.093,.082,.092,.014);
  });
  carving.flush(b);
}

// A carved, shallow lenticular disk with a pair of raked feather fans.
// Each feather rolls out of the bed, catches a sliver of light and joins
// the next at a shared rib. Tips outermost on the damaged side have gone.
function solarDisk(a:Acc,f:Frame,y:number,w:number,scale:number){
  const p=(u:number,v:number,d:number)=>f.p(u*scale,y+v*scale,w+d);
  const hub=p(0,0,-.11),n=20;
  for(let i=0;i<n;i++){
    const t=Math.PI*2*i/n,v=Math.PI*2*(i+1)/n;
    const at=(t:number,r:number,d:number)=>p(r*Math.cos(t),r*Math.sin(t),d);
    a.tri('granite',at(t,.174,.106),at(v,.174,.106),p(0,0,.145),hub);
    a.quad('carvedMarble',at(t,.174,.106),at(v,.174,.106),at(v,.214,.07),at(t,.214,.07),hub);
    a.quad('block',at(t,.214,.07),at(v,.214,.07),at(v,.218,-.23),at(t,.218,-.23),hub);
  }
  for(const sign of [-1,1]){
    const feather=(t:number,k:number)=>{
      const height=.17-.12*t+.05*Math.cos(5*t);
      const u=.19+1.75*t+.12*k;
      const v=.09+.22*t*t-.044*Math.sin(t*5)-k*height;
      return p(sign*u,v,.061-.054*t+.036*Math.sin(k*2));
    };
    const count=sign===1?12:14;
    for(let i=0;i<count;i++){
      const u=i/14,v=(i+1)/14;
      const a0=feather(u,-.52),a1=feather(v,-.52),c0=feather(u,.82),c1=feather(v,.82);
      const mid=feather((u+v)*.5,.45),back=mid.clone().addScaledVector(f.z,-.3);
      const edge=[a0,a1,c1,c0];
      for(let j=0;j<4;j++){
        const r=edge[j],s=edge[(j+1)%4];
        a.tri('carvedMarble',r,s,mid,back);
        if((j===1&&i<count-1)||(j===3&&i>0))continue;
        a.quad('granite',r,s,s.clone().addScaledVector(f.z,-.28),r.clone().addScaledVector(f.z,-.28),back);
      }
    }
  }
}
