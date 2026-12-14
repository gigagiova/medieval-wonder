import type { Player } from '../player';
import type { Teleport } from '../world';
import { t } from './copy';
import { encounters, read, type Encounter } from './encounters';
import { approach, centre, meeting } from './marks';
import { audible, score, silenceScene } from './sound';
import type { Stage } from './stage';

type Progress = { scene: string; line: number; done?: boolean };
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
      if (p && Object.hasOwn(q.scenes,p.scene) && Number.isInteger(p.line) && q.scenes[p.scene].lines[p.line])
        saves[q.id]=p;
    }
  } catch { /* in-memory progress still works */ }
  function save(){
    try { localStorage.setItem(storage,JSON.stringify(saves)); } catch { /* private browsing */ }
  }
  const progress=(q:Encounter)=>saves[q.id];
  const scene=(q:Encounter)=>q.scenes[progress(q)?.scene??'start'];
  const site=(name:string)=>places.find(p=>p.name===name)!;
  // The same meeting may be used by several branches. Resolve it once,
  // outside the proximity loop that runs every frame during exploration.
  const locations=new Map(encounters.map(q=>{
    const sites=new Map<string,{mark:Teleport; target:ReturnType<typeof centre>}>();
    for(const {place} of Object.values(q.scenes)){
      if(sites.has(place))continue;
      const mark=meeting(site(place),q.id);
      sites.set(place,{mark,target:centre(mark)});
    }
    return [q,sites] as const;
  }));
  const location=(q:Encounter)=>locations.get(q)!.get(scene(q).place)!;
  const destination=(q:Encounter)=>location(q).mark;
  const status=(q:Encounter)=>saves[q.id]?.done?'done':saves[q.id]?'started':'new';
  const blocked=()=>hud.inert || document.hidden || !document.getElementById('mapov')!.hidden || !!document.querySelector('#speech.open');
  const empty=new Set<string>();
  let active:Encounter|undefined, tracked:Encounter|undefined;
  let busy=false, available=false, ready=false, lost=0, elapsed=0;
  let mark:Teleport, target:ReturnType<typeof centre>;
  function pause(){
    if(!root.hidden) silenceScene();
    stage.engaged=false;
    root.hidden=true;
    document.body.classList.remove('in-story');
    trail.hidden=true;
    ready=false;
    lost=0;
  }
  function stop(){
    pause();stage.clear();
    active=tracked=undefined;
  }
  function set(q:Encounter){
    active=q;
    ({mark,target}=location(q));
  }
  function direct(q:Encounter){
    const line=progress(q)?.line??0, s=scene(q), l=s.lines[line], who=l.actor===undefined?'':read(s.cast[l.actor].name);
    stage.direct(progress(q)?.scene==='rite'?'recant':'visit:'+q.id,line,{who,text:read(l.words)},empty,mark,
      {roles:s.cast.map(a=>a.part), focus:l.actor??0, wide:!who});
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
    const p=saves[q.id]??={scene:'start',line:0};
    tracked=q;
    save();
    direct(q);
    const s=scene(q), l=s.lines[p.line], a=l.actor===undefined?undefined:s.cast[l.actor];
    silenceScene();
    sound();
    elapsed=lost=0;
    stage.engaged=true;
    stage.listen();
    root.hidden=false;
    trail.hidden=true;
    document.body.classList.add('in-story');
    actor.textContent=a?read(a.name):read(q.title);
    caption.textContent=read(l.words);
    caption.classList.toggle('narrated',!a);
    answers.replaceChildren();
    if(l.sound)score('visit',p.line,stage.speaker,l.sound);
    if(l.sound==='audience'){
      actor.textContent='';
      caption.textContent=audible()?'':audienceDescription();
    }
    if(p.line+1<s.lines.length){
      button(t('Continue','Continua')+'  ›',()=>{p.line++;show(q)},true);
    }else if(s.replies?.length){
      for(const r of s.replies)button(read(r.label),()=>{
        p.line=0;p.scene=r.to;save();
        if(scene(q).place===s.place)show(q);
        else {pause();stage.clear();set(q);update(0)}
      });
    }else{
      button(t('Stay here','Resta qui'),()=>finish(q,false));
      button(t('Open map','Apri la mappa'),()=>finish(q,true));
    }
    words.scrollTop=0;
    words.classList.toggle('scroll',words.scrollHeight>words.clientHeight);
  }
  const audienceDescription=()=>t('A cough. The murmur of an audience settling into the empty tiers. Silence.',
    'Un colpo di tosse. Il brusio di una folla che prende posto sulle gradinate vuote. Poi più nulla.');
  async function go(){
    if(!active||busy)return;
    busy=true;pause();stage.clear();
    const name=mark.name==='Tugurium'?t('Woodland path','Sentiero nel bosco'):mark.name;
    try {await travel({...approach(mark),name});available=true}
    finally {busy=false}
    update(0);
  }
  function select(q:Encounter,ride:boolean){
    if(busy)return;
    stop();
    if(status(q)==='done'){delete saves[q.id];save()}
    tracked=q;set(q);
    if(ride)void go();
    else void prepare().then(()=>{available=true});
  }
  // Walking into a neighbourhood is sufficient to meet the locals. Only
  // a player action takes us into dialogue, so walking past remains possible.
  function update(dt:number){
    if(busy||blocked())return;
    if(!available){
      if(!preparing) preparing=prepare().then(()=>{available=true});
      return;
    }
    if(!active){
      let nearest=17, found:Encounter|undefined;
      for(const q of encounters){
        if(status(q)==='done')continue;
        const pos=location(q).target, d=Math.hypot(player.pos.x-pos.x,player.pos.z-pos.z);
        if(d<nearest){nearest=d;found=q}
      }
      if(!found)return;
      set(found);
    }
    const q=active!, d=Math.hypot(player.pos.x-target.x,player.pos.z-target.z);
    if(d>22){
      if(!tracked){stop();return}
      if(stage.occupied){pause();stage.clear()}
    }
    if(d<19&&!stage.occupied)direct(q);
    const range=stage.occupied?stage.proximity(player):Infinity;
    const inside=!stage.performingRite || player.pos.z<stage.anchor.z+3.2;
    const visible=inside&&range<7&&stage.inSight(player);
    if(!root.hidden){
      lost=visible?0:lost+Math.min(dt,.25);
      if(range>6.3||lost>1.1)pause();
      else {
        const p=progress(q), beat=scene(q).lines[p.line];
        if(beat.sound==='audience'){
          // Audio plays in real time, even when a rendered frame takes longer than a physics step.
          elapsed+=dt;
          if(elapsed>4.6&&!caption.textContent)caption.textContent=audienceDescription();
          if(elapsed>9)answers.querySelector<HTMLButtonElement>('.further')?.click();
        }
        return;
      }
    }
    ready=visible&&range<4.8;
    const ride=!!tracked&&d>16;
    trail.hidden=!ready&&!ride;
    if(trail.hidden)return;
    const text=ready?(saves[q.id]?t('Resume','Riprendi'):t('Speak','Parla'))+' · '+read(q.title)
      :t('Travel','Vai')+' · '+(mark.name==='Tugurium'?t('Woodland path','Sentiero nel bosco'):read(q.title))+' · '+Math.round(d)+' m';
    if(trail.textContent!==text)trail.textContent=text;
    trail.classList.toggle('near',ready);
  }
  let preparing:Promise<void>|undefined;
  trail.onclick=()=>{
    if(!active||busy||blocked()||trail.hidden)return;
    if(ready)show(active);
    else void go();
  };
  addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.repeat||!active||blocked()||busy)return;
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
    get performingRite(){return stage.performingRite},
    get objective(){return tracked&&!busy&&root.hidden?target:undefined},
    get lamp(){return stage.lamp},
    update,
    frame(dt:number){stage.frame(dt,player)},
    begin(id:string){
      if(id==='grove')void travel(approach(meeting(site('Tugurium'),id)));
      else {const q=encounters.find(q=>q.id===id);if(q)select(q,true)}
    },
    travelTo(place:Teleport){
      if(tracked&&mark.name===place.name)return go();
      stop();return travel(place);
    },
  };
}
