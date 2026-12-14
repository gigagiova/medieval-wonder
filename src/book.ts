import * as T from 'three';
import { binding, scroll } from './binding';
import { clearObject, foreground } from './foreground';
import { t } from './story/copy';

interface Reading {
  title: string;
  first: number;
  count: number;
  description: string;
  original?: { text:string; lang:string };
  paint: (index:number, ctx:CanvasRenderingContext2D, face:boolean) => void | Promise<void>;
  coin?: boolean;
  scroll?: boolean;
  close: () => void;
}

// Lay the text out in flat leaf coordinates, then wrap both textures onto
// the curved book. Only changes of spread require fresh lettering.
export function openBook(reading: Reading) {
  const root = document.createElement('dialog');
  root.className = 'reading';
  root.setAttribute('aria-label',reading.title);
  const roll=reading.scroll;
  const closeLabel=roll ? t('Close the scroll','Chiudi la pergamena') : t('Close the book','Chiudi il libro');
  root.innerHTML = `
    <div class="stage"></div>
    <button type="button" class="close" aria-label="${closeLabel}">×</button>
    <p class="accessible"></p>
    <nav>
      <button type="button" class="prev" aria-label="${t('Previous page','Pagina precedente')}">‹</button>
      <button type="button" class="view" aria-live="polite"></button>
      <button type="button" class="next" aria-label="${t('Next page','Pagina successiva')}">›</button>
    </nav>
    <button type="button" class="turn"></button>`;
  const description=root.querySelector('p')!;
  if(reading.original) {
    root.id='lorecard';
    root.classList.add('open');
    const source=document.createElement('span');
    source.lang=reading.original.lang;
    source.dir=source.lang==='he'?'rtl':'ltr';
    source.textContent=reading.original.text;
    const note=document.createElement('span');
    note.lang='it';
    note.textContent=reading.description;
    description.append(source,' ',note);
  } else {
    description.textContent=reading.description;
  }
  const stage=root.querySelector<HTMLElement>('.stage')!;
  const [close,prev,view,next,coin]=root.querySelectorAll('button');
  const renderer=foreground();
  const canvas=renderer.domElement;
  renderer.toneMapping=T.NoToneMapping;
  stage.append(canvas);
  document.body.append(root);
  if (document.pointerLockElement) document.exitPointerLock();
  root.showModal();
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(30,1,.1,20);
  const {book,pages}=roll ? scroll() : binding();
  scene.add(book,new T.HemisphereLight(0xfff4e6,0xe9d7be,1.18));
  function light(hex:number,intensity:number,x:number,y:number,z:number) {
    const l=new T.DirectionalLight(hex,intensity);
    l.position.set(x,y,z);
    scene.add(l);
  }
  light(0xfff1d8,2.48,-4,4,5);
  light(0xffe3bc,.84,4,-1,3);
  light(0xffdcab,2.8,1,2,-4);

  const initial=new T.Euler(roll ? -.37 : -.58,roll ? -.26 : -.48,-.065,'YXZ');
  let spread=2*Math.floor(Math.max(0,Math.min(reading.first,reading.count-1))/2);
  let focus=-1, face=false, frame=0, generation=0, moved=false;
  let limit=0, units=0;
  function render() {
    if (pages[0].material.map) renderer.render(scene,camera);
  }
  function redraw() {
    if (!frame) frame=requestAnimationFrame(()=>{frame=0; render();});
  }
  function pan(pixels:number) {
    book.position.y=T.MathUtils.clamp(book.position.y+pixels*units,-limit,limit);
    redraw();
  }
  function fit() {
    const w=stage.clientWidth, h=stage.clientHeight;
    if (!w || !h) return;
    // Bound the transparent framebuffer independently of the phone DPR.
    const scale=Math.min(Math.max(1.5,devicePixelRatio),1600/Math.max(w,h));
    const rw=Math.round(w*scale), rh=Math.round(h*scale);
    if(canvas.width!==rw || canvas.height!==rh) renderer.setSize(rw,rh,false);
    camera.aspect=w/h;
    camera.position.z=4.7;
    const width=focus<0 ? (roll ? 2.8 : 2.53) : 1.14;
    // A long page should remain legible even on a short landscape phone.
    const height=focus<0 ? (roll ? 2.13 : 1.91) : Math.min(1.56,h/420);
    const span=Math.max(height,width/camera.aspect);
    units=span/h;
    limit=Math.max(0,(1.56-span)/2);
    book.position.y=-limit;
    camera.fov=2*Math.atan(span/(2*camera.position.z))*180/Math.PI;
    camera.updateProjectionMatrix();
    render();
  }
  function controls() {
    prev.hidden=next.hidden=focus<0 && reading.count<=2;
    prev.disabled=spread+Math.max(0,focus)===0;
    next.disabled=spread+(focus<0?2:focus+1)>=reading.count;
    const hint=moved ? t('Reset view','Raddrizza') : focus<0 ?
      t('Drag to turn · Tap to read','Trascina per ruotare · Tocca per leggere') :
      roll ? t('Whole scroll','Pergamena intera') : t('Whole book','Libro intero');
    view.textContent=hint;
    coin.hidden=!reading.coin;
    coin.textContent=face?t('Turn to the bull','Mostra il toro'):t('Turn to Apollo','Mostra Apollo');
  }
  async function paint() {
    const id=++generation;
    const maps=await Promise.all(pages.map(async (_,i)=>{
      const paper=document.createElement('canvas');
      paper.width=800; paper.height=1104;
      const c=paper.getContext('2d')!;
      await reading.paint(spread+i,c,face);
      return paper;
    }));
    if (id!==generation) return;
    pages.forEach((page,i)=>{
      const map=new T.CanvasTexture(maps[i]);
      map.colorSpace=T.SRGBColorSpace;
      map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
      page.material.map?.dispose();
      page.material.map=map;
      page.material.needsUpdate=true;
    });
    render();
  }
  function pose(leaf:number) {
    focus=leaf; moved=false;
    book.position.x=leaf<0 ? 0 : leaf===0 ? .5 : -.5;
    if (leaf<0) book.rotation.copy(initial);
    else book.rotation.set(-.035,leaf===0 ? .035 : -.035,0,'YXZ');
    controls(); fit();
  }
  function turn(d:number) {
    if ((d<0 ? prev : next).disabled) return;
    const page=spread+(focus<0?d*2:focus+d);
    const first=2*Math.floor(page/2);
    if (spread!==first) { spread=first; void paint(); }
    pose(focus<0 ? -1 : page%2);
  }
  function rotate(dx:number,dy:number) {
    book.rotation.y+=dx;
    book.rotation.x=T.MathUtils.clamp(book.rotation.x+dy,-1.5,1.5);
    if (!moved) { moved=true; controls(); }
    redraw();
  }
  function keyboard(e:KeyboardEvent) {
    if (e.code==='Escape'||e.code==='KeyE') { if(!e.repeat) reading.close(); }
    else if(e.code==='ArrowRight'||e.code==='KeyD') next.hidden ? rotate(.15,0) : turn(1);
    else if(e.code==='ArrowLeft'||e.code==='KeyA') prev.hidden ? rotate(-.15,0) : turn(-1);
    else if(e.code==='ArrowUp'||e.code==='ArrowDown') {
      const sign=e.code==='ArrowUp' ? -1 : 1;
      if(focus<0) rotate(0,sign*.13);
      else pan(sign*56);
    }
    else return;
    e.preventDefault(); e.stopImmediatePropagation();
  }
  prev.onclick=()=>turn(-1);
  next.onclick=()=>turn(1);
  view.onclick=()=>pose(moved ? focus : focus<0 ? 0 : -1);
  close.onclick=reading.close;
  coin.onclick=()=>{face=!face;controls();void paint();};
  root.oncancel=e=>{e.preventDefault();reading.close();};
  root.onclick=e=>{if(e.target===root)reading.close();};
  let start:PointerEvent|undefined, dragging=false, x=0,y=0;
  stage.onwheel=e=>{
    if (focus>=0) pan(e.deltaY);
    e.preventDefault();
  };
  stage.onpointerdown=e=>{
    if(!e.isPrimary)return;
    start=e; dragging=false; x=e.clientX; y=e.clientY;
    stage.setPointerCapture(e.pointerId);
  };
  stage.onpointermove=e=>{
    if(start?.pointerId!==e.pointerId)return;
    if(!dragging && Math.hypot(e.clientX-x,e.clientY-y)<6)return;
    dragging=true;
    if(focus<0) {
      const k=4/stage.clientWidth;
      rotate((e.clientX-x)*k,(e.clientY-y)*k);
      x=e.clientX;
    } else pan(y-e.clientY);
    y=e.clientY;
  };
  stage.onpointerup=e=>{
    if(start?.pointerId!==e.pointerId)return;
    if(dragging) {
      if(focus>=0 && Math.abs(e.clientX-x)>Math.max(36,Math.abs(e.clientY-start.clientY)))turn(e.clientX<x?1:-1);
      return;
    }
    if(focus>=0) { pose(-1); return; }
    const r=stage.getBoundingClientRect();
    const ray=new T.Raycaster();
    ray.setFromCamera(new T.Vector2((x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2),camera);
    const hit=ray.intersectObject(book)[0];
    if(!hit) {reading.close();return;}
    const leaf=pages.findIndex(p=>p===hit.object);
    if(leaf>=0 && spread+leaf<reading.count) pose(leaf);
    else if(moved) pose(-1);
  };
  stage.onlostpointercapture=()=>{start=undefined;};
  pose(-1); void paint();
  window.addEventListener('keydown',keyboard,true);
  window.addEventListener('resize',fit);
  return ()=>{
    generation++;
    cancelAnimationFrame(frame);
    window.removeEventListener('keydown',keyboard,true);
    window.removeEventListener('resize',fit);
    clearObject(book);
    canvas.remove();
    renderer.setSize(1,1,false);
    root.close();root.remove();
  };
}
