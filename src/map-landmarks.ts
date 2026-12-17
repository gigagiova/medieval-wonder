import { miniature } from './atlas/miniature';

// Map names are also the travel API. A miniature never changes an arrival.
const sights: Record<string,string> = {
  Ponticello:'pontesNicola', 'Sanctus Marcianus':'sancta-maria', 'Memoria Barbati':'necropolis',
  'Curtis Ducis':'curtis', 'Episcopium':'episcopium', 'Sancta Maria':'sancta-maria',
  'Sanctus Modestus':'sanctusModestus', 'Sanctus Petrus':'sanctusPetrus',
  'Sanctus Hilarius':'sanctusHilarius', 'Sanctus Petrus ad Forum':'sancta-maria',
  'Ad Caballum':'caballus', 'Turris Catenae':'turrisCatenae', 'Hortus Curtis':'hortusSophiae',
  'Castellum Aquae':'castellumAquae', 'Porticus Romanae':'quadraginta',
  'Theatrum':'theatrum', 'Amphitheatrum':'amphitheatrum', 'Balnea':'thermae', 'Thermae':'thermae', 'Sepulcrum Radichis':'casaCampi',
  'Molendinum':'molendinum', 'Nux Sacra':'nux', 'Iseum':'iseum-ruin',
  'Coemeterium Langobardorum':'necropolis', 'Forum':'forum', 'Cellarulo':'cellarulo',
  'Tugurium':'woodland', 'Medicus':'medicus', 'Sancta Sophia':'woodland',
};
export function landmark(name:string) {
  if(/^(Porta |Arcus |Posterula)/.test(name))return 'gate';
  if(name.startsWith('Pons '))return 'pontes';
  if(/^(Oratorium|Ad Sepulcra)/.test(name))return 'sancta-maria';
  if(name.startsWith('Sepulcra'))return 'triggioBurials';
  if(/^(Torre |Turris |Gradus Muri)/.test(name))return 'tower';
  return sights[name] ?? 'house';
}

export function illustrate(c:CanvasRenderingContext2D,id:string,x:number,y:number,size:number) {
  const type=id==='gate'||id==='tower'?id:id==='house'||id==='medicus'?'house':'site';
  miniature(c,{id,type},x,y+3*size,size,false);
}

// A small illuminated star sits just off the roof, leaving the paper visible.
export function gild(c:CanvasRenderingContext2D,x:number,y:number,r:number,selected:boolean) {
  c.save();
  c.translate(x+r*.7,y-r*.74);
  c.beginPath();
  for(let j=0;j<16;j++){
    const d=j%2?2.1:j%4?3.8:6;
    c.lineTo(d*Math.cos(j*Math.PI/8),d*Math.sin(j*Math.PI/8));
  }
  c.closePath();
  c.lineJoin='round';
  c.strokeStyle='#fff1b6';c.lineWidth=2.8;c.stroke();
  c.strokeStyle='#6f370e';c.lineWidth=1.5;c.stroke();
  c.fillStyle=selected?'#b93714':'#ffd249';c.fill();
  c.restore();
}
