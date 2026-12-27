// Offline optional historical check. Write only the selected transaction, without account data.
const {deserialize}=require('node:v8'),fs=require('node:fs'),assert=require('node:assert/strict')
const bundle=require('esbuild').buildSync({stdin:{contents:`
export {firewoodHistory} from './src/game/firewoodHistory'
export {renderRunHistoryV2Event, renderGroupedRunHistoryV2} from './src/game/runHistoryV2Renderer'
`,resolveDir:process.cwd()},bundle:true,platform:'node',format:'cjs',write:false})
const api={}
new Function('exports','module','require',bundle.outputFiles[0].text)(api,api,require)
const {firewoodHistory,renderRunHistoryV2Event,renderGroupedRunHistoryV2}=api.exports
const {chunks}=deserialize(fs.readFileSync('artifacts/phase-7a/2334.bin'))
const raw=chunks.flatMap(c=>c.events).filter(e=>e.actionId===1337)
const view=firewoodHistory(raw)
assert.equal(view.credit,30)
assert.equal(raw.length-view.events.length,1)
const before=raw.map(renderRunHistoryV2Event).filter(s=>s.includes('FLAME · stoked'))
const after=renderGroupedRunHistoryV2(raw).split('\n').filter(s=>s.includes('FLAME · stoked'))
assert.equal(before.length,2)
assert.equal(after.length,1)
fs.writeFileSync('artifacts/phase-7b2/firewood.txt',['Raw transaction',...before,'','Displayed history',...after,'Firewood credit +'+view.credit].join('\n'))
