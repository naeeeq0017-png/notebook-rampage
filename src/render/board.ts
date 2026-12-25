import {clamp,width,height,angle,offset,tau,dist,type Point} from '../core/geometry.ts'
import {type Game} from '../game/game.ts'
import {satellites} from '../game/weapons.ts'
import {blue,ink,red,green,yellow,white,draw,paper,type Pen} from '../data/fallbackSkin.ts'
import {text,skin} from '../data/load.ts'
function line(c:Pen,a:Point,b:Point,col:string,w=2){
c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.strokeStyle=col;c.lineWidth=w;c.stroke()
}
function ring(c:Pen,p:Point,r:number,col:string,w=2,fill?:string,end=tau){
c.beginPath();c.arc(p.x,p.y,r,0,end)
if(fill){c.fillStyle=fill;c.fill()}
c.strokeStyle=col;c.lineWidth=w;c.stroke()
}
function label(c:Pen,p:Point,s:string,color=ink,size=15){
c.fillStyle=color;c.textAlign='center';c.font='bold '+size+'px KaiTi, sans-serif'
c.fillText(s,p.x,p.y)
}
function sprite(c:Pen,p:Point,key:string,size:number,id:number,t:number,a=0,scale=1){
const phase=Math.sin(Math.floor(t*8+id*.57)*13.7+id)*.02
c.save();c.translate(p.x,p.y)
c.fillStyle='#5c626e38';c.beginPath();c.ellipse(3,size*.28+4,size*.37,size*.115,0,0,tau);c.fill()
c.rotate(a+phase*1.3);c.scale((1+phase)*scale,1-phase);draw(c,key,0,0,size);c.restore()
}
export class Board{
canvas:HTMLCanvasElement;ctx:Pen;ratio=1;w=0;h=0;zoom=1;pattern:CanvasPattern|null=null
joy?:{base:Point,tip:Point}
constructor(canvas:HTMLCanvasElement){this.canvas=canvas;this.ctx=canvas.getContext('2d')!;this.resize()}
resize(){
this.ratio=Math.min(devicePixelRatio,2)
this.w=innerWidth;this.h=innerHeight
this.canvas.width=Math.round(this.w*this.ratio);this.canvas.height=Math.round(this.h*this.ratio)
this.zoom=clamp(Math.min(this.w/635,this.h/540),.72,1.24)
this.pattern=paper(this.ctx)
}
paint(g?:Game){
const c=this.ctx,z=g?this.zoom:1,k=this.ratio*z,w=this.w/z,h=this.h/z
const jitter=()=>g&&g.phase==='play'?(Math.random()-.5)*g.shake:0
const camera=(x:number,w:number,max:number)=>Math.round((w>=max?(max-w)/2:clamp(x-w/2,0,max-w)+jitter())*k)/k
const x=g?camera(g.x,w,width):0,y=g?camera(g.y,h,height):0
c.setTransform(k,0,0,k,-x*k,-y*k);c.lineCap='round';c.lineJoin='round'
c.fillStyle=this.pattern||'#F4EDDE';c.fillRect(x-2,y-2,w+4,h+4)
const left=g?96:Math.min(82,w*.06)
for(const i of [left,left+5])line(c,{x:i,y},{x:i,y:y+h},'#df8a8a',1.6)
if(!g){
for(let i=44;i<h;i+=89)ring(c,{x:left*.45,y:i},Math.min(7,left*.22),'#b7aa8b',1.6,'#d6cdb7')
return
}
c.strokeStyle=blue;c.lineWidth=5;c.strokeRect(1,1,width-2,height-2)
for(const l of g.paper.ink){
if(!g.paper.active(l.b,l.t))continue
c.globalAlpha=clamp(2-g.time+l.t,.12,.92);line(c,l.a,l.b,blue,2.6)
}
c.globalAlpha=1
for(const f of g.fields){
const hole=f.kind==='blackhole'
c.setLineDash([9,5]);ring(c,f,f.r,hole?red:blue,2,hole?'#ce3b3419':'#3b52842d');c.setLineDash([])
draw(c,hole?'weapon.blackhole':'weapon.venom',f.x,f.y,33)
if(!hole)for(let i=0;i<9;i++)ring(c,offset(f,i*2.4,8+i*f.r/10),4,blue,1,'#3b528466')
}
for(const p of g.paper.patches)draw(c,'prop.whiteout_patch',p.x,p.y,100)
for(const p of g.props){
if(p.zone&&p.value<1){
ring(c,p,58,green,2,'#3f8e5b19');ring(c,p,54,green,5,undefined,p.value*tau)
if(skin)draw(c,'prop.blackboard_zone',p.x,p.y,65)
else label(c,p,'占黑板',green)
}else if(!p.zone&&p.value>0)draw(c,'prop.ink_barrel',p.x,p.y,37)
}
for(const d of g.drops){
if(d.type==='xp')ring(c,d,4,blue,1.4,'#aacce7')
else draw(c,({bag:'prop.lucky_bag',gold:'ui.coin',heal:'ui.heart',rubber:'prop.eraser_shaving',magnet:'passive.magnet'})[d.type],d.x,d.y,d.type==='gold'?16:d.type==='bag'?44:27)
}
for(const e of g.mobs){
if(e.x<x-110||e.x>x+w+110||e.y<y-110||e.y>y+h+110)continue
const boss=e.kind==='boss'
const id=boss?e.exposed>0||e.stage===2?'boss_body_broken':'boss_body':e.kind==='twin'?e.blue?'twin_blue':'twin_red':e.kind
if(e.kind==='shooter'&&e.wind>0){c.setLineDash([8,7]);line(c,e,offset(e,e.aim,630),red,2.5);c.setLineDash([])}
if(e.slow>0)ring(c,e,e.r+5,blue,3,'#d3e8fc')
if(e.flash>0)c.globalAlpha=.66
sprite(c,e,'enemy.'+id,e.r*3.1,e.id,g.time,e.kind==='dasher'?angle(e,g):0)
c.globalAlpha=1
if(e.exposed>0){draw(c,'enemy.boss_core',e.x,e.y,55);ring(c,e,32,red,4)}
if(e.stuck>0||e.affix)label(c,offset(e,-Math.PI/2,e.r*1.45),e.stuck>0?'卡住！':e.affix,red,13)
if(e.kind==='elite'){line(c,{x:e.x-22,y:e.y+35},{x:e.x+22,y:e.y+35},white,6);line(c,{x:e.x-22,y:e.y+35},{x:e.x-22+44*e.hp/e.max,y:e.y+35},red,4)}
}
if(g.tape){
const {a,b}=g.tape
c.setLineDash([14,9]);line(c,a,b,ink,28);c.setLineDash([]);line(c,a,b,yellow,24)
if(skin){
c.save();c.translate(a.x,a.y);c.rotate(angle(a,b))
for(let j=0;j<dist(a,b);j+=48)draw(c,'enemy.boss_tape_strip',j+24,0,48,26)
draw(c,'enemy.boss_tape_head',dist(a,b),0,44);c.restore()
}
c.setLineDash([8,6]);line(c,a,b,red,3);c.setLineDash([])
}
for(const b of g.shots.items){
if(b.kind==='paper'||b.kind==='rubber'||b.kind==='boomerang'||b.kind==='missile'){
c.save();c.translate(b.x,b.y);c.rotate(b.a+b.age*9)
draw(c,b.kind==='paper'?'prop.whiteout_patch':b.kind==='rubber'?'prop.eraser_shaving':'weapon.'+b.kind,0,0,b.r*2.5)
c.restore()
}else{line(c,b,offset(b,b.a,-14),blue,b.r*1.45);line(c,b,offset(b,b.a,-10),white,1)}
}
for(const id of ['orbit','drone'] as const)satellites(g,id,(p,a)=>{
c.save();c.translate(p.x,p.y);c.rotate(a*3);draw(c,'weapon.'+id,0,0,id==='orbit'?25+g.weapons.orbit*3:25);c.restore()
})
if(g.dashTime>0)line(c,g,offset(g,g.face,-67),yellow,12)
if(g.inv>0||g.ult>0)ring(c,g,33,g.ult>0?red:blue,2,g.ult>0?'#f2e44c80':'#faf8f25e')
const pencil=g.id==='berserker',hp=g.hp/g.maxHp
if(pencil)ring(c,g,26,red,1+4*(1-hp))
sprite(c,g,pencil&&hp<.3&&skin?.frames['hero.berserker_short']?'hero.berserker_short':'hero.'+g.id,63,0,g.time,g.id==='ranger'?g.face:0,pencil?.7+.3*hp:1)
if(g.id==='ranger')for(let i=-1;i<=1;i+=2)line(c,offset(offset(g,g.face,-22),g.face+1.57,i*5),offset(g,g.face,-31-6*Math.sin(g.time*23)),yellow,3)
for(const f of g.fx.items){
const t=1-f.life/f.duration
c.globalAlpha=Math.min(1,1.6*(1-t))
if(f.kind==='ring'||f.kind==='compass'){
ring(c,f,f.kind==='ring'?f.r*Math.sqrt(t):f.r,f.kind==='ring'?blue:red,3)
if(f.kind==='compass')ring(c,f,4,ink,2,white)
}
if(f.kind==='text')label(c,{x:f.x,y:f.y-20-30*t},f.label,red,18)
if(f.kind==='stamp'){draw(c,'prop.red_stamp_ring',f.x,f.y,114);label(c,{x:f.x,y:f.y+8},f.label,red,26)}
if(f.kind==='cross')for(const a of [.7,2.35])line(c,offset(f,a,-45),offset(f,a,48),red,7)
if(f.kind==='dust'||f.kind==='chalk')for(let i=0;i<7;i++){
const a=i*2.39;line(c,offset(f,a,t*f.r),offset(f,a,t*f.r+6),f.kind==='chalk'?white:i%2?blue:red,3)
}
if(f.end){
if(f.kind==='bolt'){
const mid=offset(f,angle(f,f.end)+.15,dist(f,f.end)*.5)
line(c,f,mid,red,3);line(c,mid,f.end,red,3)
}else{line(c,f,f.end,blue,f.r);line(c,f,f.end,yellow,f.r*.72)}
}
}
c.globalAlpha=1
for(const p of g.pellets.items)ring(c,p,6,ink,1.6,red)
c.setTransform(this.ratio,0,0,this.ratio,0,0)
if(this.joy){ring(c,this.joy.base,49,blue,2,'#faf8f287');ring(c,this.joy.tip,19,ink,3,yellow)}
if(g.noteTime>0){
const msg=text.catalog[g.note as keyof typeof text.catalog]?.name||g.note
const p={x:this.w/2,y:this.h*.26}
line(c,{x:p.x-msg.length*8,y:p.y-4},{x:p.x+msg.length*8,y:p.y-7},'#f2e44ccd',22)
label(c,p,msg,ink,16)
}
}
}
