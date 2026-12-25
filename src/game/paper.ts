import {cols,rows,index,tile,dist,xy,clamp,crossing,type Point} from '../core/geometry.ts'
type Line={a:Point,b:Point,t:number}
type Patch=Point&{cells:number[],end:number}
export class Paper{
ink:Line[]=[]
erased=new Float64Array(cols*rows).fill(-1)
white=new Uint16Array(cols*rows)
patches:Patch[]=[]
draw(a:Point,b:Point,t:number){if(dist(a,b)>0.001)this.ink.push({a:xy(a),b:xy(b),t})}
active(p:Point,t:number){const i=index(p);return !this.white[i]&&this.erased[i]<t}
isWhite(p:Point){return this.white[index(p)]>0}
tick(now:number,ttl=2){
while(this.ink.length&&now-this.ink[0].t>=ttl)this.ink.shift()
for(const p of [...this.patches])if(now>=p.end)this.peel(p)
}
cross(a:Point,b:Point,t:number,ttl=2){
for(const l of this.ink){
if(t-l.t<0.35||t-l.t>=ttl)continue
const point=crossing(a,b,l.a,l.b)
if(point&&this.active(point,l.t))return point
}
}
nearest(p:Point,r=260){
let best:Point|undefined
for(const {b,t} of this.ink){
const d=dist(p,b)
if(d<r&&this.active(b,t)){best=b;r=d}
}
return best
}
erase(p:Point,t:number){
const i=index(p)
if(!this.ink.some(l=>index(l.b)===i&&this.active(l.b,l.t)))return false
this.erased[i]=t;return true
}
cover(p:Point,t:number){
const col=clamp(Math.floor(p.x/tile),1,cols-2),row=clamp(Math.floor(p.y/tile),1,rows-2)
const cells:number[]=[]
for(let y=row-1;y<=row+1;y++)for(let x=col-1;x<=col+1;x++){const i=y*cols+x;this.white[i]++;cells.push(i)}
this.patches.push({x:(col+.5)*tile,y:(row+.5)*tile,end:t+3,cells})
}
private peel(p:Patch){
for(const i of p.cells)this.white[i]--
this.patches.splice(this.patches.indexOf(p),1)
}
reveal(p:Point,r=0){
if(r<=0){
if(!this.white[index(p)])return []
const targets=this.patches.filter(patch=>patch.cells.includes(index(p)))
for(const patch of targets)this.peel(patch)
return targets
}
const reach=r+tile*1.5
const targets=this.patches.filter(patch=>dist(patch,p)<=reach||patch.cells.includes(index(p)))
for(const patch of targets)this.peel(patch)
return targets
}
}
