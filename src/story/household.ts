import { fastTerrain } from '../displace';
import type { Player } from '../player';
import type { Teleport } from '../world';
import { read, type Encounter } from './encounters';
import { approach, centre } from './marks';
import type { Stage } from './stage';
import { neighbours, walks } from './walks';

export type Progress = { scene:string; line:number; done?:boolean; metres?:number };
const empty=new Set<string>();

// A location belongs to its residents. Tracking controls directions and
// walking, never the lifetime of a conversation partner.
export class Household {
  private readonly origin;
  private readonly routes;
  readonly neighbours;
  private speed=0;
  waiting=false;
  private floors:number[]=[];
  constructor(readonly q:Encounter,readonly stage:Stage,readonly mark:Teleport,
    readonly home:string, private progress:()=>Progress|undefined) {
    this.origin=centre(mark);
    this.routes=walks(q.id,mark);
    this.neighbours=neighbours[q.id] ?? [];
  }
  get scene(){
    const key=this.progress()?.scene ?? 'start';
    return this.q.scenes[key].place===this.mark.name?key:this.home;
  }
  get episode(){return this.q.scenes[this.scene]}
  get route(){return this.routes[this.scene]}
  get distance(){return this.progress()?.metres ?? this.route?.length ?? 0}
  get walking(){return !!this.route && this.distance<this.route.length}
  get guide(){return this.route?.leader??0}
  get target(){
    const r=this.route;
    if(!r)return this.origin;
    const {x,z}=r.at(this.distance);
    return {x,z,name:this.mark.name,follow:true};
  }
  destination(){
    if(!this.route)return this.mark;
    const {x,z}=this.target,yaw=this.mark.yaw;
    return {...this.mark,x:x+2.35*Math.sin(yaw),z:z+2.35*Math.cos(yaw)};
  }
  arrival(){
    if(!this.route || this.distance<6)return approach(this.mark);
    const at=this.route.at(this.distance-6), ahead=this.route.at(this.distance-4);
    return {name:this.mark.name,x:at.x,z:at.z,y:this.height(at.x,at.z)+1.65,
      yaw:Math.atan2(at.x-ahead.x,at.z-ahead.z)};
  }
  private height(x:number,z:number){
    const y=this.neighbours.length||this.q.id==='theatre'?fastTerrain(x,z):this.mark.y-1.65;
    return this.stage.floorAt(x,z,y);
  }
  direct(aside?:{index:number;text:string}){
    const s=this.episode, i=aside?0:this.progress()?.line??0;
    const l=s.lines[i]??s.lines[0], a=aside?.index??l.actor;
    this.stage.direct(this.mark.name==='Tugurium'?'recant':'visit:'+this.q.id,i,
      {who:a===undefined?'':read(s.cast[a].name),text:aside?.text??read(l.words)},
      empty,this.mark,{roles:s.cast.map(a=>a.part),focus:a??0,wide:a===undefined});
  }
  range(player:Player,index:number){
    const p=this.stage.at(index);
    if(!p || p.distanceToSquared(player.pos)>42 || Math.abs(p.y+1.5-player.pos.y)>2.5 || !player.sees(p))return Infinity;
    return Math.hypot(p.x-player.pos.x,p.z-player.pos.z);
  }
  tick(player:Player,dt:number,follow:boolean,save:()=>void){
    // The duke already has a permanent town station and his own questions.
    // Only take over that station for the duration of the audience.
    if(this.episode.cast[0].part==='duke' && this.q.scenes[this.progress()?.scene??'start'].place!==this.mark.name){
      this.stage.clear();
      return;
    }
    const {stage,neighbours,route}=this, target=this.target;
    const dist=(p:{x:number;z:number})=>Math.hypot(player.pos.x-p.x,player.pos.z-p.z);
    const d=dist(target);
    let near=d;
    for(const guest of neighbours)near=Math.min(near,dist(guest));
    if(near>(stage.occupied?52:42)){
      if(!stage.engaged)stage.clear();
      return;
    }
    if(!stage.occupied){
      this.direct();
      this.floors=[];
      for(const guest of neighbours)stage.place(guest.index,guest,this.height(guest.x,guest.z),guest.yaw);
    }
    if(!route)return;
    const p=this.progress()!;
    const before=this.distance;
    this.waiting=d>(this.waiting?5.5:8);
    const walking=this.walking && follow && !this.waiting;
    this.speed+=(Number(walking)*1.52-this.speed)*(1-Math.exp(-6*dt));
    if(walking){
      p.metres=Math.min(route.length,before+this.speed*dt);
      if(Math.floor(p.metres/2)!==Math.floor(before/2)||!this.walking)save();
    }
    const metres=this.distance;
    const place=(i:number,lag:number)=>{
      const at=route.at(metres-lag);
      // Blend the two family members' original positions onto the lane.
      if(this.q.id==='sara'){
        const f=Math.max(0,1-Math.max(0,metres-lag)/2);
        const side=i===0 ? .34:-.48, depth=i===0?0:-.42;
        const {yaw}=this.mark;
        at.x+=f*(Math.cos(yaw)*side+Math.sin(yaw)*depth);
        at.z+=f*(-Math.sin(yaw)*side+Math.cos(yaw)*depth);
      }
      const y=this.floors[i]??this.height(at.x,at.z);
      this.floors[i]=stage.floorAt(at.x,at.z,y);
      const ahead=route.at(metres-lag+.7);
      const facing=walking && this.walking?Math.atan2(ahead.x-at.x,ahead.z-at.z):undefined;
      stage.place(i,at,this.floors[i],facing);
    };
    place(route.leader,0);
    if(this.q.id==='sara')place(1-route.leader,1.65);
  }
}
