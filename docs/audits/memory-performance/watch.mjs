import {createServer} from 'vite'
import {mkdir,writeFile} from 'node:fs/promises'
const mode=process.argv[2]
const root='artifacts/memory-performance/churn'
await mkdir(root,{recursive:true})
const wait=ms=>new Promise(r=>setTimeout(r,ms))
const srv=await createServer({logLevel:'error',cacheDir:'artifacts/memory-performance/watch-cache',
 server:{port:4194,host:'127.0.0.1',strictPort:true,hmr:false,
 ...(mode==='off'?{watch:null}:mode==='filtered'?{watch:{ignored:['**/artifacts/**','**/.wrangler/**','**/test-results/**','**/playwright-report/**','**/dist*/**','**/coverage/**']}}:{})}})
let changes=0
srv.watcher.on('all',(_,path)=>{if(path.includes('churn'))changes++})
function sample(step){
 global.gc()
 const {heapUsed,external,rss}=process.memoryUsage()
 console.log(step,changes,...[heapUsed,external,rss].map(x=>Math.round(x/1048576)),process.getActiveResourcesInfo().filter(k=>k==='FSEventWrap').length)
}
try{
 await srv.listen()
 await wait(3000)
 sample('start')
 const source=Object.keys(srv.watcher.getWatched()).find(k=>k.endsWith('game')&&srv.watcher.getWatched()[k].includes('engine.ts'))
 if(mode!=='off'&&!source)throw Error('Engine source missing from watcher')
 console.log('engine watched',!!source)
 for(let i=0;i<3;i++){
 for(let j=0;j<40;j++)await writeFile(root+'/'+j+'.txt',String(i))
 await wait(1200)
 sample('batch'+i)
 }
 await wait(2500)
 sample('settled')
}finally{await srv.close()}
