import {seedRunSession} from '../../../tests/uiHelpers'
import {newRun} from '../../../src/game/engine'
import {createCollectibleDie} from '../../../src/game/dice'
import {createDieEffect} from '../../../src/game/specialDice'
import {rosterDice,syncActiveDiceProjection} from '../../../src/game/inventory'
import {grantItem} from '../../../src/game/items'
import {placeFlameInstance} from '../../../src/game/flames'
import {Resolver} from '../../../src/game/effects'
export async function seed(page){
 const s=newRun('memory').state
 const inv=s.diceInventory
 while(inv.roster.length<7){
 const id=inv.nextDieId++
 inv.instances[id]=createCollectibleDie(id)
 inv.roster.push(id)
 }
 const effects=['bootleg','kingpin','liveCargo','heavyCargo','fragileCargo','blackMarket','golden'] as const
 rosterDice(s).forEach((d,i)=>d.effects=[createDieEffect(d.id,effects[i],3),createDieEffect(d.id,'vintage',2)])
 syncActiveDiceProjection(s)
 for(const item of ['playbook','cherryBomb','escapeRope'] as const)grantItem(s,item)
 placeFlameInstance(s,'fatCat',5)
 placeFlameInstance(s,'burnItDown',2)
 new Resolver(s).startRound()
 await seedRunSession(page,s)
}
