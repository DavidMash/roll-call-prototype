// Use a fresh browser for each cold run. No live APIs or development routes.
const {chromium,expect}=require('@playwright/test')
const path=require('node:path')
const fs=require('node:fs')
const dir='artifacts/phase-7g1/'
async function measure(iteration){
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const rows=[]
 const p=await browser.newPage({viewport:{width:390,height:844}})
 p.setDefaultTimeout(12000)
 await p.route('**/*',r=>{
  const url=new URL(r.request().url())
  if(url.pathname.startsWith('/api/'))return r.fulfill({json:{configured:false,user:null}})
  const f=path.join('dist',url.pathname==='/'?'index.html':url.pathname)
  return fs.existsSync(f)?r.fulfill({path:f}):r.fulfill({status:404})
 })
 p.on('pageerror',e=>console.log(e.message))
 for(const warm of [false,true]){
 await p.goto('http://127.0.0.1:5174/?guest=1')

 const play=p.getByRole('button',{name:'FREE PLAY',exact:true})
 await play.waitFor()
 await p.evaluate(()=>{
  const a=window.trace=[]
  const frame=t=>{
   const el=document.querySelector('.fire-title')
   if(el)a.push([t,Number(el.style.opacity),parseFloat(document.querySelector('.px-title').style.getPropertyValue('--ivory'))])
   if(!a.length||el)requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
 })
 await play.click()
 await expect(p.locator('.fire-title .landing-inferno svg')).toHaveCount(7)
 await p.getByTestId('run-map-track').waitFor()
 const trace=await p.evaluate(()=>window.trace)
 const gaps=trace.slice(1).map(([t],i)=>t-trace[i][0])
 const index=gaps.indexOf(Math.max(...gaps))
 const row={iteration,warm,max:Math.max(...gaps),start:trace[0],before:trace[index],after:trace[index+1],duration:trace.at(-1)[0]-trace[0][0]}
 console.log(row)
 rows.push(row)
 await p.goto('about:blank')
 await p.context().newCDPSession(p).then(c=>c.send('Storage.clearDataForOrigin',{origin:'http://127.0.0.1:5174',storageTypes:'indexeddb,local_storage'}))
 }
 return rows
 }finally{await browser.close()}
}
;(async()=>{
 const rows=[]
 for(let i=0;i<3;i++)rows.push(...await measure(i))
 fs.writeFileSync(dir+process.argv[2]+'.json',JSON.stringify(rows,null,2))
})().catch(e=>{console.error(e);process.exitCode=1})
