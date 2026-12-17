import {newRun,dispatch} from '../../../src/game/engine';
import {syncActiveDiceProjection,rosterDice} from '../../../src/game/inventory';
import {effectRuntime,effectOf,resetDieRoundState,createDieEffect} from '../../../src/game/specialDice';
import {projectHandPlayback} from '../../../src/game/handPlayback';
function animatedState() {
  const state = newRun('main-rive-round').state;
  state.target = 1_000_000_000n;
  state.stats.rounds.at(-1)!.target = state.target;
  state.dice.forEach((die, index) => { die.value = (index + 1) as 1 | 2 | 3 | 4 | 5; });
  const die = state.diceInventory.instances[2];
  die.effects = [createDieEffect(die.id, 'chameleon', 1), createDieEffect(die.id, 'magnetic', 1)];
  state.diceInventory.instances[3].effects = [createDieEffect(3, 'tank', 1)];
  syncActiveDiceProjection(state);
  state.dieRoundState = resetDieRoundState(rosterDice(state));
  effectRuntime(state.dieRoundState[3], effectOf(state.diceInventory.instances[3], 'tank'))!.tankDeployed = true;
  return state;
}


const s=animatedState();effectRuntime(s.dieRoundState[3],effectOf(s.diceInventory.instances[3],'tank'))!.tankDeployed=false;
const r=dispatch(s,{type:'PLAY',hand:'ones',dieIds:[0]});
for(const speed of ['instant','sequenced'] as const){
 const events=projectHandPlayback(r,true,speed).events;
 console.log(JSON.stringify({speed,pipSubjects:events.filter(e=>e.type==='DIE_PIPS_RESOLVED').map(e=>e.resolvedDiePips?.dieId),tallies:events.filter(e=>e.type==='HAND_SCORE_BREAKDOWN').length}));
}
