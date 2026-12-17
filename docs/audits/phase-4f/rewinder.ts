import {newRun,dispatch} from '../../../src/game/engine';
import {createDieEffect,resetDieRoundState} from '../../../src/game/specialDice';
import {rosterDice,syncActiveDiceProjection} from '../../../src/game/inventory';
import {grantItem,itemActivationError,rewinderRestorableUses} from '../../../src/game/items';
for(const spent of [0,1,2,3]){
 const s=newRun('4f-clockwork-only').state;
 const dice=rosterDice(s),die=dice[0];die.effects=[createDieEffect(die.id,'clockwork',1)];
 syncActiveDiceProjection(s);s.dieRoundState=resetDieRoundState(dice);
 s.dieRoundState[die.id].effects[die.effects[0].id].clockworkRolls=spent;
 const item=grantItem(s,'rewinder'),action={type:'ACTIVATE_ITEM' as const,itemId:item.id};
 const r=dispatch(s,action);
 console.log(JSON.stringify({spent,missing:spent,reported:rewinderRestorableUses(s),disabled:itemActivationError(s,item.id),commandError:r.error??null,
  consumed:!r.state.itemInventory.slots.some(i=>i?.id===item.id),after:r.state.dieRoundState[die.id].effects[die.effects[0].id].clockworkRolls}));
}
