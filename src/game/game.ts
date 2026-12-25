import {Run,levels} from './progression.ts'
import {Paper} from './paper.ts'
import {angle,dist,dt,offset,confine,xy,width,height,crossing,tau,Buckets,Pool,type Point} from '../core/geometry.ts'
import {enemy,weapon,type Route,type Enemy,type Weapon} from '../contracts/v1.ts'
import {arsenal,projectiles,chain,spawnShot,type Shot,type Field} from './weapons.ts'
export type Mob=Point&{kind:Enemy,id:number,hp:number,max:number,r:number,speed:number,dmg:number,chief:boolean,blue:boolean,affix:string,slow:number,poison:number,flash:number,cd:number,aim:number,wind:number,erased:number,lastCell:number,stuck:number,exposed:number,stage:number}
type Drop=Point&{type:'xp'|'gold'|'heal'|'magnet'|'bag'|'rubber',val:number,mag:boolean}
type Fx=Point&{kind:'cross'|'ring'|'stamp'|'bolt'|'slash'|'dust'|'text'|'compass'|'chalk'|'danger',life:number,duration:number,r:number,end?:Point,label:string}
type Pellet=Point&{a:number,v:number,life:number,kind:Enemy,dmg:number}
const defs=[[12,16,90,9,2,2],[10,11,148,11,3,2],[12,15,128,18,4,3],[13,22,76,10,4,3],[18,62,64,16,7,5],[24,240,100,19,24,18],[30,680,108,22,45,32],[42,1380,94,26,85,60]]
export class Game extends Run{
paper=new Paper();mobs:Mob[]=[];buckets=new Buckets<Mob>()
drops:Drop[]=[];shots=new Pool<Shot>();pellets=new Pool<Pellet>();fx=new Pool<Fx>();fields:Field[]=[]
props:(Point&{zone:boolean,value:number})[]=[]
time=0;seconds=0;spawnCd=0;eliteDue=true;serial=0;shake=0
dashTime=0;dashCd=0;dashAngle=0;crossed=false;lastCross?:Point;stamps=0;combo=0
vampCount=0;orbit=0;timers=levels(weapon);bladeCd=0;bagCount=0
tape?:{a:Point,b:Point,life:number,owner:Mob}
get bosses(){return this.mobs.filter(e=>e.chief&&e.hp>0)}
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
this.seconds=Math.min(44,29+this.wave*1.5);this.eliteDue=true;this.spawnCd=.25
for(let i=0;i<(path==='barrels'||this.test===1?9:3);i++)this.props.push({...this.position(165,330),zone:false,value:18})
for(let i=0;i<(path==='obelisk'?2:this.wave%2===0?1:0);i++)this.props.push({...this.position(155,170),zone:true,value:0})
for(let i=0;i<9+Math.min(10,this.wave);i++)this.spawn('chaser',this.position(185,255))
if(path==='elite')this.spawn('elite')
if(this.wave===5){
this.spawn('twin',offset(this,0,300));this.spawn('twin',offset(this,Math.PI,300),true);this.sound('vo-elite-warn')
}else if(this.wave%5===0){this.spawn('boss');this.sound('vo-boss-box')}
else this.sound('vo-wave-start')
this.buckets.rebuild(this.mobs)
this.notify(this.wave===1?'冲过旧蓝线，打叉炸怪':this.wave===5?'课代表双子 · 左右夹击':this.wave%5===0?'横冲切断黄胶带！':'第 '+this.wave+' 波')
}
spawn(kind:Enemy,p=this.position(),blue=false){
const [r,base,speed,dmg]=defs[enemy.indexOf(kind)],chief=kind==='twin'||kind==='boss'
const affix=kind==='elite'&&this.diff?this.pick(['抄小抄','开小差','请假条']):''
const hp=base*this.difficulty[0]*(1+.24*(this.wave-1)+Math.max(0,this.wave-10)*.35)
const e:Mob={...xy(p),id:++this.serial,kind,r,hp,max:hp,chief,blue,affix,dmg:dmg+this.wave-1,speed:speed*this.difficulty[1]*this.tempo*(affix==='开小差'?1.55:1)*(this.path==='overclk'?1.3:1),aim:0,wind:0,cd:1+this.random(),slow:0,flash:0,poison:0,erased:0,lastCell:-1,stuck:0,exposed:0,stage:0}
this.mobs.push(e)
if(kind==='elite')this.sound('vo-elite-warn')
return e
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
blast(p:Point,r:number,dmg:number,source?:Weapon,instant=false){
this.effect('ring',p,r)
this.buckets.near(p,r+48,e=>{
if(e.hp>0&&dist(e,p)<r+e.r)this.hit(e,instant&&!e.chief?99999:dmg,source)
})
}
hit(e:Mob,base:number,source?:Weapon){
if(e.hp<=0)return
const crit=this.random()<.05+(this.test===1?.35:0)+this.tier*.05+.07*this.passives.might+this.mods.m_crit*.1+(this.relics.has('critEye')?.2:0)
const dmg=Math.max(1,Math.round(base*this.power*(crit?(this.relics.has('critEye')?2.5:1.85):1)*(e.slow>0?1.3:1)*(e.exposed>0?2:1)))
if(source)this.damage[source]+=Math.min(dmg,e.hp)
e.hp-=dmg;e.flash=.095
if(crit||e.chief)this.effect('text',e,0,.4,undefined,''+dmg+(crit?'!':''))
if(e.hp<=0)this.kill(e)
if((source==='laser'||source==='missile')&&e.poison>0&&this.syn.detonate){
e.poison=0;this.blast(e,92,34)
}
}
kill(e:Mob){
this.kills++;this.streak++;this.combo=2.8;this.best=Math.max(this.best,this.streak)
this.effect('dust',e,e.r+14,.35);this.sound('chalk')
if(this.kills===200)this.unlock('kill200')
if(this.kills===500)this.unlock('kill500')
if(this.streak===80)this.unlock('streak80')
const elite=e.kind==='elite',def=defs[enemy.indexOf(e.kind)]
if(this.ult<=0)this.charge=Math.min(100,this.charge+(e.chief?100:elite?30:2.3)*(1+.35*this.mods.m_ult))
if(e.chief||elite){
this.gain(e.chief?28:8);this.drop(e,'bag',1,true);this.shake=9
for(let i=0;i<(e.chief?14:7);i++)this.drop(offset(e,i,32),'gold',Math.round(def[5]*this.goldRate/4))
if(e.chief&&!this.bosses.length){this.seconds=1.2;this.tape=undefined;this.attract()}
}else{
if(this.kills%14===0)this.gain(1)
this.drop(e,'xp',def[4])
if(this.random()<.48)this.drop(offset(e,2,10),'gold',Math.max(1,Math.round(def[5]*this.goldRate)))
if(this.random()<.018)this.drop(e,this.random()<.55?'heal':'magnet')
}
const tier=this.tier
if(tier>this.stamps){
this.stamps=tier;const p=this.lastCross||offset(this,this.face,-28)
this.effect('stamp',p,58,.25,undefined,['','阅','满分','保送'][tier])
this.attract(p,260)
this.sound(tier===1?'vo-streak-30':'vo-streak-80')
}
const vamp=this.passives.vamp+(this.id==='berserker'?1:0)
if(vamp&&++this.vampCount>=Math.max(7,17-vamp*3)){this.vampCount=0;this.heal(3+vamp)}
if(e.affix==='抄小抄')for(let i=0;i<4;i++)this.spawn('dasher',offset(e,i*1.57,21))
if(e.kind==='bomber'){this.paper.cover(e,this.time);this.blast(e,82,28)}
if(this.relics.has('corpse')&&this.random()<.28)this.blast(e,92,28+3*this.lv)
if(this.weapons.venom===5&&e.poison>0){
this.buckets.near(e,78,o=>{if(o.hp>0&&dist(o,e)<78)o.poison=2.5})
this.blast(e,78,24,'venom')
}
}
attract(p?:Point,r=0){for(const d of this.drops)if(d.type!=='rubber'&&(!p||dist(p,d)<r))d.mag=true}
hurt(dmg:number,by:Enemy){
if(this.phase!=='play'||this.inv>0||this.ult>0||this.dashTime>0)return
this.hp=Math.max(0,this.hp-Math.round(dmg));this.inv=.58;this.shake=7;this.sound('hurt')
this.effect('text',this,0,.5,undefined,'-'+Math.round(dmg))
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
dash(a=this.face){
if(this.phase!=='play'||this.dashCd>0)return
this.dashTime=.17;this.dashCd=this.cooldown;this.inv=Math.max(this.inv,.26)
this.face=this.dashAngle=a;this.crossed=false;this.sound('slash')
if(this.id==='blade'){this.effect('compass',this,63,.43);this.blast(this,63,22+this.lv*2)}
if(this.relics.has('dashZap'))chain(this,this,4,28+this.lv*3)
}
move(ix:number,iy:number){
const before=xy(this),mag=Math.hypot(ix,iy),dashing=this.dashTime>0
if(!dashing&&mag<.05)return
this.face=dashing?this.dashAngle:Math.atan2(iy,ix)
const speed=dashing?900:this.speed*Math.min(1,mag)
Object.assign(this,offset(this,this.face,speed*(dashing?Math.min(dt,this.dashTime):dt)));confine(this)
if(!dashing){this.paper.draw(before,this,this.time);return}
this.dashTime-=dt
// Peel first, so crossing the newly exposed line in this very step counts.
for(const p of this.paper.reveal(this)){
spawnShot(this,p,this.face,'paper',0,650,50,999,.52);this.sound('page')
}
if(!this.crossed){
const p=this.paper.cross(before,this,this.time)
if(p){
this.crossed=true;this.lastCross=p;this.effect('cross',p,46,.42)
this.shake=4;this.sound('slash');this.blast(p,80,52+this.lv*4)
}
}
if(this.tape&&crossing(before,this,this.tape.a,this.tape.b)){
this.tape.owner.exposed=2;this.tape=undefined;this.notify('胶带撕开！两秒双倍伤害');this.sound('page')
}
if(this.dashTime<=0&&this.relics.has('dashZap'))chain(this,this,4,28+this.lv*3)
}
ultimate(){
if(this.phase!=='play'||this.charge<100)return
this.charge=0;this.ult=4.4;this.pellets.clear();this.blast(this,340,52);this.shake=8;this.sound('page')
this.notify('铃响前五分钟 · 无敌猛攻！')
}
fire(e:Mob,a:number,v=200){
this.pellets.add({...xy(e),a,v:v*(this.path==='overclk'?1.3:1),life:4,kind:e.kind,dmg:e.dmg*.76})
}
bossAttack(e:Mob){
if(e.kind==='boss'&&!this.tape&&e.stage<2&&e.hp/e.max<=[.7,.35][e.stage]){
e.stage++
const a=angle(e,this)
this.tape={a:xy(e),b:offset(e,a,660),life:.8,owner:e}
this.notify('横冲切胶带！')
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
act(e:Mob){
e.flash-=dt;e.exposed-=dt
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
if(p.type==='heal')this.heal(25)
if(p.type==='xp')this.xp+=p.val*(1+.15*this.passives.magnet+(this.id==='queen'?.15:0))
if(p.type==='gold'){this.gold+=p.val;if(!end)this.sound('coin')}
if(p.type==='magnet')this.attract()
}
this.drops.splice(i,1)
}
}
step(ix=0,iy=0){
if(this.phase!=='play')return
if(this.bagCount){this.bagCount--;this.openBag();return}
if(this.xp>=this.need){
this.xp-=this.need;this.lv++;this.need=Math.floor(this.need*1.1+4)
this.inv=Math.max(this.inv,.55);this.draft();return
}
if(!this.bosses.length&&(this.seconds-=dt)<=0){
this.loot(true)
if(this.bagCount||this.xp>=this.need)return
this.gold+=15+4*this.wave+(this.relics.has('midas')?25:0)
if(this.wave===10)this.exam(true);else this.openShop()
return
}
this.time+=dt;this.noteTime-=dt;this.freeze-=dt;this.ult-=dt;this.inv-=dt;this.dashCd-=dt;this.shake=Math.max(0,this.shake-dt*30)
if((this.combo-=dt)<=0)this.streak=0
for(const f of this.fx.items)f.life-=dt
this.fx.sweep();this.paper.tick(this.time)
if((this.spawnCd-=dt)<=0){
this.spawnCd=Math.max(.22,(.84-this.wave*.044)/this.difficulty[2]/(this.path==='gold'?1.25:1))
for(let i=0;i<Math.round((1+Math.floor(this.wave/3))*this.difficulty[2])&&this.mobs.length<320;i++){
const r=this.random()
this.spawn(this.wave>=6&&r<.14?'tank':this.wave>=4&&r<.28?'bomber':this.wave>=3&&r<.45?'shooter':this.wave>=2&&r<.65?'dasher':'chaser')
}
}
if(this.eliteDue&&this.wave>=2&&this.wave%5&&this.seconds<18){
this.eliteDue=false;this.spawn('elite');if(this.diff>=2&&this.wave>=6)this.spawn('elite')
}
this.buckets.rebuild(this.mobs)
this.move(ix,iy)
for(const p of this.props)if(p.zone&&p.value<1){
p.value=Math.max(0,p.value+dt*(dist(p,this)<58?.4:-.14))
if(p.value>=1){
if(++this.obelisks>=3)this.unlock('obelisk3')
this.blast(p,390,120,undefined,true);this.gain(4);this.gold+=Math.round(48*this.goldRate);this.sound('staple')
}
}
arsenal(this);projectiles(this)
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
