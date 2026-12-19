// Run at the repository root. Serve the original presentation in memory.
import {execFileSync} from 'node:child_process'
import {relative} from 'node:path'
import {createServer} from 'vite'
import {chromium} from 'playwright'
const src=['src/dev/BattleLab.tsx','src/dev/BattlePreview.tsx','src/dev/battlePreview.css','src/styles.css']
const original=new Map(src.map(path=>[path,execFileSync('git',['show','e214392:'+path],{encoding:'utf8'})]))
const root='artifacts/phase-5b5b2'
const server=await createServer({cacheDir:root+'/baseline-cache',server:{host:'127.0.0.1',port:4012,strictPort:true,hmr:false,watch:null},logLevel:'error',
plugins:[{name:'previous-presentation',enforce:'pre',load(id){return original.get(relative(process.cwd(),id).replaceAll('\\','/'))}}]})
await server.listen()
const browser=await chromium.launch({channel:'chrome'})
try{
const p=await browser.newPage({reducedMotion:'reduce',viewport:{width:390,height:844}})
await p.goto('http://127.0.0.1:4012/battle-preview?character=Police&build=density&q=5&flurry=1&zone=80000&select=chance')
await p.locator('.duel.layout-A[aria-busy=false]').waitFor()
await p.evaluate(()=>{
  window.probes=[]
  function scan(){
    const dice=[...document.querySelectorAll('.duel-board:not(.away) .die canvas')]
    if(!dice.length)return
    const empty=dice.filter(c=>{
      if(!c.width || !c.height)return true
      const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data
      for(let i=3;i<pixels.length;i+=4)if(pixels[i]>150)return false
      return true
    })
    const ready=dice.filter(c=>c.closest('[data-rive-initialized=true][data-rive-surface-ready=true]')).length
    const state=[innerWidth,document.querySelector('.duel nav [aria-pressed=true]').textContent.trim()[0],dice.length,ready,empty.length].join(' ')
    if(window.probes.at(-1)?.state!==state)window.probes.push({time:Math.round(performance.now()),state})
    window.complete=empty.length===0&&ready===dice.length
  }
  function frame(){scan();requestAnimationFrame(frame)}
  requestAnimationFrame(frame)
})
for(const [width,height] of [[360,800],[390,844],[430,932],[768,1024],[1280,800],[1440,900]]){
 await p.setViewportSize({width,height})
 for(const layout of ['A','B','C']){
  await p.locator('.duel nav button').nth('ABC'.indexOf(layout)).click()
  await p.locator('[data-rive-initialized=true][data-rive-surface-ready=true]').first().waitFor({state:'attached'})
  if([390,1280].includes(width))await p.screenshot({path:root+'/before/'+width+layout+'-early.png',fullPage:true})
  await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))))
  await p.waitForFunction(()=>window.complete)
  if([390,1280].includes(width))await p.screenshot({path:root+'/before/'+width+layout+'-painted.png',fullPage:true})
 }
}
console.log('time width variant visible ready transparent')
for(const {time,state} of await p.evaluate(()=>window.probes))console.log(time,state)
}finally{await browser.close();await server.close()}
