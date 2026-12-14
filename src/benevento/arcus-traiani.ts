import { traianaYard } from './traiana-yard';
import * as THREE from 'three';
import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js';
import fontData from 'three/examples/fonts/optimer_regular.typeface.json';
import { Builder } from '../builder';
import { arcadeGeo } from '../shapes';
import { brazier, torch } from '../lights';
import { markReadable } from './readables';
import type { MatName } from '../materials';
import { AUREA_WALK, TRAJAN_DIMENSIONS } from './arcus-traiani-dimensions';
export { TRAJAN_DIMENSIONS } from './arcus-traiani-dimensions';

// Architectural proportions are centralized for the adjoining curtain walls.
// Local x crosses the facade; local z runs through the single passage.

/** Benevento's Arch of Trajan: pilasters and relief registers, not round columns. */
export function arcusTraiani(b: Builder) {
  const { coreWidth: W, depth: D, opening: OW, spring: SP } = TRAJAN_DIMENSIONS;
  const matrix = new THREE.Matrix4(), rotation = new THREE.Quaternion();
  let panelFrame: THREE.Matrix4 | null = null;
  const add = (g: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, m: MatName = 'carvedMarble', collide = false) => {
    rotation.setFromEuler(new THREE.Euler(rx, ry, rz));
    matrix.compose(new THREE.Vector3(x, y, z), rotation, new THREE.Vector3(1, 1, 1));
    if (panelFrame) matrix.premultiply(panelFrame);

    b.add(g, m, matrix, collide, true, true);
    g.dispose();
  };
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, collide = false, rz = 0, ry = 0, m: MatName = 'carvedMarble') => add(new THREE.BoxGeometry(w, h, d), x, y + h / 2, z, 0, ry, rz, m, collide);
  // Sheet of carved marble. Consecutive profiles share the vertices of
  // their joint, with the hidden back left open against the core.
  type Point=[number,number,number];
  const sheet=(nx:number,ny:number,point:(i:number,j:number)=>Point,reverse=false,opening?:(i:number,j:number)=>boolean)=>{
    const xyz:number[]=[],idx:number[]=[];
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const [x,y,z]=point(i,j);
      const wear=.009*Math.sin(6*x+2*y+z)+.006*Math.sin(13*y+3*x+z);
      xyz.push(x+.012*Math.sin(y*2.3+x),y+wear,z+.013*Math.cos(3*x+y*2.4));
      if(!i||!j||opening?.(i,j))continue;
      const d=j*(nx+1)+i,a=d-nx-2,b=a+1,c=d-1;
      if(reverse)idx.push(a,d,b,a,c,d);else idx.push(a,b,d,a,d,c);
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
    g.setIndex(idx);
    g.computeVertexNormals();
    add(g,0,0,0);
  };
  const mould=(cx:number,z:number,face:number,profile:number[][],steps:number)=>{
    sheet(steps,profile.length-1,(i,j)=>{
      const [y,w,d]=profile[j],t=2*i/steps-1, q=Math.max(0,Math.abs(t)-.83)/.17;
      return [cx+w*t,y,z+face*(d-(d+.078)*q*q*q)];
    },face<0);
  };
  const {floor,ceiling,half}=AUREA_WALK;
  add(arcadeGeo(W, floor, D, 1, OW, SP), 0, 0, 0, 0, 0, 0, 'carvedMarble', true);

  // Panel borders surround recessed fields; the licensed photographic relief
  // attachment supplies narrative scenes without primitive figure stand-ins.
  const panel = (cx: number, y: number, z: number, w: number, h: number, face: number) => {
    // Return the inner lip into the edge of the photographic field.
    const profile=[[.082,-.091],[.055,.052],[.012,.12],[-.041,.103],[-.058,.038]];
    sheet(24,profile.length-1,(i,j)=>{
      const [d,depth]=profile[j],angle=i*Math.PI/12;
      const curve=(v:number)=>Math.abs(v)<1e-6?0:Math.sign(v)*Math.pow(Math.abs(v),.17);
      return [cx+(w/2+d)*curve(Math.cos(angle)),y+(h/2+d)*curve(Math.sin(angle)),z+face*depth];
    },face<0);
  };

  for (const face of [-1, 1]) {
    const z = face * (D / 2 + 0.045);
    for (const side of [-1, 1]) {
      const cx = side * 4.42;
      // Broad continuous plinth below the narrative registers.
      mould(cx,z,face,[[.01,1.83,.19],[.14,1.84,.25],[.23,1.79,.214],[.32,1.74,.147],
        [.94,1.731,.154],[1.8,1.72,.147],[1.93,1.78,.182],[1.98,1.83,.255],
        [2.052,1.84,.25],[2.09,1.85,-.057]],16);
      panel(cx, 2.42, z + face * 0.08, 2.24, 2.58, face);
      panel(cx, 6.02, z + face * 0.08, 2.24, 2.65, face);
      // Narrow intermediate register aligns with the impost of the arch.
      box(2.24,.48,.12,cx,5.23,z+face*.078);
      panel(cx, 5.23, z + face * 0.08, 2.24, 0.48, face);
      for (const x of [side * 2.96, side * 5.89]) {
        // A fluted face with a small entasis, worn shoulders and one foot.
        const shaft=[[2.046,.352,.18],[2.12,.357,.258],[2.195,.318,.235],[2.25,.296,.184],
          [2.42,.284,.176],[4.48,.309,.171],[6.59,.281,.173],[8.72,.273,.16],[8.856,.31,.208],[8.93,.338,.19]];
        sheet(22,shaft.length-1,(i,j)=>{
          const [h,r,d]=shaft[j],u=i/11-1;
          const groove=j>2&&j<8?.024*Math.cos(i*Math.PI*.5):0;
          return [x+u*r,h,z+face*(i===0||i===22?-.079:d+groove-.034*u*u)];
        },face<0);
      }
    }
    // One profiled, hand-worn archivolt with an inset groove.
    const roll=[[0,-.056],[.018,.124],[.059,.178],[.11,.117],[.139,.099],[.19,.124],[.245,.094],
      [.289,.121],[.32,.06],[.367,.101],[.444,-.066]];
    sheet(48,roll.length-1,(i,j)=>{
      const t=i*Math.PI/48,[offset,depth]=roll[j];
      const r=OW/2+offset+.026*Math.sin(7*t+face)*Math.sin(t);
      return [r*Math.cos(t),SP+r*Math.sin(t),z+face*depth];
    },face>0);
    for (const side of [-1, 1]) {
      box(0.48, SP, 0.17, side * (OW / 2 + 0.24), 0, z + face * 0.04);
      box(0.74, 0.17, 0.35, side * (OW / 2 + 0.28), SP - 0.16, z + face * 0.08);
    }
    // Spandrels, capitals, procession and keystone share a continuous
    // photo-derived surface, attached by addTrajanReliefs.
    // Attic: broad central inscription flanked by narrative reliefs.
    panel(-4.72, 12.21, z - face * 0.06, 2.20, 2.65, face);
    panel(4.72, 12.21, z - face * 0.06, 2.20, 2.65, face);
    for (const x of [-3.44, 3.44]) box(0.20, 2.78, 0.2, x, 12.15, z);
    box(6.65, 2.67, 0.06, 0, 12.23, z - face * 0.10);
    for (const y of [12.15, 14.91]) box(6.95, 0.12, 0.18, 0, y, z);
  }

  // Architrave, low processional frieze and strongly projecting cornice.
  // Single exterior profile from cornice to attic. The relief band
  // and upper ledge meet at 11.25 m. No internal horizontal partitions.
  const course=[[9.92,6.31,3.01],[10.26,6.32,3.04],[floor,6.31,3.03],[11.12,6.29,3.024],[11.248,6.38,3.16],
    [11.32,6.56,3.33],[11.51,6.68,3.351],[11.56,6.65,3.32],[11.71,6.26,2.912],
    [ceiling,6.288,2.908],[15.1,6.267,2.91],[15.17,6.41,3.04],[15.293,6.51,3.097],
    [15.362,6.614,3.212],[15.511,6.698,3.278],[15.6,6.65,3.24]];
  sheet(40,course.length-1,(i,j)=>{
    const [y,w,d]=course[j];
    const side=Math.floor(i/10)%4,t=(i%10)/5-1;
    const z=d*[1,-t,-1,t][side];
    // Keep the original mouldings on the two long faces. Only the
    // centre of each narrow end opens onto the wall walk.
    return [w*[t,1,-t,-1][side],y,side%2 && Math.abs(i%10-5)===1 ? Math.sign(z)*half : z];
  },false,(i,j)=>course[j][0]>floor && course[j][0]<=ceiling &&
    (i===15||i===16||i===35||i===36));
  sheet(10,4,(i,j)=>[(i-5)*1.33,15.6,(2-j)*1.62]);
  // Follow the actual projecting profile into the reveals. One continuous
  // lining and a solid ceiling, with the Roman crown itself as the floor.
  const entry=course.filter(([h])=>h>=floor && h<=ceiling);
  for(const side of [-1,1]){
    sheet(16,entry.length-1,(i,j)=>[(i/8-1)*entry[j][1],entry[j][0],side*half],side>0);
    b.collide(new THREE.BoxGeometry(W,ceiling-floor,D/2-half)
      .translate(0,(floor+ceiling)/2,side*(half+D/2)/2));
  }
  sheet(16,2,(i,j)=>[(i/8-1)*entry.at(-1)![1],ceiling,(j-1)*half]);
  b.collide(new THREE.BoxGeometry(W,TRAJAN_DIMENSIONS.height-ceiling,D)
    .translate(0,(TRAJAN_DIMENSIONS.height+ceiling)/2,0));

  // Barrel-vault coffers: moulded rims follow the actual curved intrados.
  // The two large passage-wall relief fields are part of the monument too.
  for (const side of [-1, 1]) {
    panelFrame = new THREE.Matrix4().makeRotationY(-side * Math.PI / 2);
    panelFrame.setPosition(side * (OW / 2 - 0.035), 0, 0);
    panel(0, 2.1, 0, 4.5, 2.8, 1);
  }
  panelFrame = null;
  const radius = OW / 2 - 0.025;
  for (let j = 0; j < 5; j++) for (let i = 0; i < 9; i++) {
    const a = (i + 0.5) * Math.PI / 9, z = -2.40 + j * 1.20;
    const profile=[[1,.042],[.92,-.055],[.74,-.094],[.65,-.068],[.58,-.028],[.38,-.013],[.19,-.059],[0,-.089]];
    sheet(12,profile.length-1,(k,l)=>{
      const [extent,step]=profile[l],q=k*Math.PI/6;
      const edge=(v:number)=>Math.sign(v)*Math.pow(Math.abs(v),.36);
      const angle=a+extent*.151*edge(Math.cos(q));
      const r=radius+step+(l>=4?.017*Math.cos(6*q):0);
      return [r*Math.cos(angle),SP+r*Math.sin(angle),z+.557*extent*edge(Math.sin(q))];
    },true);
  }

  // The extant dedication (CIL IX1558), shared across the two attic faces.
  // Vector lettering avoids another texture set and is merged into stone draws.
  const font = new FontLoader().parse(fontData);
  const lines = ['IMP CAESARI DIVI NERVAE FILIO', 'NERVAE TRAIANO OPTIMO AVG', 'GERMANICO DACICO PONTIF MAX TRIBVNIC', 'POTEST XVIII IMP VII COS VI P P', 'FORTISSIMO PRINCIPI SENATVS P Q R'];
  for (let row = 0; row < lines.length; row++) {
    const g = new THREE.ShapeGeometry(font.generateShapes(lines[row], 0.235), 2);
    g.computeBoundingBox(); const bb = g.boundingBox!;
    g.translate(-(bb.min.x + bb.max.x) / 2, 0, 0);
    const scale = Math.min(1, 6.1 / (bb.max.x - bb.min.x)); g.scale(scale, 1, 1);
    for (const face of [-1, 1]) add(g.clone(), 0, 14.47 - row * 0.43, face * (D / 2 + 0.01), 0, face < 0 ? Math.PI : 0, 0, 'slab');
    g.dispose();
  }
  markReadable('arcusInscriptio', 0, 13.5, -D / 2 - 0.2);
  markReadable('arcusInscriptio', 0, 13.5, D / 2 + 0.2);
  // A watch fire on the inner side of the arch. Keep the passage open.
  brazier(b, 2.55, 4.55);
  brazier(b, -3.05, -6.0);
  torch(b, OW/2, 2.72, 1.7, -Math.PI/2);
  torch(b, -W / 2 - 0.1, 3.2, -D / 2 + 0.6, -Math.PI / 2);
  traianaYard(b);
  markReadable('sesualdus', W / 2 + 0.2, 1.6, -D / 2 - 0.3);
}
