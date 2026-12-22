import {chromium} from 'playwright'
import {preview,createServer} from 'vite'
import {seed} from '../../../artifacts/memory-performance/seed.mjs'
const [mode,density='1']=process.argv.slice(2)
const prod=mode==='prod'
const port=4194
const address='http://127.0.0.1:'+port
const config={host:'127.0.0.1',port,strictPort:true}
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const options={logLevel:'error',cacheDir:'artifacts/memory-performance/cache',preview:config,server:{...config,hmr:false,watch:null}}
const server=prod?await preview(options):await createServer(options)
if(!prod)await server.listen()
const mark=(stage,x={})=>console.log(JSON.stringify({stage,ts:Date.now(),server:Math.round(process.memoryUsage().rss/1048576),...x}))
let browser
try{
 await wait(1600);mark('idle')
 browser=await chromium.launch({channel:'chrome'})
 const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:Number(density)})
 const p=await context.newPage()
 p.setDefaultTimeout(12000)
 p.on('pageerror',e=>console.log('page error',e.message.slice(0,100)))
 const cd=await context.newCDPSession(p)
 let requests=0,riv=0
 p.on('request',r=>{requests++;if(new URL(r.url()).pathname.endsWith('.riv'))riv++})
 await p.route('**/api/**',r=>{
 const path=new URL(r.request().url()).pathname
 const json=path==='/api/account/session'?{configured:true,welcomeDismissed:true,user:{id:'audit',name:'Audit',email:'a@example.test'}}:
 path==='/api/saves/active'?{save:null}:path==='/api/players/me'?{playerId:'TESTPLAYER01',displayName:'Player TEST01',avatar:{source:'themed',themeKey:'die-1',imageUrl:null},earnedBadgeKeys:[],avatarOptions:{googleAvailable:false,googlePreviewUrl:null},achievements:[],pendingNotifications:[]}:{}
 return r.fulfill({json,status:Object.keys(json).length?200:503})
 })
 await p.addInitScript(()=>{
 const seen=new WeakSet(),types={},mem=[],active=new Set(),frames=new Set()
 const orig=HTMLCanvasElement.prototype.getContext
 HTMLCanvasElement.prototype.getContext=function(k,...args){
 const v=orig.call(this,k,...args)
 if(v&&!seen.has(v)){seen.add(v);types[k]=(types[k]??0)+1}
 return v}
 for(const name of ['instantiate','instantiateStreaming']){
 const init=WebAssembly[name]
 WebAssembly[name]=async function(...args){
 const v=await init.apply(this,args)
 for(const x of Object.values((v.instance??v).exports))if(x instanceof WebAssembly.Memory&&!seen.has(x)){seen.add(x);mem.push(new WeakRef(x))}
 return v}
 }
 const raf=requestAnimationFrame,caf=cancelAnimationFrame
 window.requestAnimationFrame=f=>{let id=raf(t=>{frames.delete(id);f(t)});frames.add(id);return id}
 window.cancelAnimationFrame=id=>{frames.delete(id);caf(id)}
 for(const name of ['Timeout','Interval']){
 const [set,clear]=[window['set'+name],window['clear'+name]]
 window['set'+name]=(f,...args)=>{if(typeof f!=='function')return set(f,...args);let id=set(function(...a){if(name==='Timeout')active.delete(id);return f.apply(this,a)},...args);active.add(id);return id}
 window['clear'+name]=id=>{active.delete(id);clear(id)}
 }
 window.profile=()=>({types,wasm:mem.map(x=>x.deref()?.buffer.byteLength),frames:frames.size,timers:active.size,
 dice:document.querySelectorAll('[data-rive-instance-id]').length,canvas:[...document.querySelectorAll('canvas')].map(c=>[c.width,c.height]),live:document.getElementsByTagName('*').length})
 })
 async function sample(stage){
 await wait(900)
 const before=await cd.send('Runtime.getHeapUsage')
 await cd.send('HeapProfiler.collectGarbage')
 const after=await cd.send('Runtime.getHeapUsage')
 mark(stage,{requests,riv,workers:p.workers().length,before:before.usedSize,...after,...await cd.send('Memory.getDOMCounters'),...await p.evaluate(()=>window.profile())})
 }
 const goto=async path=>{requests=riv=0;await p.goto(address+path,{waitUntil:'domcontentloaded'})}
 async function play(){
 await p.getByRole('button',{name:/^FREE PLAY$|^Continue Free Play/}).first().click()
 for(const [id,sub] of [['chapter-splash',''],['run-map-transition','.map-continue-button']]){
 const el=sub?p.locator(sub):p.getByTestId(id)
 try{await el.click({timeout:1500})}catch{}
 }
 await p.getByTestId('dice-dock').waitFor()
 }
 await goto('/?seed=memory&speed=instant')
 await sample('landing')
 await play()
 await sample('basic')
 await goto('/')
 await seed(p)
 await goto('/?seed=memory&speed=instant')
 await play()
 await sample('developed')
 if(!prod){
 await goto('/battle-preview?character=Hunter&speed=Instant&banner=0')
 await p.locator('.human .go').waitFor()
 await sample('duel')
 for(let i=1;i<=8;i++){
 await p.getByLabel('View Hunter board').click()
 await p.locator('.opponent .die').first().click()
 await p.getByRole('dialog').waitFor()
 await p.keyboard.press('Escape')
 await p.getByLabel('View your board').click()
 if([1,4,8].includes(i))await sample('switch'+i)
 }
 await goto('/battle-preview?character=Hunter&build=forged&speed=Instant&banner=0')
 await sample('forged')
 for(let i=1;i<=3;i++){
 await goto('/battle-preview?character=Enforcer&build=density&level=10&speed=Instant&banner=0&seed='+i)
 await sample('dense'+i)
 }
 await goto('/battle-preview?character=Hunter&level=10&first=opponent&speed=Instant&zone=100000&banner=0')
 await sample('npc')
 await goto('/battle-preview?preset=Equal+boards&speed=Instant')
 await sample('equal')
 await goto('/battle-integration?case=trial&speed=Instant')
 await p.getByText('Enter battle',{exact:true}).click()
 await p.locator('.human .go').waitFor()
 await sample('integration')
 await p.locator('.human [data-testid=scorecard-row-chance]').click()
 await p.locator('.human .go').click()
 await p.locator('.outcome-continue').click()
 await sample('settled')
 }
 await goto('/')
 await sample('return')
 await context.close()
 await wait(1300);mark('closed')
}finally{
 await browser?.close()
 await server.close()
 await wait(1000);mark('stopped')
}
