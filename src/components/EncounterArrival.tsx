import { useState } from 'react';
import { encounterNode } from '../game/progression';
import { battleTerms } from '../game/battleTerms';
import type { Launch } from '../game/battlePersistence';
import { encounterInfo } from '../game/bosses';
import { scheduledGoal } from '../game/goals';
import { guardian } from '../game/kingdoms';
import { treasuryAt } from '../game/treasuries';
import type { GameState } from '../game/types';
import { guardianLaunch } from '../dev/king';
import { GuardianIntro } from '../dev/Guardian';
import { RunMapTransition } from './RunMapTransition';
import { SpecialDetails } from './EncounterDetails';

// Preview the same immutable launch that Begin Battle will consume. No engine
// entry, opening rolls, action clocks or NPC controllers exist on this screen.
export function EncounterArrival({run,speed,still,instant,resumed,begin,prepared}:{
  speed?:import('../game/playback').PlaybackSpeed; still?:boolean;run:GameState; prepared?:Launch; instant:boolean; resumed?:boolean; begin:(launch?:Launch)=>void;
}) {
  const round=run.round+Number(!run.bust);
  const treasury=treasuryAt(run,round);
  const [launch]=useState(()=>treasury?undefined:prepared??guardianLaunch(run));
  const [map,travel]=useState(!instant&&!resumed&&!run.bust&&!run.battleJournal?.retry);
  const [intro,reveal]=useState(!resumed&&!!launch);
  const boss=run.bossSchedule[round]!;
  const node=encounterNode(round,boss,treasury);
  if(map) return <RunMapTransition split={run.shop?.road?'resume':undefined} speed={speed} still={still} run={run} seed={run.seed} event={{
    type:'MAP_TRANSITION',board:run,round,id:run.nextActionId,message:'',fromNode:run.currentNodeId,toNode:node.id,
    boss,nodeType:node.type,direction:'forward',
  }} onContinue={()=>travel(false)}/>;
  if(intro && launch) return <GuardianIntro instant={instant} accelerated={speed==='accelerated'} run={run} g={guardian(run.chapterPlans[Math.ceil(round/6)]!.kingdom!)}
    ally={launch.offer.intervention?.selected} done={()=>reveal(false)}/>;
  const goal=launch?(run.battleJournal?.retry?.terms??battleTerms(run,round,launch.offer)).endZone:
    scheduledGoal(run,round).targetBreakdown.finalGoal;
  return <div data-testid={treasury?'treasury-arrival':'trial-arrival'}>
    <SpecialDetails info={encounterInfo(run,round,boss)} goal={goal} revision={run.rulesRevision??1}
      intervention={launch?.offer.intervention} silenced={run.specialOfferEffects.silence} proceed={()=>begin(launch)}/>
  </div>;
}
