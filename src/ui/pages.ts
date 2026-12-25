import {ach,hero,meta,synergy,weapon,type Hero,type Card,type Weapon,type Passive,type Shop} from '../contracts/v1.ts'
import type {Game} from '../game/game.ts'
import {Profile,starts,maxMeta,maxShopMod,pairs,daily,type Reward} from '../game/progression.ts'
import {other,text} from '../data/load.ts'
import {draw} from '../data/fallbackSkin.ts'
import {PlatformSDK} from '../platform/sdk.ts'

const {ui,exam}=text
const cat:Record<string,Card>=text.catalog
const u=(k:string,f:string)=>ui[k]||f
const fmt=(k:string,f:string,vars:Record<string,string|number>)=>Object.entries(vars).reduce((s,[a,b])=>s.replaceAll('{'+a+'}',String(b)),u(k,f))
const btn=(k:string,f:string)=>u('buttons.'+k,f)
export const icon=(id:string,n=26)=>`<canvas aria-hidden="true" width="192" height="192" data-art="${id}" style="width:${n}px;height:${n}px"></canvas>`
export function illustrate(el:HTMLElement){for(const c of el.querySelectorAll<HTMLCanvasElement>('canvas[data-art]'))draw(c.getContext('2d')!,c.dataset.art!,96,96,192)}
const button=(action:string,label:string,style='',disabled=false)=>`<button data-action="${action}" class="${style}" ${disabled?'disabled':''}>${label}</button>`
const controls=(enabled:boolean,music:boolean)=>`<div class="controls">
${button('sound',icon(enabled?'ui.sound_on':'ui.sound_off',23)+(enabled?'音效':'静音'))}
${button('music',music?'音乐开':'音乐关') }
${button('fullscreen',btn('fullscreen','全屏'))}</div>`
const doodles=`<svg class="trail" viewBox="0 0 480 200" aria-hidden="true" fill="none" stroke="#3b5284" stroke-linecap="round" stroke-linejoin="round">
<path d="M8 137q120 66 177 -8c47 -79 -48 -72 -30 -18q29 92 191 -11" stroke-width="3" stroke-dasharray="9 9"/>
<path d="M86 27l9 18 20 1 -14 13 3 20 -18 -10 -18 9 4 -20 -14 -13 19 0z" fill="#f2e44c" stroke-width="3" transform="rotate(-14 86 46)"/>
<path d="M178 35l12 17m-2 -19l-11 21M50 101l11 15m-11 0l13 -16M251 151l-3 21m-10 -9l22 -5" stroke-width="4" stroke="#ce3b34"/></svg>`
const heroHp=[80,120,105,105,140,108]
export function home(p:Profile,id:Hero,diff:number,tab:string,enabled:boolean,music:boolean){
const nav=`<nav><span class="book">Nº 02 &nbsp; / &nbsp; 课间作业</span>
<div class="record">${icon('ui.flower')} ${p.flowers} &nbsp; ${button('meta',u('tabs.meta','小红花工坊'))} ${button('ach',u('tabs.ach','荣誉墙'))}</div>
${controls(enabled,music)}</nav>`
if(tab==='meta'||tab==='ach'){
const workshop=tab==='meta'
return `<section class="sheet"><h2>${workshop?'小红花工坊':'荣誉墙'} <small>${icon(workshop?'ui.flower':'ui.trophy')} ${workshop?p.flowers:Object.values(p.badges).reduce((a,b)=>a+b)+'/9'}</small></h2>
<div class="grid">${workshop?meta.map((m,i)=>{
const lv=p.levels[m],done=lv===maxMeta[i],v=cat['meta.'+m]
return button('upgrade:'+m,`${icon('meta.'+m,40)} <strong>${v.name} ${lv}/${maxMeta[i]}</strong><span>${v.desc.replace('{value}',String([8,15,6,15,1,20][i]))} / 级</span><b>${done?'满级':p.price(m)+' 朵'}</b>`,'note',done||p.flowers<p.price(m))}).join(''):ach.map(k=>`<div class="note ${p.badges[k]?'':'locked'}">${icon('ui.trophy',34)}<strong>${cat['ach.'+k].name}</strong><span>${cat['ach.'+k].desc}</span><b>${p.badges[k]?'已盖章':'待完成'}</b></div>`).join('')}</div>
<footer>${workshop?button('refund',btn('reset','重置工坊'),'plain',!p.spent):''}${button('home','返回封面','primary')}</footer></section>`
}
const idx=hero.indexOf(id),c=cat['hero.'+id]
const test=daily().seed%3
const unlocked=p.available(id)
return `<section class="home">${nav}
<header>${doodles}<div class="plane">${icon('hero.ranger',230)}</div>
<div class="brand"><em>NOTEBOOK RAMPAGE v2</em><h1>草稿本<span>大暴走</span></h1>
<div class="lede">第 10 波斩断胶带护盾，准点放学！</div></div></header>
<div class="rule"><b>01　选一架出战</b><span>最高记录　${p.bestWave} 波 / ${p.bestKills} 击杀</span></div>
<div class="heroes">${hero.map(k=>button('hero:'+k,`${icon('hero.'+k,96)}<strong>${cat['hero.'+k].name}</strong>${p.available(k)?'':'<i>未解锁</i>'}`,'note '+(id===k?'picked ':'')+(p.available(k)?'':'locked'))).join('')}</div>
<div class="heroInfo">
<div class="heroHead">${icon('weapon.'+starts[idx],29)}<b>${c.name}</b><small>起手：${cat['weapon.'+starts[idx]].name} · 生命 ${heroHp[idx]+p.levels.hp*15}${id==='storm'?' · 4武器槽':''}</small>${unlocked?'':`<em class="unlockTag">${c.unlockTxt||(id==='berserker'?'单局击杀200或觉醒一件':'通关或累计160朵小红花')}</em>`}</div>
<div class="traits"><span class="pro"><b>+</b> ${c.pro||c.desc}</span><span class="con"><b>-</b> ${c.con||''}</span></div>
</div>
<div class="launch"><div><div class="rule"><b>02　挑份试卷</b></div>
<div class="diff">${Array.from({length:7},(_,i)=>button('diff:'+i,i===6?'随堂小测':'D'+i,diff===i?'circled':'',i>p.highest&&i<6)).join('')}</div>
<small>${diff===6?(other?.dailyPool?.[test]?.desc||['全员提速，开局双武器','高暴击，满地墨水瓶','开局冰雷羁绊'][test])+(p.daily===daily().seed?' · 已通过':''):other?.diffs?.['d'+diff]?.desc||['标准卷 · 10 波远征','精英带词缀，小红花加35%','双精英出没','密集弹幕','首领暴走','极限挑战'][diff]}</small></div>
${button('play',btn('play','开始暴走')+' <span></span>','start',!unlocked)}</div>
<aside class="keys">自动开火　/　WASD 或拖动走位　/　空格冲刺　/　E 大招　/　P 暂停</aside>
</section>`
}
export function hud(){
return `<div class="metrics"><div class="health">${icon('ui.heart',23)}<div><div id="hp"></div><div id="xp"></div></div><b id="hpVal"></b></div>
<div class="counts"><b id="lv"></b>${icon('ui.coin',20)}<b id="money"></b>${icon('ui.flower',20)}<b id="flowers"></b><b id="stamps" class="pill stamp"></b><b id="shields" class="pill shield" hidden></b><b id="chain" class="pill chain" hidden></b></div>
<div id="slots" class="slotsLine"></div>
</div><div id="wave"></div><div id="streak"></div>
<div id="pause">${button('pause',btn('pause','暂停'))}</div>
<div id="dock"></div><div class="skills">${button('ult','大招 <b id="ultVal"></b>') }${button('dash','冲刺 <b id="dashVal"></b>')}</div>`
}
export function updateHud(g:Game){
const by=(id:string)=>document.getElementById(id)!
const put=(id:string,val:string|number)=>{const el=by(id);if(el.textContent!==String(val))el.textContent=String(val)}
by('hp').style.width=g.hp/g.maxHp*100+'%';by('xp').style.width=Math.min(100,g.xp/g.need*100)+'%'
put('hpVal',g.hp+'/'+g.maxHp);put('money',g.gold);put('lv','Lv.'+g.lv);put('flowers',Math.floor(g.flowers))
put('stamps',fmt('hud.stamp','印章 {n}',{n:g.evoStamps}))
const sh=by('shields')
sh.hidden=g.shields<=0
if(!sh.hidden)put('shields',fmt('hud.shield','钞盾 {n}',{n:g.shields}))
const ch=by('chain')
ch.hidden=!(g.crossChain>0&&g.crossChainTimer>0)
if(!ch.hidden)put('chain',fmt('hud.crossChain','连叉 ×{mult}',{mult:g.crossChainMult.toFixed(1)}))
put('slots',fmt('shop.slotsFmt','武 {w}/{wm} · 被 {p}/{pm} · 遗 {r}/{rm}',{w:g.inventory.length,wm:g.maxWeapons,p:g.activePassives,pm:g.maxPassiveSlots,r:g.relics.size,rm:g.maxRelicSlots}))
const bosses=g.bosses
const evTitle=g.waveEvent?u('events.'+g.waveEvent.kind+'.title','事件'):''
const bossShielded=bosses.some(e=>e.shield>0)
put('wave',bosses.length
?cat['enemy.'+bosses[0].kind].name+' '+Math.ceil(100*bosses.reduce((v,e)=>v+e.hp,0)/bosses.reduce((v,e)=>v+e.max,0))+'%'+(bossShielded?' · '+u('hud.bossShield','胶带护盾-55%伤'):'')
:(evTitle?evTitle+' · ':'')+((g.wave>10?'补考 ':'第 ')+g.wave+' 波 · '+Math.ceil(g.seconds)+' s'))
put('dashVal',g.dashCd>0?g.dashCd.toFixed(1):'空格');put('ultVal',g.charge>=100?'E':Math.floor(g.charge)+'%')
by('dashVal').parentElement!.classList.toggle('ready',g.dashCd<=0)
by('ultVal').parentElement!.classList.toggle('ready',g.charge>=100)
const tier=[0,30,80,150][g.tier]
put('streak',g.streak>1?'×'+g.streak+' '+(tier?u('streakMarks.streak'+tier,['','阅!','满分!!','保送!!'][g.tier]):'连杀'):'')
const dock=by('dock'),sig=g.inventory.map(w=>w+g.weapons[w]).join()
if(dock.dataset.sig!==sig){dock.dataset.sig=sig;dock.innerHTML=g.inventory.map(w=>`<div>${icon((g.weapons[w]===5?'evo.':'weapon.')+w,26)}${g.weapons[w]}</div>`).join('');illustrate(dock)}
}
function prize(g:Game,r:Reward){
const k=g.label(r),c=cat[k],id=r.split('.')[1],w=id as Weapon,lv=g.weapons[w],evo=k.startsWith('evo.')
const syn=lv===0?synergy.find((_,i)=>g.pair(i,w)&&!g.pair(i)):null
const isCursed=r.startsWith('cursed.')
if(isCursed){
return `<b class="cursedBadge">${u('shop.cursedTag','双刃文具')}</b>${icon(k,52)}<strong>${c.name}</strong><div class="miniTraits"><em class="pro">+ ${c.pro||''}</em><em class="con">- ${c.con||''}</em></div>`
}
const desc=c.descs?.[lv]||c.desc
let tag=''
if(evo)tag=g.weaponHasSynergy(w)?u('shop.evoReady','可觉醒超武'):'耗1印章觉醒'
else if(syn)tag='羁绊 · '+cat['synergy.'+syn].name
else if(lv!==undefined)tag=lv?'Lv.'+(lv+1):'新武器'
else if(k.startsWith('passive.'))tag='被动 '+(g.passives[id as Passive]+1)
else if(k.startsWith('shop.'))tag='本局强化 '+g.mods[id as Shop]+'/'+maxShopMod
else tag='史诗遗物'
return `<b>${tag}</b>${icon(k,56)}<strong>${c.name}</strong><span>${desc}</span>`
}
function grade(g:Game){
const rank=g.won?g.hp===g.maxHp?'S':'A':g.wave>=8?'B':g.wave>=4?'C':'F'
const grade=Object.fromEntries(['stamp','subStamp','comment'].map(k=>[k,exam['stamps.'+rank+'.'+k]]))
const death=(exam['selfCriticism.'+g.downBy]||'我在第{wave}波被{killer}撵出了教室。打倒{kills}个也没用，下次一定先跑！').replace('{wave}',String(g.wave)).replace('{kills}',String(g.kills)).replace('{killer}',cat['enemy.'+g.downBy].name)
const best=weapon.slice().sort((a,b)=>g.damage[b]-g.damage[a])[0]
return `<article class="exam">
<h2>${exam.title||'《草稿本大暴走》随堂测验'}</h2>
<div>姓名　${cat['hero.'+g.id].name}　 &nbsp; ${g.diff===6?'随堂小测':'D'+g.diff}　 &nbsp; ${g.won?'准予放学':'收卷'}</div>
<div class="mark">${grade.stamp||({S:'100 分',A:'98 分',B:'85 分',C:'家长签字',F:'罚抄十遍'})[rank]}<b>${grade.subStamp||(g.won?'阅卷通过':'课后订正')}</b></div>
<div class="summary">${['波次　'+g.wave,'击杀　'+g.kills,'最高连杀　'+g.best,'主力　'+cat['weapon.'+best].name,'觉醒　'+g.inventory.filter(w=>g.weapons[w]===5).length+' 件','小红花　+'+g.earned].map(v=>`<div>${v}</div>`).join('')}</div>
<p>${grade.comment||(g.won?'这题你抄的吧':'明天交检讨书')}</p>
${g.won?'':button('tear',`<strong>检讨书</strong>${death}`,'note apology')}
<footer>${button('home','回封面') }${g.won?button('endless',btn('endless','补考模式')):''}${button('again',btn('again','错题重做'),'primary')}</footer></article>`
}
const gift=PlatformSDK.demo?'免费':'看视频'
export function panel(g:Game,enabled:boolean,music:boolean){
const reroll=button('reroll',`${icon('ui.dice')} ${btn('reroll','换一批')} · ${g.rerolls?g.rerolls+'次':g.rerollCost+'金'}`,'',!g.rerolls&&(g.phase==='draft'||g.gold<g.rerollCost))
const slotSummary=fmt('shop.slotsFmt','武 {w}/{wm} · 被 {p}/{pm} · 遗 {r}/{rm}',{w:g.inventory.length,wm:g.maxWeapons,p:g.activePassives,pm:g.maxPassiveSlots,r:g.relics.size,rm:g.maxRelicSlots})
const stampSummary=fmt('shop.stampLabel','印章 {n}',{n:g.evoStamps})
switch(g.phase){
case 'exam':return grade(g)
case 'down':return `<section class="sheet compact"><h2>倒在第 ${g.wave} 波</h2><p>被${cat['enemy.'+g.downBy].name}抓到了！</p><footer>${button('finish','交卷评分')}${button('revive',gift+' · '+btn('revive','满血复活'),'primary')}</footer></section>`
case 'draft':return `<section class="sheet"><h2>${u('levelUp.title','升级，选一张')} <small>Lv.${g.lv} · ${stampSummary}</small></h2>
<div class="shopMeta"><span>${slotSummary}</span><span>Lv4→5 ${u('shop.evoNeed','需激活羁绊或耗1印章')}</span></div>
<div class="grid ${g.choices.length===4?'four':''}">${g.choices.map((r,i)=>button('pick:'+i,prize(g,r),'note')).join('')}</div>
<footer>${reroll}${button('take',gift+' · '+btn('takeAll','全都要'),'primary',g.allUsed)}</footer></section>`
case 'bag':return `<section class="sheet"><h2>${icon('prop.lucky_bag',56)}${u('chest.title','盲盒文具袋')}</h2>
<p id="gag">${g.bag!.gag?u('chest.fakeEmpty','谢谢惠顾……老板请你再来一发！'):'三连必得，刮开查看'}</p>
<div class="grid reels ${g.bag!.gag?'replay':''}">${g.bag!.prizes.map(r=>button('scratch',prize(g,r),'note covered')).join('')}</div>
<footer>${button('claim',btn('chestSkip','跳过动画')+' · '+btn('chestClaim','全收下'),'primary')}</footer></section>`
case 'shop':{
const infl=fmt('shop.inflationNote','物价×{mult}',{mult:(g.inflation*g.surcharge).toFixed(2)})
const extras=[
slotSummary,
stampSummary,
infl,
g.lastInterest>0?'复利 +'+g.lastInterest+'金':'',
g.loanDue>0?'待还赊账 '+g.loanDue+'金':''
].filter(Boolean).map(s=>`<span>${s}</span>`).join('')
const healLabel=!g.canShopHeal?u('shop.noHeal','秃铅笔禁买'):`回血30 · ${g.healCost}金`
const healDisabled=!g.canShopHeal||g.shopHeal||g.hp>=g.maxHp||g.gold<g.healCost
const loanLabel=g.loanUsed?(g.loanDue>0?'已赊账 · 下波扣65金':'赊账已用完'):`${u('shop.loanBtn','赊账+50')} · ${u('shop.loanTag','下波扣65金本息')}`
return `<section class="sheet store"><h2>${u('shop.title','课间小卖部')} <small>${icon('ui.coin')}${g.gold}　${icon('ui.heart')}${g.hp}/${g.maxHp}</small></h2>
<div class="shopMeta">${extras}</div>
<div class="offers">${g.offers.map((o,i)=>{
const isCursed=o.reward.startsWith('cursed.')
const invalid=!g.valid(o.reward)
const priceLabel=o.sold?'售罄':invalid?u('shop.soldCap','已满级'):o.blood?u('shop.pactTag','血契扣{hp}血').replace('{hp}',String(o.cost)):(o.sale?'特惠 ':'')+o.cost+' 金'
return `<div class="note ${o.sold?'locked':''} ${isCursed?'cursed':''} ${o.blood?'bloodCard':''}">${prize(g,o.reward)}
${button('buy:'+i,priceLabel,'price',o.sold||invalid||(o.blood?g.hp<=o.cost:g.gold<o.cost))}
${button('lock:'+i,icon('ui.staple',24)+(o.locked?'已订':'锁货'),'pin '+(o.locked?'held':''),o.sold)}</div>`
}).join('')}</div>
<footer>${reroll}${button('heal',healLabel,'',healDisabled)}${button('loan',loanLabel,'loanBtn',g.loanUsed)}</footer>
<h3>下一波 · ${g.wave+1}　选择路线出发</h3>
<div class="routes">${g.paths.map((p,i)=>button('route:'+i,`${icon('route.'+p,36)}<div>${cat['route.'+p].name}<small>${cat['route.'+p].desc}</small></div>`)).join('')}</div></section>`
}
case 'pause':return `<section class="sheet compact"><h2>课间暂停</h2><p>击杀 ${g.kills}　最高连杀 ${g.best}　等级 ${g.lv}　${stampSummary}</p>${controls(enabled,music)}
<div class="pairs">${synergy.map((s,i)=>`<div class="${g.syn[s]?'active':''}">${icon('synergy.'+s)}<span>${cat['synergy.'+s].name}<small>${pairs[i].map(pair=>pair.map(w=>cat['weapon.'+w].name).join(' + ')).join(' / ')}</small></span></div>`).join('')}</div>
<p>移动落笔，斜冲旧线打叉。踩涂改液卡壳，冲刺揭飞！空格冲刺，E 放大招。</p>
<footer>${button('quit','放弃本局')}${button('resume',btn('resume','继续'),'primary')}</footer></section>`
default:return ''
}
}
