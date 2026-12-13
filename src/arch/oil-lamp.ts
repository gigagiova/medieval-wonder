import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { DETAIL, type Builder } from '../builder';
import { fastTerrain, field, toWorldXZ } from '../displace';

// Portable cast lamp and wrought suspension, in metres. The forward (+z)
// quarter of the reservoir is drawn out into the nozzle in the same skin.
const pi=Math.PI;
const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
const wick=v(0,.033,.137);
function casting(far:boolean, wall:boolean, standing=false){
  const bronze:T.BufferGeometry[]=[], iron:T.BufferGeometry[]=[];
  const n=far?10:16;
  const pts:number[]=[], indices:number[]=[];
  const profile=[
    [0,-.075,0],[.047,-.075,0],[.043,-.063,0],[.079,-.046,.018],
    [.094,-.016,.062],[.091,.004,.074],[.071,.015,.072],
    [.043,.022,.01],[.034,.035,0],[.024,.034,0],[.023,.016,0],[0,.011,0]
  ];
  for(const [j,[r,y,lip]] of profile.entries())for(let k=0;k<n;k++){
    const a=2*pi*k/n;
    const tip=Math.max(0,Math.cos(a))**8;
    const rr=r*(1+.022*Math.sin(3*a)+.011*Math.sin(j+a*5));
    pts.push(rr*Math.sin(a),y+.0014*Math.sin(a*2)+lip*.17*tip,rr*Math.cos(a)+lip*tip);
    if(!j)continue;
    const i=j*n+k, q=j*n+(k+1)%n;
    if(j>1)indices.push(i-n,q-n,i);
    if(j<profile.length-1)indices.push(i,q-n,q);
  }
  const body=new T.BufferGeometry();
  body.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  body.setIndex(indices);
  body.computeVertexNormals();
  bronze.push(body);
  const wire=(group:T.BufferGeometry[],p:T.Vector3[],r:number,steps:number)=>{
    const g=new T.TubeGeometry(new T.CatmullRomCurve3(p),far?Math.max(2,steps>>1):steps,r,far?3:5);
    g.deleteAttribute('uv');
    group.push(g);
  };
  // Raised loop handle and rolled filling lip.
  wire(bronze,[v(0,-.034,-.076),v(0,.013,-.133),v(0,.065,-.102),v(0,.026,-.048),v(0,.01,-.052)],.011,10);
  wire(iron,[v(0,.013,.134),wick],.009,2);
  if(standing)return {bronze:mergeGeometries(bronze)!,iron:mergeGeometries(iron)!};
  for(let j=0;j<3;j++){
    const a=(j+.5)*2*pi/3;
    const at=(r:number,y:number)=>v(Math.sin(a)*r,y,Math.cos(a)*r);
    if(!far)wire(bronze,[at(.084,-.019),at(.099,.017),at(.087,.034),at(.069,.008)],.006,6);
    wire(iron,[at(.087,far?-.008:.021),at(.061,.174),at(.006,.47),at(0,.497)],.0049,4);
  }
  // Forged eye. The hook and eye cross each other in perpendicular planes.
  wire(bronze,Array.from({length:11},(_,i)=>v(.031*Math.sin(i*pi/5),.538-.047*Math.cos(i*pi/5),0)),.007,10);
  if(wall){
    wire(iron,[v(0,.727,-.85),v(0,.733,-.37),v(0,.761,-.105),
      v(0,.728,.003),v(0,.632,.055),v(0,.58,.013),v(0,.596,-.036),v(0,.631,-.035)],.015,16);
    wire(iron,[v(0,.484,-.84),v(0,.49,-.401),v(0,.55,-.31),v(0,.688,-.251),v(0,.75,-.162)],.012,8);
  }else{
    wire(iron,[v(0,.82,0),v(0,.641,0),v(0,.591,.025),v(0,.581,-.01),v(0,.616,-.026)],.009,7);
  }
  return {bronze:mergeGeometries(bronze)!,iron:mergeGeometries(iron)!};
}

const cache=new Map<number,ReturnType<typeof casting>>();
export function suspendedOil(b:Builder,x:number,y:number,z:number,yaw:number,wall:boolean,under=false,bright=false){
  if(b.mode==='collide')return;
  const key=Number(wall)*2+Number(DETAIL.mid);
  if(!cache.has(key))cache.set(key,casting(DETAIL.mid,wall));
  const lamp=cache.get(key)!;
  // One rigid transform for the wall pin, vessel, suspension and flame.
  // Sample the height on the supporting wall, even over a steep street.
  const origin=v(x,y,z).add(field(x,y+.73,z,'stone',v(0,0,0)));
  const world=toWorldXZ(origin.x,origin.z,[0,0]);
  const previous=b.absY;
  b.absY=previous??fastTerrain(world[0],world[1]);
  try{
    const reach=wall?.49:0;
    const m=new T.Matrix4().makeRotationY(yaw).setPosition(
      origin.x+Math.sin(yaw)*reach,origin.y,origin.z+Math.cos(yaw)*reach);
    b.add(lamp.bronze,'bronze',m,false,true,true);
    b.add(lamp.iron,'iron',m,false,true,true);
    const fire=wick.clone().applyMatrix4(m);
    const [X,Z]=toWorldXZ(fire.x,fire.z,[0,0]);
    b.lamp('lantern',fire,under,'oil',bright?1.55:1.23);
    const flame=b.flames.at(-1)!, light=b.lamps.at(-1)!;
    flame.pos.set(X,b.absY+fire.y,Z);
    light.pos.copy(flame.pos);
    light.pos.y+=.092;
    if(bright)light.intensity=.8;
  }finally{b.absY=previous;}
}

// A small clay vessel from the same profile without the suspension.
// Put its foot, handle, wick and fire in one frame on the supporting stone.
export function standingOil(b:Builder,x:number,y:number,z:number,yaw:number,brightness:number){
  if(b.mode==='collide')return;
  if(!cache.has(4))cache.set(4,casting(false,false,true));
  const lamp=cache.get(4)!;
  const origin=v(x,y,z).add(field(x,y,z,'stone',v(0,0,0)));
  const scale=.77;
  const m=new T.Matrix4().makeRotationY(yaw).scale(v(scale,scale,scale))
    .setPosition(origin.x,origin.y+.073*scale,origin.z);
  const previous=b.absY;
  const world=toWorldXZ(origin.x,origin.z,[0,0]);
  b.absY=previous??fastTerrain(world[0],world[1]);
  try {
    b.add(lamp.bronze,'clay',m,false,true,true);
    b.add(lamp.iron,'charcoal',m,false,true,true);
    const fire=wick.clone().applyMatrix4(m);
    const [X,Z]=toWorldXZ(fire.x,fire.z,[0,0]);
    if(brightness) b.lamp('oil',fire);
    else b.flame('oil',fire,.72);
    const flame=b.flames.at(-1)!;
    flame.pos.set(X,b.absY+fire.y,Z);
    if(brightness){
      const light=b.lamps.at(-1)!;
      light.pos.copy(flame.pos);
      light.pos.y+=.079;
      light.intensity*=brightness;
    }
  } finally { b.absY=previous; }
}
