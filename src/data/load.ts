import type {SkinSprites,SkinIcons} from '../contracts/v1.ts'
import {locale,type CatalogFile} from './fallbackLocale.ts'
const skins=import.meta.glob('../skin/*.json',{eager:true,import:'default'})
const words=import.meta.glob('../locales/zh-CN/*.json',{eager:true,import:'default'})
const pack=(k:string)=>words['../locales/zh-CN/'+k+'.json'] as CatalogFile
export const text=locale(pack('catalog'),pack('ui'),pack('exam'),pack('audio'))
export const other=pack('catalog')
export const skin=skins['../skin/sprites.json'] as SkinSprites|undefined
export const icons=skins['../skin/icons.json'] as SkinIcons|undefined
export const theme=skins['../skin/theme.json'] as {palette:Record<string,string>}|undefined
export const asset=(url:string)=>import.meta.env.BASE_URL+url
export const tileUrl=asset(skin?.paperTile||'art/preview/paper-tile.jpg')
