import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {catalog,cursed,event,voices,icons,sprites,enemy} from '../src/contracts/v1.ts'
import {readCard,flatten,files,locale} from '../src/data/fallbackLocale.ts'
const json=p=>JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,''))
const scan=dir=>fs.readdirSync(dir,{recursive:true}).map(k=>path.join(dir,k)).filter(k=>fs.statSync(k).isFile())
export function noEmoji(s,file='source'){
const decoded=s.replace(/\\u(?:\{([\da-f]+)\}|([\da-f]{4}))/gi,(_,cp,bmp)=>String.fromCodePoint(parseInt(cp||bmp,16)))
assert(!/[\p{Extended_Pictographic}\p{Regional_Indicator}\p{Emoji_Modifier}\uFE0F\u20E3]/u.test(decoded),file+' contains an emoji')
}
function ids(obj,expected,label){
assert.deepEqual(Object.keys(obj).sort(),[...expected].sort(),label+' keys')
}
function limit(value,n,key,slots=[]){
assert(typeof value==='string'&&value.trim(),key+' missing')
noEmoji(value,key)
assert.deepEqual([...value.matchAll(/\{(\w+)\}/g)].map(m=>m[1]).sort(),slots.sort(),key+' placeholder mismatch')
const filled=value.replace(/\{\w+\}/g,'100')
assert(!/[{}]/.test(filled)&&[...filled].length<=n&&filled.split('\n').length<=2,key+' invalid length or placeholder: '+value)
}
const uiRules={
'shop.pactTag':[60,['hp']],
'shop.pactBuy':[5,['hp']],
'shop.pactConfirm':[60,['hp']],
'shop.loanBtn':[6,[]],
'shop.loanTag':[12,[]],
'shop.slotsFmt':[60,['w','wm','p','pm','r','rm']],
'shop.stampLabel':[20,['n']],
'shop.evoNeed':[14,[]],
'shop.evoReady':[8,[]],
'shop.cursedTag':[6,[]],
'shop.soldCap':[5,[]],
'shop.noHeal':[8,[]],
'shop.inflationNote':[24,['mult']],
'hud.shield':[14,['n']],
'hud.stamp':[14,['n']],
'hud.whiteoutWarn':[14,[]],
'hud.crossChain':[16,['mult']],
'hud.bossShield':[14,[]]
}
export function validateUi(ui){
if(ui.events){
ids(ui.events,event,'events')
for(const id of event){
limit(ui.events[id]?.title,10,'events.'+id+'.title')
limit(ui.events[id]?.banner,22,'events.'+id+'.banner')
}
}
for(const [k,v] of Object.entries(flatten(ui))){
const pact=/^shop\.pact(Tag|Buy|Confirm)$/.test(k)
const evTitle=/^events\.\w+\.title$/.test(k),evBanner=/^events\.\w+\.banner$/.test(k)
const rule=uiRules[k]
const maxLen=rule?rule[0]:evTitle?10:evBanner?22:k.startsWith('buttons.')?5:60
const slots=rule?rule[1]:[]
limit(v,maxLen,k,slots)
if(pact)assert(/扣.*血/.test(v),k)
}
}
export function validateCatalog(raw){
for(const [group,list] of Object.entries(catalog)){
if(group==='cursed'&&!raw.cursed)continue
const values={...raw[files[group]]}
if(group==='enemy')delete values.affixes
ids(values,list,group)
for(const id of list){
const key=group+'.'+id,c=readCard(raw,group,id)
limit(c.name,group==='evo'?8:6,key)
limit(c.desc,24,key,group==='meta'?['value']:[])
if(group==='weapon'){assert.equal(c.descs?.length,5,key);for(const s of c.descs)limit(s,24,key)}
if(group==='hero'){
if(c.pro!==undefined)limit(c.pro,24,key+'.pro')
if(c.con!==undefined)limit(c.con,22,key+'.con')
}
if(group==='cursed'){
limit(c.pro,16,key+'.pro')
limit(c.con,16,key+'.con')
}
}
}
for(const [id,txt] of Object.entries(raw.bloodPact||{})){
limit(txt,id==='buyBtn'?5:24,id,['hp']);assert(/扣.*血/.test(txt))
}
}
export function frames(s,kind,w,h){
const sprite=kind==='sprites'
assert.equal(s.version,1)
assert.equal(s.atlas,'art/'+kind+'-atlas.png')
if(sprite)assert.equal(s.paperTile,'art/paper-tile.jpg')
assert(w>0&&h>0&&w<=2048&&h<=2048)
ids(s.frames,sprite?sprites.filter(k=>k!=='hero.berserker_short'||k in s.frames):icons,kind)
for(const [k,f] of Object.entries(s.frames)){
assert([f.x,f.y,f.w,f.h].every(Number.isInteger)&&f.x>=0&&f.y>=0&&f.w>0&&f.h>0&&f.x+f.w<=w&&f.y+f.h<=h,k+' out of bounds')
if(sprite)assert.deepEqual(f.anchor,[.5,.5],k)
else assert(f.w===64&&f.h===64,k+' must be 64px')
}
}
export function validate(root='.',artRoot=root,localeRoot=root){
for(const f of [...scan(path.join(root,'src')),path.join(root,'index.html')])if(/\.(?:ts|js|json|css|html|svg|tsx|jsx)$/i.test(f))noEmoji(fs.readFileSync(f,'utf8'),f)
const dir=path.join(localeRoot,'src/locales/zh-CN'),art=path.join(artRoot,'src/skin')
if(fs.existsSync(dir)&&scan(dir).some(f=>f.endsWith('.json'))){
const read=k=>json(path.join(dir,k+'.json'))
validateCatalog(read('catalog'))
const ui=read('ui'),exam=read('exam'),vo=read('audio')
ids(vo,voices,'voices')
for(const v of voices)limit(vo[v],12,v)
validateUi(ui)
for(const k of ['play','again','revive','dash','ult','pause','resume','reroll','heal','takeAll','chestClaim','chestSkip'])assert(ui.buttons[k],k)
assert(ui.shop.pactTag&&ui.shop.pactBuy&&ui.shop.pactConfirm)
ids(exam.stamps,['S','A','B','C','F'],'grades')
ids(exam.selfCriticism,[...enemy,'default'],'apologies')
for(const [k,v] of Object.entries(flatten(exam)))limit(v,k.endsWith('.comment')||k.startsWith('comments.')?14:120,k,k.startsWith('selfCriticism.')?['wave','killer','kills']:[])
}
if(fs.existsSync(art)&&scan(art).some(f=>f.endsWith('.json'))){
for(const kind of ['sprites','icons']){
const s=json(path.join(art,kind+'.json')),png=fs.readFileSync(path.join(artRoot,'public',s.atlas))
assert.equal(png.readUInt32BE(),0x89504e47)
frames(s,kind,png.readUInt32BE(16),png.readUInt32BE(20))
if(s.paperTile)assert(fs.existsSync(path.join(artRoot,'public',s.paperTile)))
}
const theme=json(path.join(art,'theme.json'));assert.equal(theme.version,1);assert.equal(theme.grid.cellPx,32)
}
const fb=locale()
for(const [k,v] of Object.entries(fb.catalog)){
limit(v.name,k.startsWith('evo.')?8:6,k)
limit(v.desc,24,k,k.startsWith('meta.')?['value']:[])
if(k.startsWith('hero.')){limit(v.pro,24,k+'.pro');limit(v.con,22,k+'.con')}
if(k.startsWith('cursed.')){limit(v.pro,16,k+'.pro');limit(v.con,16,k+'.con')}
}
for(const id of cursed)assert(fb.catalog['cursed.'+id],id)
for(const [k,v] of Object.entries(fb.ui)){
const evTitle=/^events\.\w+\.title$/.test(k),evBanner=/^events\.\w+\.banner$/.test(k)
const rule=uiRules[k]
limit(v,rule?rule[0]:evTitle?10:evBanner?22:60,k,rule?rule[1]:[])
}
for(const id of voices)assert(fs.statSync(path.join(root,'public/audio/'+id+'.mp3')).size>0,id)
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
validate()
if(process.argv.includes('--dist')){
const total=scan('dist').reduce((n,p)=>n+fs.statSync(p).size,0)
console.log('dist bytes',total);assert(total<4000000,'Main package must be < 4,000,000 bytes')
}
console.log('v2 checks passed')
}
