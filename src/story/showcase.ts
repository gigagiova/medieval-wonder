import * as T from 'three';
import { t } from './copy';
import { model, type ObjectId } from './objects';

function subject(id:string,key:string,line:number):ObjectId|undefined{
  if(id==='xli'&&key!=='cold')return 'relics';
  if(id==='theatre'&&key==='mill')return 'key';
  if(id==='gold'&&key==='start'&&(line===1||line===2))return 'coin';
  if(id==='book'&&key==='start'&&line===2)return 'plan';
  if(id==='viper'&&key==='start'&&line===2)return 'chalice';
  if(id==='bridge'&&key==='start'&&line===3)return 'comb';
  if(id==='theodora'&&key==='lead'&&line<2)return 'lead';
  if(id==='doves'&&key==='start'&&line===1)return 'dove';
}

// Render only on inspection and input. Keep the scene, camera, dialogue
// controls and simulation running behind the foreground object.
export function showcase(root:HTMLElement){
  const box=document.createElement('div');
  box.className='showcase';box.hidden=true;
  const canvas=document.createElement('canvas');
  const hint=document.createElement('span');
  canvas.tabIndex=0;
  box.append(canvas,hint);root.append(box);
  let underside=false;
  let renderer:T.WebGLRenderer|undefined,current:ObjectId|undefined;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(33,1,.1,10);
  camera.position.z=4.15;
  const soft=new T.HemisphereLight(0xffe9ce,0x977050,1.1);
  scene.add(soft);
  function light(color:number,intensity:number,x:number,y:number,z:number){
    const l=new T.DirectionalLight(color,intensity);
    l.position.set(x,y,z);scene.add(l);
  }
  light(0xfff0de,3.7,-4,5,3);
  light(0xffe1ac,3.4,3,-2,1);
  light(0xd4e5ff,4,2,3,-2);
  const pivot=new T.Group();
  scene.add(pivot);
  function render(){
    if(!current||!renderer)return;
    renderer.render(scene,camera);
  }
  function turn(dx:number,dy:number){
    pivot.rotation.y+=dx;
    pivot.rotation.x=T.MathUtils.clamp(pivot.rotation.x+dy,-1.4,1.4);
    render();
  }
  let drag=-1,x=0,y=0;
  canvas.onpointerdown=e=>{
    if(drag!==-1)return;
    drag=e.pointerId;x=e.clientX;y=e.clientY;
    canvas.setPointerCapture(drag);e.stopPropagation();
  };
  canvas.onpointermove=e=>{
    if(e.pointerId!==drag)return;
    const k=5/canvas.clientWidth;
    turn((e.clientX-x)*k,(e.clientY-y)*k);x=e.clientX;y=e.clientY;
  };
  canvas.onlostpointercapture=()=>{drag=-1};
  window.addEventListener('keydown',e=>{
    if(!current || root.hidden || document.getElementById('hud')!.inert)return;
    const dx=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft');
    const dy=Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp');
    if(!dx&&!dy)return;
    e.preventDefault();e.stopImmediatePropagation();
    turn(dx*.18,dy*.14);
  },true);
  function hide(){
    box.hidden=true;
    if(!current)return;
    current=undefined;drag=-1;
    pivot.traverse(obj=>{
      if(!(obj instanceof T.Mesh))return;
      obj.geometry.dispose();
      for(const mat of [obj.material].flat()){
        mat.map?.dispose();mat.bumpMap?.dispose();mat.dispose();
      }
    });
    pivot.clear();
  }
  function show(id:string,key:string,line:number){
    const next=subject(id,key,line);
    const flip=next==='relics' && (key==='cross'||line===4);
    if(current===next){
      if(current==='relics' && flip!==underside){
        underside=flip;
        pivot.rotation.set(flip?-1.28:.98,-.1,-.04,'YXZ');
        render();
      }
      return;
    }
    hide();
    if(!next)return;
    try{
      if(!renderer){
        renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true});
        renderer.setSize(640,640,false);
        renderer.toneMapping=T.ACESFilmicToneMapping;
      }
      current=next;
      pivot.add(model(next));
      underside=flip;
      const tilt=next==='relics'?(flip?-1.28:.98):next==='chalice'?.38:-.18;
      pivot.rotation.set(tilt,-.22,-.045,'YXZ');
      const names={
        relics:t('Silver reliquary','Reliquiario d’argento'),
        key:t('Mill key','Chiave del frantoio'),coin:t('Gold coin','Moneta d’oro'),chalice:t('Chalice','Calice'),comb:t('Boxwood comb','Pettine di bosso'),
        lead:t('Lead tablet','Lamina di piombo'),plan:t('Plan','Pianta'),dove:t('Wooden dove','Colomba di legno')
      };
      const action=document.pointerLockElement?t('Arrow keys to turn','Ruota con le frecce'):t('Drag to turn','Trascina per ruotare');
      hint.textContent=names[next]+'  ·  '+action;
      canvas.setAttribute('aria-label',hint.textContent);
      box.hidden=false;
      render();
    }catch(error){
      hide();
      console.warn('Object inspection unavailable',error);
    }
  }
  return {show,hide};
}
