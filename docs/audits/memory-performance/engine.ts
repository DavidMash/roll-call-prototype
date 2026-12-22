import {handOptions} from '../../../src/game/hands'
import {activeEncounterDice,unavailableEncounterHands} from '../../../src/game/bosses'
import {restoreBattle,acceptedBattleCommand} from '../../../src/game/battlePersistence'
import {newRun,dispatch,validateAction} from '../../../src/game/engine'
import {compactRuntimeLedger} from '../../../src/game/ledger'
import {MemoryRunRepository} from '../../../src/game/runRepository'
import {suggested} from '../../../src/dev/campaign'
import {recoveryFixture} from '../../../src/dev/integratedFixtures'
import {openBattle} from '../../../src/game/battlePersistence'
import {sessionForState} from '../../../src/game/ledger'
import {fixtureChunks} from '../../../src/dev/battleRecovery'
import {CompetitiveBattle} from '../../../src/game/battle'
import {planNpc} from '../../../src/game/npcController'
import {observeBattle} from '../../../src/game/npcObservation'
import {authoredBattle,configuredBattle,equipHuman} from '../../../src/dev/battleFixtures'
import {battlePlays} from '../../../src/game/battleAvailability'
import {serialize} from 'node:v8'

const size=x=>serialize(x).length
const heap=()=>process.memoryUsage().heapUsed
const settled=()=>{global.gc();return heap()}
async function journey(){
 let repo=new MemoryRunRepository()
 let r=newRun('route-15')
 r.state.infernoMultiplier=10n**80n
 for(let i=0;i<3500;i++){
 const s=r.state
 await repo.commit('normal',r.session,[r.ledgerChunk])
 compactRuntimeLedger(s)
 if(s.roundCheckpoint&&'roundCheckpoint' in s.roundCheckpoint.board)throw Error('Recursive checkpoint')
 if(s.round%6===1&&[7,31,61,151,301].includes(s.round)&&s.phase==='round'&&s.roundPlayCount===0){
 const start=settled()
 const wire=JSON.stringify(await repo.exportSnapshot('normal'))
 const after=heap()
 const other=new MemoryRunRepository()
 await other.importSnapshot(JSON.parse(wire),{replaceExisting:false})
 const copy=(await other.load('normal')).session.state
 if(copy.nextActionId!==s.nextActionId)throw Error('restore')
 console.log('chapter',(s.round-1)/6,i,Buffer.byteLength(wire),size(s),size(s.roundCheckpoint),size(s.actionJournal),size(s.historyV2),start,after-start,heap()-after)
 if(s.round===301)return
 }
 if(s.phase==='lost')throw Error('lost '+s.round)
 let a=suggested(s,false)
 if(a.type==='PLAY'&&validateAction(s,a))a=handOptions(activeEncounterDice(s),unavailableEncounterHands(s),[],s.dieRoundState).flatMap(h=>h.combinations.map(dieIds=>({type:'PLAY',dieIds,hand:h.id}))).find(x=>!validateAction(s,x))??a
 if(s.infernoVisit)a.infernoActionId=s.nextActionId
 if(a.type==='CHOOSE_FLAME'&&validateAction(s,a)?.includes('replace'))a.replaceSlot=0
 r=dispatch(s,a)
 if(r.error)throw Error([s.round,s.phase,a.type,r.error].join(' '))
 }
 throw Error('probe budget')
}

async function snapshot(name){
 const repo=new MemoryRunRepository()
 const {run:s,launch}=recoveryFixture(name)
 await repo.commit('normal',sessionForState(s),fixtureChunks(s))
 let r=openBattle(s,launch).resolution
 let replay=0,ms=0
 for(let i=0;i<50;i++){
 await repo.commit('normal',r.session,[r.ledgerChunk])
 if(!s.battleJournal?.pending){
 const start=settled()
 const wire=JSON.stringify(await repo.exportSnapshot('normal'))
 const after=heap()
 const dest=new MemoryRunRepository()
 await dest.importSnapshot(JSON.parse(wire),{replaceExisting:false})
 await dest.load('normal')
 const end=heap()
 console.log(name,Buffer.byteLength(wire),size(s),size(s.historyV2),size(s.battleJournal),start,after-start,end-after,settled()-start,i,replay,ms)
 return
 }
 const mem=heap(),t=performance.now()
 const b=restoreBattle(s)
 replay=Math.max(replay,heap()-mem)
 ms=Math.max(ms,performance.now()-t)
 const board=b.inspect(b.active).board
 const plays=battlePlays(board)
 const a=b.active==='opponent'?planNpc(observeBattle(b),launch.controller).action:plays.find(p=>p.hand==='chance')??plays[0]??(b.status('human').stage==='recovery'?{type:'DECLINE_RECOVERY'}:{type:'MANUAL_REROLL',dieIds:[board.dice[0].id]})
 const c=b.command(a),res=b.submit(c)
 if(res.error)throw Error(res.error)
 r=acceptedBattleCommand(s,b,c)
 }
 throw Error('incomplete')
}
function simulate(i,complex){
 const f=authoredBattle('Hunter',complex?10:1,'audit-'+i)
 equipHuman(f,complex?'forged':'basic')
 if(complex){
 f.opponent.dice=Array.from({length:7},()=>[['basic',2],['vintage',1]])
 f.opponent.ranks=[1,2,3,4,5,6,2]
 }
 f.zone='10';f.first='opponent'
 const b=new CompetitiveBattle(configuredBattle(f))
 let sum=0,max=0,count=0,obs=0
 for(let j=0;j<50&&!b.result;j++){
 let a
 if(b.active==='opponent'){
 const start=heap()
 const o=observeBattle(b)
 obs=Math.max(obs,size(o))
 a=planNpc(o,{profile:'Hunter',tier:f.combat.tier,combat:f.combat}).action
 const delta=heap()-start
 if(delta>=0){sum+=delta;count++}
 max=Math.max(max,delta)
 }else{
 const plays=battlePlays(b.inspect('human').board)
 a=plays.find(x=>x.hand==='chance')??plays[0]
 }
 const result=b.submit(b.command(a))
 if(result.error)throw Error(result.error)
 }
 if(!b.result)throw Error('unfinished')
 return {sum,max,count,obs}
}
if(process.argv[2]==='sim'){
 for(const complex of [false,true]){
 let sum=0,max=0,count=0,obs=0
 for(let i=1;i<=(complex?10:100);i++){
 const r=simulate(i,complex)
 sum+=r.sum;count+=r.count;max=Math.max(max,r.max);obs=Math.max(obs,r.obs)
 if([1,10,50,100].includes(i))console.log('sim',complex,i,settled(),Math.round(sum/count),max,obs,count)
 }
 }
}else if(process.argv[2]==='snap'){
 for(const n of ['trial','forged','huge'])await snapshot(n)
}else await journey()
