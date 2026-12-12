import * as T from 'three';
import { rng, type Builder } from '../builder';
import { Acc, Frame, box, voussoirs, withStream } from '../arch/kit';
import { cart, jar } from '../arch/dress';
import { ruinGeo } from '../shapes';
import { torch } from '../lights';

// A hypothetical place for setting down a load on the Via Traiana.
// Local +z runs into town and the axis x=0 remains clear through the gate.
export function traianaYard(b: Builder) {
  const acc = new Acc(), r = rng(7483);
  withStream(9438, () => {
    const bay = (x: number, z: number, width: number, height: number, yaw: number, opening: number) => {
      const c = Math.cos(yaw), s = Math.sin(yaw);
      const f = Frame.facade(x,z,c,-s,s,c);
      const spring = 2.05;
      b.geo('brick',ruinGeo(width,height,.78,.49,opening,spring),x,-.24,z,yaw,true,0,0,true);
      if (opening) {
        voussoirs(acc,'brick',f,0,spring-.24,opening/2-.04,opening/2+.29,-.46,.46,0,Math.PI,.18);
        for (const sign of [-1,1]) {
          box(acc,'marble',f,sign*(opening/2+.33),spring-.27,0,.38,.086,.49,.025);
          box(acc,'block',f,sign*(opening/2+.33),.21,0,.38,.24,.46,.025);
        }
      }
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
      box(acc,'block',f,x,.12,z,.57,.21,.57,.05);
      for (const [top,base,y,H] of [[.43,.49,.39,.19],[.39,.41,.53,.13],[.29,.35,.56+h/2,h]]) {
        const g=new T.CylinderGeometry(top,base,H,12);
        const a=g.attributes.position;
        if (H===h) for(let k=0;k<a.count;k++) {
          if(a.getY(k)>0) a.setY(k,H*.5+a.getX(k)*.51+.052*Math.sin(13*a.getZ(k)));
        }
        g.computeVertexNormals();
        b.geo('marble',g,x,y,z,0,H===h,0,0,true);
      }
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
    acc.flush(b);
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
    const path=knots.map(([dx,y,dz])=>new T.Vector3(x+side*dx,y,z+dz));
    let u=new T.Vector3(0,0,1);
    for(let j=0;j<path.length;j++) {
      const tangent = path[Math.min(path.length-1,j+1)].clone().sub(path[Math.max(j-1,0)]).normalize();
      const v=new T.Vector3().crossVectors(tangent,u).normalize();
      u.crossVectors(v,tangent).normalize();
      const base=positions.length/3;
      for(let i=0;i<sides;i++) {
        const a=i*2*Math.PI/sides+.22*j;
        const radius=knots[j][3]*(.89+r()*.22);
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
    branch([[dx,h,dz,.076],[dx+.69*s,h+.43,dz-.69*c,.046],[dx+.84*s,h+1,dz-.6*c,.009]],5);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setIndex(indices);g.computeVertexNormals();
  b.add(g,'wood',undefined,true,true,true,new T.CylinderGeometry(.41,.57,2.7,7).translate(x,1.26,z));
}
