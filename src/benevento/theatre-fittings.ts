import type { Vector3 } from 'three';
import { Acc, Frame, box, R } from '../arch/kit';
import type { MatName } from '../materials';

// The rooms use the same static batches, displacement and cell culling as
// the arcade. All coordinates are relative to the back of the sleeping bay.
export function furnish(acc: Acc, bed: Frame, door: Frame, inner: Frame, bay: number) {
  const side = bay === 10 ? -1 : 1;
  const { sin, cos, PI } = Math;

  // Worn fillets over the square structural cores. Sweep one continuous
  // surface round both rear corners and roll the bottom into the dirt.
  const path = [
    [-1.09,3.67],[-1.24,3.52],[-1.38,3.39],[-1.43,3.17],
    [-1.45,2.33],[-1.43,1.56],[-1.43,.94],[-1.38,.66],
    [-1.24,.45],[-1.03,.35],[-.74,.31],[0,.3],
    [.79,.32],[1.04,.36],[1.26,.48],[1.4,.69],[1.44,.96],
    [1.42,1.73],[1.45,2.52],[1.41,3.14],[1.35,3.39],[1.22,3.52],[1.1,3.67],
  ];
  let prev: Vector3[] = [];
  for (const [y, inset] of [[-.13,.195],[.04,.125],[.14,.06],[.33,0],[1.17,0],[2.04,0],[3.27,0],[4.34,0],[4.65,-.22]]) {
    const row = path.map(([u,w],i) => {
      const bulge = inset * R(.82,1.16) + .019*sin(3*y + i + bay);
      return bed.p(u - bulge*u/1.46, y + R(-.025,.025), w + bulge*(1.8-w)*.68);
    });
    for (let i=1; prev.length && i<row.length; i++) {
      // Backing point lies in the masonry, including at the curved returns.
      const [u,w] = path[i];
      acc.quad('rubble',prev[i-1],prev[i],row[i],row[i-1],bed.p(u*1.3,y,w+.32*(w-1.8)));
    }
    prev = row;
  }

  // The old Roman piers collect dirt at the foot. A narrow skirt curves
  // from the brick faces down to the trampled middle of the workroom.
  for (const sign of [-1,1]) {
    let edge: Vector3[] = [];
    for (const [height,spread] of [[-.09,.245],[.043,.15],[.145,.074],[.34,-.028]]) {
      const pts = [[1.05,-.35],[1.04,.84],[1.09,1.02],[1.25,1.08],[1.79,1.08],[2.08,1.33],[2.17,2.4],[2.23,3.32]]
        .map(([u,w],i)=>inner.p(sign*(u-spread*(i===4 ? 0 : 1)),height+R(-.035,.035),w+(i>1 && i<6 ? spread : 0)));
      for(let j=1;edge.length && j<pts.length;j++)
        acc.quad('rubble',edge[j-1],edge[j],pts[j],pts[j-1],inner.p(sign*2.6,-.22,0));
      edge=pts;
    }
  }

  // Profiles of wheel-thrown pots, including the rolled lip and dark mouth.
  function pot(f: Frame, u: number, y: number, w: number, h: number, wide=false) {
    const radius = h*(wide ? .76 : .41);
    const lip = wide ? 1 : .48, count=h>.3?16:12;
    const axis=f.p(u,y+h*.48,w);
    const point = (i:number, r:number, v:number) => {
      const a=i*2*PI/count+u;
      return f.p(u+radius*r*cos(a),y+h*(v+.012*r*sin(a*3)),w+radius*r*sin(a));
    };
    const profile=wide
      ? [[-.08,.46],[.08,.52],[.3,.71],[.65,.91],[.95,1]]
      : [[-.08,.48],[.07,.55],[.25,.87],[.48,1],[.6,.97],[.74,.78],[.83,.53],[.91,lip]];
    // Give the lip a rounded return, separate from the dark interior.
    profile.push([.967,lip+.06],[1,lip+.035],[1,lip-.049],[.96,lip-.073],[.65,lip-.09]);
    let ring:Vector3[]=[];
    for(const [level,[v,r]] of profile.entries()){
      const row=Array.from({length:count},(_,i)=>point(i,r,v));
      for(let i=0;ring.length && i<count;i++){
        const j=(i+1)%count;
        const inner=level>=profile.length-2;
        const inside=inner?row[i].clone().lerp(axis,-1):axis;
        acc.quad('clay',ring[i],ring[j],row[j],row[i],inside);
      }
      ring=row;
    }
    for(let i=0;i<count;i++)acc.tri('iron',ring[i],ring[(i+1)%count],f.p(u,y+h*.57,w),axis);
  }

  // Keep a strip of bare earth between the bed and the curved masonry.
  // The lower frame carries one continuous cover over the straw tick.
  const cot = new Frame(bed.p(0,0,.995),bed.x,bed.y,bed.z);
  for (const u of [-.81,.81]) {
    for (const w of [-.175,.208])box(acc,'wood',cot,u,.124,w,.051,.192,.05,.009);
    box(acc,'wood',cot,u,.285,0,.067,.047,.284,.007);
  }
  for (const w of [-.202,0,.202])box(acc,'wood',cot,0,.35,w,.973,.036,.099,.006);

  // Use a shared edge at each change of material. An extra blanket on
  // top of a second full mesh would intersect the mattress on the folds.
  const columns = [-.94,-.855,-.73,-.57,-.44,-.28,-.11,.03,.21,.32,.52,.72,.86,.94];
  const start = bay===10 ? 3 : 1, finish = bay===14 ? 7 : 9;
  let last: Vector3[] = [];
  for(const [i,x] of columns.entries()){
    const end = Math.abs(x)>.9;
    const drape = i>=start && i<=finish;
    const lift = end ? -.061 : .024*sin(i*2.5+bay);
    const hem = drape ? .173+.043*sin(i*1.3+bay) : .375;
    const u=x*side;
    // Pull the hem off square and bunch it where it catches the frame.
    const fold=.032*sin(i*2.2+bay);
    const row = [[-.302,.371],[-.318,.452],[-.249,.514],[.016,.545],[.244,.511],[.34,.455],[.409,.382],[.443,hem]]
      .map(([w,y],j)=>cot.p(u+(drape ? .06*w*side : 0),
        y+(j>0 && j<6 ? lift+.013*sin(i*2+j*1.57) : 0),
        w+(j>=5 && drape ? fold*(j-4)/3 : 0)));
    const centre=cot.p(u,.407,0);
    const covered=i>start && i<=finish;
    function panel(m:MatName, from:Vector3[], to:Vector3[]) {
      for(let j=1;j<(covered?8:7);j++)
        acc.quad(m,from[j-1],from[j],to[j],to[j-1],centre);
    }
    // The woven borders follow the folds all the way down the front.
    // Cut them into the same surface so they cannot flicker against it.
    if(i===start+1 || i===finish) {
      const strip=(t:number)=>last.map((p,k)=>p.clone().lerp(row[k],t));
      const left=strip(.42), right=strip(.56);
      panel('madder',last,left);
      panel('linen',left,right);
      panel('madder',right,row);
    } else if(last.length)panel(covered?'madder':'linen',last,row);
    if(end)for(let j=1;j<7;j++)acc.tri('linen',row[j-1],row[j],centre,cot.p(0,.41,0));
    last=row;
  }

  // A small rolled bolster at the head.
  let edge: Vector3[] = [];
  for(const w of [-.245,-.19,0,.19,.245]){
    const pinch=Math.abs(w)>.2 ? .58 : 1;
    const row=Array.from({length:8},(_,i)=>cot.p(.655*side+.195*pinch*cos(i*PI/4),.575+.093*pinch*sin(i*PI/4),w));
    const centre=cot.p(.655*side,.575,0);
    for(let i=0;i<8;i++){
      const j=(i+1)%8;
      if(edge.length)acc.quad('linen',edge[i],edge[j],row[j],row[i],centre);
      if(Math.abs(w)>.2)acc.tri('linen',row[i],row[j],cot.p(.655*side,.575,w),centre);
    }
    edge=row;
  }

  // Marta keeps folded linen high up. Lucia stores her crockery in the
  // workroom, leaving the masonry behind the two figures unobstructed.
  if (bay===14) {
    box(acc,'wood',bed,-.04,1.97,.52,.74,.044,.232,.013);
    for(const sign of [-1,1])box(acc,'wood',bed,sign*.57,1.845,.46,.055,.11,.15,.01);
    pot(bed,-.53,2.02,.56,.31);
    pot(bed,-.12,2.02,.55,.15,true);
    for(let j=0;j<3;j++)box(acc,j===1?'straw':'cloth',bed,.38,2.055+.075*j,.52,.24,.039,.152,.013);
  }
  if(bay!==14)pot(bed,-side*1.035,-.02,2.45,.49);
  if(bay===12)pot(bed,-side*.94,-.02,2.83,.221,true);

  // Two tanners' hides and Lucia's smaller lengths of cloth. Pegs carry
  // the weight at the corners, leaving the material to sag between them.
  function hanging(f: Frame, u: number, y: number, w: number, width: number, drop: number, hide: boolean) {
    for(const sign of [-1,1])box(acc,'wood',f,u+width*.48*sign,y,w-.055,.03,.032,.154,.005);
    let last: Vector3[] = [];
    for(let i=0;i<=8;i++){
      const t=i/4-1, hem=R(-.1,.1);
      const row=[0,.19,.63,1].map(v=>f.p(u+width*t*(hide && v===.63 ? .38 : .5)+.047*v,
        y-v*drop-.12*(1-t*t)*(1-v)+hem*v*v,w+.036*sin(2*i+.6*v)+.045*v));
      for(let j=1;last.length && j<row.length;j++)
        acc.quad(hide?'straw':'cloth',last[j-1],last[j],row[j],row[j-1],f.p(u,y,w-1));
      last=row;
    }
  }
  if(bay===10){
    box(acc,'wood',bed,-.13,2.28,.416,1.12,.049,.087,.016);
    hanging(bed,-.39,2.3,.546,1.32,1.14,true);
    hanging(bed,.69,2.3,.55,.43,.91,false);
  }
  // A side wall with a rail, drying bundles, and split wood below it.
  const wall = new Frame(bed.p(side*1.42,0,2.43),bed.z,bed.y,bed.x.clone().multiplyScalar(-side));
  box(acc,'wood',wall,0,1.86,.066,.83,.046,.06,.014);
  if(bay!==10)hanging(wall,.39,1.88,.17,.65,R(.81,1.25),false);
  for(const k of [-.61,-.28]){
    box(acc,'wood',wall,k,1.87,.15,.025,.023,.134,.004);
    const stem=wall.p(k,1.83,.24);
    for(let i=0;i<10;i++){
      const tip=wall.p(k+R(-.13,.13),R(1.35,1.58),R(.13,.34));
      const mid=tip.clone().lerp(stem,.39);
      const a=mid.clone().addScaledVector(wall.x,.034), b=mid.clone().addScaledVector(wall.x,-.034);
      acc.quad(i%4?'leaf':'straw',stem,a,tip,b,wall.p(k,1.6,-1));
    }
    box(acc,'straw',wall,k,1.77,.23,.051,.021,.052,.005);
  }
  // A stack of unsquared lengths cut to different depths, with the pale
  // end grain drawn on the same vertices as the five bark faces.
  function firewood(f: Frame, centre: number, w: number) {
    for(let l=0;l<3;l++)for(let i=0;i<4-l;i++){
      const u=centre+(i-(3-l)*.5)*.145 + R(-.018,.018);
      const y=.048+l*.115, length=R(.38,.56), radius=R(.078,.092);
      const end=f.p(u,y,w+length), start=f.p(u+R(-.08,.08),y,w);
      const points=Array.from({length:5},(_,k)=>{
        const a=2*PI*k/5+i+2*l;
        return f.x.clone().multiplyScalar(radius*cos(a)).addScaledVector(f.y,radius*sin(a));
      });
      for(let k=0;k<5;k++){
        const a=points[k], b=points[(k+1)%5];
        const p=end.clone().add(a), q=end.clone().add(b);
        acc.quad('wood',start.clone().add(a),start.clone().add(b),q,p,start);
        acc.tri('straw',end,p,q,start);
      }
    }
  }
  if(bay!==14)firewood(wall,.29,.13);
  else {
    const loom = new Frame(bed.p(-1.44,0,2.2),bed.z,bed.y,bed.x);
    hanging(loom,.08,2.02,.15,1.02,1.51,true);
    pot(wall,-.15,-.02,.39,.46);
    pot(wall,.31,-.02,.415,.35);
  }

  // Objects in the entrance bay are kept outside the swept walking path.
  if(bay!==12)hanging(door,side*1.27,2.34,.39,.74,bay===10?1.63:1.23,true);
  else hanging(door,-1.31,1.98,.39,.54,.65,false);
  pot(door,side*1.25,-.015,.62,.44);
  pot(door,side*1.05,-.014,.97,.18,true);
  pot(door,-side*1.65,1,-1.45,.31);
  const bench = new Frame(inner.p(side*2.1,0,2.3),inner.z,inner.y,inner.x.clone().multiplyScalar(-side));
  firewood(bench,-.59,.14);
  hanging(inner,side*1.56,2.13,1.27,.71,bay===12 ? .88 : 1.46,bay!==12);
  if(bay===12) {
    box(acc,'wood',inner,-1.53,1.65,1.255,.425,.042,.217,.01);
    for(const u of [-1.8,-1.26])box(acc,'wood',inner,u,1.54,1.184,.043,.095,.15,.007);
    pot(inner,-1.7,1.696,1.3,.326);
    pot(inner,-1.34,1.7,1.33,.152,true);
  }
  pot(inner,-side*1.19,-.02,1.596,.385);
  pot(inner,side*1.18,-.02,1.88,.28,true);

}
