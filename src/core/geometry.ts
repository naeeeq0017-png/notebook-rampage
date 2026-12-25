export type Point={x:number,y:number}
export const tile=32, cols=56, rows=36, width=cols*tile,height=rows*tile, dt=1/60, tau=Math.PI*2
export const clamp=(x:number,a:number,b:number)=>Math.min(b,Math.max(a,x))
export const index=(p:Point)=>clamp(Math.floor(p.x/tile),0,cols-1)+cols*clamp(Math.floor(p.y/tile),0,rows-1)
export const dist=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y)
export const angle=(a:Point,b:Point)=>Math.atan2(b.y-a.y,b.x-a.x)
export const offset=(p:Point,a:number,d:number)=>({x:p.x+Math.cos(a)*d,y:p.y+Math.sin(a)*d})
export const xy=({x,y}:Point)=>({x,y})
export function confine(p:Point,r=16){p.x=clamp(p.x,r,width-r);p.y=clamp(p.y,r,height-r)}
export function distanceToLine(p:Point,a:Point,b:Point){
const x=b.x-a.x,y=b.y-a.y,t=clamp(((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1),0,1)
return Math.hypot(p.x-a.x-t*x,p.y-a.y-t*y)
}
export function crossing(a:Point,b:Point,c:Point,d:Point){
const x=b.x-a.x,y=b.y-a.y,u=d.x-c.x,v=d.y-c.y, det=x*v-y*u
if(!det||Math.abs(det)+1e-7<0.5*Math.hypot(x,y)*Math.hypot(u,v))return
const t=((c.x-a.x)*v-(c.y-a.y)*u)/det,s=((c.x-a.x)*y-(c.y-a.y)*x)/det
if(t>=0&&t<=1&&s>=0&&s<=1)return {x:a.x+t*x,y:a.y+t*y}
}
export class Buckets<T extends Point>{
cells=Array.from({length:28*18},()=>[] as T[])
rebuild(all:T[]){
for(const c of this.cells)c.length=0
for(const e of all)this.cells[clamp(e.y>>6,0,17)*28+clamp(e.x>>6,0,27)].push(e)
}
near(p:Point,r:number,visit:(e:T)=>void){
const x0=Math.max(0,(p.x-r)>>6),x1=Math.min(27,(p.x+r)>>6)
for(let y=Math.max(0,(p.y-r)>>6);y<=Math.min(17,(p.y+r)>>6);y++)
for(let x=x0;x<=x1;x++)for(const e of this.cells[y*28+x])visit(e)
}
}
// Recycle spent objects after a pass so effects can safely spawn more during collision.
export class Pool<T extends {life:number}>{
items:T[]=[]
free:T[]=[]
add(data:T){const item=this.free.pop();this.items.push(item?Object.assign(item,data):data)}
sweep(){let i=0;for(const obj of this.items)if(obj.life>0)this.items[i++]=obj;else this.free.push(obj);this.items.length=i}
clear(){this.free.push(...this.items);this.items.length=0}
}
export function clock(step:()=>void){
let acc=0
return (seconds:number)=>{acc=seconds<0?0:Math.min(3*dt,acc+seconds);while(acc+1e-9>=dt){acc-=dt;step()}}
}
