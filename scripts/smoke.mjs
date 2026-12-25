// Uses a real Vite page. The simulation hook lives only in the test browser.
import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
const edge='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const server=process.env.TEST_URL?null:await createServer({server:{host:'127.0.0.1',port:5290}})
await server?.listen()
let browser
try{
const executablePath=process.env.CHROME_PATH||(existsSync(edge)?edge:undefined)
browser=await chromium.launch({executablePath,headless:true})
const errors=[]
for(const mobile of [false,true]){
const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1366,height:768},hasTouch:mobile})
page.setDefaultTimeout(6500)
page.on('pageerror',e=>errors.push(e.message))
page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
const snap=async name=>{if(process.env.SHOTS)await page.waitForTimeout(215);if(process.env.SHOTS)await page.screenshot({path:'scripts/'+name+(mobile?'-m':'')+'.png'})}
await page.goto(process.env.TEST_URL||server.resolvedUrls.local[0])
const click=async k=>page.locator('[data-action="'+k+'"]').first().click()
await page.waitForSelector('[data-action=play]')
await snap('home')
assert(await page.evaluate(()=>document.querySelector('#ui').scrollWidth<=innerWidth+1))
await page.evaluate(async()=>{
const {Game}=await import('/src/game/game.ts')
const step=Game.prototype.step
Game.prototype.step=function(x,y){window.sim=this;step.call(this,x,y)}
})
await click('play')
await page.waitForFunction(()=>!!window.sim)
const before=await page.evaluate(()=>window.sim.x)
if(mobile){
await page.mouse.move(55,540);await page.mouse.down();await page.mouse.move(137,550)
await page.waitForTimeout(250);await page.mouse.up()
await page.tap('[data-action=dash]')
}else{
await page.keyboard.down('d');await page.waitForTimeout(230)
await page.keyboard.press('Space');await page.keyboard.up('d')
}
await page.waitForFunction(x=>window.sim.x>x+130&&window.sim.dashCd>0,before)
await snap('play')
await click('pause')
const t=await page.evaluate(()=>window.sim.time)
await page.waitForTimeout(150);assert.equal(await page.evaluate(()=>window.sim.time),t)
await click('resume')
await page.evaluate(()=>window.sim.xp=window.sim.need)
await snap('playing')
await click('pick:0')
await page.evaluate(()=>window.sim.bagCount=1)
await page.waitForSelector('[data-action=claim]');await snap('bag')
await click('claim')
await page.evaluate(()=>{window.sim.seconds=0;window.sim.gold=200})
await page.waitForSelector('[data-action="lock:0"]')
await click('lock:0');await click('reroll')
assert.equal(await page.evaluate(()=>window.sim.offers[0].locked),true)
await snap('shop');await click('route:0')
await page.evaluate(()=>{const g=window.sim;g.inv=g.ult=g.dashTime=0;g.phoenix=true;g.hp=1;g.fire(g.spawn('tank',g),0,0)})
await page.waitForSelector('[data-action=finish]')
assert.equal(await page.locator('.apology').count(),0)
await click('finish');await page.waitForSelector('.apology');await snap('exam')
await click('again')
await page.waitForFunction(()=>window.sim.phase==='play'&&window.sim.wave===1)
await page.evaluate(()=>{const g=window.sim;g.wave=10;g.start();g.bosses[0].hp*=.65})
await page.waitForFunction(()=>!!window.sim.tape)
await snap('boss')
await page.close()
console.log(mobile?'portrait':'desktop','start, movement, dash, pause, draft, bag, shop, exam, restart and boss OK')
}
assert.deepEqual(errors,[])
}finally{await browser?.close();await server?.close()}
