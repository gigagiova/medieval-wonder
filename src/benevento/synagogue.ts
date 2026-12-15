import * as T from 'three';
import { DETAIL, rng, wornBox, type Builder } from '../builder';
import { Acc, Frame, box, withStream } from '../arch/kit';
import { bough } from '../arch/carve';
import { fastTerrain } from '../displace';
import type { MatName } from '../materials';
import type { IFrame } from './interiors';

// This small drawn lot runs southeast from its doorway. The decorated wall
// is the one nearest the Jerusalem bearing. All distances are in metres.
export function synagogueLayout(f: IFrame) {
  const at = (u: number, w: number): [number, number] =>
    [f.a.x + f.e.x * u + f.inn.x * w, f.a.y + f.e.y * u + f.inn.y * w];
  const mid = f.L/2, back = f.D-f.T, desk = 1.76, bench = f.T+.265;
  const tablet = { id:'synagogaWax', u:bench, w:1.37, y:.57 };
  const letter = { id:'synagogaLetter', u:f.L-bench, w:2.47, y:.55 };
  // Seat the mortar bed at the high corner. The low side is carried by
  // the foundation, leaving the Vico Santo Stefano surface untouched.
  const datum=Math.max(...[f.T,f.L-f.T].flatMap(u=>[f.T,back].map(w=>fastTerrain(...at(u,w)))));
  return { at,datum,mid,back,desk,bench,tablet,letter,shrine:{u:mid,w:back-.37},
    finds:[tablet,letter],reader:at(1.54,2.44),read:at(mid,desk) };
}

export function buildSynagogue(b: Builder, f: IFrame, collision=false) {
  const {at,datum,mid,back,desk,bench,tablet,letter,shrine} = synagogueLayout(f);
  const room=Frame.facade(f.a.x,f.a.y,f.e.x,f.e.y,f.inn.x,f.inn.y);
  const p=room.p.bind(room);
  const near=!DETAIL.mid;
  const a=new Acc(), random=rng(2317);
  const old=b.absY;
  b.absY=datum;
  try {
    if (collision) {
      const solid=(u:number,w:number,x:number,z:number,h:number)=>{
        const [wx,wz]=at(u,w);
        b.add(new T.BoxGeometry(x,h,z).rotateY(f.ry).translate(wx,h/2,wz),'wood',undefined,true,true,true);
      };
      solid(mid,f.D/2,f.L-2*f.T+.15,f.D-2*f.T+.14,.052);
      solid(mid,desk,1.13,.69,.89);
      solid(mid,shrine.w,2.19,.74,1.51);
      for(const u of [bench,f.L-bench]) solid(u,2.14,.49,2.62,.53);
      return;
    }
    withStream(2217,()=>{
      // At middle distance only the silhouettes seen through the open door
      // matter. Keep the desk, cupboard and exterior shelf in the same places.
      if (!near) {
        block('wood',mid,.85,back-.34,1.76,1.12,.42);
        block('wood',mid,.846,desk,1.13,.094,.69);
        block('wood',f.door-1.59,1.53,-.18,.42,.07,.49);
        a.flush(b,false,true);
        return;
      }
      pavement();
      cupboard();
      furniture();
      a.flush(b,false,true);
    });
  } finally { b.absY=old; }

  // Reuse the building kit's welded corner normals for worn wood as well
  // as stone. These fitted pieces stay rigid on the level foundation.
  function piece(m:MatName,g:T.BufferGeometry,u:number,y:number,w:number,yaw=0) {
    const [x,z]=at(u,w);
    b.add(g.rotateY(f.ry+yaw).translate(x,y,z),m,undefined,false,true,true);
  }
  function block(m:MatName,u:number,y:number,w:number,x:number,h:number,z:number,r=.016) {
    const radius=Math.min(r,.4*x,.4*h,.4*z);
    if(!near || radius<.004) box(a,m,room,u,y,w,x/2,h/2,z/2,0,true);
    else piece(m,wornBox(x,h,z,radius,4),u,y,w);
  }
  function turned(m:MatName,u:number,y:number,w:number,profile:number[][],n=12) {
    const path=profile.map(([r,h])=>new T.Vector2(r,h));
    piece(m,new T.LatheGeometry(path,n),u,y,w);
  }
  function painted(g:T.PlaneGeometry,u:number,y:number,w:number,x0:number,y0:number,x1:number,y1:number) {
    const uv=g.attributes.uv;
    for(let i=0;i<uv.count;i++) uv.setXY(i,(x0+uv.getX(i)*(x1-x0))/512,
      1-(y1+uv.getY(i)*(y0-y1))/512);
    piece('synagoguePaint',g,u,y,w);
  }
  function lamp(u:number,y:number,w:number) {
    turned('clay',u,y,w,[[0,0],[.054,0],[.083,.033],[.076,.055],[.042,.068],[.024,.059],[0,.043]]);
    piece('clay',new T.SphereGeometry(.037,9,6).scale(.84,.61,1.58),u,y+.04,w-.068);
    const wick=p(u,y+.064,w-.105);
    b.lamp('oil',wick,false,undefined,1.16);
    piece('ember',new T.SphereGeometry(.011,6,5).scale(.84,1.8,.84),u,y+.08,w-.105);
  }
  function pavement() {
    // The basoli scan already contains the joints between the old flags.
    // Keep it continuous across the room. Dress just the border and sill
    // with individual eased limestone pieces flush with the walking plane.
    const width=f.L-2*f.T+.15, depth=f.D-2*f.T+.14, strip=.254;
    const left=mid-width/2, front=(f.D-depth)/2;
    block('rubble',mid,-.163,f.D/2,width,.40,depth,0);
    block('slab',mid,.041,f.D/2,width-2*strip-.009,.022,depth-2*strip-.009,0);
    for (const s of [-1,1]) {
      for(let i=0;i<8;i++){
        const u=left+(i+.5)*width/8, w=f.D/2+s*(depth-strip)/2;
        block('block',u,.031,w,width/8-.006,.042,strip-.006,.009);
      }
      for(let i=0;i<5;i++){
        const len=(depth-2*strip)/5, u=mid+s*(width-strip)/2;
        block('block',u,.031,front+strip+(i+.5)*len,strip-.006,.042,len-.006,.009);
      }
    }
  }
  function cupboard() {
    const z=back-.34;
    // Painted plaster against the back wall. A half-round surround made
    // from separate voussoirs hides the edge of the painted field.
    const panel=new T.PlaneGeometry(2.02,1.28,40,1);
    const pos=panel.attributes.position;
    for(let i=0;i<pos.count;i++) {
      const x=pos.getX(i), y=Math.min(pos.getY(i)+.64,.28+Math.sqrt(Math.max(0,1.02*1.02-x*x)));
      pos.setY(i,y); panel.attributes.uv.setY(i,y/1.28);
    }
    painted(panel,mid,1.40,back-.147,0,0,512,310);
    const n=15;
    for(let i=0;i<n;i++) {
      const pts=[];
      for(const w of [back-.45+random()*.018,back-.073])
        for(const [k,r] of [[i+.012,.962],[i+.012,1.16],[i+.988,1.16],[i+.988,.962]]) {
          const t=k*Math.PI/n;
          pts.push(p(mid+r*Math.cos(t),1.68+r*Math.sin(t),w));
        }
      a.hexa(i%3===1?'limestone':'firedBlock',pts);
    }
    for(const s of [-1,1]) {
      const col=mid+s*1.06;
      block('limestone',col,.149,z,.356,.196,.427,.034);
      block('limestone',col,1.606,z,.356,.148,.429,.026);
      turned('block',col,.24,z,[[.147,0],[.153,.055],[.127,.088],[.102,.12],
        [.098,.33],[.088,1.156],[.111,1.18],[.107,1.22],[.148,1.278],[.148,1.307]],14);
      block('wood',mid+s*.424,.837,z-.159,.822,1.064,.08);
      for(const x of [.08,.767]) block('wood',mid+s*x,.84,z-.211,.073,1.04,.055);
      for(const y of [.377,.84,1.295]) block('wood',mid+s*.425,y,z-.211,.664,.064,.055);
      for(const y of [.45,1.22]) {
        block('bronze',mid+s*.704,y,z-.251,.284,.038,.026);
        for(const x of [.593,.774]) piece('gilt',new T.SphereGeometry(.012,7,5),mid+s*x,y,z-.269);
      }
      const handle=mid+s*.139;
      piece('bronze',new T.TorusGeometry(.049,.009,6,14),handle,.801,z-.265);
      block('bronze',handle,.85,z-.246,.026,.043,.067);
      lamp(mid+s*.716,1.457,z-.183);
    }
    block('wood',mid,.85,z+.108,1.76,1.12,.344,.025);
    block('limestone',mid,.18,z,1.91,.267,.693,.038);
    block('limestone',mid,1.405,z,1.88,.105,.68,.024);
    block('wood',mid,1.33,z-.248,1.79,.063,.078);
  }

  function jar(u:number,y:number,w:number,r:number,h:number,i:number) {
    const body:MatName=i%4===2?'bronze':'clay';
    const lidded=i%2===0;
    // The lid covers the mouth. Only the open jars need an inner wall.
    const rim=lidded ? [[r*.41,h]] : [[r*.41,h],[r*.34,h*.904],[0,h*.74]];
    turned(body,u,y,w,[[0,0],[r*.58,0],[r*.62,h*.067],[r*.82,h*.236],[r*.957,h*.376],[r,h*.49],[r*.99,h*.586],[r*.926,h*.674],[r*.78,h*.75],
      [r*.55,h*.81],[r*.46,h*.85],[r*.44,h*.905],[r*.55,h*.934],[r*.54,h],...rim],14);
    turned(i%3?'bone':'bronze',u,y,w,[[r*1.011,h*.48],[r*1.01,h*.505],[r*1.003,h*.564]],14);
    if (lidded) {
      piece(body,new T.TorusGeometry(r*.55,r*.098,6,12).scale(.74,1,1),u+r*.81,y+h*.7,w);
      turned('wood',u,y+h,w,[[r*.47,0],[r*.46,.018],[r*.19,.025],[.015,.04],[0,.042]]);
    }
  }

  function furniture() {
    // Front edges of the benches stop short of both door leaves.
    for(const s of [-1,1]) {
      const u=mid+s*(mid-bench);
      for(const w of [1.08,3.16]) {
        block('wood',u,.265,w,.348,.435,.119);
        block('wood',u+s*.186,.65,w,.069,.868,.079);
      }
      block('wood',u,.257,2.14,.085,.086,2.2);
      block('wood',u,.484,2.14,.462,.086,2.62,.025);
      block('wood',u+s*.182,.95,2.14,.081,.198,2.62,.025);
      // A low light for the children and a higher one by the reader.
      const h=s<0 ? 1.23 : 1.415;
      const w=s<0 ? 2.69 : 1.42;
      block('wood',u,h-.036,w,.548,.072,.418);
      for(const k of [-1,1])
        bough(a,room,[[u+s*.26,h-.355,w+k*.145,.036],[u-s*.15,h-.067,w+k*.145,.032]]);
      lamp(u-s*.104,h,w);
      for(const y of [1.87,2.53]) {
        block('wood',u+s*.08,y-.038,2.1,.441,.076,2.82,.017);
        for (const v of [1.12,2.34,3.2])
          bough(a,room,[[u+s*.29,y-.35,v,.041],[u-s*.048,y-.074,v,.032]]);
        for(let i=0;i<4;i++) {
          const v=3.24-i*.368-.049*random();
          if(y>2 && i===1) continue;
          const r=.086+.052*random();
          jar(u+s*.082,y,v,r,r*(1.45+1.38*random()),i+(s>0?1:0));
        }
      }
      // Wrapped scrolls tied shut on the high shelf.
      for(let i=0;i<3;i++){
        const v=1.13+(i===1?.17:i===2?.085:0), y=2.607+(i===2?.133:0);
        piece('linen',new T.CylinderGeometry(.077,.077,.364,12).rotateZ(Math.PI/2),u+s*.086,y,v);
        piece('madder',new T.CylinderGeometry(.081,.081,.033,12).rotateZ(Math.PI/2),u+s*.062,y,v);
      }
      for(let i=0;i<7;i++) {
        const v=1.01+i*.215;
        const x=u+s*.134;
        bough(a,room,[[x,3.35,v,.009],[x,3.095,v,.009]],5,'wood');
        for(let j=0;j<5;j++) {
          const k=j*2.4+i, length=.174+random()*.243;
          const end=p(x+.117*Math.cos(k),3.10-length,v+.165*Math.sin(k));
          const start=p(x,3.104,v), centre=start.clone().lerp(end,.45);
          const edge=new T.Vector3(Math.sin(k),0,Math.cos(k)).multiplyScalar(.039);
          const ridge=centre.clone().add(new T.Vector3(0,-.026,0));
          for(const dir of [-1,1]){
            const q=centre.clone().addScaledVector(edge,dir);
            a.quad('leaf',start,q,end,ridge);
          }
        }
      }
    }
    // Reused blocks and brick courses flank the arch. Each face is recessed
    // behind the columns and the window of painted plaster.
    for(const sign of [-1,1]) {
      for(let j=0;j<10;j++) {
        const w=back-.044-random()*.018;
        const x=mid+sign*1.664;
        box(a,j===6?'brick':'block',room,x,.214+j*.343,w,.555,.17,.115);
      }
      const u=mid+sign*1.644;
      block('wood',u,1.39,back-.277,.812,.072,.47);
      for (const k of [-1,1])
        bough(a,room,[[u+k*.271,1.06,back-.13,.037],[u+k*.271,1.356,back-.429,.034]]);
      jar(u+sign*.18,1.426,back-.286,.136,.352,2);
      jar(u-sign*.117,1.426,back-.286,.082,.163,1);
    }
    // Wax tablets and the narrow madder band from the Forum errand.
    const {u,w}=tablet;
    block('wood',u,.558,w,.281,.062,.38,.011);
    block('charcoal',u,.59,w,.216,.009,.322);
    painted(new T.PlaneGeometry(.198,.119).rotateX(-Math.PI/2),u,.595,w+.039,312,323,500,402);
    block('madder',u,.598,w-.068,.286,.012,.045);
    for(const s of [-1,1]) block('madder',u+s*.14,.564,w-.068,.011,.08,.045);
    bough(a,room,[[u-.092,.605,w+.12,.007],[u+.092,.609,w+.015,.005]],7,'bronze');
    block('bone',letter.u,.537,letter.w,.289,.019,.37,.005);
    painted(new T.PlaneGeometry(.236,.18).rotateX(-Math.PI/2),letter.u,.549,letter.w+.065,318,417,501,505);
    turned('madder',letter.u,.547,letter.w-.092,[[.028,0],[.036,.012],[.031,.021],[0,.023]]);
    const jamb=f.door+f.dw/2;
    block('wood',jamb,1.338,.24,.067,.243,.069);
    for(const y of [1.244,1.432]) block('bronze',jamb-.026,y,.24,.035,.021,.072);
    block('wood',f.door-1.59,1.53,-.18,.42,.07,.49);
    bough(a,room,[[f.door-1.59,1.18,.03,.04],[f.door-1.59,1.51,-.349,.035]]);
    lamp(f.door-1.59,1.565,-.26);
    // Turned trestles, stretchers and a madder runner with a rounded fold.
    for(const s of [-1,1]){
      const u=mid+s*.436;
      for(const k of [-1,1])
        turned('wood',u,.05,desk+k*.23,[[.065,0],[.068,.068],[.049,.099],[.041,.51],
          [.061,.57],[.061,.597],[.046,.612],[.064,.76]],10);
      block('wood',u,.244,desk,.074,.094,.56);
      block('wood',mid,.755,desk+s*.224,1,.1,.079);
    }
    block('wood',mid,.252,desk,1.04,.074,.075);
    block('wood',mid,.846,desk,1.13,.094,.69,.026);
    const fold=[[-.376,.48],[-.363,.697],[-.361,.863],[-.349,.891],[-.325,.902],
      [.321,.902],[.345,.892],[.358,.872],[.362,.717],[.378,.55]];
    const row=(x:number)=>fold.map(([z,y])=>p(mid+x,y+.004*Math.sin(x*23+z),desk+z));
    const edges=[-.417,-.39,-.38,-.346,-.34,-.28,-.21,-.14,-.07,0,.07,.14,.21,.28,.34,.346,.38,.39,.417];
    let prev=row(edges[0]);
    for(let i=1;i<edges.length;i++){
      const next=row(edges[i]);
      for(let k=1;k<fold.length;k++){
        const m=[2,4,15,17].includes(i)?'linen':'madder';
        a.quad(m,prev[k-1],prev[k],next[k],next[k-1]);
        a.quad(m,prev[k-1],next[k-1],next[k],prev[k]);
      }
      prev=next;
    }
    const page=new T.PlaneGeometry(.502,.389,24,1).rotateX(-Math.PI/2);
    const pos=page.attributes.position;
    for(let i=0;i<pos.count;i++) pos.setY(i,.043*Math.pow(pos.getX(i)/.251,10));
    page.computeVertexNormals();
    painted(page,mid,.914,desk,3,320,301,510);
    for(const s of [-1,1]) {
      const u=mid+s*.284;
      piece('bone',new T.CylinderGeometry(.049,.049,.407,18).rotateX(Math.PI/2),u,.957,desk);
      piece('wood',new T.CylinderGeometry(.014,.014,.584,10).rotateX(Math.PI/2),u,.957,desk);
      for (const k of [-1,1]) {
        piece('wood',new T.SphereGeometry(.029,10,8),u,.957,desk+k*.273);
        piece('bronze',new T.CylinderGeometry(.024,.024,.024,10).rotateX(Math.PI/2),u,.957,desk+k*.224);
      }
    }
  }
}
