import { BufferGeometry, CylinderGeometry, Group, Material, Mesh, TorusGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { TRAJAN_DIMENSIONS } from './arcus-traiani-dimensions';
import { wornBox } from '../builder';

// Local +Z falls towards Triggio. The leaves swing down the grade, with the
// pivots inset far enough to clear the projecting limestone imposts.
const sacramenti = { hinge:1.9, plane:-.85, bottom:.19, head:4.56, rise:0, planks:8 };
// The city end of the barrel is clear of both large relief fields. Swing
// towards town, away from the sculpture. Keep the coffers visible above.
const aurea = { hinge:TRAJAN_DIMENSIONS.opening/2-.42, plane:TRAJAN_DIMENSIONS.depth/2-.24,
  bottom:.15, head:4.68, rise:.51, planks:10 };
type Dimensions = typeof sacramenti;
const sides = [-1,1];

// Cut the stock from individual boards in the joinery scan (arch/bench.ts).
// The UVs belong to the timber so the grain turns with it.
function timber(length:number, width:number, depth:number, seed:number) {
  const g = wornBox(length,width,depth,.019,1.1);
  const {position:p,uv} = g.attributes;
  const stripe = [113,228,346,458,573,690,805,919][seed%8];
  for (let i=0;i<p.count;i++) {
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i), t=2*x/length;
    uv.setXY(i,(stripe+79*y/width+7*z/depth)/1024,.48+.38*t+.08*Math.cos(seed));
    p.setXYZ(i,x-.014*t**5*(2*y/width)**4, y+.004*Math.sin(6*t+seed),
      z+.008*(1-t*t)*Math.sin(seed*5));
  }
  g.computeVertexNormals();
  return g;
}

function assembly(parts:BufferGeometry[], material:Material) {
  return new Mesh(mergeGeometries(parts)!,material);
}

function frame(wood:Material) {
  const {head,plane}=sacramenti;
  const parts = [timber(4.74,.32,.36,5).translate(0,head+.178,plane)];
  for(const s of sides)
    parts.push(timber(4.65,.35,.31,s+3).rotateZ(Math.PI/2).translate(s*2.17,2.27,plane));
  // A fixed grille closes the lunette. Each upright runs into the barrel.
  for(let i=-8;i<=8;i++){
    const x=i*.259, end=5+Math.sqrt(2.27**2-x*x)+.075;
    parts.push(timber(end-4.85,.156,.14,i+11).rotateZ(Math.PI/2).translate(x,(end+4.85)/2,plane));
  }
  for(const s of sides)
    parts.push(timber(2.61,.16,.13,6+s).rotateZ(-s*.81).translate(.91*s,5.75,plane-.117));
  return assembly(parts,wood);
}

// A pair of standing oak jambs with sockets let into the stone returns.
// The pins bear on the straps below each rotating hinge barrel.
function aureaFrame(wood:Material, iron:Material) {
  const posts:BufferGeometry[]=[], sockets:BufferGeometry[]=[];
  const {hinge,plane,head}=aurea;
  for(const s of sides) {
    const x=s*(hinge+.28);
    posts.push(timber(head+.26,.32,.36,17+s).rotateZ(Math.PI/2).translate(x,head/2,plane));
    for (const y of [.59,2.32,4.18]){
      sockets.push(wornBox(.49,.103,.14,.016,.6).translate(s*(hinge+.22),y-.149,plane),
        new CylinderGeometry(.091,.097,.105,10).translate(s*hinge,y-.149,plane),
        wornBox(.35,.114,.39,.018,.55).translate(x,y-.149,plane));
    }
    for (const y of [.25,head-.05]) sockets.push(wornBox(.37,.15,.406,.019,.55).translate(x,y,plane));
  }
  const mount = new Group();
  mount.add(assembly(posts,wood),assembly(sockets,iron));
  return mount;
}

function leaf(s:number, wood:Material, iron:Material, size:Dimensions) {
  const {hinge,plane,bottom,head,planks,rise}=size;
  const reach=hinge-sacramenti.hinge;
  const boards:BufferGeometry[]=[], fittings:BufferGeometry[]=[];
  const pivot=new Group();
  pivot.position.set(s*hinge,0,plane);
  // Stagger the joints and slightly vary each board's foot and crown.
  const edge=(i:number)=>-.083+i*(hinge+.08)/planks+(i>0&&i<planks?.028*Math.sin(3*i+s):0);
  for(let i=0;i<planks;i++) {
    const x=-s*(edge(i)+edge(i+1))/2;
    const foot=bottom+.009*Math.cos(i*7+s), top=head+.005*Math.sin(i+s);
    const board=timber(top-foot,edge(i+1)-edge(i)+.001,.172,12+3*i+s)
      .rotateZ(Math.PI/2).translate(x,(foot+top)/2,.004*Math.sin(5*i+s));
    if (rise) {
      // Cut the shoulders as one shallow bow across both leaves.
      const p=board.attributes.position;
      for(let j=0;j<p.count;j++) {
        const u=1+s*p.getX(j)/hinge;
        p.setY(j,p.getY(j)+rise*(1-u*u)*(p.getY(j)-foot)/(top-foot));
      }
      board.computeVertexNormals();
    }
    boards.push(board);
  }
  // Cross rails on the Forum side and forged straps on the outer face.
  for(const [i,y] of [.59,2.32,4.18].entries()){
    boards.push(timber(1.94+reach,.205,.125,4+i+s).translate(-s*(.9+reach/2),y,-.134));
    const span=(i===1?1.31:1.72)+reach;
    const band=wornBox(span,.13,.032,.009,.62);
    const p=band.attributes.position;
    for(let j=0;j<p.count;j++)p.setY(j,p.getY(j)*(.88+.65*s*p.getX(j)/span));
    band.computeVertexNormals();
    fittings.push(band.translate(-s*(span/2-.044),y,.094),
      new CylinderGeometry(.113,.113,.21,10).translate(0,y,0));
    for(let j=0;j<5;j++) {
      const x=-s*(.12+(span-.24)*j/4);
      fittings.push(new CylinderGeometry(.024,.032,.023,7).rotateX(Math.PI/2).translate(x,y,.118));
    }
  }
  for(const [i,lo,hi] of [[0,.69,2.22],[1,2.42,4.08]]){
    boards.push(timber(Math.hypot(1.61+reach,hi-lo),.148,.11,i+2+s)
      .rotateZ(-s*Math.atan2(hi-lo,1.61+reach)).translate(-s*(.91+reach/2),(lo+hi)/2,-.135));
  }
  for(const face of sides){
    const x=-s*(1.59+reach);
    fittings.push(wornBox(.153,.223,.034,.012,.5).translate(x,1.43,face*.095),
      new CylinderGeometry(.044,.046,.094,8).rotateX(Math.PI/2).translate(x,1.47,face*.139),
      new TorusGeometry(.115,.019,6,18).translate(x,1.35,face*.155));
  }
  pivot.add(assembly(boards,wood),assembly(fittings,iron));
  return pivot;
}

export function sacramentiDoors(site:Group, wood:Material, iron:Material) {
  return swingingGate(site,wood,iron,sacramenti,frame(wood));
}

export function aureaDoors(site:Group, wood:Material, iron:Material) {
  return swingingGate(site,wood,iron,aurea,aureaFrame(wood,iron));
}

function swingingGate(site:Group, wood:Material, iron:Material, size:Dimensions, mount:Group|Mesh) {
  const {hinge,plane}=size;
  const gate=new Group(), leaves=sides.map(s=>leaf(s,wood,iron,size));
  gate.name=size===aurea ? 'Porta Aurea' : 'Arcus Sacramenti';
  gate.add(mount,...leaves);
  site.add(gate);
  site.updateWorldMatrix(true,false);
  const local=new Vector3(), inverse=site.matrixWorld.clone().invert();
  let progress=1, opening=true, traffic=false;
  function pose(){
    const angle=Math.PI*.5*progress*progress*(3-2*progress);
    for(let i=0;i<2;i++)leaves[i].rotation.y=sides[i]*angle;
    return angle;
  }
  // Distant approaches skip the animation update. Start with both leaves
  // against the jambs even before the player reaches the gate.
  pose();
  const inSweep=(q:Vector3)=>Math.abs(q.x)<hinge+.42 && q.z>plane-.6 && q.z<plane+hinge+.58;
  function action(pos:Vector3,yaw:number) {
    const q=local.copy(pos).applyMatrix4(inverse);
    if(q.y<0 || q.y>4 || Math.abs(q.x)>hinge+.08 || Math.abs(q.z-plane)>3.9 ||
       (q.z-plane)*Math.cos(yaw-site.rotation.y)<=0 || traffic) return null;
    if(progress===0) return 'open';
    if(progress===1 && !inSweep(q)) return 'close';
    return null;
  }
  function toggle(pos:Vector3,yaw:number){
    const next=action(pos,yaw);
    if(next)opening=next==='open';
  }
  function update(dt:number,pos:Vector3,people:()=>Vector3[]) {
    const distance=pos.distanceToSquared(site.position);
    gate.visible=distance<120*120;
    if(distance>25*25 && progress===Number(opening))return;
    // Allow passing pedestrians to use the same gate. A posted guard
    // stands outside the central lane. Never close on a traveller.
    traffic=people().some(p=>{
      const q=local.copy(p).applyMatrix4(inverse);
      return Math.abs(q.x)<hinge-.3 && Math.abs(q.z-plane)<hinge+1.2 && Math.abs(q.y)<1.2;
    });
    const q=local.copy(pos).applyMatrix4(inverse);
    const nearby=q.y>0 && q.y<6 && Math.abs(q.z-plane)<hinge+1.1 && Math.abs(q.x)<hinge+.5;
    if(traffic || (progress>0 && nearby && inSweep(q)))opening=true;
    progress=Math.min(1,Math.max(0,progress+(opening?1:-1)*dt/1.65));
    const angle=pose();
    if(!nearby)return;
    // Nearest point on each swinging leaf in the registered arch frame.
    // Inflate by a walking capsule plus the door thickness and fittings.
    for(const s of sides){
      const dx=-s*Math.cos(angle), dz=Math.sin(angle);
      const u=Math.max(0,Math.min(hinge,(q.x-s*hinge)*dx+(q.z-plane)*dz));
      const x=q.x-s*hinge-u*dx, z=q.z-plane-u*dz, d=Math.hypot(x,z);
      if(d>=.52)continue;
      // A leaf coming towards us must carry us down the road. Sliding
      // along its normal would wedge us against the pier. Intersect the
      // downhill line at this x with the inflated face or its round end.
      if(opening && progress<1 && z>=0){
        const h=hinge-s*q.x, cos=Math.cos(angle);
        const tip=h-hinge*cos;
        q.z=plane+(tip<=-.52*dz ? (.52+h*dz)/cos
          : hinge*dz+Math.sqrt(Math.max(0,.52**2-tip**2)));
      }
      else if(d<1e-6){ q.x-=s*dz*.52; q.z+=Math.cos(angle)*.52; }
      else { q.x+=x*(.52/d-1); q.z+=z*(.52/d-1); }
      pos.copy(q).applyMatrix4(site.matrixWorld);
    }
  }
  return {update,action,toggle};
}


// One interaction prompt and the same keyboard/touch priority at either arch.
export function archDoors(sacra:Group, trajan:Group, wood:Material, iron:Material) {
  const first=sacramentiDoors(sacra,wood,iron), second=aureaDoors(trajan,wood,iron);
  return {
    action(pos:Vector3,yaw:number) { return first.action(pos,yaw) ?? second.action(pos,yaw); },
    toggle(pos:Vector3,yaw:number) {
      if (first.action(pos,yaw)) first.toggle(pos,yaw);
      else second.toggle(pos,yaw);
    },
    update(dt:number,pos:Vector3,people:()=>Vector3[]) {
      first.update(dt,pos,people);
      second.update(dt,pos,people);
    },
  };
}
