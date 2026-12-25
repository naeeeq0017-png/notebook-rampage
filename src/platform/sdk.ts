export type Slot='level_take_all'|'shop_gold_boost'|'second_chance_revive'
export type Result='granted'|'skipped'|'unavailable'
type Provider={reward:(slot:Slot)=>Promise<Result>}
declare global{interface Window{notebookRewards?:Provider}}
// The offline demo has a clearly labelled free grant. Hosts inject an ad provider.
export const PlatformSDK={
get demo(){return !window.notebookRewards},
async reward(slot:Slot):Promise<Result>{
try{return window.notebookRewards?await window.notebookRewards.reward(slot):'granted'}
catch{return 'unavailable'}
}
}
