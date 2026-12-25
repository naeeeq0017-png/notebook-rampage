import {meta,ach,hero,weapon,passive,route,shop,relic,synergy,type Achievement,type Enemy,type Hero,type Key,type Meta,type Weapon,type Route,type Relic,type Voice,type Shop,type Passive} from '../contracts/v1.ts'
import {width,height} from '../core/geometry.ts'

export const levels=<K extends string>(ids:readonly K[])=>Object.fromEntries(ids.map(k=>[k,0])) as Record<K,number>
export const maxMeta=[6,6,6,5,3,5]
export const starts:Weapon[]=['pulse','orbit','lightning','drone','missile','boomerang']
export const maxPassive=[5,5,3,4,3]
export const difficulties=[
[1,1,1,1],[1.25,1.07,1.15,1.35],[1.55,1.13,1.28,1.7],[1.9,1.18,1.4,2.1],[2.35,1.24,1.55,2.6],[2.9,1.3,1.7,3.3],[1.35,1.12,1.22,2.2]]
export const pairs:Weapon[][][]=[[['frost','lightning']],[['venom','missile'],['venom','laser']],[['pulse','orbit'],['pulse','boomerang']],[['drone','lightning']],[['blackhole','venom'],['blackhole','missile']],[['orbit','boomerang']]]
export function daily(){
const date=new Date(),seed=date.getFullYear()*10000+(date.getMonth()+1)*100+date.getDate()
const bonus:Weapon=(['blackhole','boomerang','frost'] as const)[seed%3]
return {seed,bonus}
}
const saveKey='notebook-rampage/1'
export class Profile {
flowers=0;wins=0;spent=0;highest=1;bestKills=0;bestWave=0;daily=0
levels=levels(meta);badges=levels(ach)
persist(){try{localStorage.setItem(saveKey,JSON.stringify(this))}catch{/* Private storage may be disabled. */}}
load(){
try{
const saved=JSON.parse(localStorage.getItem(saveKey)||'{}')
for(const key of ['flowers','wins','spent','highest','bestKills','bestWave','daily'] as const)
if(Number.isSafeInteger(saved[key])&&saved[key]>=0)this[key]=saved[key]
for(const [i,k] of meta.entries())if(Number.isInteger(saved.levels?.[k])&&saved.levels[k]>=0&&saved.levels[k]<=maxMeta[i])this.levels[k]=saved.levels[k]
for(const k of ach)if(saved.badges?.[k])this.badges[k]=1
}catch{/* Invalid saves start fresh. */}
return this
}
available(id:Hero){return id==='berserker'?!!(this.badges.kill200||this.badges.evo1):id==='tycoon'?this.wins>0||this.spent+this.flowers>=160:true}
price(id:Meta){const i=meta.indexOf(id);return [18,16,20,18,24,22][i]+this.levels[id]*[18,16,20,20,28,22][i]}
upgrade(id:Meta){
const price=this.price(id)
if(price>this.flowers||this.levels[id]>=maxMeta[meta.indexOf(id)])return
this.levels[id]++;this.flowers-=price;this.spent+=price;this.persist()
}
refund(){this.flowers+=this.spent;this.spent=0;this.levels=levels(meta);this.persist()}
}
export type Phase='play'|'pause'|'draft'|'bag'|'shop'|'down'|'exam'
export type Sound=Voice|'ink'|'page'|'staple'|'slash'|'rub'|'chalk'|'coin'|'hurt'
export type Reward=`weapon.${Weapon}`|`passive.${Passive}`|`relic.${Relic}`|`shop.${Shop}`
type Offer={reward:Reward,cost:number,blood:boolean,sale:boolean,locked:boolean,sold:boolean}
export class Bag{
prizes:readonly Reward[]
gag:boolean
taken=false
constructor(prizes:Reward[],roll:number){
if(prizes.length!==3)throw Error('Expected three prizes')
this.prizes=Object.freeze(prizes.slice());this.gag=roll<.018
}
claim(give:(r:Reward)=>void){
if(this.taken)return
this.taken=true
this.prizes.forEach(give)
}
}
export class Run{
profile:Profile;id:Hero;diff:number;phase:Phase='play';sound:(s:Sound)=>void=()=>{}
rng:number;today=daily()
x=width/2;y=height/2;face=0;hp:number;maxHp:number;gold:number;xp=0;need=8;lv=1;rerolls:number
wave=1;kills=0;flowers=0;streak=0;best=0;obelisks=0;charge=0;ult=0;inv=0;freeze=0;phoenix=false;downBy:Enemy='chaser'
weapons=levels(weapon);passives=levels(passive);mods=levels(shop);relics=new Set<Relic>();damage=levels(weapon)
syn=levels(synergy);choices:Reward[]=[];offers:Offer[]=[];paths:Route[]=[];path?:Route;bag?:Bag
shopHeal=false;shopGift=false;allUsed=false;revived=false;rerollCost=0;won=false;banked=0;earned=0
note='';noteTime=0
constructor(profile:Profile,id:Hero,diff:number){
this.profile=profile;this.id=id;this.diff=diff
this.rng=diff===6?this.today.seed:Math.floor(Math.random()*2147483646)+1
const i=hero.indexOf(id),m=profile.levels
this.maxHp=this.hp=[105,120,100,105,138,108][i]+m.hp*15
this.gold=m.gold*15;this.rerolls=2+m.reroll+(i===3?1:i===5?2:0)
this.weapons[starts[i]]=1
if(diff===6){this.weapons[this.today.bonus]++;if(this.today.bonus==='frost')this.weapons.lightning++;this.updatePairs()}
}
random(){this.rng=this.rng*16807%2147483647;return this.rng/2147483647}
pick<T>(pool:readonly T[]){return pool[Math.floor(this.random()*pool.length)]}
get test(){return this.diff===6?this.today.seed%3:-1}
get tempo(){return this.test===0?1.35:1}
get difficulty(){return difficulties[this.diff]}
get tier(){return this.streak>=150?3:this.streak>=80?2:this.streak>=30?1:0}
get haste(){return this.tempo*(1+.06*this.profile.levels.haste+.16*this.passives.haste+.14*this.mods.m_spd+.08*this.tier)*(this.id==='ranger'?1.15:1)*(this.id==='berserker'||this.relics.has('berserk')?1+.8*(1-this.hp/this.maxHp):1)*(this.path==='overclk'?1.3:1)*(this.ult>0?1.95:1)}
get power(){return (1+.08*this.profile.levels.atk+.22*this.passives.might+.15*this.mods.m_atk)*(this.id==='berserker'?1+.45*(1-this.hp/this.maxHp):this.id==='tycoon'?1+Math.floor(this.gold/100)*.12:1)}
get area(){return (1+.16*this.mods.m_area)*(this.id==='storm'?1.25:this.id==='blade'?1.12:1)}
get speed(){return this.tempo*[232,246,218,224,230,228][hero.indexOf(this.id)]*(1+.14*this.passives.boots)*(this.path==='overclk'?1.3:1)}
get cooldown(){return [1.95,1,1.9,1.9,1.8,1.85][hero.indexOf(this.id)]*.8**this.passives.boots}
get goldRate(){return (1+.12*this.profile.levels.gold+.15*this.passives.magnet)*(this.id==='tycoon'?1.45:1)*(this.relics.has('midas')?1.5:1)*(this.path==='gold'?2:1)}
get inventory(){return weapon.filter(w=>this.weapons[w]>0)}
get discount(){return (this.path==='discount'?.7:1)*(this.id==='tycoon'?.8:1)}
notify(s:string){this.note=s;this.noteTime=2.2}
heal(hp:number){this.hp=Math.min(this.maxHp,this.hp+hp)}
unlock(k:Achievement){
if(!this.profile.badges[k]){this.profile.badges[k]=1;this.profile.persist();this.notify('ach.'+k)}
}
gain(n:number){this.flowers+=n*this.difficulty[3]*(1+.2*this.profile.levels.greed)*(this.path==='overclk'?2:1)}
pair(i:number,extra?:Weapon){return pairs[i].some(pair=>pair.every(w=>this.weapons[w]||w===extra))}
updatePairs(){
synergy.forEach((s,i)=>{if(this.pair(i)&&!this.syn[s]){this.syn[s]=1;this.notify('synergy.'+s)}})
if(Object.values(this.syn).reduce((a,b)=>a+b,0)>=2)this.unlock('syn2')
}
valid(r:Reward){
const [kind,id]=r.split('.')
if(kind==='weapon'){const lv=this.weapons[id as Weapon];return lv<5&&(lv>0||this.inventory.length<5)}
if(kind==='passive')return this.passives[id as Passive]<maxPassive[passive.indexOf(id as Passive)]
return kind!=='relic'||!this.relics.has(id as Relic)
}
label(r:Reward):Key{
if(r.startsWith('weapon.')&&this.weapons[r.slice(7) as Weapon]===4)return 'evo.'+r.slice(7) as Key
return r
}
give(r:Reward){
if(!this.valid(r))r='shop.m_atk'
const [kind,id]=r.split('.')
if(kind==='weapon'){
if(++this.weapons[id as Weapon]===5){
this.sound('vo-evo-weapon');this.unlock('evo1')
if(this.inventory.filter(w=>this.weapons[w]===5).length>=3)this.unlock('evo3')
}
this.updatePairs()
}else if(kind==='passive')this.passives[id as Passive]++
else if(kind==='relic')this.relics.add(id as Relic)
else this.mods[id as Shop]++
if(id==='vamp'||id==='m_armor'){this.maxHp+=25;this.heal(25)}
if(id==='m_ult')this.charge=Math.min(100,this.charge+50)
}
pool(group:'weapon'|'passive'|'shop'|'relic'){
return ({weapon,passive,relic,shop}[group] as readonly string[]).map(id=>group+'.'+id as Reward).filter(r=>this.valid(r))
}
draft(){
this.phase='draft'
const pool=[...this.pool('weapon'),...this.pool('passive')]
if(pool.length<3)pool.push(...this.pool('shop'))
this.choices=[]
while(this.choices.length<3){
const weights=pool.map(k=>{
if(!k.startsWith('weapon.'))return 1.3
const id=k.slice(7) as Weapon,lv=this.weapons[id]
return lv===4?3.8:lv?2.2:pairs.some((_,i)=>!this.pair(i)&&this.pair(i,id))?3:1.7
})
let x=this.random()*weights.reduce((a,b)=>a+b,0)
this.choices.push(pool.splice(weights.findIndex(w=>(x-=w)<=0),1)[0])
}
}
choose(i:number){
if(this.phase!=='draft')return
if(i<0){if(this.allUsed)return;this.allUsed=true;this.choices.forEach(r=>this.give(r))}
else if(this.choices[i])this.give(this.choices[i]);else return
if(this.relics.has('chrono'))this.freeze=2.2
this.phase='play';this.sound('vo-level-up')
}
openBag(){
const rewards:Reward[]=[]
for(const group of ['weapon','relic','passive'] as const){
const pool=this.pool(group).filter(k=>group!=='weapon'||this.weapons[k.slice(7) as Weapon])
rewards.push(this.pick(pool.length?pool:this.pool('shop').filter(r=>!rewards.includes(r))))
}
this.bag=new Bag(rewards,this.random());this.phase='bag';this.sound('vo-lucky-wheel')
}
claim(){if(this.phase==='bag'){this.bag?.claim(r=>this.give(r));this.phase='play'}}
openShop(){
this.phase='shop';this.shopGift=this.shopHeal=false;this.rerollCost=8+this.wave*2
this.paths=[this.pick(route)];this.paths.push(this.pick(route.filter(r=>!this.paths.includes(r))))
this.refill();this.sound('page')
}
refill(){
this.offers=this.offers.filter(o=>o.locked&&!o.sold&&this.valid(o.reward))
while(this.offers.length<4){
const roll=this.random(),pool=this.pool(roll<.48?'weapon':roll<.71?'relic':'shop').filter(k=>!this.offers.some(o=>o.reward===k))
const reward=this.pick(pool.length?pool:this.pool('shop').filter(k=>!this.offers.some(o=>o.reward===k)))
const [kind,id]=reward.split('.'),lv=this.weapons[id as Weapon]
const base=kind==='shop'?[16,18,16,18,16,17][shop.indexOf(id as Shop)]:kind==='relic'?[36,34,34,38,32,32,35,42][relic.indexOf(id as Relic)]:lv===4?42:lv?20+lv*6:22
const blood=this.random()<.14&&this.hp>this.maxHp*.4,sale=!blood&&this.random()<.22
const cost=Math.round(base*(blood?.6:this.discount*(sale?.65:1)))
this.offers.push({reward,cost,blood,sale,locked:false,sold:false})
}
}
reroll(){
if(this.phase==='draft'&&this.rerolls>0){this.rerolls--;this.draft()}
else if(this.phase==='shop'&&this.offers.some(o=>!o.locked)){
if(this.rerolls>0)this.rerolls--
else if(this.gold>=this.rerollCost){this.gold-=this.rerollCost;this.rerollCost+=5}
else return
this.refill()
}
}
buy(i:number){
const o=this.offers[i]
if(this.phase!=='shop'||!o||o.sold||!this.valid(o.reward))return
if(o.blood){if(this.hp<=o.cost)return;this.hp-=o.cost}
else{if(this.gold<o.cost)return;this.gold-=o.cost}
o.sold=true;o.locked=false;this.give(o.reward);this.sound('coin')
}
exam(win:boolean){
if(this.phase==='exam')return
this.phase='exam';this.won=win
const p=this.profile
if(win){
this.unlock('win0');p.wins++
if(this.diff===6){this.unlock('daily');p.daily=this.today.seed}
else p.highest=Math.max(p.highest,Math.min(5,this.diff+1))
this.gain(35);this.sound('vo-victory')
}
this.earned=Math.floor(this.flowers)+3*this.wave-this.banked;this.banked+=this.earned
p.flowers+=this.earned;p.bestKills=Math.max(p.bestKills,this.kills);p.bestWave=Math.max(p.bestWave,this.wave);p.persist()
}
}
