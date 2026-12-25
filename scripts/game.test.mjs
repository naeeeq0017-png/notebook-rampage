import test from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game/game.ts'
import {Profile,Bag} from '../src/game/progression.ts'
import {dt,index,width,height,clock,dist} from '../src/core/geometry.ts'
import {Paper} from '../src/game/paper.ts'
import {projectiles} from '../src/game/weapons.ts'
import {actors,icons,keys,voices,audio,weapon,hero} from '../src/contracts/v1.ts'
import {validate,noEmoji,frames} from './validate-game.mjs'
const make=(id='ranger')=>{const g=new Game(new Profile(),id,0);g.rng=17;g.time=1;return g}
test('56 x 36 paper and 60 Hz catchup',()=>{
const p=new Paper();assert.equal(index({x:32,y:32}),57)
assert.equal(index({x:width,y:height}),2015);assert.equal(p.white.length,2016)
let steps=0;const tick=clock(()=>steps++);tick(1);assert.equal(steps,3);tick(dt/2);tick(dt/2);assert.equal(steps,4)
})
test('dash crossing requires angle and age, expires after 2s, one hit per dash',()=>{
const g=make(),p=g.paper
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
test('whiteout can overlap, expires, reveals old ink and clears shots on the same dash',()=>{
const g=make(),p=g.paper
p.cover(g,0);p.cover(g,1);assert.equal(p.white.filter(Boolean).length,9)
p.tick(3);assert.equal(p.white[index(g)],1)
p.draw({x:g.x+10,y:g.y-20},{x:g.x+10,y:g.y+20},.2)
assert(!p.active(g,.2))
g.fire(g.spawn('shooter',g),0)
g.dash();g.move(0,0);projectiles(g)
assert.equal(p.patches.length,0);assert(g.crossed);assert.equal(g.pellets.items[0].life,0)
})
test('compass point never writes ink and applies once',()=>{
const g=make('blade'),e=g.spawn('elite',g)
g.buckets.rebuild(g.mobs);g.dash()
const hp=e.hp;assert(hp<e.max)
for(let i=0;i<11;i++)g.move(0,0)
assert.equal(g.paper.ink.length,0);assert.equal(e.hp,hp);assert.equal(g.crossed,false)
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
test('boss phases can be cut, or fire after warning',()=>{
const g=make(),e=g.spawn('boss',{x:g.x-200,y:g.y})
e.hp=e.max*.65;g.bossAttack(e);assert(g.tape)
g.y-=7;g.dash(Math.PI/2);g.move(0,0)
assert.equal(e.exposed,2);assert(!g.tape)
e.hp=e.max*.33
for(let i=0;i<49;i++)g.bossAttack(e)
assert(g.pellets.items.length>=21)
})
test('contracts, no emoji, malformed frames and complete asset validation',()=>{
assert.equal(actors.length,19);assert.equal(audio.length,12);assert.equal(voices.length,10)
assert.equal(new Set(icons).size,60);assert.equal(new Set(keys).size,keys.length)
assert.throws(()=>noEmoji(String.fromCodePoint(0x1f600)))
assert.throws(()=>noEmoji('\\uD83D\\uDE00'))
const sheet={version:1,atlas:'art/icons-atlas.png',frames:Object.fromEntries(icons.map(k=>[k,{x:0,y:0,w:64,h:64}]))}
frames(sheet,'icons',64,64);sheet.frames['ui.coin'].x=1
assert.throws(()=>frames(sheet,'icons',64,64),/bounds/)
validate()
})
test('no repeat accounting, locked offers survive rerolls, workshop refund restores flowers',()=>{
const g=make();g.flowers=40;g.openShop()
const item=g.offers[2];item.locked=true;g.reroll();assert.equal(g.offers[0],item)
g.exam(false);g.exam(false);assert.equal(g.profile.flowers,43)
g.profile.upgrade('atk');assert.equal(g.profile.levels.atk,1);g.profile.refund();assert.equal(g.profile.flowers,43)
})
test('all heroes and awakened weapons simulate with no invalid positions',()=>{
for(const [i,id] of hero.entries()){
const g=make(id)
g.wave=6;g.start('elite');g.inv=20
for(let k=0;k<5;k++)g.weapons[weapon[(i*2+k)%10]]=5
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
