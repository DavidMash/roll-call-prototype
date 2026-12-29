// Offline catalog and capped/uncapped Firewood diagnostic. No save writes.
import { newRun, dispatch } from '../../../src/game/engine'
import { FLAMES, placeFlameInstance, recalculateMaxCharge } from '../../../src/game/flames'
import { ITEMS, grantItem } from '../../../src/game/items'
import { SPECIAL_DICE } from '../../../src/game/specialDice'
import { writeFileSync } from 'node:fs'
const catalog={dice:Object.keys(SPECIAL_DICE), flames:Object.keys(FLAMES),
 items:Object.entries(ITEMS).map(([id,v])=>[id,v.environments,v.target])}
writeFileSync('artifacts/phase-7b1/catalog.json',JSON.stringify(catalog))
for(const n of [5,80]){
 const s=newRun('firewood',undefined,{rulesRevision:23}).state
 const flame=placeFlameInstance(s,'ultimate',n)
 recalculateMaxCharge(s)
 s.itemDiscovery.chapterOneCompleted=true
 const item=grantItem(s,'firewood')
 const r=dispatch(s,{type:'ACTIVATE_ITEM',itemId:item.id,target:{kind:'ember',flameInstanceId:flame.instanceId}})
 if(r.error)throw Error(r.error)
 console.log(n,r.state.stats.flameStokes.length,r.state.temper,r.state.flameSlots[0]?.investedGold,
 r.ledgerChunk.events.flatMap(e=>e.kind==='flame_changed'?[e.change.type]:[]))
}
import {fixtureSettings,configuredBattle} from '../../../src/dev/battleFixtures'
import {CompetitiveBattle} from '../../../src/game/battle'
for(const [kind,type] of [['chameleon','INVOKE_CHAMELEON'],['furnace','FEED_FURNACE'],['tank','DEPLOY_TANK']] as const){
 const fixture=fixtureSettings('Alternating')
 fixture.human.dice=[[[kind,1]],[]];fixture.human.ranks=[1,2]
 fixture.human.gold=5
 const battle=new CompetitiveBattle(configuredBattle(fixture))
 const board=battle.inspect('human').board
 const dieId=board.dice[0].id
 const result=battle.submit(battle.command({type,dieId,...(kind==='furnace'?{amount:1}:{})} as import('../../../src/game/battle').BattleAction))
 console.log(type,result.error??'accepted',battle.inspect('human').board.gold)
 if(result.error)throw Error(result.error)
}
for(const decisionMs of [undefined,750]){
 const fixture=fixtureSettings('Alternating')
 fixture.human.dice=[[],[]];fixture.human.ranks=[6,1]
 fixture.flames=[{type:'speedDemon',investment:50}]
 const battle=new CompetitiveBattle(configuredBattle(fixture))
 const dieIds=[battle.inspect('human').board.dice[0].id]
 const forecast=battle.preview('human','sixes',dieIds).score
 const result=battle.submit(battle.command({type:'PLAY',hand:'sixes',dieIds,...(decisionMs===undefined?{}:{decisionMs})}))
 if(result.error)throw Error(result.error)
 console.log('Speed Demon',decisionMs,forecast,battle.inspect('human').board.score)
}
