import {chromium} from 'playwright'
import {createServer} from 'vite'

const server = await createServer({logLevel:'error',cacheDir:'artifacts/memory-performance/cache',
 server:{host:'127.0.0.1',port:4194,strictPort:true,hmr:false,watch:null}})
let browser, sockets=0, active=0, peak=0
server.httpServer.on('connection',s=>{
 sockets++
 peak=Math.max(peak,++active)
 s.once('close',()=>active--)
})
try {
 await server.listen()
 browser=await chromium.launch({channel:'chrome'})
 for(let i=1;i<=Math.min(30,Number(process.argv[2]??10));i++){
  const ctx=await browser.newContext()
  try {
   const p=await ctx.newPage()
   let requests=0
   p.on('request',r=>{if(r.url().startsWith('http://127.0.0.1:4194/'))requests++})
   await p.goto('http://127.0.0.1:4194/battle-preview?speed=Instant&banner=0')
   await p.locator('.human .go').waitFor({timeout:12000})
   await p.waitForLoadState('networkidle')
   if(i%5===0)global.gc?.()
   const m=process.memoryUsage()
   console.log(i,requests,sockets,active,peak,...[m.rss,m.heapUsed,m.external].map(x=>Math.round(x/2**20)),server.moduleGraph.idToModuleMap.size)
  } finally {await ctx.close()}
 }
} finally {
 await browser?.close()
 await server.close()
 console.log('closed',active)
}
