import {catalog,voices,type Key,type Card,type LocaleBundle,type Group,type Voice,type Hero,type Cursed} from '../contracts/v1.ts'
const cards:Record<Group,string[]>={
hero:['纸飞机 高速拉线双翼三连发，站停掉攻速','圆规小子 冲刺起终点针眼割裂，全射程缩短','黑板擦 宽幅擦弹叠伤，少一武器槽且慢速','课代表 召唤自律暴增与四选一，脆身减直伤','秃铅笔 残血狂暴与半价血契，封顶半血禁买药','小卖部老板 存金吃息增伤钞盾，进店全涨价'],
weapon:['蓝圆珠笔 自动连发穿透笔点','回形针 贴身旋转划伤敌人','红笔连划 跳跃连批多个目标','粉笔头 追踪爆炸，震出粉笔灰','涂改带 扩散冻结，冻怪易伤','三角尺 瞬间贯穿一排怪','自动铅笔 铅笔小队自动射击','打翻墨水 墨池减速持续伤害','胶带圈 掷出再折返，双重切割','订书机 聚怪挤压，最后引爆'],
evo:['笔芯暴走 五路笔迹，满屏穿透','回形针旋风 六针护体','红笔改全场 三连雷暴','粉笔头暴雨 四连追踪爆破','满屏涂改带 冰环加十二枚冰针','三角尺射线 十字扫射','铅笔头军团 六支铅笔集火','整瓶泼黑板 三瓶齐泼，毒爆传染','胶带满天飞 五圈交叉回旋','一按全订住 扩大吸附范围和终爆'],
passive:['手速练习 攻速加16%','笔尖加压 伤害加22%，暴击加7%','吸铁石 拾取范围、经验和金币增加','补血贴 生命加25，击杀回血','运动鞋 移速加14%，冲刺冷却减20%'],
synergy:['冻住挨红叉 红笔击中冻怪炸冰','墨里点火 粉笔或尺子引爆中毒目标','笔尖刮风 回形针或胶带命中喷出笔点','铅笔带电 多一支铅笔，射击带电弧','订书机起火 订住的怪炸出冲击','针圈回马枪 胶带折返甩出四道斩'],
relic:['爆炸墨点 敌人死亡有28%概率爆炸','闪避留雷 冲刺两端各劈一道雷','笔越短越猛 血越少攻速越快','老师盯上你 暴击加20%，倍率升至2.5','被撞就冻场 受伤清弹冰冻全场','下课铃 升级时停2.2秒','捡钱同学 掉金加半，进店加15金','重写一遍 致命伤自动复活一次'],
cursed:['五年高考 全伤害加40%，移动速度降15%','偷抄答案 每波结束白升1级，商店涨价30%','断墨水笔 暴击倍率加0.8，非暴击伤害降25%','红笔狂涂 打叉红叉伤害×2.2，生命上限减25','提前交卷 波次减6秒过波金×2，怪潮密度加35%','借橡皮不还 冲刺无敌时长×1.8，受击伤害加30%'],
shop:['笔头加硬 伤害加15%','飞快抄写 攻速加14%','精准批注 暴击加10%','加长直尺 范围加16%','加厚封皮 加25生命并回血','提前放学 大招充能提速35%，补50点'],
route:['零钱关 怪略增，金币双倍','去办公室 额外精英，必掉文具袋与印章','占黑板 两块黑板，占领清场','发卷时刻 全场提速，花翻倍','墨水瓶堆 引怪到瓶边引爆','熟人价 下次进店全场七折'],
meta:['笔力 初始伤害加{value}%','体能 初始生命加{value}','手速 初始攻速加{value}%','零用钱 开局加{value}金，掉金提升','好运 免费重骰加{value}次','班干部 小红花收益加{value}%'],
ach:['连对八十 连杀80个怪','两百杀 单局击杀200','五百杀 单局击杀500','首次觉醒 觉醒一把武器','三件套 单局觉醒三把武器','同桌羁绊 激活两组羁绊','值日生 占领三次黑板','放学了 通关第十波','随堂满分 通过每日挑战'],
enemy:['墨水蜘蛛 成群追击','纸飞镖 突然冲刺','涂改液史莱姆 死后留白块卡普攻','红笔批改 虚线瞄准','暴躁橡皮 追擦蓝线','皱纸团小组长 击败掉文具袋与印章','课代表双子 左右夹击并交叉激光','胶带纸箱王 护盾黄胶带，横冲斩断']
}
export const heroTraits:Record<Hero,{pro:string,con:string}>={
ranger:{pro:'高速移动攻速+35%且双翼三连发，红叉×1.8',con:'基础生命-25%，站停不动全武器攻速-50%'},
blade:{pro:'冲刺CD减半，起终点爆针眼圈，近身暴击+25%',con:'全武器射程与索敌距离缩短35%'},
storm:{pro:'范围+35%，冲刺抹弹清白块叠伤最高+48%',con:'武器槽上限减1(仅4槽)，移速降10%'},
queen:{pro:'召唤系数量/频率+50%，升级4选1多1重骰',con:'本体受击+30%，非召唤直伤武器-30%'},
berserker:{pro:'损10%血速+14%暴+5%，打叉回血血契减半',con:'禁商店回血，战斗回血最高封顶55%血线'},
tycoon:{pro:'掉金+40%，进店领10%息，存金增伤加钞盾',con:'小卖部全商品涨价35%，消费即重算加成'}
}
export const cursedTraits:Record<Cursed,{pro:string,con:string}>={
gaokao:{pro:'全伤害加40%',con:'移动速度降15%'},
cheat:{pro:'每波结束白升1级',con:'本局商店涨价30%'},
broken_pen:{pro:'暴击倍率加0.8',con:'非暴击伤害降25%'},
red_scribble:{pro:'打叉红叉伤害×2.2',con:'生命上限减少25'},
early_submit:{pro:'波次减6秒且过波金×2',con:'怪潮刷怪密度加35%'},
borrow_eraser:{pro:'冲刺无敌时长×1.8',con:'本体受击伤害加30%'}
}
export const defaultUi={
events:{
patrol:{title:'老师巡堂',banner:'红笔划禁区！圈外掉血，圈内收益×1.8'},
ruler:{title:'三角尺压境',banner:'红线预警！格尺即将扫屏，冲刺可穿帧'},
dictation:{title:'突击听写',banner:'10秒限时抢黑板！占满赢觉醒印章与金币'},
rush:{title:'怪潮编队',banner:'主题编队怪潮来袭！注意走位破阵'}
},
shop:{
loanBtn:'赊账+50',
loanTag:'下波扣65金本息',
slotsFmt:'武 {w}/{wm} · 被 {p}/{pm} · 遗 {r}/{rm}',
stampLabel:'印章 {n}',
evoNeed:'需激活羁绊或耗1印章',
evoReady:'可觉醒超武',
cursedTag:'双刃文具',
soldCap:'已满级',
noHeal:'秃铅笔禁买',
inflationNote:'物价×{mult}'
},
hud:{
shield:'钞盾 {n}',
stamp:'印章 {n}',
whiteoutWarn:'涂改液卡壳！冲刺揭飞！',
crossChain:'连叉 ×{mult}',
bossShield:'胶带护盾-55%伤，冲刺斩断'
}
}
export const files={hero:'heroes',weapon:'weapons',evo:'weapons',passive:'passives',synergy:'synergies',relic:'relics',cursed:'cursed',shop:'shopMods',route:'routes',meta:'meta',ach:'achievements',enemy:'enemies'}
type Entry=Partial<Card>&{evoName?:string,shortDesc?:string,descTemplate?:string}
export type CatalogFile=Record<string,Record<string,Entry>>
export function readCard(raw:CatalogFile,k:Group,id:string){
const v=raw[files[k]]?.[id]
if(!v)return
return k==='evo'?{name:v.evoName,desc:v.descs?.[4]}:{...v,desc:v.desc||v.shortDesc||v.descTemplate}
}
export function flatten(obj:Record<string,unknown>,prefix='',result:Record<string,string>={}){
for(const [k,v] of Object.entries(obj)){
if(typeof v==='string')result[prefix+k]=v
else if(v&&typeof v==='object')flatten(v as Record<string,unknown>,prefix+k+'.',result)
}
return result
}
const captions=['下课，开冲！','火力加满！','满分连杀！','直接保送！','草稿着火啦！','课代表查卷！','纸箱王收卷！','转盘拉满！','残血快闪！','一百分，放学！']
export function locale(raw:CatalogFile={},ui={},exam={},audio={}):LocaleBundle{
const result={} as Record<Key,Card>
for(const k of Object.keys(catalog) as Group[])catalog[k].forEach((id,i)=>{
const [name,desc]=cards[k][i].split(' ')
const c=readCard(raw,k,id)
const trait=k==='hero'?heroTraits[id as Hero]:k==='cursed'?cursedTraits[id as Cursed]:undefined
const merged:Card={
name:c?.name||name,
desc:c?.desc||desc,
...(c?.descs?{descs:c.descs}:{}),
...(c?.hook?{hook:c.hook}:{}),
...(c?.unlockTxt?{unlockTxt:c.unlockTxt}:{}),
...(c?.perk?{perk:c.perk}:{}),
...(trait?{pro:c?.pro||trait.pro,con:c?.con||trait.con}:{})
}
result[k+'.'+id as Key]=merged
})
return {
catalog:result,
ui:{...flatten(defaultUi),...flatten(ui)},
exam:flatten(exam),
audio:{...Object.fromEntries(voices.map((v,i)=>[v,captions[i]])),...audio} as Record<Voice,string>
}
}
