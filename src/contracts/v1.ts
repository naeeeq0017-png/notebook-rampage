export const hero=['ranger','blade','storm','queen','berserker','tycoon'] as const
export const weapon=['pulse','orbit','lightning','missile','frost','laser','drone','venom','boomerang','blackhole'] as const
export const passive=['haste','might','magnet','vamp','boots'] as const
export const synergy=['shatter','detonate','bladeStorm','swarmArc','voidInferno','omniBlade'] as const
export const relic=['corpse','dashZap','berserk','critEye','cryoArm','chrono','midas','phoenix'] as const
export const shop=['m_atk','m_spd','m_crit','m_area','m_armor','m_ult'] as const
export const route=['gold','elite','obelisk','overclk','barrels','discount'] as const
export const meta=['atk','hp','haste','gold','reroll','greed'] as const
export const ach=['streak80','kill200','kill500','evo1','evo3','syn2','obelisk3','win0','daily'] as const
export const enemy=['chaser','dasher','bomber','shooter','tank','elite','twin','boss'] as const
export const catalog={hero,weapon,evo:weapon,passive,synergy,relic,shop,route,meta,ach,enemy}
export type Hero=typeof hero[number]
export type Enemy=typeof enemy[number]
export type Weapon=typeof weapon[number]
export type Relic=typeof relic[number]
export type Route=typeof route[number]
export type Achievement=typeof ach[number]
export type Meta=typeof meta[number]
export type Passive=typeof passive[number]
export type Shop=typeof shop[number]
export type Group=keyof typeof catalog
export type Key={ [T in Group]: `${T}.${typeof catalog[T][number]}` }[Group]
const prefix=<T extends string,U extends string>(key:T,ids:readonly U[])=>ids.map(id=>`${key}.${id}` as const)
export const keys=Object.entries(catalog).flatMap(([k,ids])=>prefix(k,ids)) as Key[]
// Spec §3.11 lists 19 actor frames plus one optional short pencil and six props.
export const actors=[...prefix('hero',hero),...prefix('enemy',['chaser','dasher','bomber','shooter','tank','elite','twin_red','twin_blue','boss_body','boss_body_broken','boss_core','boss_tape_head','boss_tape_strip'])]
export const sprites=[...actors,...prefix('prop',['eraser_shaving','whiteout_patch','red_stamp_ring','ink_barrel','blackboard_zone','lucky_bag']),'hero.berserker_short'] as const
export const icons=[...prefix('weapon',weapon),...prefix('evo',weapon),...prefix('passive',passive),...prefix('synergy',synergy),...prefix('relic',relic),...prefix('route',route),...prefix('meta',meta),...prefix('ui',['coin','flower','heart','staple','dice','wheel','sound_on','sound_off','trophy'])] as const
export const voices=['vo-wave-start','vo-level-up','vo-streak-30','vo-streak-80','vo-evo-weapon','vo-elite-warn','vo-boss-box','vo-lucky-wheel','vo-low-hp','vo-victory'] as const
export const audio=['bgm-normal','bgm-boss',...voices] as const
export type Voice=typeof voices[number]
export type Frame={x:number,y:number,w:number,h:number,anchor?:[number,number]}
export type SkinSprites={version:1,atlas:string,paperTile:string,frames:Record<Exclude<typeof sprites[number],'hero.berserker_short'>,Frame>&{'hero.berserker_short'?:Frame}}
export type SkinIcons={version:1,atlas:string,frames:Record<typeof icons[number],Frame>}
export type Card={name:string,desc:string,descs?:string[],hook?:string,unlockTxt?:string}
export type LocaleBundle={catalog:Record<Key,Card>,ui:Record<string,string>,exam:Record<string,string>,audio:Record<Voice,string>}
