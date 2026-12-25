import type {Game,Mob} from './game.ts'
import {weapon,type Weapon} from '../contracts/v1.ts'
import {angle,dist,dt,tau,xy,offset,distanceToLine,type Point} from '../core/geometry.ts'
type Source=Weapon|'paper'|'rubber'
export type Shot=Point&{a:number,kind:Source,dmg:number,v:number,r:number,left:number,life:number,age:number,back:boolean,hit:Set<number>}
export type Field=Point&{kind:'blackhole'|'venom',r:number,dmg:number,life:number,tick:number,born:number,nextBlast:number}
export function spawnShot(g:Game,p:Point,a:number,kind:Source,dmg:number,v=530,r=5,left=1,life=1.45){
g.shots.add({...xy(p),kind,a,dmg,v,r,left,life,age:0,hit:new Set(),back:false})
}
export function burst(g:Game,p:Point,n:number,dmg:number,kind:Weapon){
const life=1.45*g.rangeScale
for(let i=0;i<n;i++)spawnShot(g,p,tau*i/n,kind,dmg,470,5,4,life)
}
export function chain(g:Game,p:Point,n:number,dmg:number,start?:Mob){
const seen=new Set<number>(),area=g.area,range=g.rangeScale
for(let i=0;i<n;i++){
const e:Mob|undefined=i===0&&start?start:g.closest(p,(i?195:500)*area*range,seen)
if(!e)break
seen.add(e.id);g.effect('bolt',p,0,.17,e)
if(g.syn.shatter&&e.slow>0){n++;g.blast(e,78*area,dmg*2.2,'lightning')}
g.hit(e,dmg,'lightning');p=e
if(g.weapons.lightning>=3)g.blast(e,50*area,dmg*.4,'lightning')
}
}
export function satellites(g:Game,w:'orbit'|'drone',visit:(p:Point,a:number)=>void){
const lv=g.weapons[w]
if(!lv)return
const orbit=w==='orbit',extra=g.id==='queen'?1:0
const n=orbit?lv+1+extra:[2,3,3,4,6][lv-1]+g.syn.swarmArc+extra
for(let i=0;i<n;i++){
const a=tau*i/n+g.orbit*(orbit?1:-.46)
visit(offset(g,a,orbit?(61+lv*6)*g.area:49),a)
}
}
function fling(g:Game,p:Point){
if(g.syn.bladeStorm&&g.bladeCd<=0){g.bladeCd=.35;burst(g,p,5,12,'pulse')}
}
const rates:Record<Weapon,number[]>={
pulse:[.44,.37,.34,.29,.16],orbit:[.12,.115,.11,.1,.08],lightning:[1.82,1.52,1.36,1.16,.82],missile:[2.05,1.85,1.7,1.38,1],frost:[3.6,3.3,3,2.3,2],laser:[2.9,2.6,2.4,1.88,1.5],drone:[.56,.46,.4,.34,.23],venom:[2.8,2.6,2.3,2,1.55],boomerang:[1.75,1.6,1.48,1.22,.95],blackhole:[4.4,4.1,3.8,3.2,2.6]}
const wingAngle=11*Math.PI/180
export function arsenal(g:Game){
const haste=g.haste,area=g.area,range=g.rangeScale
g.orbit+=dt*(3+.45*g.weapons.orbit)*(.75+.25*haste);g.bladeCd-=dt
if(g.onWhiteout&&g.dashTime<=0)return
for(const w of weapon){
const lv=g.weapons[w]
if(!lv||(g.timers[w]-=dt*haste)>0)continue
const target=g.closest(g,630*range)
if(!target){g.timers[w]=.1;continue}
const a=angle(g,target),i=lv-1,evo=lv===5
const summon=w==='drone'||w==='orbit'||w==='blackhole'
g.timers[w]=rates[w][i]*(g.id==='queen'&&summon?(w==='blackhole'?.75:.8):1)
switch(w){
case 'pulse':{
const n=[1,2,2,3,5][i],dmg=[15,16,22,25,29][i],v=evo?640:530,r=evo?6:4,pierce=evo?7:lv>=3?3:2,life=1.45*range
for(let j=0;j<n;j++)spawnShot(g,g,a+(j-(n-1)/2)*.14,w,dmg,v,r,pierce,life)
if(g.rangerFast){
const wingDmg=Math.max(1,Math.round(dmg*.78))
spawnShot(g,g,a-wingAngle,w,wingDmg,v,r,pierce,life)
spawnShot(g,g,a+wingAngle,w,wingDmg,v,r,pierce,life)
}
g.sound('ink');break}
case 'orbit':satellites(g,w,p=>g.buckets.near(p,72*area,e=>{
if(e.hp>0&&dist(e,p)<e.r+(12+lv*2)*area){
g.hit(e,12+lv*5,w);fling(g,p)
if(lv>=3&&!e.chief)Object.assign(e,offset(e,angle(g,e),5))
}
}));break
case 'lightning':
case 'venom':
case 'blackhole':{
const n=w==='blackhole'?(lv>=4?2:1):evo?3:lv>=4?2:1
const seen=new Set<number>()
for(let j=0;j<n;j++){
const e=g.closest(g,530*range,seen)||target
seen.add(e.id)
if(w==='lightning')chain(g,g,lv===1?3:4+lv,19+lv*9,e)
else{
const hole=w==='blackhole'
g.fields.push({...xy(e),kind:w,r:area*(hole?(80+13*lv)*(g.syn.voidInferno?1.35:1):46+10*lv),dmg:4+lv*3,life:hole?1.35+lv*.13:3.3,tick:0,born:g.time,nextBlast:.6})
}
}
g.sound(w==='blackhole'?'staple':'slash');break}
case 'missile':case 'boomerang':{
const n=evo?(w==='missile'?4:5):[1,2,2,3][i]
for(let k=0;k<n;k++){
const shift=(k-(n-1)/2)*.39
if(w==='missile')spawnShot(g,g,a+shift,w,[29,32,44,48,58][i],410,8,1,2*range)
else spawnShot(g,g,a+shift,w,18+9*lv,485,12+2*lv,999,2.4*range)
}
break}
case 'frost':{
const radius=(115+lv*24)*area
g.effect('ring',g,radius,.44)
g.buckets.near(g,radius,e=>{if(dist(g,e)<=radius){e.slow=1.4+.2*lv;g.hit(e,16+lv*8,w)}})
if(lv>=4)burst(g,g,evo?12:6,23,w)
break}
case 'laser':
for(const delta of (evo?[0,Math.PI,Math.PI/2,-Math.PI/2]:lv>=3?[0,Math.PI]:[0])){
const end=offset(g,a+delta,640*range),r=(5+lv*2)*area
g.effect('slash',g,r,.19,end)
for(const e of g.mobs)if(e.hp>0&&distanceToLine(e,g,end)<e.r+r){
g.hit(e,32+lv*17,w)
if(lv>=4)g.blast(e,42*area,14,w)
}
}
g.sound('slash');break
case 'drone':satellites(g,w,p=>{
const e=g.closest(p,510*range)||target
spawnShot(g,p,angle(p,e),w,7+3*lv,580,4,lv>=3?3:1,1.45*range)
if(g.syn.swarmArc||lv>=4)chain(g,p,2,9,e)
});break
}
}
}
export function projectiles(g:Game){
const range=g.rangeScale
for(const f of g.fields){
f.life-=dt;f.tick-=dt;f.nextBlast-=dt
const hole=f.kind==='blackhole'
g.buckets.near(f,f.r,e=>{
const d=dist(e,f)
if(e.hp<=0||d>f.r)return
if(hole&&!e.chief)Object.assign(e,offset(e,angle(e,f),Math.min(d,dt*193)))
if(f.tick<=0&&(hole||g.paper.active(e,f.born))){
if(!hole)e.poison=1.2
g.hit(e,f.dmg,f.kind)
}
})
if(f.tick<=0)f.tick=hole&&g.id==='queen'?.17:.23
if(hole&&g.syn.voidInferno&&f.nextBlast<=0){g.blast(f,f.r+35,40,'blackhole');f.nextBlast=1}
if(hole&&f.life<=0)g.blast(f,f.r,f.dmg*5,'blackhole')
}
g.fields=g.fields.filter(f=>f.life>0)
for(const b of g.shots.items){
b.life-=dt;b.age+=dt
const missile=b.kind==='missile',boomer=b.kind==='boomerang'
if(missile){
const e=g.closest(b,555*range)
if(e){const da=angle(b,e)-b.a;b.a+=Math.atan2(Math.sin(da),Math.cos(da))*.16}
}
if(boomer&&b.age>(.48+.035*g.weapons.boomerang)*range){
if(!b.back){b.back=true;b.hit.clear();if(g.syn.omniBlade)burst(g,b,4,32,'pulse')}
b.a=angle(b,g);b.v=650;if(dist(g,b)<20)b.life=0
}
Object.assign(b,offset(b,b.a,dt*b.v))
if(b.kind==='paper'){
for(const p of g.pellets.items)if(dist(p,b)<b.r)p.life=0
continue
}
for(const p of g.props)if(!p.zone&&p.value>0&&dist(b,p)<b.r+15){
p.value-=b.dmg;if(p.value<=0)g.detonateBarrel(p)
}
g.buckets.near(b,b.r+48,e=>{
if(b.life<=0||e.hp<=0||b.hit.has(e.id)||dist(e,b)>b.r+e.r)return
b.hit.add(e.id)
if(missile){
g.blast(b,(53+g.weapons.missile*9)*g.area,b.dmg,'missile');g.effect('chalk',b,47,.35);g.sound('chalk')
}else{
g.hit(e,b.dmg,b.kind==='rubber'||b.kind==='paper'?undefined:b.kind)
if(boomer)fling(g,b)
}
if(--b.left<=0)b.life=0
})
}
g.shots.sweep()
}
