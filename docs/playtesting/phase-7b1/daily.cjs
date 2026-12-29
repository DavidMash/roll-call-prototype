// Disposable React mount, synthetic prefix records and I/O doubles. No network.
const {chromium}=require('playwright'),esbuild=require('esbuild'),assert=require('node:assert/strict')
;(async()=>{
 const {outputFiles}=await esbuild.build({stdin:{resolveDir:process.cwd(),contents:`
 import React from 'react'
 import {createRoot} from 'react-dom/client'
 import {useDailyRun} from './src/cloud/useDailyRun'
 const snapshot=n=>({runId:'demo',slot:'daily',formatVersion:3,ruleset:'test',session:{},chunks:Array.from({length:n+1},(_,ordinal)=>({ordinal}))})
 let local=snapshot(24)
 const log=window.log=[]
 const repo={remove:async()=>{log.push('remove');local=null},importSnapshot:async s=>{log.push('import');local=s},exportSnapshot:async()=>local}
 const saved={revision:1,runId:'demo',snapshot:snapshot(11)}
 const api={getStatus:async()=>({challenge:{id:'c'},attempt:{id:'attempt',status:'active',save:saved}}),putSave:async w=>{log.push('put'+(w.snapshot.chunks.length-1));return {...saved,revision:2,snapshot:w.snapshot}}}
 function Test(){const daily=useDailyRun(repo,true,'demo',async()=>true,false,api)
 return React.createElement('div',{},daily.phase+' '+(local?.chunks.length-1))}
 createRoot(document.body.appendChild(document.createElement('div'))).render(React.createElement(Test))
 `},bundle:true,write:false,define:{'process.env.NODE_ENV':'"production"'}})
 const browser=await chromium.launch({channel:'chrome'})
 try{for(const bound of [true,false]){
 const page=await browser.newPage()
 await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}))
 await page.goto('http://localhost:47998/')
 if(bound)await page.evaluate(()=>localStorage.setItem('roll-call.daily-run-binding.v1',JSON.stringify({accountId:'demo',challengeId:'c',attemptId:'attempt'})))
 await page.addScriptTag({content:outputFiles[0].text})
 await page.waitForFunction(()=>window.log.length>0&&document.body.innerText.includes('ready'),null,{timeout:4000})
 const result=await page.evaluate(()=>[window.log,document.body.innerText])
 console.log(bound,result)
 assert.deepEqual(result[0],bound?['put24']:['remove','import'])
 await page.close()
 }}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
