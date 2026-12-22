import { equipmentMilestones as milestones } from '../game/combatProfiles';
import { npcLevel, type Recurring } from '../game/npcProgression';
import type { GameState } from '../game/types';
import type { Launch } from '../game/battlePersistence';
import { authoredBattle, configuredBattle } from './battleFixtures';

export function equipmentLevel(level:number) {
  return Math.min(level,milestones[milestones.length-1]);
}
export function milestone(level:number) {
  return milestones.filter(n=>n<=level).at(-1)!;
}
export function progressionLaunch(run:GameState,id:Recurring,launch:Launch):Launch {
  const retry=run.battleJournal?.retry;
  if(launch.offer.kind==='finalTrial' && retry?.controller && retry.round===run.round+Number(!run.bust))
    return structuredClone({...launch,offer:retry.offer,controller:retry.controller});
  const level=npcLevel(run,id);
  const seed=JSON.stringify([run.seed,run.npcProgression.chapter,launch.offer.kind,launch.offer.source,id]);
  const settings=authoredBattle(id,level,seed,run.npcProgression.education);
  const combat=settings.combat!;
  return {
    ...launch,
    controller:{profile:id,tier:combat.tier,combat},
    offer:{...launch.offer,opponentName:id,npcLevel:level,opponent:configuredBattle(settings).opponent,
      baseAP:{human:launch.offer.baseAP?.human??1,opponent:settings.baseAP.opponent}},
  };
}
