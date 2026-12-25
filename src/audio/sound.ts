import {voices,type Voice} from '../contracts/v1.ts'
import {asset,text} from '../data/load.ts'
import type {Sound} from '../game/progression.ts'
declare const __BGM__:string[]
const priority:Record<Voice,number>={'vo-wave-start':1,'vo-level-up':1,'vo-streak-30':2,'vo-streak-80':2,'vo-evo-weapon':3,'vo-elite-warn':4,'vo-boss-box':5,'vo-victory':6,'vo-low-hp':3,'vo-lucky-wheel':2}
export class AudioDesk{
ctx?:AudioContext;music?:GainNode;noise?:AudioBuffer
enabled=true;bgm=true;paused=false
pool=new Map<string,AudioBuffer>()
last=new Map<string,number>()
current?:{id:Voice,source:AudioBufferSourceNode}
track?:{id:string,source:AudioBufferSourceNode,gain:GainNode}
desired='normal';next=0;beat=0
async fetch(id:string){
const ctx=this.ctx!
try{
const res=await fetch(asset('audio/'+id+'.mp3'))
if(!res.ok)return
const buf=await ctx.decodeAudioData(await res.arrayBuffer())
this.pool.set(id,buf)
if(id==='bgm-'+this.desired)this.switchTo(this.desired)
}catch{/* A missing audio file must never prevent starting. */}
}
unlock(){
if(!window.AudioContext)return
if(!this.ctx){
const ctx=this.ctx=new AudioContext()
this.music=ctx.createGain();this.music.connect(ctx.destination)
this.noise=ctx.createBuffer(1,ctx.sampleRate*.5,ctx.sampleRate)
const data=this.noise.getChannelData(0)
for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
for(const id of voices)void this.fetch(id)
for(const k of __BGM__)void this.fetch('bgm-'+k)
this.volume()
}
if(this.ctx.state==='suspended'&&!this.paused)void this.ctx.resume()
}
pause(paused:boolean){
this.paused=paused
if(this.ctx&&this.ctx.state!=='closed'){
if(paused)void this.ctx.suspend()
else void this.ctx.resume()
}
}
volume(){
if(!this.enabled)this.current?.source.stop()
if(this.music&&this.ctx)this.music.gain.setTargetAtTime(this.bgm?(this.current?.id&&this.enabled?.5:1):0,this.ctx.currentTime,.04)
}
switchTo(id:string){
this.desired=id
const ctx=this.ctx,buffer=this.pool.get('bgm-'+id)
if(!ctx||!this.music||!buffer||this.track?.id===id)return
const now=ctx.currentTime
if(this.track){
const old=this.track
old.gain.gain.cancelScheduledValues(now)
old.gain.gain.setValueAtTime(old.gain.gain.value,now)
old.gain.gain.linearRampToValueAtTime(0,now+.4)
old.source.stop(now+.41)
}
const source=ctx.createBufferSource(),gain=ctx.createGain()
source.buffer=buffer;source.loop=true
gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(.48,now+.4)
source.connect(gain).connect(this.music);source.start(now);this.track={source,gain,id}
}
noiseHit(f:number,duration:number,volume:number,delay=0,music=false){
const ctx=this.ctx!,t=ctx.currentTime+delay
const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
source.buffer=this.noise!;filter.type='bandpass';filter.frequency.setValueAtTime(f,t);filter.frequency.exponentialRampToValueAtTime(f*.3,t+duration)
gain.gain.setValueAtTime(volume,t);gain.gain.exponentialRampToValueAtTime(.0001,t+duration)
source.connect(filter).connect(gain).connect(music?this.music!:ctx.destination);source.start(t);source.stop(t+duration)
}
emit(id:Sound){
const ctx=this.ctx
if(!this.enabled||!ctx)return
const t=ctx.currentTime,vo=id.startsWith('vo-')
if(t-(this.last.get(id)??-10)<(vo?3:.075))return
this.last.set(id,t)
if(vo){
const k=id as Voice
if(this.current&&priority[this.current.id]>priority[k])return
this.current?.source.stop()
const caption=document.querySelector('#caption')!
caption.textContent=text.audio[k];caption.getAnimations().forEach(a=>a.cancel())
caption.animate([{opacity:1},{opacity:1,offset:.79},{opacity:0}],1250)
const buffer=this.pool.get(id)
if(!buffer)return
const source=ctx.createBufferSource();source.buffer=buffer
source.connect(ctx.destination);this.current={id:k,source};this.volume()
source.onended=()=>{if(this.current?.source===source){this.current=undefined;this.volume()}}
source.start();return
}
if(id==='staple'||id==='ink'){
this.noiseHit(4200,.033,.23)
this.noiseHit(1350,.046,id==='staple'?.48:.13,.035)
}else if(id==='rub'){this.noiseHit(2300,.18,.45);this.noiseHit(3100,.15,.36,.09)}
else if(id==='page'){this.noiseHit(7800,.33,.36);this.noiseHit(3600,.24,.28,.07)}
else if(id==='slash')this.noiseHit(4900,.18,.36)
else this.noiseHit(id==='hurt'?340:id==='coin'?5100:1900,id==='hurt'?.25:.065,id==='hurt'?.65:.19)
}
// Original short plucked chord accompaniment with alternating desk taps.
tick(boss:boolean){
const ctx=this.ctx
if(!ctx||!this.music||this.paused)return
this.switchTo(boss?'boss':'normal')
if(!this.bgm||this.track||ctx.currentTime<this.next)return
const t=ctx.currentTime,b=this.beat++
this.next=t+(boss?.19:.245)
if(b%2===0)this.noiseHit(b%4?850:250,.12,.36,0,true)
const chord=[[0,4,7],[-5,0,4],[-3,0,5],[-1,2,7]][Math.floor(b/8)%4]
for(let i=0;i<(b%4===0?3:1);i++){
const o=ctx.createOscillator(),gain=ctx.createGain(),start=t+.012*i
o.type='triangle';o.frequency.value=220*2**((chord[(b+i)%3]+(boss?-2:0))/12)
gain.gain.setValueAtTime(0,start);gain.gain.linearRampToValueAtTime(.051,start+.005)
gain.gain.exponentialRampToValueAtTime(.0001,start+.37)
o.connect(gain).connect(this.music);o.start(start);o.stop(start+.4)
}
}
}
