import './styles/game.css'
import {Board} from './render/board.ts'
import {clock} from './core/geometry.ts'
import {Game} from './game/game.ts'
import {Profile} from './game/progression.ts'
import {load} from './data/fallbackSkin.ts'
import {AudioDesk} from './audio/sound.ts'
import {home,hud,illustrate,panel,updateHud} from './ui/pages.ts'
import {PlatformSDK,type Slot} from './platform/sdk.ts'
import type {Hero,Meta} from './contracts/v1.ts'

const ui=document.querySelector<HTMLElement>('#ui')!,status=document.querySelector<HTMLElement>('#hud')!
const board=new Board(document.querySelector<HTMLCanvasElement>('#board')!)
const profile=new Profile().load(),audio=new AudioDesk()
let game:Game|undefined,hero:Hero='ranger',diff=0,tab='home',phase='',busy=false
const keys=new Set<string>()
let joyId=-1
function reset(){
keys.clear();board.joy=undefined;joyId=-1
}
function input(){
if(board.joy){const {base,tip}=board.joy;return [(tip.x-base.x)/42,(tip.y-base.y)/42]}
return [Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft')),Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'))]
}
function dash(){
const [x,y]=input()
game?.dash(x||y?Math.atan2(y,x):game.face)
}
function render(){
const old=phase
phase=game?.phase||tab
if(phase!==old){reset();ui.scrollTop=0}
status.hidden=phase!=='play'
ui.hidden=phase==='play'
ui.className=game?'overlay':''
if(phase==='play'){updateHud(game!)}
else{
ui.innerHTML=game?panel(game,audio.enabled,audio.bgm):home(profile,hero,diff,tab,audio.enabled,audio.bgm)
illustrate(ui)
}
board.paint(game)
audio.pause(document.hidden||phase==='pause'||busy)
}
function start(){
if(!profile.available(hero))return
game=new Game(profile,hero,diff);game.sound=s=>audio.emit(s);game.start()
}
async function reward(g:Game,slot:Slot){
const expected=g.phase
busy=true;ui.inert=true;audio.pause(true)
const result=await PlatformSDK.reward(slot)
busy=false;ui.inert=false
if(g===game&&g.phase===expected&&result==='granted'){
if(slot==='second_chance_revive'&&!g.revived)g.revive()
if(slot==='level_take_all')g.choose(-1)
if(slot==='shop_gold_boost'&&!g.shopGift){g.shopGift=true;g.gold+=45}
}else if(result!=='granted'){
const note=document.createElement('p');note.textContent='未获得奖励，请稍后重试'
ui.querySelector('footer')?.after(note);audio.pause(document.hidden);return
}
render()
}
function act(action:string){
if(busy)return
const [k,arg]=action.split(':'),i=Number(arg),g=game
if(k==='fullscreen'){
if(document.fullscreenElement)void document.exitFullscreen().catch(()=>{})
else void document.documentElement.requestFullscreen?.().catch(()=>{})
return
}
if(k==='sound'){audio.enabled=!audio.enabled;audio.volume()}
if(k==='music'){audio.bgm=!audio.bgm;audio.volume()}
if(k==='home'){game=undefined;tab='home'}
if(k==='play'||k==='again')start()
if(!g){
if(k==='meta'||k==='ach')tab=k
if(k==='hero')hero=arg as Hero
if(k==='diff')diff=i
if(k==='upgrade')profile.upgrade(arg as Meta)
if(k==='refund')profile.refund()
}else{
switch(k){
case 'pause':if(g.phase==='play')g.phase='pause';break
case 'resume':if(g.phase==='pause')g.phase='play';break
case 'quit':case 'finish':g.exam(false);break
case 'tear':ui.querySelector('.apology')?.remove();return
case 'endless':g.won=false;g.openShop();break
case 'pick':g.choose(i);break
case 'reroll':g.reroll();break
case 'take':return void reward(g,'level_take_all')
case 'gold':return void reward(g,'shop_gold_boost')
case 'revive':return void reward(g,'second_chance_revive')
case 'claim':g.claim();break
case 'buy':g.buy(i);break
case 'lock':g.offers[i].locked=!g.offers[i].locked;audio.emit('staple');break
case 'heal':{
const n=Math.round(12*g.discount)
if(!g.shopHeal&&g.gold>=n){g.gold-=n;g.heal(40);g.shopHeal=true}
break}
case 'route':g.wave++;g.start(g.paths[i]);break
case 'dash':dash();return
case 'ult':g.ultimate();return
}
}
render()
}
document.addEventListener('click',e=>{
const button=(e.target as Element).closest<HTMLButtonElement>('button[data-action]')
if(!button)return
if(button.dataset.action==='scratch'){button.classList.remove('covered');audio.emit('rub');return}
if(e.detail&&button.closest('.skills'))return
act(button.dataset.action!)
})
document.addEventListener('pointerdown',e=>{
if(!busy)audio.unlock()
if(game?.phase!=='play')return
const button=(e.target as Element).closest<HTMLButtonElement>('.skills button')
if(button){act(button.dataset.action!);return}
if(e.target!==board.canvas||joyId!==-1)return
board.canvas.setPointerCapture(e.pointerId);joyId=e.pointerId
board.joy={base:{x:e.clientX,y:e.clientY},tip:{x:e.clientX,y:e.clientY}}
})
window.addEventListener('pointermove',e=>{
if(joyId===e.pointerId&&board.joy){
const base=board.joy.base,x=e.clientX-base.x,y=e.clientY-base.y,r=Math.max(1,Math.hypot(x,y)/45)
board.joy.tip={x:base.x+x/r,y:base.y+y/r}
}
if(e.buttons&&game?.phase==='bag')document.elementFromPoint(e.clientX,e.clientY)?.closest('.covered')?.classList.remove('covered')
})
for(const event of ['pointerup','pointercancel','lostpointercapture'] as const)window.addEventListener(event,e=>{
if(e.pointerId===joyId){board.joy=undefined;joyId=-1}
})
window.addEventListener('keydown',e=>{
if(busy||e.ctrlKey||e.metaKey)return
if(!e.repeat)audio.unlock()
if((phase==='play'||phase==='pause')&&['Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault()
keys.add(e.code)
if(e.repeat)return
if(e.code==='KeyP'||e.code==='Escape'){if(phase==='pause')act('resume');else if(phase==='play')act('pause');return}
if(phase==='play'){
if(e.code==='Space'||e.code==='ShiftLeft')dash()
if(e.code==='KeyE'||e.code==='KeyQ')game?.ultimate()
}
if(phase==='draft'&&/^[123]$/.test(e.key))act('pick:'+(Number(e.key)-1))
})
window.addEventListener('keyup',e=>keys.delete(e.code))
window.addEventListener('resize',()=>{board.resize();board.paint(game)})
document.addEventListener('visibilitychange',()=>{
if(document.hidden&&game?.phase==='play')act('pause')
reset();tick(-1);audio.pause(document.hidden||phase==='pause'||busy)
})
window.addEventListener('blur',reset)
const tick=clock(()=>{
if(!game||busy||document.hidden)return
const [x,y]=input();game.step(x,y)
if(game.phase==='down'&&game.revived)game.exam(false)
if(game.phase!==phase)render()
})
let last=0
function frame(t:number){
if(game?.phase==='play'){
tick((t-last)/1000)
if(game.phase==='play'){board.paint(game);updateHud(game)}
}
if(game)audio.tick(game.phase==='play'&&game.wave%5===0)
last=t;requestAnimationFrame(frame)
}
void load().then(()=>{
board.resize();status.innerHTML=hud();illustrate(status);render();requestAnimationFrame(frame)
})
