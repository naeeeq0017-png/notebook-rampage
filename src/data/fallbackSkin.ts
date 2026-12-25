import type {Frame} from '../contracts/v1.ts'
import {asset,icons,skin,tileUrl,theme} from './load.ts'
export const ink=theme?.palette.inkPrimary||'#1F2A48',blue='#3B5284',red='#CE3B34',yellow='#F2E44C',white='#FAF8F2',pink='#ef9091',green='#3F8E5B'
export type Pen=CanvasRenderingContext2D
const sheets:Record<string,HTMLImageElement>={}
const cache=new Map<string,HTMLCanvasElement>()
export async function load(){
const urls:Record<string,string>={paper:tileUrl}
if(skin)urls.sprites=asset(skin.atlas)
else urls.plane=asset('art/preview/hero-plane.png')
if(icons)urls.icons=asset(icons.atlas)
await Promise.all(Object.entries(urls).map(async([k,url])=>{
const image=new Image();image.src=url
try{await image.decode();sheets[k]=image}catch{/* Hand drawn fallback remains available. */}
}))
}
export function paper(c:Pen){return sheets.paper?c.createPattern(sheets.paper,'repeat'):null}
const iconAlias:Record<string,string>={
'shop.m_atk':'meta.atk','shop.m_spd':'passive.haste','shop.m_crit':'passive.might','shop.m_area':'weapon.laser','shop.m_armor':'meta.hp','shop.m_ult':'relic.chrono',
'cursed.gaokao':'meta.atk','cursed.cheat':'ui.dice','cursed.broken_pen':'relic.critEye','cursed.red_scribble':'weapon.lightning','cursed.early_submit':'route.overclk','cursed.borrow_eraser':'passive.boots'
}
export function draw(c:Pen,key:string,x:number,y:number,w:number,h=w){
const mapped=iconAlias[key]||key
const group=/^(hero|enemy|prop)\./.test(mapped)?'sprites':'icons'
const frames:Record<string,Frame|undefined>|undefined=group==='icons'?icons?.frames:skin?.frames
const f=frames?.[mapped],sheet=sheets[group]
if(sheet&&f){c.drawImage(sheet,f.x,f.y,f.w,f.h,x-w/2,y-h/2,w,h);return}
if(key==='hero.ranger'&&sheets.plane){c.drawImage(sheets.plane,x-w/2,y-h/2,w,h);return}
if(!cache.has(mapped)){
const canvas=document.createElement('canvas');canvas.width=canvas.height=192
const pen=canvas.getContext('2d')!;pen.scale(1.92,1.92);sketch(pen,mapped)
cache.set(mapped,canvas)
}
c.drawImage(cache.get(mapped)!,x-w/2,y-h/2,w,h)
}
function sketch(c:Pen,key:string){
c.lineJoin='round';c.lineCap='round'
const path=(d:string,fill='',weight=3.3,color=ink)=>{
const p=new Path2D(d);if(fill){c.fillStyle=fill;c.fill(p)}
c.strokeStyle=color;c.lineWidth=weight;c.stroke(p)
}
const circle=(x:number,y:number,r:number,fill:string,col=ink,lw=3)=>{
c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill();c.strokeStyle=col;c.lineWidth=lw;c.stroke()
}
const face=(x=52,y=49,angry=false)=>{
circle(x-9,y,2,ink);circle(x+9,y-1,2,ink)
if(angry)path('M'+(x-18)+' '+(y-11)+'l14 6m9 0l13 -7M'+(x-6)+' '+(y+10)+'q6 -6 13 -1')
else path('M'+(x-5)+' '+(y+8)+'q6 6 12 -1')
}
const id=key.split('.')[1]||key
switch(id){
case 'ranger':path('M8 21L94 49L8 84L25 49Z',white);path('M94 49L25 49L9 21M27 50L9 83');break
case 'blade':case 'orbit':
path('M38 32L20 78L21 94L50 40L78 90L82 73L58 27Z',white)
path('M39 17L42 5L55 6L56 21M33 56L74 49L81 54L33 62Z',yellow)
circle(49,29,15,'#b8d0e4');circle(49,29,6,white)
path('M12 78Q21 97 72 90Q96 86 85 72','',2,red);break
case 'storm':case 'tank':case 'shaving':
path('M7 44L32 19L92 29L93 66L71 86L9 78Z',id==='tank'?pink:'#a4d1c0')
path('M7 44L33 19L92 29L69 49Z',white)
path('M70 49L72 85M80 45L81 73M86 39L87 67','',2)
if(id==='storm')path('M9 68L72 75L93 56L93 67L71 87L9 78Z',ink)
face(40,57,id==='tank');break
case 'queen':case 'twin_blue':case 'twin_red':case 'elite':{
const boss=id!=='queen'
path('M18 44L9 30L28 24L37 7L51 19L73 10L77 30L94 37L84 58L91 72L68 79L52 94L35 82L12 84L16 65L5 53Z',white)
path('M13 35L31 31L54 39L77 30L93 36L89 45L55 49L14 43Z',id==='twin_blue'?'#97c1eb':boss?pink:yellow)
path('M41 81L48 72L56 81L52 92ZM18 46L7 52M81 56L91 71',red)
face(52,58,boss)
if(id==='twin_red'||id==='queen')path('M72 70L87 18L95 22L79 75L70 85Z',pink)
if(id==='twin_blue')path('M65 80L92 12L96 85Z',yellow)
break}
case 'tycoon':case 'lucky_bag':
path('M21 32L11 84Q52 95 91 81L79 30Z',yellow)
path('M19 12L79 12L91 37Q83 48 74 39Q66 48 54 40Q44 49 33 39Q20 48 10 38Z',white)
path('M31 12L26 40M47 14L45 41M64 13L69 41','',7,red);face(52,58);break
case 'chaser':
path('M32 41L16 23L6 39M26 50L6 56L9 65M26 61L13 78L23 85M65 40L81 18L92 34M76 49L93 47L94 62M71 64L83 74L81 87','',5)
circle(44,48,31,blue);circle(56,53,26,white);face(59,52,true)
path('M23 36L32 27M21 44L35 30M24 51L31 44','',2,white);break
case 'dasher':
path('M6 19L95 50L8 83L35 49Z',pink);path('M9 22L93 50L34 53L13 82',white)
path('M36 41L60 49L33 55');break
case 'bomber':
path('M4 75Q25 59 21 42Q18 25 36 23L37 7L63 9L64 26Q80 29 79 51Q78 65 96 74Q90 96 71 82Q53 96 33 83Q7 95 4 75Z',white)
path('M33 27L66 27L65 39L33 38Z','#a8d6e8')
face(49,57,true);break
case 'shooter':case 'lightning':case 'm_crit':
path('M13 86L31 51L74 9L90 23L50 68Z',pink)
path('M30 52L48 68L13 86ZM65 19L81 34',white)
path('M14 86L21 72L28 79Z',ink);break
case 'boss_body':case 'boss_body_broken':
path('M7 31L33 8L91 22L93 79L69 93L8 84Z','#deb785')
path('M7 31L33 8L91 22L69 41L70 93M68 41L7 31')
path('M34 36L56 15L72 17L49 39L49 55L34 51Z',yellow)
path('M17 75L26 65M22 79L29 71M78 46L84 41M77 54L83 49')
face(42,62,true)
if(id.endsWith('broken'))path('M40 20L27 42L40 51L36 83L53 69L61 43Z',red)
break
case 'whiteout_patch':path('M4 7L33 9L70 4L97 8L94 95L56 91L4 97Z',white,2,'#b6b9bc');break
case 'ink_barrel':case 'venom':path('M25 15L75 13L74 28L89 43L86 84L16 86L13 42L26 30Z',blue)
path('M19 12L79 11L78 28L19 30ZM16 46L89 45L86 72L16 74Z',white);path('M39 53L60 67M61 52L37 68','',4,red);break
case 'eraser_shaving':path('M5 54Q44 85 64 39Q85 4 94 55Q78 33 70 72Q34 96 5 54Z',pink);break
case 'red_stamp_ring':case 'boomerang':case 'coin':case 'wheel':
circle(50,50,39,id==='red_stamp_ring'?'#ffffff00':yellow,id==='red_stamp_ring'?red:ink,5)
circle(50,49,id==='boomerang'?20:32,id==='boomerang'?white:'#ffffff00',red)
if(id==='coin')path('M34 32L50 49L66 31M33 50L67 49M35 58L64 58M50 50L50 70','',5);break
case 'flower':case 'corpse':for(let i=0;i<6;i++)circle(50+Math.cos(i*1.047)*24,50+Math.sin(i*1.047)*24,16,pink,red);circle(50,50,16,yellow);break
case 'heart':case 'vamp':case 'hp':path('M50 87C-28 37 26 -5 50 33C76 -6 129 40 50 87Z',pink,5);break
case 'sound_on':case 'sound_off':
path('M9 39L28 38L54 14L54 86L27 63L9 62Z',yellow,5);path(id==='sound_on'?'M66 33Q80 52 65 67M77 20Q103 46 78 79':'M65 36L92 65M92 36L66 63','',6);break
case 'staple':case 'blackhole':case 'm_armor':
path('M14 58L85 63L86 80L14 77ZM11 33L82 18L88 37L17 55Z',pink,5);break
case 'dice':case 'reroll':path('M10 22L80 10L91 79L21 91Z',white,5);for(const n of [30,50,70])circle(n,n,5,red);break
case 'trophy':path('M23 21L9 20Q8 53 43 51M76 21L91 21Q87 49 56 53M49 65L48 81M30 84L67 83','',6);path('M21 12L79 11Q79 65 50 68Q20 67 21 12Z',yellow);break
case 'laser':path('M12 83L20 13L91 82ZM34 67L35 49L54 67Z',yellow);break
case 'missile':case 'frost':path('M9 67L70 13L91 31L29 89Z',white,5);path('M12 65L29 85M21 57L35 77','',4,blue);break
default:
path('M7 58L63 34L77 62L23 86L6 86Z',yellow)
path('M64 34L83 26L95 53L76 62Z',pink)
path('M8 58L24 84L5 87ZM16 72L7 85M23 64L61 46M29 72L67 55',white)
if(id==='berserker'||id==='berserker_short')face(47,43,true)
}
if(key.startsWith('evo.'))path('M4 44Q17 1 58 6Q97 9 95 50Q88 98 42 94Q9 90 4 44','',4,red)
}
