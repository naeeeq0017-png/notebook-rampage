import {Run,levels} from './progression.ts'
import {Paper} from './paper.ts'
import {angle,dist,dt,offset,confine,xy,width,height,crossing,distanceToLine,clamp,tau,Buckets,Pool,type Point} from '../core/geometry.ts'
import {enemy,weapon,event as waveEvents,type Route,type Enemy,type Weapon,type WaveEventKind} from '../contracts/v1.ts'
import {arsenal,projectiles,chain,spawnShot,type Shot,type Field} from './weapons.ts'
export type Mob=Point&{kind:Enemy,id:number,hp:number,max:number,r:number,speed:number,dmg:number,chief:boolean,blue:boolean,affix:string,slow:number,poison:number,flash:number,cd:number,aim:number,wind:number,erased:number,lastCell:number,stuck:number,exposed:number,shield:number,stage:number}
type Drop=Point&{type:'xp'|'gold'|'heal'|'magnet'|'bag'|'rubber',val:number,mag:boolean}
type Fx=Point&{kind:'cross'|'ring'|'stamp'|'bolt'|'slash'|'dust'|'text'|'compass'|'chalk'|'danger'|'wipe',life:number,duration:number,r:number,end?:Point,label:string}
type Pellet=Point&{a:number,v:number,life:number,kind:Enemy,dmg:number}
export type TwinLaser={a:Point,b:Point,blue:boolean,warn:number,active:number,dmg:number,hitPlayer:boolean}
export type FormationKind='ring'|'arrow'|'crossfire'|'phalanx'
export type WaveEvent=
|{kind:'patrol',x:number,y:number,vx:number,vy:number,r:number,startR:number,endR:number,life:number,duration:number,tick:number}
|{kind:'ruler',a:Point,b:Point,warn:number,sweep:number,duration:number,left:number,width:number,hit:Set<number>,hurtDone:boolean}
|{kind:'dictation',x:number,y:number,r:number,progress:number,life:number,duration:number,done:boolean}
|{kind:'rush',formation:FormationKind,life:number,nextWave:number,wavesLeft:number}
const defs=[[12,16,90,9,2,2],[10,11,148,11,3,2],[12,15,128,18,4,3],[13,22,76,10,4,3],[18,62,64,16,7,5],[24,240,100,19,24,18],[30,1350,108,22,45,32],[42,2100,94,26,85,60]]
const formations:readonly FormationKind[]=['ring','arrow','crossfire','phalanx']
export class Game extends Run{
paper=new Paper();mobs:Mob[]=[];buckets=new Buckets<Mob>()
drops:Drop[]=[];shots=new Pool<Shot>();pellets=new Pool<Pellet>();fx=new Pool<Fx>();fields:Field[]=[]
props:(Point&{zone:boolean,value:number})[]=[]
time=0;seconds=0;spawnCd=0;eliteDue=true;serial=0;shake=0
dashTime=0;dashCd=0;dashAngle=0;crossed=false;lastCross?:Point;stamps=0;combo=0
vampCount=0;vampCd=0;vampWaveHealed=0;orbit=0;timers=levels(weapon);bladeCd=0;bagCount=0
crossChain=0;crossChainTimer=0;cheatAwarded=false
tape?:{a:Point,b:Point,life:number,owner:Mob}
twinLasers:TwinLaser[]=[];twinLaserCd=3.5
waveEvent?:WaveEvent;eventAt=-1;eventDone=false;lastEvent?:WaveEventKind;formationCd=10
get bosses(){return this.mobs.filter(e=>e.chief&&e.hp>0)}
get isHordeWave(){return this.wave===3||this.wave===6||this.wave===8}
get crossChainMult(){return this.crossChainTimer>0?[1,1.4,1.8][this.crossChain]:1}
position(min=315,range=200){
let p:Point
for(let i=0;i<12;i++){
p=offset(this,this.random()*tau,min+this.random()*range);confine(p,45)
if(dist(this,p)>=min*.9)return p
}
return {x:this.x<width/2?this.x+min:this.x-min,y:this.y}
}
start(path?:Route){
this.path=path;this.phase='play';this.x=width/2;this.y=height/2
this.mobs=[];this.paper=new Paper();this.drops=[];this.props=[];this.fields=[];this.shots.clear();this.fx.clear();this.pellets.clear()
this.streak=this.stamps=this.dashTime=this.dashCd=0;this.inv=1;this.tape=undefined;this.lastCross=undefined
this.isDashing=false;this.onWhiteout=false;this.vampCount=this.vampWaveHealed=0;this.vampCd=0
this.crossChain=0;this.crossChainTimer=0;this.cheatAwarded=false
this.twinLasers=[];this.twinLaserCd=3.5;this.waveEvent=undefined;this.eventDone=false
this.shields=this.id==='tycoon'?Math.min(3,Math.floor(this.gold/100)):0
const baseSec=Math.min(44,29+this.wave*1.5)
this.seconds=this.cursed.has('early_submit')?Math.max(18,baseSec-6):baseSec
this.eliteDue=true;this.spawnCd=.25
this.eventAt=this.wave>=2&&this.wave%5!==0?Math.min(this.seconds-4,18+this.random()*4):-1
this.formationCd=this.isHordeWave?7:10.5
for(let i=0;i<(path==='barrels'||this.test===1?9:3);i++)this.props.push({...this.position(165,330),zone:false,value:18})
for(let i=0;i<(path==='obelisk'?2:this.wave%2===0?1:0);i++)this.props.push({...this.position(155,170),zone:true,value:0})
for(let i=0;i<9+Math.min(10,this.wave);i++)this.spawn('chaser',this.position(185,255))
if(path==='elite')this.spawn('elite')
if(this.wave===5){
this.spawn('twin',offset(this,0,300));this.spawn('twin',offset(this,Math.PI,300),true);this.sound('vo-elite-warn')
}else if(this.wave%5===0){this.spawn('boss');this.sound('vo-boss-box')}
else this.sound('vo-wave-start')
this.buckets.rebuild(this.mobs)
this.notify(this.wave===1?'冲过旧蓝线，打叉炸怪':this.wave===5?'课代表双子 · 警惕红蓝交叉激光':this.wave%5===0?'胶带纸箱王 · 冲刺斩断黄胶带破盾！':this.isHordeWave?'第 '+this.wave+' 波 · 高压怪潮来袭！':'第 '+this.wave+' 波')
}
spawn(kind:Enemy,p=this.position(),blue=false){
const [r,base,baseSpd,baseDmg]=defs[enemy.indexOf(kind)],chief=kind==='twin'||kind==='boss'
const affix=kind==='elite'?this.pick(['抄小抄','开小差','请假条']):''
const w=this.wave-1
const waveHp=1+.32*w+.055*w*w+Math.max(0,this.wave-10)*.8
const hp=Math.round(base*this.difficulty[0]*waveHp)
const waveSpd=Math.min(1.4,1+.04*w)
const dmg=Math.round((baseDmg+w*1.8)*(1+.08*this.diffLevel))
const speed=baseSpd*this.difficulty[1]*waveSpd*this.tempo*(affix==='开小差'?1.55:1)*(this.path==='overclk'?1.3:1)
const e:Mob={...xy(p),id:++this.serial,kind,r,hp,max:hp,chief,blue,affix,dmg,speed,aim:0,wind:0,cd:1+this.random(),slow:0,flash:0,poison:0,erased:0,lastCell:-1,stuck:0,exposed:0,shield:0,stage:0}
this.mobs.push(e)
if(kind==='elite')this.sound('vo-elite-warn')
return e
}
spawnFormation(kind:FormationKind){
if(this.mobs.length>=310)return
const w=this.wave
if(kind==='ring'){
const n=10+Math.min(4,Math.floor(w/3))
for(let i=0;i<n;i++){
const p=offset(this,i*tau/n,315);confine(p,36)
this.spawn(w>=2&&i%3===0?'dasher':'chaser',p)
}
}else if(kind==='arrow'){
const baseA=this.random()*tau,center=offset(this,baseA,350),perp=baseA+Math.PI/2
for(let i=0;i<8;i++){
const row=Math.floor((i+1)/2),side=i===0?0:i%2?1:-1
const p=offset(offset(center,baseA,row*36),perp,side*row*34);confine(p,36)
const e=this.spawn(w>=2?'dasher':'chaser',p)
e.cd=.25+row*.1
}
}else if(kind==='crossfire'){
const n=6
for(let i=0;i<n;i++){
const p=offset(this,i*tau/n+Math.PI/6,330);confine(p,36)
const e=this.spawn(w>=3?'shooter':'chaser',p)
e.cd=.35+i*.12
}
}else{
const baseA=this.random()*tau,perp=baseA+Math.PI/2
const front=offset(this,baseA,295),back=offset(this,baseA,360)
for(let i=-1.5;i<=1.5;i+=1){
const p1=offset(front,perp,i*52);confine(p1,36)
this.spawn(w>=4?'tank':'chaser',p1)
const p2=offset(back,perp,i*56);confine(p2,36)
this.spawn(w>=4&&Math.abs(i)<1?'bomber':w>=3?'shooter':'dasher',p2)
}
}
}
triggerEvent(forced?:WaveEventKind){
const pool=waveEvents.filter(k=>k!==this.lastEvent)
const kind=forced||this.pick(pool)
this.lastEvent=kind;this.eventDone=true
if(kind==='patrol'){
const c=offset(this,this.random()*tau,75)
c.x=clamp(c.x,270,width-270);c.y=clamp(c.y,270,height-270)
const dir=this.random()*tau
this.waveEvent={kind:'patrol',x:c.x,y:c.y,vx:Math.cos(dir)*38,vy:Math.sin(dir)*38,r:260,startR:260,endR:190,life:11,duration:11,tick:0}
this.notify('events.patrol.banner');this.sound('vo-elite-warn')
}else if(kind==='ruler'){
this.waveEvent=this.makeRuler(2)
this.notify('events.ruler.banner');this.sound('slash')
}else if(kind==='dictation'){
const p=this.position(180,140)
this.waveEvent={kind:'dictation',x:p.x,y:p.y,r:64,progress:0,life:10,duration:10,done:false}
for(let i=0;i<4;i++){
const gp=offset(p,i*tau/4,72);confine(gp,36)
this.spawn(i%2===0?(this.wave>=5?'tank':'dasher'):(this.wave>=3?'shooter':'chaser'),gp)
}
this.notify('events.dictation.banner');this.sound('staple')
}else{
const form=this.pick(formations)
this.waveEvent={kind:'rush',formation:form,life:5,nextWave:3.2,wavesLeft:1}
this.spawnFormation(form)
this.notify('events.rush.banner');this.sound('vo-elite-warn')
}
}
private makeRuler(left:number):Extract<WaveEvent,{kind:'ruler'}>{
const diag=this.random()<.5
const ang=diag?(this.random()<.5?.42:-.42):(this.random()<.5?0:Math.PI/2)
const a=offset(this,ang+Math.PI,760),b=offset(this,ang,760)
return {kind:'ruler',a,b,warn:.9,sweep:.55,duration:.55,left,width:76,hit:new Set(),hurtDone:false}
}
tickEvent(){
const ev=this.waveEvent
if(!ev)return
if(ev.kind==='patrol'){
ev.life-=dt
const t=clamp(1-ev.life/ev.duration,0,1)
ev.r=ev.startR+(ev.endR-ev.startR)*t
ev.x+=ev.vx*dt;ev.y+=ev.vy*dt
if(ev.x<ev.r+30||ev.x>width-ev.r-30)ev.vx=-ev.vx
if(ev.y<ev.r+30||ev.y>height-ev.r-30)ev.vy=-ev.vy
if(dist(this,ev)>ev.r){
ev.tick+=dt
if(ev.tick>=1){ev.tick-=1;this.dotHurt(4,'shooter')}
}else ev.tick=Math.max(0,ev.tick-dt*2)
if(ev.life<=0)this.waveEvent=undefined
}else if(ev.kind==='ruler'){
if(ev.warn>0){ev.warn-=dt;return}
ev.sweep-=dt
const halfW=ev.width/2
if(!ev.hurtDone&&distanceToLine(this,ev.a,ev.b)<halfW+10){
const dmg=Math.round((16+this.wave*2)*(1+.08*this.diffLevel))
if(this.inv<=0&&this.ult<=0&&this.dashTime<=0){this.hurt(dmg,'shooter');ev.hurtDone=true}
}
const mobDmg=Math.round(180*(1+.25*this.wave))
for(const e of this.mobs){
if(e.hp<=0||e.chief||ev.hit.has(e.id))continue
if(distanceToLine(e,ev.a,ev.b)<halfW+e.r){ev.hit.add(e.id);this.hit(e,mobDmg)}
}
if(ev.sweep<=0){
if(ev.left>1)this.waveEvent=this.makeRuler(ev.left-1)
else this.waveEvent=undefined
}
}else if(ev.kind==='dictation'){
ev.life-=dt
if(!ev.done){
ev.progress=clamp(ev.progress+dt*(dist(this,ev)<ev.r?1/3:-.16),0,1)
if(ev.progress>=1){
ev.done=true
if(++this.obelisks>=3)this.unlock('obelisk3')
this.blast(ev,440,200,undefined,true)
this.gain(4);this.gold+=Math.round(35*this.goldRate);this.evoStamps++
this.effect('text',ev,0,.7,undefined,'+1 觉醒印章')
this.notify('抢黑板成功！+1 觉醒印章 +35 金');this.sound('staple')
this.waveEvent=undefined
return
}
}
if(ev.life<=0)this.waveEvent=undefined
}else if(ev.kind==='rush'){
ev.life-=dt;ev.nextWave-=dt
if(ev.wavesLeft>0&&ev.nextWave<=0){
ev.wavesLeft--;this.spawnFormation(ev.formation)
}
if(ev.life<=0)this.waveEvent=undefined
}
}
effect(kind:Fx['kind'],p:Point,r:number,duration=.25,end?:Point,label=''){
this.fx.add({kind,...xy(p),end:end&&xy(end),life:duration,duration,r,label})
}
drop(p:Point,type:Drop['type'],val=1,mag=false){this.drops.push({...xy(p),type,val,mag})}
closest(p:Point,r=555,seen?:Set<number>){
let best:Mob|undefined
for(const e of this.mobs){
if(e.hp<=0||seen?.has(e.id))continue
const d=dist(e,p)
if(d<r){r=d;best=e}
}
return best
}
blast(p:Point,r:number,dmg:number,source?:Weapon,instant=false,pctTrue=0,bossTrueCap=900){
this.effect('ring',p,r)
let hits=0
this.buckets.near(p,r+48,e=>{
if(e.hp>0&&dist(e,p)<r+e.r){
hits++
const extra=pctTrue>0?Math.min(e.chief?bossTrueCap:99999,Math.round(e.max*pctTrue)):0
this.hit(e,instant&&!e.chief?99999:dmg,source,extra)
}
})
return hits
}
detonateBarrel(p:Point&{zone:boolean,value:number}){
p.value=0
this.blast(p,148*this.area,120,undefined,false,.18,900)
this.effect('dust',p,72,.42);this.sound('chalk')
}
hit(e:Mob,base:number,source?:Weapon,extraTrue=0){
if(e.hp<=0)return
const direct=source==='pulse'||source==='laser'||source==='missile'||source==='boomerang'
const queenMod=this.id==='queen'&&direct?.7:1
const critChance=.05+(this.test===1?.35:0)+this.tier*.05+.07*this.passives.might+this.mods.m_crit*.1+(this.relics.has('critEye')?.2:0)+(this.id==='blade'&&dist(this,e)<=140?.25:0)+(this.id==='berserker'?.5*this.missingHp:0)
const crit=this.random()<critChance
const critMult=(this.relics.has('critEye')?2.5:1.85)+(this.cursed.has('broken_pen')?.8:0)
const nonCritMult=this.cursed.has('broken_pen')?.75:1
const defMul=(e.shield>0?.45:1)*(e.exposed>0?1.5:1)
const scaled=base>=99999?99999:base*this.power*queenMod*(crit?critMult:nonCritMult)*(e.slow>0?1.3:1)*defMul+extraTrue
const dmg=Math.max(1,Math.round(scaled))
if(source)this.damage[source]+=Math.min(dmg,e.hp)
e.hp-=dmg;e.flash=.095
if(crit||e.chief)this.effect('text',e,0,.4,undefined,''+dmg+(crit?'!':''))
if(e.hp<=0)this.kill(e)
if((source==='laser'||source==='missile')&&e.poison>0&&this.syn.detonate){
e.poison=0;this.blast(e,92*this.area,34)
}
}
kill(e:Mob){
this.kills++;this.streak++;this.combo=2.8;this.best=Math.max(this.best,this.streak)
this.effect('dust',e,e.r+14,.35);this.sound('chalk')
if(this.kills===200)this.unlock('kill200')
if(this.kills===500)this.unlock('kill500')
if(this.streak===80)this.unlock('streak80')
const elite=e.kind==='elite',def=defs[enemy.indexOf(e.kind)]
const inPatrol=this.waveEvent?.kind==='patrol'&&(dist(e,this.waveEvent)<=this.waveEvent.r||dist(this,this.waveEvent)<=this.waveEvent.r)
const patrolMul=inPatrol?1.8:1
if(this.ult<=0)this.charge=Math.min(100,this.charge+(e.chief?100:elite?20:100/75)*(1+.35*this.mods.m_ult))
if(e.chief||elite){
this.gain(e.chief?28:8);this.drop(e,'bag',1,true);this.shake=9
const coins=e.chief?8:4
for(let i=0;i<coins;i++)this.drop(offset(e,i,32),'gold',Math.max(1,Math.round(def[5]*this.goldRate*patrolMul/4)))
if(elite){this.evoStamps++;this.effect('text',e,0,.7,undefined,'+1 觉醒印章')}
if(e.chief&&!this.bosses.length){
if(e.kind==='twin'){this.evoStamps++;this.effect('text',e,0,.8,undefined,'+1 觉醒印章')}
this.seconds=1.2;this.tape=undefined;this.twinLasers=[];this.attract()
}
}else{
if(this.kills%14===0)this.gain(1)
this.drop(e,'xp',Math.max(1,Math.round(def[4]*patrolMul)))
if(this.random()<.24)this.drop(offset(e,2,10),'gold',Math.max(1,Math.round(def[5]*this.goldRate*patrolMul)))
if(this.random()<.016)this.drop(e,this.random()<.5?'heal':'magnet')
}
const tier=this.tier
if(tier>this.stamps){
this.stamps=tier;const p=this.lastCross||offset(this,this.face,-28)
this.effect('stamp',p,58,.25,undefined,['','阅','满分','保送'][tier])
this.attract(p,260)
this.sound(tier===1?'vo-streak-30':'vo-streak-80')
}
const vamp=this.passives.vamp
if(vamp>0){
const cap=35+10*vamp
if(++this.vampCount>=Math.max(7,17-vamp*3)&&this.vampCd<=0&&this.vampWaveHealed<cap){
this.vampCount=0
const want=Math.min(3+vamp,cap-this.vampWaveHealed)
const gained=this.healCombat(want)
if(gained>0){this.vampWaveHealed+=gained;this.vampCd=1.2}
}
}
if(e.affix==='抄小抄')for(let i=0;i<4;i++)this.spawn('dasher',offset(e,i*1.57,21))
if(e.kind==='bomber'){this.paper.cover(e,this.time);this.blast(e,82,28)}
if(this.relics.has('corpse')&&this.random()<.28)this.blast(e,92*this.area,28+3*this.lv)
if(this.weapons.venom===5&&e.poison>0){
this.buckets.near(e,78*this.area,o=>{if(o.hp>0&&dist(o,e)<78*this.area)o.poison=2.5})
this.blast(e,78*this.area,24,'venom')
}
}
attract(p?:Point,r=0){for(const d of this.drops)if(d.type!=='rubber'&&(!p||dist(p,d)<r))d.mag=true}
dotHurt(dmg:number,by:Enemy){
if(this.phase!=='play'||this.ult>0)return
const taken=Math.max(1,Math.round(dmg))
this.hp=Math.max(0,this.hp-taken);this.sound('hurt')
this.effect('text',this,0,.45,undefined,'-'+taken)
if(this.hp<=0){
if(!this.phoenix&&this.relics.has('phoenix')){this.phoenix=true;this.revive(true)}
else{this.downBy=by;this.phase='down'}
}else if(this.hp/this.maxHp<.25)this.sound('vo-low-hp')
}
hurt(dmg:number,by:Enemy){
if(this.phase!=='play'||this.inv>0||this.ult>0||this.dashTime>0)return
if(this.shields>0){
this.shields--;this.inv=.45;this.shake=5;this.sound('coin')
for(const p of this.pellets.items)if(dist(p,this)<155)p.life=0
this.buckets.near(this,190,e=>{if(e.hp>0&&!e.chief&&dist(e,this)<185)Object.assign(e,offset(e,angle(this,e),95))})
this.effect('ring',this,155,.35);this.effect('text',this,0,.55,undefined,'钞盾挡伤!')
return
}
const takenMul=(this.id==='queen'?1.3:1)*(this.cursed.has('borrow_eraser')?1.3:1)
const finalDmg=Math.max(1,Math.round(dmg*takenMul))
this.hp=Math.max(0,this.hp-finalDmg);this.inv=.45;this.shake=7;this.sound('hurt')
this.effect('text',this,0,.5,undefined,'-'+finalDmg)
if(this.relics.has('cryoArm')){this.pellets.clear();for(const e of this.mobs)e.slow=2;this.effect('ring',this,350)}
if(this.hp<=0){
if(!this.phoenix&&this.relics.has('phoenix')){this.phoenix=true;this.revive(true)}
else{this.downBy=by;this.phase='down'}
}else if(this.hp/this.maxHp<.25)this.sound('vo-low-hp')
}
revive(auto=false){
this.phase='play';if(!auto)this.revived=true
this.hp=auto?Math.round(this.maxHp*.55):this.maxHp;this.inv=3;this.pellets.clear();this.blast(this,420,150,undefined,true)
}
private compassRing(){
const r=78*this.area
this.effect('compass',this,r,.43)
this.blast(this,r,34+this.lv*6)
}
dash(a=this.face){
if(this.phase!=='play'||this.dashCd>0)return
this.dashTime=.17;this.isDashing=true;this.dashCd=this.cooldown
const dashInv=.26*(this.cursed.has('borrow_eraser')?1.8:1)
this.inv=Math.max(this.inv,dashInv)
this.face=this.dashAngle=a;this.crossed=false;this.sound('slash')
if(this.id==='blade')this.compassRing()
if(this.relics.has('dashZap'))chain(this,this,4,28+this.lv*3)
}
move(ix:number,iy:number){
const before=xy(this),mag=Math.hypot(ix,iy),dashing=this.dashTime>0
this.isDashing=dashing
if(!dashing&&mag<.05){this.moveRatio=0;return}
this.face=dashing?this.dashAngle:Math.atan2(iy,ix)
const speed=dashing?900:this.speed*Math.min(1,mag)
Object.assign(this,offset(this,this.face,speed*(dashing?Math.min(dt,this.dashTime):dt)));confine(this)
if(!dashing){
const moved=dist(before,this)
this.moveRatio=Math.min(1,moved/Math.max(.001,this.speed*dt))
this.paper.draw(before,this,this.time)
return
}
this.moveRatio=1
this.dashTime-=dt;this.isDashing=this.dashTime>0
if(this.id==='storm'){
const wipeR=56*this.area
let wiped=0
this.effect('wipe',before,wipeR,.28,this)
for(const p of this.pellets.items){
if(p.life>0&&distanceToLine(p,before,this)<=wipeR){p.life=0;wiped++}
}
const peeled=this.paper.reveal(this,wipeR)
for(const patch of peeled){
spawnShot(this,patch,this.face,'paper',0,650,50,999,.52);this.sound('page');wiped++
}
if(wiped>0){
this.eraseStacks=Math.min(4,this.eraseStacks+wiped);this.eraseTimer=5
this.effect('text',this,0,.5,undefined,'擦爽了 ×'+this.eraseStacks)
}
}else{
// Peel first, so crossing the newly exposed line in this very step counts.
for(const p of this.paper.reveal(this)){
spawnShot(this,p,this.face,'paper',0,650,50,999,.52);this.sound('page')
}
}
if(!this.crossed){
const p=this.paper.cross(before,this,this.time,this.inkLife)
if(p){
this.crossed=true;this.lastCross=p;this.effect('cross',p,46,.42)
this.crossChain=this.crossChainTimer>0?Math.min(2,this.crossChain+1):0
this.crossChainTimer=5
const mult=[1,1.4,1.8][this.crossChain]
const dmg=(48+10*this.lv)*mult*(this.id==='ranger'?1.8:1)*(this.cursed.has('red_scribble')?2.2:1)
this.shake=4;this.sound('slash')
const hits=this.blast(p,88*this.area,dmg)
if(this.id==='berserker'&&hits>0)this.healCombat(hits*2)
if(this.crossChain>0)this.effect('text',p,0,.55,undefined,'连叉 ×'+mult.toFixed(1))
for(const prop of this.props)if(!prop.zone&&prop.value>0&&dist(prop,p)<=95*this.area)this.detonateBarrel(prop)
}
}
if(this.tape&&crossing(before,this,this.tape.a,this.tape.b)){
this.tape.owner.shield=0;this.tape.owner.exposed=2.5;this.tape=undefined
this.notify('护盾碎裂！2.5秒+50%破防易伤');this.sound('page')
}
if(this.dashTime<=0){
if(this.id==='blade')this.compassRing()
if(this.relics.has('dashZap'))chain(this,this,4,28+this.lv*3)
}
}
ultimate(){
if(this.phase!=='play'||this.charge<100)return
this.charge=0;this.ult=2.6;this.pellets.clear();this.blast(this,340,52);this.shake=8;this.sound('page')
this.notify('铃响前五分钟 · 无敌猛攻！')
}
fire(e:Mob,a:number,v=200){
this.pellets.add({...xy(e),a,v:v*(this.path==='overclk'?1.3:1),life:4,kind:e.kind,dmg:e.dmg*.76})
}
bossAttack(e:Mob){
if(e.kind==='boss'&&!this.tape&&e.stage<2&&e.hp/e.max<=[.7,.35][e.stage]){
e.stage++;e.shield=6
const a=angle(e,this)
this.tape={a:xy(e),b:offset(e,a,660),life:.95,owner:e}
this.notify('hud.bossShield')
}
if(this.tape?.owner===e){
if((this.tape.life-=dt)<=0){
const a=angle(this.tape.a,this.tape.b)
for(let i=-3;i<=3;i++)for(const speed of [230,350,460])this.fire(e,a+i*.052,speed)
this.tape=undefined
}
return
}
if(e.cd<=0){
e.cd=(e.hp<e.max*.5?.95:1.5)*(this.diff>=4?.8:1)
const n=e.kind==='twin'?8:e.hp<e.max*.5?16:12
for(let i=0;i<n;i++)this.fire(e,i*tau/n+this.time*(e.blue?-1:1),175)
for(let i=-1;i<=1;i++)this.fire(e,angle(e,this)+i*.18,270)
if(this.random()<.4)this.spawn('dasher',xy(e))
}
}
private tickTwinLasers(){
const twins=this.bosses.filter(e=>e.kind==='twin')
if(twins.length){
if((this.twinLaserCd-=dt)<=0){
this.twinLaserCd=5.2
for(const t of twins){
const a=angle(t,this)+(t.blue?.08:-.08)
this.twinLasers.push({a:xy(t),b:offset(t,a,780),blue:t.blue,warn:.9,active:.45,dmg:Math.round(t.dmg*.9),hitPlayer:false})
}
this.sound('slash')
}
}
for(const l of this.twinLasers){
if(l.warn>0){l.warn-=dt;continue}
l.active-=dt
if(!l.hitPlayer&&distanceToLine(this,l.a,l.b)<20){
if(this.inv<=0&&this.ult<=0&&this.dashTime<=0){this.hurt(l.dmg,'twin');l.hitPlayer=true}
}
}
this.twinLasers=this.twinLasers.filter(l=>l.active>0)
}
act(e:Mob){
e.flash-=dt;e.exposed-=dt;e.shield=Math.max(0,e.shield-dt)
if(this.freeze>0||e.hp<=0)return
e.poison-=dt;e.slow-=dt;e.cd-=dt*this.tempo;e.stuck-=dt
if(e.stuck>0)return
const d=dist(e,this),a=angle(e,this)
let dir=a,v=e.speed*(e.slow>0?.18:e.poison>0?.72:1)
if(e.chief){this.bossAttack(e);if(this.tape?.owner===e)v=0;else if(e.hp<e.max/2)v*=1.35}
if(e.affix==='请假条')e.hp=Math.min(e.max,e.hp+dt*.025*e.max)
if(e.kind==='tank'){
const p=this.paper.nearest(e)
if(p)dir=angle(e,p)
if(this.paper.erase(e,this.time)){
const cell=(e.x>>5)+56*(e.y>>5)
if(e.lastCell!==cell){e.erased++;e.lastCell=cell}
if(e.erased===4){
e.stuck=.6;e.erased=0;e.lastCell=-1;this.drop(e,'rubber');this.sound('rub')
}
}
}
if(e.kind==='shooter'){
v*=d<145?-.72:d<245?0:1
if(e.wind>0){v=0;if((e.wind-=dt)<=0){this.fire(e,e.aim,270);e.cd=1.75}}
else if(e.cd<=0){e.wind=.54;e.aim=a}
}
if(e.kind==='dasher'){
if(e.cd<=0){e.cd=2;e.aim=a;e.wind=.26}
if(e.wind>0){dir=e.aim;v*=2.1;e.wind-=dt}
}
Object.assign(e,offset(e,dir,v*dt))
this.buckets.near(e,e.r+46,o=>{
if(o===e||o.hp<=0)return
const x=e.x-o.x,y=e.y-o.y,len=Math.hypot(x,y)||.1
if(len<e.r+o.r){const push=(e.r+o.r-len)*.16/len;e.x+=x*push;e.y+=y*push}
})
confine(e,e.r)
if(d<e.r+13){
this.hurt(e.dmg,e.kind)
if(e.kind==='bomber'&&e.hp>0)this.hit(e,99999)
}
}
loot(end=false){
for(let i=this.drops.length-1;i>=0;i--){
const p=this.drops[i],d=dist(p,this)
if(p.type==='rubber'){
if(this.dashTime<=0||d>31)continue
spawnShot(this,p,this.dashAngle,'rubber',75+this.lv*4,715,15,99,1);this.sound('rub')
}else{
if(!end&&d>21){
if(p.mag||d<104*(1+.55*this.passives.magnet)){p.mag=true;Object.assign(p,offset(p,angle(p,this),Math.min(d,dt*630)))}
continue
}
if(p.type==='bag')this.bagCount++
if(p.type==='heal')this.healCombat(25)
if(p.type==='xp')this.xp+=p.val*(1+.15*this.passives.magnet)
if(p.type==='gold'){this.gold+=p.val;if(!end)this.sound('coin')}
if(p.type==='magnet')this.attract()
}
this.drops.splice(i,1)
}
}
step(ix=0,iy=0){
if(this.phase!=='play')return
if(this.bagCount){this.bagCount--;this.openBag();return}
if(this.bonusDrafts>0){this.bonusDrafts--;this.lv++;this.inv=Math.max(this.inv,.55);this.draft();return}
if(this.xp>=this.need){
this.xp-=this.need;this.lv++;this.need=Math.floor(this.need*1.1+4)
this.inv=Math.max(this.inv,.55);this.draft();return
}
if(!this.bosses.length&&(this.seconds-=dt)<=0){
this.loot(true)
if(this.cursed.has('cheat')&&!this.cheatAwarded){this.cheatAwarded=true;this.bonusDrafts++}
if(this.bagCount||this.bonusDrafts||this.xp>=this.need)return
const clearGold=12+2*this.wave+(this.relics.has('midas')?15:0)
this.gold+=this.cursed.has('early_submit')?clearGold*2:clearGold
this.settleLoan()
if(this.wave===10)this.exam(true);else this.openShop()
return
}
this.time+=dt;this.noteTime-=dt;this.freeze-=dt;this.ult-=dt;this.inv-=dt;this.dashCd-=dt
this.vampCd=Math.max(0,this.vampCd-dt)
if((this.eraseTimer-=dt)<=0)this.eraseStacks=0
if((this.crossChainTimer-=dt)<=0)this.crossChain=0
this.shake=Math.max(0,this.shake-dt*30)
if((this.combo-=dt)<=0)this.streak=0
for(const f of this.fx.items)f.life-=dt
this.fx.sweep();this.paper.tick(this.time,this.inkLife)
if(!this.eventDone&&this.eventAt>0&&this.seconds<=this.eventAt)this.triggerEvent()
this.tickEvent()
if(this.wave>=2&&!this.bosses.length&&(this.formationCd-=dt)<=0){
this.formationCd=this.isHordeWave?7.5:11.5
this.spawnFormation(this.pick(formations))
}
if((this.spawnCd-=dt)<=0){
const hordeMul=this.isHordeWave?1.28:1
const cursedMul=this.cursed.has('early_submit')?1.35:1
this.spawnCd=Math.max(.18,(.84-this.wave*.044)/this.difficulty[2]/(this.path==='gold'?1.25:1)/hordeMul/cursedMul)
const batch=Math.round((1+Math.floor(this.wave/3)+(this.isHordeWave?1:0))*this.difficulty[2]*(this.cursed.has('early_submit')?1.35:1))
for(let i=0;i<batch&&this.mobs.length<320;i++){
const r=this.random()
this.spawn(this.wave>=6&&r<.14?'tank':this.wave>=4&&r<.28?'bomber':this.wave>=3&&r<.45?'shooter':this.wave>=2&&r<.65?'dasher':'chaser')
}
}
if(this.eliteDue&&this.wave>=2&&this.wave%5&&this.seconds<18){
this.eliteDue=false;this.spawn('elite');if(this.diff>=2&&this.wave>=6)this.spawn('elite')
}
this.buckets.rebuild(this.mobs)
this.onWhiteout=this.paper.isWhite(this)
this.move(ix,iy)
this.onWhiteout=this.paper.isWhite(this)
for(const p of this.props)if(p.zone&&p.value<1){
p.value=Math.max(0,p.value+dt*(dist(p,this)<58?.4:-.14))
if(p.value>=1){
if(++this.obelisks>=3)this.unlock('obelisk3')
this.blast(p,390,120,undefined,true);this.gain(4);this.gold+=Math.round(26*this.goldRate);this.sound('staple')
}
}
arsenal(this);projectiles(this)
this.tickTwinLasers()
for(const e of this.mobs)this.act(e)
this.mobs=this.mobs.filter(e=>e.hp>0)
if(this.freeze<=0)for(const p of this.pellets.items){
if(p.life<=0)continue
Object.assign(p,offset(p,p.a,p.v*dt));p.life-=dt
if(dist(this,p)<17){this.hurt(p.dmg,p.kind);p.life=0}
}
this.pellets.sweep()
if(this.phase==='play')this.loot()
}
}
