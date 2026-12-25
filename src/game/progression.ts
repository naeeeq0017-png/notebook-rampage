import {meta,ach,hero,weapon,passive,route,shop,relic,cursed,synergy,type Achievement,type Enemy,type Hero,type Key,type Meta,type Weapon,type Route,type Relic,type Cursed,type Voice,type Shop,type Passive} from '../contracts/v1.ts'
import {width,height,clamp} from '../core/geometry.ts'

export const levels=<K extends string>(ids:readonly K[])=>Object.fromEntries(ids.map(k=>[k,0])) as Record<K,number>
export const maxMeta=[6,6,6,5,3,5]
export const starts:Weapon[]=['pulse','orbit','lightning','drone','missile','boomerang']
export const maxPassive=[5,5,3,4,3]
export const maxShopMod=3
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
export type Reward=`weapon.${Weapon}`|`passive.${Passive}`|`relic.${Relic}`|`cursed.${Cursed}`|`shop.${Shop}`
export type Offer={reward:Reward,cost:number,blood:boolean,sale:boolean,locked:boolean,sold:boolean}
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
weapons=levels(weapon);passives=levels(passive);mods=levels(shop);relics=new Set<Relic>();cursed=new Set<Cursed>();damage=levels(weapon)
syn=levels(synergy);choices:Reward[]=[];offers:Offer[]=[];paths:Route[]=[];path?:Route;bag?:Bag
shopHeal=false;allUsed=false;revived=false;rerollCost=0;rerollCount=0;won=false;banked=0;earned=0
evoStamps=0;shields=0;moveRatio=.5;eraseStacks=0;eraseTimer=0;onWhiteout=false;isDashing=false
loanUsed=false;loanDue=0;lastInterest=0;bonusDrafts=0
note='';noteTime=0
constructor(profile:Profile,id:Hero,diff:number){
this.profile=profile;this.id=id;this.diff=diff
this.rng=diff===6?this.today.seed:Math.floor(Math.random()*2147483646)+1
const i=hero.indexOf(id),m=profile.levels
this.maxHp=this.hp=[80,120,105,105,140,108][i]+m.hp*15
this.gold=m.gold*15;this.rerolls=m.reroll+(id==='queen'?1:0)
this.weapons[starts[i]]=1
if(diff===6){this.weapons[this.today.bonus]++;if(this.today.bonus==='frost')this.weapons.lightning++;this.updatePairs()}
}
random(){this.rng=this.rng*16807%2147483647;return this.rng/2147483647}
pick<T>(pool:readonly T[]){return pool[Math.floor(this.random()*pool.length)]}
get test(){return this.diff===6?this.today.seed%3:-1}
get tempo(){return this.test===0?1.35:1}
get difficulty(){return difficulties[this.diff]}
get diffLevel(){return this.diff===6?2:this.diff}
get tier(){return this.streak>=150?3:this.streak>=80?2:this.streak>=30?1:0}
get maxWeapons(){return this.id==='storm'?4:5}
get maxPassiveSlots(){return 3}
get maxRelicSlots(){return 4}
get activePassives(){return passive.filter(p=>this.passives[p]>0).length}
get draftCount(){return this.id==='queen'?4:3}
get inkLife(){return this.id==='ranger'?2.8:2}
get rangeScale(){return this.id==='blade'?.65:1}
get rangerFast(){return this.id==='ranger'&&this.moveRatio>=.65}
get rangerIdle(){return this.id==='ranger'&&this.moveRatio<.15}
get missingHp(){return Math.max(0,1-this.hp/Math.max(1,this.maxHp))}
get canShopHeal(){return this.id!=='berserker'}
get inflation(){return 1+.16*(this.wave-1)}
get surcharge(){return (this.id==='tycoon'?1.35:1)*(this.cursed.has('cheat')?1.3:1)}
shopPriceMul(sale=false){return Math.max(.65,(this.path==='discount'?.7:1)*(sale?.65:1))*this.surcharge}
get discount(){return this.shopPriceMul(false)}
get healCost(){return Math.max(1,Math.round((22+4*this.wave)*this.shopPriceMul(false)))}
get bloodCost(){
const base=clamp(Math.round(this.maxHp*.22),18,40)
return this.id==='berserker'?Math.max(9,Math.round(base*.5)):base
}
get haste(){
const m=this.missingHp
return this.tempo
*(1+.06*this.profile.levels.haste+.16*this.passives.haste+.14*this.mods.m_spd+.08*this.tier)
*(this.rangerFast?1.35:this.rangerIdle?.5:1)
*(this.id==='berserker'?1+1.4*m:1)
*(this.relics.has('berserk')?1+.8*m:1)
*(this.path==='overclk'?1.3:1)
*(this.ult>0?1.95:1)
}
get power(){
return (1+.08*this.profile.levels.atk+.22*this.passives.might+.15*this.mods.m_atk)
*(this.id==='storm'?1+.12*this.eraseStacks:1)
*(this.id==='tycoon'?1+Math.min(1,Math.floor(this.gold/50)*.1):1)
*(this.cursed.has('gaokao')?1.4:1)
}
get area(){return (1+.16*this.mods.m_area)*(this.id==='storm'?1.35:1)}
get speed(){
return this.tempo
*[242,244,198,222,230,228][hero.indexOf(this.id)]
*(1+.14*this.passives.boots)
*(this.path==='overclk'?1.3:1)
*(this.cursed.has('gaokao')?.85:1)
*(this.onWhiteout&&!this.isDashing?.55:1)
}
get cooldown(){return [1.9,.95,1.85,1.9,1.8,1.85][hero.indexOf(this.id)]*.8**this.passives.boots}
get goldRate(){return (1+.12*this.profile.levels.gold+.15*this.passives.magnet)*(this.id==='tycoon'?1.4:1)*(this.relics.has('midas')?1.5:1)*(this.path==='gold'?2:1)}
get inventory(){return weapon.filter(w=>this.weapons[w]>0)}
notify(s:string){this.note=s;this.noteTime=2.2}
heal(hp:number){this.hp=Math.min(this.maxHp,this.hp+Math.round(hp))}
healCombat(hp:number){
if(hp<=0)return 0
const cap=this.id==='berserker'?Math.floor(this.maxHp*.55):this.maxHp
if(this.hp>=cap)return 0
const before=this.hp
this.hp=Math.min(cap,this.hp+Math.round(hp))
return this.hp-before
}
unlock(k:Achievement){
if(!this.profile.badges[k]){this.profile.badges[k]=1;this.profile.persist();this.notify('ach.'+k)}
}
gain(n:number){this.flowers+=n*this.difficulty[3]*(1+.2*this.profile.levels.greed)*(this.path==='overclk'?2:1)}
pair(i:number,extra?:Weapon){return pairs[i].some(pair=>pair.every(w=>this.weapons[w]||w===extra))}
weaponHasSynergy(w:Weapon){return synergy.some((s,i)=>this.syn[s]>0&&pairs[i].some(pair=>pair.includes(w)))}
canEvolve(w:Weapon){return this.weaponHasSynergy(w)||this.evoStamps>0}
evoNeedsStamp(w:Weapon){return this.weapons[w]===4&&!this.weaponHasSynergy(w)}
updatePairs(){
synergy.forEach((s,i)=>{if(this.pair(i)&&!this.syn[s]){this.syn[s]=1;this.notify('synergy.'+s)}})
if(Object.values(this.syn).reduce((a,b)=>a+b,0)>=2)this.unlock('syn2')
}
valid(r:Reward){
const [kind,id]=r.split('.')
if(kind==='weapon'){
const w=id as Weapon,lv=this.weapons[w]
if(lv>=5)return false
if(lv===4)return this.canEvolve(w)
return lv>0||this.inventory.length<this.maxWeapons
}
if(kind==='passive'){
const p=id as Passive,lv=this.passives[p]
return lv<maxPassive[passive.indexOf(p)]&&(lv>0||this.activePassives<this.maxPassiveSlots)
}
if(kind==='relic')return !this.relics.has(id as Relic)&&this.relics.size<this.maxRelicSlots
if(kind==='cursed')return !this.cursed.has(id as Cursed)
return this.mods[id as Shop]<maxShopMod
}
label(r:Reward):Key{
if(r.startsWith('weapon.')&&this.weapons[r.slice(7) as Weapon]===4)return 'evo.'+r.slice(7) as Key
return r
}
give(r:Reward){
if(!this.valid(r)){
const fallback=this.pool('shop')[0]
if(!fallback){this.gold+=20;return}
r=fallback
}
const [kind,id]=r.split('.')
if(kind==='weapon'){
const w=id as Weapon
if(this.weapons[w]===4&&!this.weaponHasSynergy(w)&&this.evoStamps>0)this.evoStamps--
if(++this.weapons[w]===5){
this.sound('vo-evo-weapon');this.unlock('evo1')
if(this.inventory.filter(x=>this.weapons[x]===5).length>=3)this.unlock('evo3')
}
this.updatePairs()
}else if(kind==='passive')this.passives[id as Passive]++
else if(kind==='relic')this.relics.add(id as Relic)
else if(kind==='cursed'){
this.cursed.add(id as Cursed)
if(id==='red_scribble'){this.maxHp=Math.max(30,this.maxHp-25);this.hp=Math.min(this.hp,this.maxHp)}
}else this.mods[id as Shop]++
if(id==='vamp'||id==='m_armor'){
this.maxHp+=25
if(this.id==='berserker')this.healCombat(25)
else this.heal(25)
}
if(id==='m_ult')this.charge=Math.min(100,this.charge+50)
}
pool(group:'weapon'|'passive'|'shop'|'relic'|'cursed'){
return ({weapon,passive,relic,cursed,shop}[group] as readonly string[]).map(id=>group+'.'+id as Reward).filter(r=>this.valid(r))
}
draft(){
this.phase='draft'
const pool=[...this.pool('weapon'),...this.pool('passive')]
if(pool.length<this.draftCount)pool.push(...this.pool('shop').filter(r=>!pool.includes(r)))
if(pool.length<this.draftCount)pool.push(...this.pool('relic').filter(r=>!pool.includes(r)))
this.choices=[]
while(this.choices.length<this.draftCount&&pool.length){
const weights=pool.map(k=>{
if(!k.startsWith('weapon.'))return 1.3
const id=k.slice(7) as Weapon,lv=this.weapons[id]
return lv===4?3.8:lv?2.2:pairs.some((_,i)=>!this.pair(i)&&this.pair(i,id))?3:1.7
})
let x=this.random()*weights.reduce((a,b)=>a+b,0)
this.choices.push(pool.splice(weights.findIndex(w=>(x-=w)<=0),1)[0])
}
if(!this.choices.length)this.phase='play'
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
const pool=this.pool(group).filter(k=>(group!=='weapon'||this.weapons[k.slice(7) as Weapon])&&!rewards.includes(k))
const fallback=[...this.pool('weapon'),...this.pool('shop'),...this.pool('relic'),...this.pool('passive'),...this.pool('cursed')].filter(r=>!rewards.includes(r))
const choice=pool.length?this.pick(pool):fallback.length?this.pick(fallback):(['shop.m_atk','shop.m_spd','shop.m_crit'] as Reward[]).find(r=>!rewards.includes(r))!
rewards.push(choice)
}
this.bag=new Bag(rewards,this.random());this.phase='bag';this.sound('vo-lucky-wheel')
}
claim(){if(this.phase==='bag'){this.bag?.claim(r=>this.give(r));this.phase='play'}}
offerPrice(reward:Reward,sale:boolean,blood:boolean){
if(blood)return this.bloodCost
const [kind,id]=reward.split('.')
let rawBase=22
if(kind==='shop'){
const s=id as Shop
rawBase=[16,18,16,18,16,17][shop.indexOf(s)]*(1+.35*this.mods[s])
}else if(kind==='relic'){
rawBase=[38,36,36,40,34,34,38,44][relic.indexOf(id as Relic)]
}else if(kind==='cursed'){
rawBase=[26,28,26,24,28,24][cursed.indexOf(id as Cursed)]
}else{
const lv=this.weapons[id as Weapon]
rawBase=lv===4?46:lv?22+lv*6:24
}
return Math.max(1,Math.round(rawBase*this.inflation*this.shopPriceMul(sale)))
}
openShop(){
this.phase='shop';this.shopHeal=false;this.rerollCount=0;this.rerollCost=10+3*this.wave;this.lastInterest=0
if(this.id==='tycoon'){
this.lastInterest=Math.min(45,Math.floor(this.gold*.1))
this.gold+=this.lastInterest
}
this.paths=[this.pick(route)];this.paths.push(this.pick(route.filter(r=>!this.paths.includes(r))))
this.refill();this.sound('page')
}
refill(){
this.offers=this.offers.filter(o=>o.locked&&!o.sold&&this.valid(o.reward))
const hasCursed=()=>this.offers.some(o=>o.reward.startsWith('cursed.'))
const wantCursed=!hasCursed()&&this.pool('cursed').length>0&&this.random()<.55
while(this.offers.length<4){
const taken=(k:Reward)=>this.offers.some(o=>o.reward===k)
let reward:Reward|undefined
if(wantCursed&&!hasCursed()){
const cp=this.pool('cursed').filter(k=>!taken(k))
if(cp.length)reward=this.pick(cp)
}
if(!reward){
const roll=this.random()
const primary=roll<.44?'weapon':roll<.68?'relic':'shop'
const order=[primary,'weapon','relic','shop','cursed'] as const
for(const grp of order){
const p=this.pool(grp).filter(k=>!taken(k))
if(p.length){reward=this.pick(p);break}
}
}
if(!reward)break
const [kind,id]=reward.split('.')
const evo=kind==='weapon'&&this.weapons[id as Weapon]===4
const bloodEligible=kind==='relic'||kind==='cursed'||evo
const canBlood=bloodEligible&&this.hp>this.bloodCost&&(this.id==='berserker'||this.hp>this.maxHp*.4)
const blood=canBlood&&this.random()<(this.id==='berserker'?.35:.28)
const sale=!blood&&this.random()<.22
const cost=this.offerPrice(reward,sale,blood)
this.offers.push({reward,cost,blood,sale,locked:false,sold:false})
}
if(this.id==='berserker'&&this.hp>this.bloodCost&&!this.offers.some(o=>o.blood)){
const target=this.offers.find(o=>!o.locked&&(o.reward.startsWith('relic.')||o.reward.startsWith('cursed.')||o.reward.startsWith('weapon.')))||this.offers.find(o=>!o.locked)
if(target){target.blood=true;target.sale=false;target.cost=this.bloodCost}
}
}
reroll(){
if(this.phase==='draft'&&this.rerolls>0){this.rerolls--;this.draft()}
else if(this.phase==='shop'&&this.offers.some(o=>!o.locked)){
if(this.rerolls>0)this.rerolls--
else if(this.gold>=this.rerollCost){
this.gold-=this.rerollCost;this.rerollCount++;this.rerollCost+=8*this.rerollCount
}else return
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
buyHeal(){
if(this.phase!=='shop'||!this.canShopHeal||this.shopHeal||this.hp>=this.maxHp||this.gold<this.healCost)return false
this.gold-=this.healCost;this.heal(30);this.shopHeal=true;this.sound('coin');return true
}
takeLoan(){
if(this.phase!=='shop'||this.loanUsed)return false
this.loanUsed=true;this.gold+=50;this.loanDue=65;this.sound('coin')
this.notify('赊账 +50 金！下波过波扣 65 金本息')
return true
}
settleLoan(){
if(this.loanDue<=0)return 0
const due=this.loanDue;this.loanDue=0
const paid=Math.min(this.gold,due)
this.gold-=paid
const short=due-paid
if(short>0){
const hpLoss=Math.min(Math.max(0,this.hp-1),Math.max(1,Math.round(this.maxHp*.1*(short/due)+short*.25)))
this.hp=Math.max(1,this.hp-hpLoss)
this.notify('赊账违约！清零存款并扣 '+hpLoss+' 血')
return hpLoss
}
this.notify('已还清赊账本息 65 金')
return 0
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
