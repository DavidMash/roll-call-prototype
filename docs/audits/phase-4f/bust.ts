import {newRun,dispatch} from '../../../src/game/engine';
import {rosterDice,syncActiveDiceProjection} from '../../../src/game/inventory';
import {resetDieRoundState,createDieEffect} from '../../../src/game/specialDice';
import {placeFlameInstance} from '../../../src/game/flames';
import type {Rank} from '../../../src/game/types';
import {HAND_IDS} from '../../../src/game/hands';
function straight(seed: string) {
  const state = newRun(seed).state;
  state.stats.rounds[0].target = state.target = 1_000_000n;
  const dice = rosterDice(state);
  dice.forEach((die, index) => { die.value = (index + 1) as Rank; });
  (['bonus', 'doubleTime', 'golden'] as const).forEach((type, index) => {
    dice[index].effects = [createDieEffect(dice[index].id, type)];
  });
  syncActiveDiceProjection(state);
  state.dieRoundState = resetDieRoundState(dice);
  placeFlameInstance(state, 'lowball', 50);
  placeFlameInstance(state, 'straightShooter', 50);
  state.handFamilyFlameStages.straightShooter = 'payoff';
  state.consumed.push('smallStraight');
  state.scorecardCycleConsumed.push('smallStraight');
  return state;
}


for(const lives of [1,2]){const state=straight('straight-audit-0');state.lives=lives;state.manualRerollsRemaining=0;state.consumed=HAND_IDS.filter(h=>h!=='largeStraight'&&h!=='fiveKind');const r=dispatch(state,{type:'PLAY',hand:'largeStraight',dieIds:state.dice.map(d=>d.id)});console.log(lives,String(r.events.find(e=>e.type==='HAND_SCORE_FINALIZED')?.amount),String(r.state.bust?.score))}
