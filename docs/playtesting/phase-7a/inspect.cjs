// Offline only. Serve the verified dist through Playwright interception. No API traffic.
const { chromium }=require('playwright'),fs=require('fs'),{deserialize}=require('v8'),path=require('path')
const dir='artifacts/phase-7a/',base='http://127.0.0.1:47998/'
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{for(const i of process.argv.slice(2)){
 const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'})
 try{
 await page.route('**/*',r=>{
 const url=r.request().url(),p=new URL(url).pathname
 if(!url.startsWith(base))return r.abort()
 if(p==='/blank')return r.fulfill({contentType:'text/html',body:'<html></html>'})
 if(p.startsWith('/api/'))return r.fulfill({json:{configured:true,user:null}})
 return r.fulfill({path:path.join('dist',p==='/'?'index.html':p)})
 })
 await page.goto(base+'blank')
 await page.evaluate(async({state,chunks,runId})=>{
 localStorage.setItem('roll-call:game-speed','instant')
 const d=await new Promise(ok=>{const r=indexedDB.open('roll-call-runs-guest',1);r.onupgradeneeded=()=>{r.result.createObjectStore('sessions',{keyPath:'slot'});r.result.createObjectStore('ledgerChunks',{keyPath:'key'}).createIndex('runId','runId')};r.onsuccess=()=>ok(r.result)})
 const t=d.transaction(['sessions','ledgerChunks'],'readwrite')
 t.objectStore('sessions').put({slot:'normal',runId,state,formatVersion:3,coverage:state.historyV2Coverage,committedActionId:state.nextActionId,committedHistorySeq:state.nextHistorySeq})
 for(const c of chunks)t.objectStore('ledgerChunks').put({...c,key:[runId,c.ordinal]})
 await new Promise(ok=>t.oncomplete=ok);d.close()
 },deserialize(fs.readFileSync(dir+i+'.bin')))
 await page.goto(base+'?guest=1')
 await page.getByRole('button',{name:/^Continue Free Play/}).click({timeout:6000})
 for(const [width,height] of [[390,844],[320,568]]){
 await page.setViewportSize({width,height});await page.waitForTimeout(850)
 const info=await page.evaluate(()=>[document.body.innerText.slice(-95),...[...document.querySelectorAll('button')].filter(b=>/^(continue|back|deploy|play$|arm charge)/i.test(b.innerText)).map(b=>[b.innerText,Math.round(b.getBoundingClientRect().bottom)])])
 console.log(i,width,JSON.stringify(info));await page.screenshot({path:dir+i+'-'+width+'.png'})
 if(i==='2334'){
 await page.getByTestId('scorecard-row-ones').filter({visible:true}).first().click({timeout:2500})
 await page.getByRole('button',{name:/^PLAY Ones/i}).first().click({timeout:2200});await page.waitForTimeout(3300)
 await page.screenshot({path:dir+i+'played.png'});console.log(await page.locator('.die-selection-target:visible').evaluateAll(ns=>ns.map(n=>n.getAttribute('aria-label'))))
 break
 }
 if(width===390 && ['408','2342'].includes(i)){
 const row=page.locator('[data-testid=scorecard-row-'+(i==='408'?'fourKind':'fullHouse')+']:visible').first()
 await row.click({timeout:2000});console.log('selected',await row.getAttribute('data-state'))
 await page.getByRole('button',{name:/^Arm Charge/i}).first().click({timeout:2000});await page.waitForTimeout(350)
 console.log('armed',await row.getAttribute('data-state'));await page.screenshot({path:dir+i+'armed.png'})
 if(i==='2342'){
 await row.click({timeout:2000});await page.getByRole('button',{name:/^PLAY Full/i}).first().click({timeout:2200});await page.waitForTimeout(2800)
 await page.screenshot({path:dir+i+'played.png'});console.log((await page.locator('.die-selection-target:visible').evaluateAll(ns=>ns.map(n=>n.getAttribute('aria-label')))))
 }
 break
 }
 }
 }catch(e){console.log(i,e.message.slice(0,105))}finally{await page.close()}
 }}finally{await browser.close()}
})()
