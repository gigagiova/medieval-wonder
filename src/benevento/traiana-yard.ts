import * as T from 'three';
import { rng, type Builder } from '../builder';
import { Acc, Frame, box, withStream } from '../arch/kit';
import { cart, jar } from '../arch/dress';
import { bough, breachedBay, cornice, shaft } from '../arch/carve';
import { ruinGeo } from '../shapes';
import { fuel, shelter, stroke, trestle } from '../arch/workshop';
import { torch, hornLantern } from '../lights';

// A hypothetical place for setting down a load on the Via Traiana.
// Local +z runs into town and the axis x=0 remains clear through the gate.
export function traianaYard(b: Builder) {
  const acc = new Acc(), r = rng(7483);
  withStream(9438, () => {
    const bay = (x: number, z: number, width: number, height: number, yaw: number, opening: number) => {
      const c = Math.cos(yaw), s = Math.sin(yaw);
      const f = Frame.facade(x,z,c,-s,s,c);
      const spring = 2.05;
      if(opening) {
        const arch=new Acc();
        breachedBay(arch,Frame.facade(x,z,c,-s,s,c,-.24),'brick',width,height,.89,spring,opening*.5,Math.floor(z*95));
        arch.flush(b,true);
      } else b.geo('brick',ruinGeo(width,height,.78,.49),x,-.24,z,yaw,true,0,0,true);
      for (let i=0;i<22;i++) {
        const u = (opening/2+.34+r()*((width-opening)/2-.52))*(r()>.5?1:-1);
        box(acc,i%5?'brick':'marble',f,u,.02+r()*.1,(.48+r()*.56)*(i%2?1:-1),
          .11+r()*.18,.07+r()*.1,.124+r()*.1,.062);
      }
    };
    // A surviving opening and the return of a room on the inner verge.
    bay(7.52,10.9,6.46,4.43,.08,2.05);
    bay(10.46,9.24,3.2,2.48,1.49,0);
    torch(b,5.6,1.72,10.63,Math.PI);
    // Remnants beyond the curtain, off the paved road on opposite sides.
    bay(-6.65,-14.5,5.9,3.73,-.48,1.88);
    bay(5.9,-25.7,5.1,2.02,.31,0);
    const f=Frame.facade(0,0,1,0,0,1);
    // Broken lengths of column from a dismantled portico.
    for (const [x,z,h] of [[4.36,-12.4,2.77],[4.49,-16.6,.86],[4.74,-20.9,1.34],[-4.57,-23.3,.69],[4.83,8.76,1.15]]) {
      shaft(acc,f,x,z,h+.58,.326,Math.floor(x*z),true);
      b.collide(new T.CylinderGeometry(.27,.37,h+.63,8).translate(x,h*.5+.3,z));
    }
    cart(acc,Frame.facade(6.34,7.75,.32,-.947,.947,.32),0,0,r);
    b.collide(new T.BoxGeometry(1.25,.77,.88).rotateY(1.245).translate(6.34,.39,7.75));
    for (const [x,z,h] of [[7.38,7.26,.87],[7.95,7.39,.57],[7.65,7.88,.39],[-3.87,-12.68,.72]]) {
      jar(acc,f,x,z,h,.31*h,r);
    }
    for(let i=0;i<9;i++){
      const h=.12+Math.floor(i/3)*.19;
      box(acc,'wood',f,8.65+.19*(i%3),h,9.18,.094,.09,.69+r()*.38,.026);
    }
    // A load waiting on the other verge, well outside the paved strip.
    const load=Frame.facade(-4.15,-17.05,-.42,.907,-.907,-.42);
    cart(acc,load,0,0,r);
    b.collide(new T.BoxGeometry(1.25,.77,.88).rotateY(-2.005).translate(-4.15,.39,-17.05));
    for(const [u,w,h] of [[-.29,.054,.6],[.23,-.19,.39],[.23,.156,.42]]) jar(acc,load,u,w,h,.35*h,r,.55);
    fuel(acc,load,-1.89,0,1.35,.86,.81,r);
    acc.flush(b);
  });
  withStream(74011,()=>{
    porters(b,-4.8,21.75,Math.PI+.15,638);
    porters(b,7.88,-15.42,-1.96,443);
  });
  pollard(b, -4.15,-19.3,-1);
  pollard(b, 5.26,-9.6,1);
  pollard(b, 9.47,7.33,1);
}

// Twisted, cut-back deciduous trees. Each bough narrows through its
// crooks. Only the low trunk needs a collision volume.
function pollard(b: Builder,x: number,z: number,side: number) {
  const r = rng(Math.floor(100*Math.abs(x)));
  const positions:number[]=[], indices:number[]=[];
  type Knot=[number,number,number,number];
  const branch = (knots:Knot[], sides=6) => {
    const curve=new T.CatmullRomCurve3(knots.map(([dx,y,dz])=>new T.Vector3(x+side*dx,y,z+dz)));
    const steps=sides>5?3:2;
    const path=curve.getPoints((knots.length-1)*steps);
    let u=new T.Vector3(0,0,1);
    for(let j=0;j<path.length;j++) {
      const tangent = path[Math.min(path.length-1,j+1)].clone().sub(path[Math.max(j-1,0)]).normalize();
      const v=new T.Vector3().crossVectors(tangent,u).normalize();
      u.crossVectors(v,tangent).normalize();
      const t=j/steps;
      const radius0=T.MathUtils.lerp(knots[Math.floor(t)][3],knots[Math.ceil(t)][3],t%1);
      const base=positions.length/3;
      for(let i=0;i<sides;i++) {
        const a=i*2*Math.PI/sides+.22*j;
        const radius=radius0*(.93+r()*.14);
        const p=path[j].clone().addScaledVector(u,Math.cos(a)*radius).addScaledVector(v,Math.sin(a)*radius);
        positions.push(p.x,p.y,p.z);
        const k=base+i, m=base+(i+1)%sides;
        if(j) indices.push(k-sides,m-sides,m, k-sides,m,k);
      }
    }
  };
  branch([[0,-.23,0,.76],[0,.33,.06,.56],[.22,1.25,-.06,.41],[.09,1.85,-.32,.38],[-.21,2.38,-.04,.48],[-.25,2.76,.08,.38],[-.32,2.94,.06,.01]],10);
  for(let i=0;i<7;i++) {
    const a=i*.9, c=Math.cos(a), s=Math.sin(a);
    branch([[.16,.99,0,.23],[c*.51,.31,s*.44,.23],[c,.08,s,.14],[1.52*c,-.12,1.48*s,.02]]);
    const dx=c*(1.3+r()), dz=s*(1.13+r()), h=3.48+r()*1.95;
    branch([[-.2,2.33,0,.26],[dx*.33-.25,2.83,dz*.31,.21],[dx*.91,h-.85,dz*.65,.164],
      [dx,h,dz,.121],[dx*.83,h+.54,dz*1.3,.067],[dx*1.1,h+1.27,dz*1.2,.012]]);
    branch([[dx*.91,h-.85,dz*.65,.108],[1.25*dx,h-.62,dz*.83,.08],[1.47*dx,h-.64,dz,.046],
      [1.67*dx,h-.27,dz*.92,.008]],5);
    for(const hand of [-1,1]){
      branch([[dx*.83,h+.54,dz*1.3,.039],[dx*.86+s*.38*hand,h+.96,dz*1.3-.37*c*hand,.024],
        [dx*.87+s*.61*hand,h+1.19,dz*1.34-.56*c*hand,.014],
        [dx*.93+s*.77*hand,h+1.64,dz*1.41-.58*c*hand,.003]],4);
    }
    branch([[dx,h,dz,.076],[dx+.69*s,h+.43,dz-.69*c,.046],[dx+.84*s,h+1,dz-.6*c,.009]],5);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setIndex(indices);g.computeVertexNormals();
  b.add(g,'wood',undefined,true,true,true,new T.CylinderGeometry(.41,.57,2.7,7).translate(x,1.26,z));
}

// Reuse the last bays of a portico as shelter for porters. The column
// centres, their lintel and the timber repairs share a single local frame.
function porters(b:Builder,x:number,z:number,ry:number,seed:number) {
  const c=Math.cos(ry),s=Math.sin(ry),r=rng(seed), a=new Acc();
  const f=Frame.facade(x,z,c,-s,s,c);
  const local=(u:number,w:number)=>new Frame(f.p(u,0,w),f.x,f.y,f.z);
  for(const [u,h] of [[-2.23,3.92],[2.23,3.92],[4.73,1.59]]) {
    shaft(a,f,u,0,h+.32,.291,seed+Math.floor(u*31),h<3);
    b.collide(new T.CylinderGeometry(.26,.32,h+.33,8).translate(...f.p(u,h*.5,0).toArray()));
  }
  cornice(a,f,'block',4.29,0,2.7,.29,.366,seed);
  cornice(a,f,'marble',4.576,0,2.89,.139,.46,seed);
  // Ragged brick infill ending at the old pier.
  for(let j=0;j<6;j++) {
    const w=1.9-j*.22;
    box(a,j===2?'block':'brick',f,2.47+w/2,.26*j,0,w/2,.14,.34,.033,true);
  }
  b.collide(new T.BoxGeometry(1.65,.83,.7).rotateY(ry).translate(...f.p(3.27,.37,0).toArray()));
  stroke(a,'wood',[f.p(-2.31,3.2,.26),f.p(2.32,3.16,.26)],.118,.093);
  shelter(a,local(0,.24),0,3.22,4.74,1.87,seed);
  for(const sign of [-1,1]) {
    const u=sign*2.06;
    bough(a,f,[[u*1.05,-.26,2.08,.147],[u,.58,2.07,.091],[u*.973,1.55,2.17,.063],[u,2.08,2.1,.092],[u*1.04,2.67,2.12,.078],[u*1.08,3.11,2.18,.04]]);
    bough(a,f,[[u,2.05,2.1,.073],[u,2.58,1.88,.066],[u,2.89,1.53,.054],[u,3.06,1.01,.034]]);
    bough(a,f,[[u,2.05,2.1,.07],[u*.94,2.55,2.08,.055],[u*.75,2.8,2.09,.047],[u*.61,2.88,2.1,.035]]);
    b.collide(new T.BoxGeometry(.16,3,.16).translate(...f.p(u,1.34,2.09).toArray()));
  }
  trestle(a,local(-.33,1.59),r);
  b.collide(new T.BoxGeometry(2.8,.9,.93).rotateY(ry).translate(...f.p(-.33,.44,1.59).toArray()));
  fuel(a,local(1.54,1.2),0,0,.85,1.32,.94,r);
  const lamp=f.p(1.51,2.13,2.08);
  hornLantern(b,lamp.x,lamp.y,lamp.z);
  stroke(a,'wood',[f.p(-2.3,3.18,.3),f.p(-1.8,2.31,.4),f.p(2.33,3.1,.3)],.018);
  for(const j of [-1,1]) {
    for(let i=0;i<4;i++) {
      const u=-1.41+i*.43+(j===1?1.58:0);
      const y=2.38+(u+1.41)*.196;
      const len=.38+r()*.28;
      stroke(a,'wood',[f.p(u,y,.36),f.p(u+.02,y-.17,.36)],.011);
      for(let k=-2;k<=2;k++) stroke(a,k%2?'straw':'leaf',[f.p(u+.02,y-.16,.36),f.p(u+.024*k,y-.27,.36),f.p(u+.059*k,y-len+.1*r(),.29+.17*r())],.019,.043,4);
    }
  }
  a.flush(b);
}
