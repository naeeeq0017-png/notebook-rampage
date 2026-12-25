import test from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game/game.ts'
import {Profile,Bag} from '../src/game/progression.ts'
import {dt,index,width,height,clock,dist} from '../src/core/geometry.ts'
import {Paper} from '../src/game/paper.ts'
import {arsenal,projectiles,chain,satellites} from '../src/game/weapons.ts'
import {actors,icons,keys,voices,audio,weapon,hero,cursed,event} from '../src/contracts/v1.ts'
import {locale} from '../src/data/fallbackLocale.ts'
import {validate,validateCatalog,validateUi,noEmoji,frames} from './validate-game.mjs'
const make=(id='ranger')=>{const g=new Game(new Profile(),id,0);g.rng=17;g.time=1;return g}

test('56 x 36 paper and 60 Hz catchup',()=>{
const p=new Paper();assert.equal(index({x:32,y:32}),57)
assert.equal(index({x:width,y:height}),2015);assert.equal(p.white.length,2016)
let steps=0;const tick=clock(()=>steps++);tick(1);assert.equal(steps,3);tick(dt/2);tick(dt/2);assert.equal(steps,4)
})
test('dash crossing requires angle and age, expires after ttl, one hit per dash',()=>{
const g=make('blade'),p=g.paper
for(const dx of [8,44])p.draw({x:g.x+dx,y:g.y-22},{x:g.x+dx,y:g.y+22},.1)
assert(!p.cross(g,{x:g.x+60,y:g.y},.44))
assert(!p.cross(g,{x:g.x+10,y:g.y+26},1))
const victim=g.spawn('chaser',{x:g.x+25,y:g.y})
g.buckets.rebuild(g.mobs)
g.dash();for(let i=0;i<11;i++)g.move(0,0)
assert.equal(g.fx.items.filter(f=>f.kind==='cross').length,1)
assert(victim.hp<=0);p.tick(2.1);assert.equal(p.ink.length,0)
})
test('eraser seeks ink, deactivates old pools, stalls after 4 cells and drops a piercing shot',()=>{
const g=make(),tank=g.spawn('tank',{x:400,y:400})
for(let i=0;i<4;i++){
const p={x:400+32*i,y:400}
g.paper.draw({x:p.x-5,y:p.y},p,.4)
assert.deepEqual(g.paper.nearest(tank),p)
Object.assign(tank,p);g.act(tank)
assert.equal(g.paper.active(p,.3),false);assert.equal(g.paper.active(p,1.1),true)
}
assert.equal(tank.stuck,.6);assert.equal(g.drops[0].type,'rubber')
Object.assign(g,{x:480,y:400})
const a=g.spawn('chaser',{x:525,y:400}),b=g.spawn('chaser',{x:555,y:400})
g.buckets.rebuild(g.mobs);g.dash(0);g.move(0,0);g.loot()
assert.equal(g.shots.items[0].kind,'rubber')
for(let i=0;i<6;i++)projectiles(g)
assert(a.hp<=0&&b.hp<=0)
})
test('whiteout slows and jams auto-attack until dashed off to reveal ink and clear shots',()=>{
const g=make(),p=g.paper
p.cover(g,0);p.cover(g,1);assert.equal(p.white.filter(Boolean).length,9)
p.tick(3);assert.equal(p.white[index(g)],1)
const normalSpd=g.speed
g.onWhiteout=true
assert(g.speed<normalSpd*.6)
g.spawn('chaser',{x:g.x+90,y:g.y});g.timers.pulse=0
arsenal(g);assert.equal(g.shots.items.length,0)
p.draw({x:g.x+10,y:g.y-20},{x:g.x+10,y:g.y+20},.2)
assert(!p.active(g,.2))
g.fire(g.spawn('shooter',g),0)
g.dash();g.move(0,0);projectiles(g)
assert.equal(p.patches.length,0);assert(g.crossed);assert.equal(g.pellets.items[0].life,0)
})
test('compass point triggers at dash start and end, never writes ink, reduces range',()=>{
const g=make('blade'),startMob=g.spawn('elite',g)
const endMob=g.spawn('elite',{x:g.x+153,y:g.y})
g.buckets.rebuild(g.mobs);g.dash(0)
const hpStart=startMob.hp;assert(hpStart<startMob.max)
const hpEndBefore=endMob.hp
for(let i=0;i<11;i++)g.move(0,0)
assert.equal(g.paper.ink.length,0);assert.equal(startMob.hp,hpStart);assert(endMob.hp<hpEndBefore)
assert.equal(g.crossed,false);assert.equal(g.rangeScale,.65);assert.equal(g.cooldown,.95)
})
test('gag and skip never reroll or pay twice',()=>{
const prizes=['weapon.orbit','shop.m_area','relic.midas']
const bag=new Bag(prizes,0)
assert(bag.gag)
const paid=[]
bag.claim(v=>paid.push(v));bag.claim(v=>paid.push(v))
assert.deepEqual(paid,prizes)
for(let i=0;i<100;i++){
const g=make();g.rng=i+1;g.openBag()
assert.equal(new Set(g.bag.prizes).size,3);assert(g.bag.prizes.every(k=>g.valid(k)))
}
})
test('red stamp attracts only once per tier and combo times out',()=>{
const g=make();g.seconds=90;g.spawnCd=30
g.streak=29;g.lastCross={x:40,y:40};g.drop(g.lastCross,'gold')
g.hit(g.spawn('chaser'),500)
assert(g.drops[0].mag)
g.streak=29;g.hit(g.spawn('chaser'),500)
assert.equal(g.fx.items.filter(f=>f.kind==='stamp').length,1)
for(let i=0;i<171;i++)g.step()
assert.equal(g.streak,0)
})
test('boss tape shield reduces damage by 55% until cut for 2.5s exposed, or fires after warning',()=>{
const g=make(),e=g.spawn('boss',{x:g.x-200,y:g.y})
e.hp=e.max*.65;g.bossAttack(e);assert(g.tape);assert(e.shield>0)
const hpBefore=e.hp;g.hit(e,100);const shieldedDmg=hpBefore-e.hp
g.y-=7;g.dash(Math.PI/2);g.move(0,0)
assert.equal(e.shield,0);assert.equal(e.exposed,2.5);assert(!g.tape)
const hpExposed=e.hp;g.hit(e,100);const exposedDmg=hpExposed-e.hp
assert(exposedDmg>shieldedDmg*2.2)
e.hp=e.max*.33
for(let i=0;i<60;i++)g.bossAttack(e)
assert(g.pellets.items.length>=21)
})
test('contracts, no emoji, malformed frames and v1+v2 locale validation',()=>{
assert.equal(actors.length,19);assert.equal(audio.length,12);assert.equal(voices.length,10)
assert.equal(new Set(icons).size,60);assert.equal(new Set(keys).size,keys.length)
assert.equal(cursed.length,6);assert.equal(event.length,4)
assert.throws(()=>noEmoji(String.fromCodePoint(0x1f600)))
assert.throws(()=>noEmoji('\\uD83D\\uDE00'))
const sheet={version:1,atlas:'art/icons-atlas.png',frames:Object.fromEntries(icons.map(k=>[k,{x:0,y:0,w:64,h:64}]))}
frames(sheet,'icons',64,64);sheet.frames['ui.coin'].x=1
assert.throws(()=>frames(sheet,'icons',64,64),/bounds/)
validate()
validateUi({
events:{patrol:{title:'老师巡堂',banner:'红圈外掉血，圈内收益翻倍'},ruler:{title:'格尺扫屏',banner:'预警后扫屏，冲刺可穿帧'},dictation:{title:'突击听写',banner:'十秒抢黑板拿觉醒印章'},rush:{title:'怪潮编队',banner:'主题编队怪潮来袭'}},
shop:{loanBtn:'赊账借钱',loanTag:'下波扣本息',slotsFmt:'武{w}/{wm}被{p}/{pm}遗{r}/{rm}',stampLabel:'印章{n}',evoNeed:'需羁绊或印章',evoReady:'可觉醒',cursedTag:'双刃',soldCap:'满级',noHeal:'禁买药',inflationNote:'物价×{mult}'},
hud:{shield:'钞盾{n}',stamp:'印章{n}',whiteoutWarn:'白块卡壳快冲刺',crossChain:'连叉×{mult}',bossShield:'护盾减伤冲刺破'}
})
const merged=locale()
assert(merged.catalog['hero.ranger'].pro&&merged.catalog['hero.ranger'].con)
assert(merged.catalog['cursed.gaokao'].pro&&merged.ui['events.patrol.banner'])
})
test('no repeat accounting, locked offers survive rerolls, workshop refund restores flowers',()=>{
const g=make();g.flowers=40;g.gold=60;g.openShop()
const item=g.offers[2];item.locked=true;g.reroll();assert.equal(g.offers[0],item)
g.exam(false);g.exam(false);assert.equal(g.profile.flowers,43)
g.profile.upgrade('atk');assert.equal(g.profile.levels.atk,1);g.profile.refund();assert.equal(g.profile.flowers,43)
})

test('v2 hero rules: ranger dual-wing speed, storm wipe & 4 slots, queen 4-draft & summons',()=>{
// Ranger
const r=make('ranger')
assert.equal(r.maxHp,80);assert.equal(r.inkLife,2.8)
r.move(0,0);const idleHaste=r.haste
r.move(1,0);const fastHaste=r.haste
assert(r.rangerFast&&fastHaste>idleHaste*2.5)
r.spawn('chaser',{x:r.x+120,y:r.y});r.timers.pulse=0
arsenal(r);assert.equal(r.shots.items.length,3)
// Storm
const s=make('storm')
assert.equal(s.maxWeapons,4);assert(s.speed<205);assert.equal(s.area,1.35)
const e1=s.spawn('chaser',{x:s.x+100,y:s.y}),e2=s.spawn('chaser',{x:s.x+330,y:s.y})
s.buckets.rebuild(s.mobs);chain(s,s,2,10,e1)
assert(e2.hp<e2.max) // 230px > 195px base jump, only reachable because lightning scales with area 1.35!
s.paper.cover({x:s.x+40,y:s.y},s.time);s.fire(s.spawn('shooter',{x:s.x+50,y:s.y}),0,0)
const basePwr=s.power;s.dash(0);s.move(0,0)
assert(s.eraseStacks>=2&&s.power>basePwr*1.2)
// Queen
const q=make('queen')
assert.equal(q.draftCount,4);assert.equal(q.rerolls,1)
q.draft();assert.equal(q.choices.length,4);q.choose(0)
let drones=0;satellites(q,'drone',()=>drones++);assert.equal(drones,3)
q.weapons.orbit=1;let clips=0;satellites(q,'orbit',()=>clips++);assert.equal(clips,3)
q.inv=0;const hpQ=q.hp;q.hurt(10,'chaser');assert.equal(hpQ-q.hp,13) // +30% taken
assert.equal(q.inv,.45) // tightened hit inv
const target=q.spawn('boss',{x:q.x+100,y:q.y});const hpT=target.hp;q.passives.might=0;q.mods.m_atk=0;q.rng=1000000000;q.hit(target,100,'pulse')
assert.equal(hpT-target.hp,70) // -30% direct weapon dmg
// Berserker cross heal (+2/mob) capped at 55%
const bc=make('berserker');bc.hp=40;bc.time=1
bc.paper.draw({x:bc.x+20,y:bc.y-30},{x:bc.x+20,y:bc.y+30},.1)
bc.spawn('elite',{x:bc.x+25,y:bc.y});bc.spawn('elite',{x:bc.x+25,y:bc.y+15})
bc.buckets.rebuild(bc.mobs);bc.dash(0);for(let i=0;i<11;i++)bc.move(0,0)
assert.equal(bc.hp,44) // 2 mobs hit -> +4 HP
})

test('v2 hero rules: berserker multiplicative haste & 55% heal cap, tycoon interest/shields/surcharge',()=>{
// Berserker
const b=make('berserker')
assert.equal(b.canShopHeal,false)
b.hp=Math.round(b.maxHp*.4)
const hHeroOnly=b.haste
b.relics.add('berserk')
assert(b.haste>hHeroOnly*1.4) // multiplicative stacking fixed!
b.healCombat(500);assert.equal(b.hp,Math.floor(b.maxHp*.55))
b.openShop();assert(b.offers.some(o=>o.blood));assert(b.bloodCost<=20)
assert.equal(b.buyHeal(),false)
// Tycoon
const t=make('tycoon')
t.gold=300;t.start()
assert.equal(t.shields,3)
const pwrRich=t.power
assert(pwrRich>=1.59)
const hpBefore=t.hp;t.inv=0;t.hurt(30,'chaser')
assert.equal(t.hp,hpBefore);assert.equal(t.shields,2)
t.openShop()
assert.equal(t.lastInterest,30);assert.equal(t.gold,330)
assert(t.shopPriceMul(false)>1.34)
t.gold=0;assert(t.power<pwrRich*.7)
})

test('v2 economy: inflation, discount floor, exponential reroll, hard caps, loan, cursed items, evo gate',()=>{
const g=make('ranger')
g.wave=5;g.path='discount'
assert(g.inflation>1.6)
assert.equal(g.shopPriceMul(true),.65) // discount floor locked >= 0.65
g.wave=1;g.gold=500;g.openShop()
assert.equal(g.rerollCost,13)
g.reroll();assert.equal(g.rerollCost,21)
g.reroll();assert.equal(g.rerollCost,37)
g.reroll();assert.equal(g.rerollCost,61)
// Hard caps: shop mod 3, passive 3 slots, relic 4 slots
for(let i=0;i<3;i++)g.give('shop.m_atk')
assert.equal(g.valid('shop.m_atk'),false)
g.give('passive.haste');g.give('passive.might');g.give('passive.boots')
assert.equal(g.valid('passive.vamp'),false)
assert.equal(g.valid('passive.haste'),true)
g.give('relic.corpse');g.give('relic.midas');g.give('relic.chrono');g.give('relic.phoenix')
assert.equal(g.valid('relic.critEye'),false)
// Evo gate Lv4 -> Lv5
g.weapons.pulse=4;g.evoStamps=0
assert.equal(g.valid('weapon.pulse'),false)
g.evoStamps=1;assert.equal(g.valid('weapon.pulse'),true)
g.give('weapon.pulse');assert.equal(g.weapons.pulse,5);assert.equal(g.evoStamps,0)
// Synergy unlocks evo without stamp
g.weapons.frost=4;g.weapons.lightning=1;g.updatePairs()
assert.equal(g.valid('weapon.frost'),true)
g.give('weapon.frost');assert.equal(g.weapons.frost,5)
// Loan + settlement penalty
const gl=make('ranger');gl.gold=0;gl.openShop()
assert.equal(gl.takeLoan(),true);assert.equal(gl.gold,50);assert.equal(gl.loanDue,65)
assert.equal(gl.takeLoan(),false)
gl.gold=10;const hpBefore=gl.hp;gl.settleLoan()
assert.equal(gl.gold,0);assert(gl.hp<hpBefore&&gl.hp>=1)
// 6 Cursed items
const gc=make('ranger')
const baseSpd=gc.speed,basePwr=gc.power,baseHp=gc.maxHp
gc.give('cursed.gaokao');assert(gc.power>basePwr*1.39&&gc.speed<baseSpd*.86)
gc.give('cursed.red_scribble');assert.equal(gc.maxHp,baseHp-25)
gc.give('cursed.cheat');assert(gc.surcharge>=1.29)
gc.give('cursed.early_submit');gc.wave=4;gc.start();assert(gc.seconds<30)
gc.give('cursed.borrow_eraser');gc.dash();assert(gc.inv>.45)
gc.give('cursed.broken_pen');assert(gc.cursed.has('broken_pen'))
// Verify cheat grants free draft on wave end
const gch=make('ranger');gch.give('cursed.cheat');gch.start();gch.seconds=0
gch.step();gch.step();assert.equal(gch.phase,'draft')
})

test('v2 difficulty curve, vamp cap, ult nerf, twin lasers, cross chain, barrel true dmg, 4 classroom events & formations',()=>{
const g=make('ranger')
g.wave=1;const hp1=g.spawn('chaser').max
g.wave=10;const hp10=g.spawn('chaser').max
assert(hp10/hp1>7.8&&hp10/hp1<8.8)
g.wave=5;const twinHp=g.spawn('twin').max;assert(twinHp>3900&&twinHp<4600)
g.wave=10;const bossHp=g.spawn('boss').max;assert(bossHp>16500&&bossHp<18500)
// D0 elite affix enabled
g.wave=2;const el=g.spawn('elite');assert(['抄小抄','开小差','请假条'].includes(el.affix))
// Vamp cooldown & per-wave cap + ult 2.6s & 75-kill charge
const gv=make('blade');gv.start();gv.passives.vamp=1;gv.hp=10
for(let i=0;i<16;i++)gv.kill(gv.spawn('chaser'))
assert.equal(gv.hp,14);assert(gv.vampCd>1) // healed 4, cooldown active
for(let i=0;i<16;i++)gv.kill(gv.spawn('chaser'))
assert.equal(gv.hp,14) // blocked by 1.2s cooldown
assert(gv.charge<45) // 32 kills < 75 needed
gv.charge=100;gv.ultimate();assert.equal(gv.ult,2.6)
// W5 twin crossed lasers spawn
const gt=make('ranger');gt.wave=5;gt.start();gt.inv=20;gt.twinLaserCd=0
gt.step();assert.equal(gt.twinLasers.length,2)
// Ink barrel 18% maxHp true damage capped at 900 on boss
const gb=make('ranger');gb.wave=10;gb.start()
const boss=gb.bosses[0],barrel={x:boss.x+10,y:boss.y,zone:false,value:18}
gb.props.push(barrel);gb.buckets.rebuild(gb.mobs)
const bBefore=boss.hp;gb.detonateBarrel(barrel)
assert(bBefore-boss.hp>=900&&bBefore-boss.hp<1500)
// Patrol event
const ge=make('ranger');ge.wave=3;ge.start();ge.triggerEvent('patrol')
assert.equal(ge.waveEvent?.kind,'patrol')
ge.x=ge.waveEvent.x+ge.waveEvent.r+80;const hpPatrol=ge.hp
for(let i=0;i<62;i++)ge.tickEvent()
assert.equal(hpPatrol-ge.hp,4)
// Ruler event
ge.triggerEvent('ruler');assert.equal(ge.waveEvent?.kind,'ruler')
for(let i=0;i<65;i++)ge.tickEvent()
// Dictation event awards stamp + gold
ge.triggerEvent('dictation');assert.equal(ge.waveEvent?.kind,'dictation')
const stBefore=ge.evoStamps,goldBefore=ge.gold
ge.x=ge.waveEvent.x;ge.y=ge.waveEvent.y
for(let i=0;i<190;i++)ge.tickEvent()
assert.equal(ge.evoStamps,stBefore+1);assert(ge.gold>=goldBefore+35)
// Rush + 4 formations
for(const f of ['ring','arrow','crossfire','phalanx']){
const before=ge.mobs.length;ge.spawnFormation(f);assert(ge.mobs.length>before+4)
}
// Cross chain multiplier & barrel chain detonation
const gx=make('ranger');gx.time=1
gx.paper.draw({x:gx.x+20,y:gx.y-30},{x:gx.x+20,y:gx.y+30},.1)
const nearBarrel={x:gx.x+35,y:gx.y,zone:false,value:18};gx.props.push(nearBarrel)
gx.dash(0);for(let i=0;i<11;i++)gx.move(0,0)
assert.equal(nearBarrel.value,0);assert.equal(gx.crossChainMult,1)
gx.dashCd=0;gx.time=2
gx.paper.draw({x:gx.x+20,y:gx.y-30},{x:gx.x+20,y:gx.y+30},1.1)
gx.dash(0);for(let i=0;i<11;i++)gx.move(0,0)
assert.equal(gx.crossChainMult,1.4)
})

test('all heroes and awakened weapons simulate with no invalid positions',()=>{
for(const [i,id] of hero.entries()){
const g=make(id)
g.wave=6;g.start('elite');g.inv=20
for(let k=0;k<g.maxWeapons;k++)g.weapons[weapon[(i*2+k)%10]]=5
g.updatePairs()
for(let n=0;n<450;n++){
if(g.phase==='draft')g.choose(0)
if(g.phase==='bag')g.claim()
g.step(Math.sin(n/24),Math.cos(n/24))
}
assert(g.kills>0);assert(g.mobs.every(e=>Number.isFinite(dist(g,e))))
}
})
test('ten wave expedition, twin rewards, victory and endless continuation',()=>{
const g=make()
for(let i=1;i<=10;i++){
g.wave=i;g.start()
if(i%5===0){
assert.equal(g.bosses.length,i===5?2:1)
for(const e of g.bosses)g.hit(e,1e6)
}
g.seconds=0
for(let n=0;n<20;n++){
g.step()
if(g.phase==='bag')g.claim()
if(g.phase==='draft')g.choose(0)
}
assert.equal(g.phase,i===10?'exam':'shop')
}
assert(g.won);assert.equal(g.profile.wins,1)
g.openShop();g.wave++;g.start('barrels')
assert.equal(g.phase,'play');assert.equal(g.wave,11)
})
