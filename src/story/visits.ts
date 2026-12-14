import type { Player } from '../player';
import type { Teleport } from '../world';
import { t } from './copy';
import { encounters, read, returnLine, type Encounter } from './encounters';
import { approach, meeting } from './marks';
import { Vector3 } from 'three';
import { byDoor, inTheatre } from '../benevento/theatre-homes';
import { audience, prepareAudience, score, silenceScene, speakCaption } from './sound';
import type { Stage } from './stage';

import { Household, type Progress } from './household';
import { showcase } from './showcase';
export type StoryMap = {
  destination(q: Encounter): Teleport;
  status(q: Encounter): 'new' | 'done' | 'started';
  select(q: Encounter, ride: boolean): void;
  readonly selected?: Encounter;
  stop(): void;
};

export function visits(player:Player, places:Teleport[], travel:(p:Teleport)=>Promise<void>,
  sound:()=>void, stage:Stage, prepare:()=>Promise<void>) {
  const root=document.getElementById('story')!;
  const trail=document.getElementById('trail') as HTMLButtonElement;
  const hud=document.getElementById('hud')!;
  const words=root.querySelector<HTMLElement>('.words')!;
  const actor=root.querySelector<HTMLElement>('.actor')!;
  const caption=root.querySelector<HTMLElement>('.caption')!;
  const answers=root.querySelector<HTMLElement>('.answers')!;
  const storage='beneventum.visits.1';
  const saves: Record<string,Progress>={};
  try {
    const data=JSON.parse(localStorage.getItem(storage) || '{}');
    for (const q of encounters) {
      const p=data[q.id];
      if (p && Object.hasOwn(q.scenes,p.scene) && Number.isInteger(p.line) && q.scenes[p.scene].lines[p.line]){
        if(!Number.isFinite(p.metres)||p.metres<0||p.done)delete p.metres;
        saves[q.id]=p;
      }
    }
  } catch { /* in-memory progress still works */ }
  function save(){
    try { localStorage.setItem(storage,JSON.stringify(saves)); } catch { /* private browsing */ }
  }
  const progress=(q:Encounter)=>saves[q.id];
  const scene=(q:Encounter)=>q.scenes[progress(q)?.scene??'start'];
  const site=(name:string)=>places.find(p=>p.name===name)!;
  const exhibit=showcase(root);
  const homes:Household[]=[];
  const locations=new Map(encounters.map(q=>{
    const sites=new Map<string,Household>();
    for(const [key,{place}] of Object.entries(q.scenes)){
      if(sites.has(place))continue;
      const house=new Household(q,homes.length?stage.neighbours():stage,meeting(site(place),q.id),key,()=>progress(q));
      sites.set(place,house);
      homes.push(house);
    }
    return [q,sites] as const;
  }));
  const location=(q:Encounter)=>locations.get(q)!.get(scene(q).place)!;
  const destination=(q:Encounter)=>location(q).destination();
  addEventListener('pagehide',save);
  const status=(q:Encounter)=>saves[q.id]?.done?'done':saves[q.id]?'started':'new';
  const map=document.getElementById('mapov')!;
  const blocked=()=>hud.inert || document.hidden || !map.hidden || !!document.querySelector('#speech.open');
  let active:Encounter|undefined, tracked:Encounter|undefined;
  let resident=0;
  let busy=false, available=false, ready=false, lost=0, aside=false;
  let listening:ReturnType<typeof audience>|undefined;
  let preparing:Promise<void>|undefined;
  const ensure=()=>preparing??=prepare().then(()=>{available=true});
  function pause(){
    listening=undefined;
    if(!root.hidden) silenceScene();
    if(active)location(active).stage.engaged=false;
    exhibit.hide();
    aside=false;
    root.hidden=true;
    document.body.classList.remove('in-story');
    trail.hidden=true;
    ready=false;
    lost=0;
  }
  function stop(){
    pause();save();
    active=tracked=undefined;
  }
  const button=(label:string,fn:()=>void,next=false)=>{
    const b=document.createElement('button');
    b.textContent=label;
    if(next)b.className='further';
    b.onclick=()=>{if(!root.hidden && b.isConnected && !busy){sound();fn()}};
    answers.append(b);
  };
  function finish(q:Encounter,map:boolean){
    progress(q).done=true;
    save();stop();
    if(map)document.getElementById('mapbtn')!.click();
  }
  function show(q:Encounter){
    const house=location(q), stage=house.stage;
    active=q;
    silenceScene();
    sound();
    lost=0;
    const done=status(q)==='done';
    if(aside||done){
      const memory=done && house.episode.revisit;
      const greeting=memory?read(memory):done?returnLine(q.id,house.scene,resident):read(house.neighbours.find(g=>g.index===resident)!.words);
      if(memory)house.direct();
      else house.direct({index:resident,text:greeting});
      stage.engaged=true;stage.listen();
      actor.textContent=read(memory?q.title:house.episode.cast[resident].name);
      caption.textContent=greeting;
      caption.classList.toggle('narrated',!!memory);
      answers.replaceChildren();
      button(t('Go on','Prosegui'),()=>{
        if(!done && q.id!=='theatre')tracked=q;
        else if(done && tracked===q)tracked=undefined;
        pause();
      },true);
      trail.hidden=true;root.hidden=false;
      document.body.classList.add('in-story');
      words.scrollTop=0;
      if(!memory)void speakCaption(root,house.episode.cast[resident].name[0],stage.speaker);
      return;
    }
    const p=saves[q.id]??={scene:'start',line:0};
    tracked=q;
    save();
    house.direct();
    const s=scene(q), l=s.lines[p.line], a=l.actor===undefined?undefined:s.cast[l.actor];
    if(q.id==='theatre'&&!l.sound)prepareAudience();
    stage.engaged=true;
    stage.listen();
    root.hidden=false;
    trail.hidden=true;
    document.body.classList.add('in-story');
    actor.textContent=a?read(a.name):read(q.title);
    caption.textContent=read(l.words);
    caption.classList.toggle('narrated',!a);
    answers.replaceChildren();
    exhibit.show(q.id,p.scene,p.line);
    if(l.sound==='audience'){
      actor.textContent='';
      caption.textContent=t('Listen…','Ascolta…');
      const [x,z]=inTheatre(...byDoor(34,-1.5));
      listening=audience(new Vector3(x,0,z));
    }else{
      if(a)void speakCaption(root,a.name[0],stage.speaker,l.latin);
      if(l.sound)score('visit',p.line,stage.speaker,l.sound);
      choices(q);
    }
    words.scrollTop=0;
    words.classList.toggle('scroll',words.scrollHeight>words.clientHeight);
  }
  function choices(q:Encounter){
    const p=progress(q), s=scene(q), house=location(q);
    if(p.line+1<s.lines.length){
      const label=s.lines[p.line+1].sound==='audience'?t('Listen','Ascolta'):t('Continue','Continua');
      button(label+'  ›',()=>{p.line++;show(q)},true);
    }else if(s.replies?.length){
      for(const r of s.replies)button(read(r.label),()=>{
        const old=house.route;
        pause();
        p.line=0;p.scene=r.to;
        const next=location(q);
        if(next.route!==old)p.metres=next.route?0:undefined;
        save();
        if(next===house&&!next.walking)show(q);
        else update(0);
      });
    }else{
      button(t('Stay here','Resta qui'),()=>finish(q,false));
      button(t('Open map','Apri la mappa'),()=>finish(q,true));
    }
  }
  // The answers only exist after the source finishes, so a second tap
  // cannot silently advance over the sound. Failed audio stays readable.
  function hear(q:Encounter){
    if(!listening)return;
    const state=listening();
    if(state==='loading')return;
    if(state==='ended'||state==='unavailable'){
      listening=undefined;
      caption.textContent=state==='ended'?t('Silence.','Silenzio.'):
        t('A cough. A crowd settles into the empty tiers. Then silence.',
          'Un colpo di tosse. Una folla prende posto sulle gradinate vuote. Poi silenzio.');
      choices(q);
      return;
    }
    const text=state==='cough'?t('A cough.','Un colpo di tosse.'):
      state==='crowd'?t('A murmur rises from the empty seats.','Un brusio sale dalle gradinate vuote.'):
      t('Silence.','Silenzio.');
    if(caption.textContent!==text)caption.textContent=text;
  }
  async function go(){
    if(!active||busy)return;
    busy=true;pause();
    const house=location(active),mark=house.mark;
    const name=mark.name==='Tugurium'?t('Woodland path','Sentiero nel bosco'):mark.name;
    try {await Promise.all([travel({...house.arrival(),name}),ensure()])}
    finally {busy=false}
    update(0);
  }
  function select(q:Encounter,ride:boolean){
    if(busy)return;
    stop();
    // Only the map's explicit Replay command resets a completed encounter.
    if(ride&&status(q)==='done'){
      location(q).stage.clear();
      delete saves[q.id];save();
    }
    tracked=active=q;
    if(ride)void go();
    else void ensure();
  }
  function update(dt:number){
    if(busy||blocked())return;
    if(!available){void ensure();return}
    if(!root.hidden&&active){
      const house=location(active), stage=house.stage;
      const range=aside||status(active)==='done'||active.id==='theatre'?house.range(player,resident):stage.proximity(player);
      lost=range<7&&stage.inSight(player)?0:lost+Math.min(dt,.25);
      if(range>6.3||lost>1.1)pause();
      else {
        hear(active);
        return;
      }
    }
    ready=false;aside=false;
    active=tracked;
    let nearest=Infinity, name='';
    for(const q of encounters){
      const house=location(q),stage=house.stage;
      if(!stage.occupied || stage.performingRite&&player.pos.z>stage.anchor.z+3.2)continue;
      const enRoute=house.walking, theatre=q.id==='theatre';
      if(enRoute && tracked===q && !theatre)continue;
      for(let i=0;i<house.episode.cast.length;i++){
        const guest=house.neighbours.some(g=>g.index===i) && (theatre || !house.route || progress(q)?.scene==='mare' || enRoute);
        if(enRoute && !guest && (tracked===q || i!==house.guide))continue;
        const d=house.range(player,i);
        // Stay close inside the arcade so adjacent households do not
        // take over Lucia’s interaction from across the lane.
        const close=theatre && (guest || (house.route && !enRoute));
        if(d>=(close?2.35:4.8))continue;
        const pos=stage.at(i);
        const alignment=((player.pos.x-pos.x)*Math.sin(player.yaw)+(player.pos.z-pos.z)*Math.cos(player.yaw))/Math.max(.1,d);
        if(theatre && guest && alignment<.7)continue;
        const priority=d-3*alignment;
        if(priority>=nearest)continue;
        nearest=priority;resident=i;active=q;ready=true;aside=guest;
        name=read(house.episode.cast[i].name);
      }
    }
    trail.hidden=true;
    if(!active)return;
    const q=active,house=location(q),target=house.target;
    const d=Math.hypot(player.pos.x-target.x,player.pos.z-target.z);
    const follow=house.walking&&!ready&&d<=16;
    if(!ready&&!follow&&d<=16)return;
    const resume=status(q)==='started'&&!aside;
    const person=read(house.episode.cast[house.guide].name);
    const text=ready?(resume?t('Resume','Riprendi'):q.id==='benedettine'?t('Watch','Osserva'):t('Speak','Parla'))+' · '+name
      :follow?(house.waiting?t('Waiting','Ti aspetta'):t('Follow','Segui'))+' · '+person+' · '+Math.round(d)+' m'
      :t('Travel','Vai')+' · '+(target.name==='Tugurium'?t('Woodland path','Sentiero nel bosco'):read(q.title))+' · '+Math.round(d)+' m';
    if(trail.textContent!==text)trail.textContent=text;
    trail.classList.toggle('near',ready);
    trail.classList.toggle('follow',follow);
    trail.disabled=follow;
    trail.hidden=false;
  }
  trail.onclick=()=>{
    if(!active||busy||blocked()||trail.hidden||trail.disabled)return;
    if(ready&&!aside&&location(active).walking){tracked=active;update(0)}
    else if(ready)show(active);
    else void go();
  };
  addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.repeat||!active||blocked()||busy)return;
    if(e.code==='Enter' && e.target instanceof HTMLButtonElement && e.target.classList.contains('replay'))return;
    const advance=e.code==='KeyE'||e.code==='Enter';
    let b:HTMLElement|undefined;
    if(root.hidden){
      if(!trail.hidden&&(e.code==='KeyR'||(e.code==='KeyE'&&ready)))b=trail;
    }else if(advance&&answers.children.length===1)b=answers.firstElementChild as HTMLElement;
    else if(/^[1-3]$/.test(e.key))b=answers.children[Number(e.key)-1] as HTMLElement;
    if(b){e.preventDefault();e.stopImmediatePropagation();b.click()}
  },true);
  return {
    select,stop,status,destination,
    get selected(){return tracked},

    get objective(){return tracked&&!busy&&root.hidden?location(tracked).target:undefined},
    get lamp(){return homes.find(h=>h.stage.performingRite)?.stage.lamp},
    update,
    frame(dt:number){
      if(!available||busy)return;
      for(const house of homes){
        house.tick(player,dt,tracked===house.q&&root.hidden&&!blocked(),save);
        if(house.stage.occupied)house.stage.frame(dt,player);
      }
    },
    begin(id:string){
      if(id==='grove')void travel(approach(meeting(site('Tugurium'),id)));
      else {const q=encounters.find(q=>q.id===id);if(q)select(q,true)}
    },
    travelTo(place:Teleport){
      if(tracked&&location(tracked).mark.name===place.name){active=tracked;return go()}
      stop();return travel(place);
    },
  };
}
