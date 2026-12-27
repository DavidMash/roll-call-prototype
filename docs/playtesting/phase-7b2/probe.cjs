// Offline only. Serve the verified dist through Playwright interception. No API traffic.
const { chromium }=require('playwright'),fs=require('fs'),{deserialize}=require('v8'),path=require('path')
const dir='artifacts/phase-7a/',base='http://127.0.0.1:47998/'
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{for(const spec of process.argv.slice(2)){ const [i,mode="instant"]=spec.split("-"),out="artifacts/phase-7b2/"+spec;
 const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block',...(['2334-seqcut','1814-menu'].includes(spec)?{recordVideo:{dir:'artifacts/phase-7b2/recordings'}}:{})})
 try{
 await page.route('**/*',r=>{
 const url=r.request().url(),p=new URL(url).pathname
 if(!url.startsWith(base))return r.abort()
 if(p==='/blank')return r.fulfill({contentType:'text/html',body:'<html></html>'})
 if(p.startsWith('/api/'))return r.fulfill({json:{configured:true,user:null}})
 // Observe the existing compiled binding-write diagnostic without changing bindings.
 if(p.endsWith('.js')){
 const js=fs.readFileSync(path.join('dist',p),'utf8')
 const trace=js.replace(/(\w+)\(\{kind:`binding_write`,dieId:(\w+)\.id,instanceId:(\w+)\((\w+)\)/,(_,fn,die,id,vm)=>
 '((x)=>{(window.writes??=[]).push([Math.round(performance.now()),x.dieId,x.instanceId,x.binding,x.acceptedValue,x.eventType]);'+
 'if(x.dieId===132)window.diagnosticVM='+vm+';'+fn+'(x)})({kind:`binding_write`,dieId:'+die+'.id,instanceId:'+id+'('+vm+')')
 return r.fulfill({contentType:'text/javascript',body:trace})
 }
 return r.fulfill({path:path.join('dist',p==='/'?'index.html':p)})
 })
 if(mode==='reduce')await page.emulateMedia({reducedMotion:'reduce'})
 await page.goto(base+'blank')
 await page.evaluate(async({state,chunks,runId,mode})=>{
 localStorage.setItem('roll-call:game-speed',mode.startsWith('seq')?'sequenced':'instant')
 const d=await new Promise(ok=>{const r=indexedDB.open('roll-call-runs-guest',1);r.onupgradeneeded=()=>{r.result.createObjectStore('sessions',{keyPath:'slot'});r.result.createObjectStore('ledgerChunks',{keyPath:'key'}).createIndex('runId','runId')};r.onsuccess=()=>ok(r.result)})
 const t=d.transaction(['sessions','ledgerChunks'],'readwrite')
 t.objectStore('sessions').put({slot:'normal',runId,state,formatVersion:3,coverage:state.historyV2Coverage,committedActionId:state.nextActionId,committedHistorySeq:state.nextHistorySeq})
 for(const c of chunks)t.objectStore('ledgerChunks').put({...c,key:[runId,c.ordinal]})
 await new Promise(ok=>t.oncomplete=ok);d.close()
 },{...deserialize(fs.readFileSync((['2337','452'].includes(i)?'artifacts/phase-7b1/':dir)+i+'.bin')),mode})
 await page.goto(base+'?guest=1')
 await page.getByRole('button',{name:/^Continue Free Play/}).click({timeout:6000})



 const wait=t=>page.waitForTimeout(t)
 const snap=async tag=>{
 const result=await page.evaluate(()=>({writes:window.writes?.filter(x=>x[1]===132),mode:document.querySelector('[data-speed]')?.dataset.speed,
 faces:Array.from(document.querySelectorAll('.die-selection-target')).filter(x=>x.offsetWidth).map(x=>x.getAttribute('aria-label')),
 buttons:Array.from(document.querySelectorAll('button')).filter(x=>x.offsetWidth&&/^(Continue|Back|Deploy|Play$|Arm Charge|Reroll)/i.test(x.innerText)).map(x=>[x.innerText.slice(0,15),Math.round(x.getBoundingClientRect().bottom)]),
 width:document.documentElement.scrollWidth,height:innerHeight}))
 console.log(spec,tag,JSON.stringify(result))
 await page.screenshot({path:out+tag+'.png'})
 }
 await wait(1600)
 await snap('start')
 if(mode==='menu'){
 await page.locator('.menu-trigger:visible,[aria-label="Open menu"]:visible').first().click({timeout:2500})
 await page.getByText('Items and actions',{exact:true}).first().click({timeout:2500})
 await wait(600);await snap('actions')
 console.log('options',await page.locator('.duel-options').allTextContents())
 const tank=page.locator('.duel-options').getByRole('button',{name:/deploy tank · D3/i})
 if(!await tank.count())throw Error('Missing D3');{await tank.click({timeout:3000});await wait(850);await snap('deployed')}
 }
 if(mode==='seqfast'){
 await page.locator('.menu-trigger:visible,[aria-label="Open menu"]:visible').first().click({timeout:2200})
 await page.getByText('Accelerated',{exact:true}).first().click({timeout:2200})
 await page.keyboard.press('Escape');await wait(500)
 }
 if(mode==='act'||mode==='seqskip'){
 const hand=i==='452'?'fullHouse':i==='1814'?'largeStraight':'smallStraight'
 await page.locator('[data-testid=scorecard-row-'+hand+']:visible').first().click({timeout:3500})
 console.log('playing',await page.locator('button:visible').allInnerTexts().then(a=>a.filter(v=>/^play/i.test(v))))
 await page.getByRole('button',{name:/^play/i}).last().click({timeout:3200})
 if(mode==='seqskip'){await wait(420); await page.getByRole('button',{name:'Skip playback'}).first().click({timeout:2200})}
 await wait(3800);await snap('after')
 }else if(i==='2337'){
 await page.locator('.die-selection-target:visible').last().screenshot({path:out+'fresh.png'})
 }else
 if(i==='2334'){
 const die=page.locator('.die-selection-target:visible').last()
 await die.screenshot({path:out+'one.png'})
 await page.locator('[data-testid=scorecard-row-ones]:visible').first().click({timeout:3500})
 await page.getByRole('button',{name:/^PLAY Ones/i}).first().click({timeout:3000})
 if(mode==='seqchange'){
 await wait(500)
 await page.locator('.menu-trigger:visible,[aria-label="Open menu"]:visible').first().click({timeout:2500})
 await page.getByText('Instant',{exact:true}).first().click({timeout:2300})
 await page.keyboard.press('Escape')
 }
 if(mode==='seqcut'){
 await wait(390)
 const skip=page.getByRole('button',{name:'Skip playback'}).first()
 await skip.click({timeout:4000})
 }
 if(mode==='resume'){
 const session=await page.context().newCDPSession(page)
 await session.send('Page.setWebLifecycleState',{state:'frozen'});await wait(550)
 await session.send('Page.setWebLifecycleState',{state:'active'})
 }
 await wait(mode==='seqcut'?13000:mode==='seq'?17000:mode==='seqfast'?10500:3300)
 await snap('result')
 await die.screenshot({path:out+'end.png'})
 }else if(mode==='layout'){
 for(const [width,height]of [[320,568],[844,390],[390,530],[390,844]]){
 await page.setViewportSize({width,height});await wait(450);await snap(width+'x'+height)
 if(mode==='layout' && height===390){
 const play=page.locator('button:visible').filter({hasText:/^play$/i}).last()
 if(await play.count()){
 await page.mouse.move(400,290);await page.mouse.wheel(0,770);await wait(500)
 console.log('wheel',i,await play.evaluate(e=>[e.getBoundingClientRect().bottom,scrollY,document.documentElement.scrollHeight]))
 await snap('scroll')
 console.log('bounds',i,await play.evaluate(e=>{let a=[];for(let n=e;n;n=n.parentElement)if(n.scrollHeight>n.clientHeight)a.push([String(n.className).slice(0,38),getComputedStyle(n).overflowY,n.clientHeight,n.scrollHeight,n.scrollTop]);return a}))
 await page.mouse.move(210,i==='1814'?370:37);await page.mouse.wheel(0,780);await wait(500)
 if(i==='1814'){
 await page.locator('.duel-field:visible').first().evaluate(n=>n.scrollTop=n.scrollHeight)
 await wait(400)
 }
 await snap('edge')
 console.log('edge',i,await play.evaluate(e=>e.getBoundingClientRect().bottom))
 }
 }

 }
 }else if(i==='408'||i==='2342'){
 const row=page.locator('[data-testid=scorecard-row-'+(i==='408'?'fourKind':'fullHouse')+']:visible').first()
 await row.click({timeout:3000})
 for(const label of ['Arm Charge','Disarm Charge']){
 console.log(label,await row.getAttribute('data-state'))
 await page.getByRole('button',{name:new RegExp('^'+label,'i')}).first().click({timeout:3000});await wait(400)
 console.log('after',await row.getAttribute('data-state'))
 if(await row.getAttribute('data-state')!=='selected')throw Error('Selection lost')
 await snap(label.split(' ')[0])
 }
 }
 }finally{await page.close();if(page.video())await page.video().saveAs(out+".webm")}
 }}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
