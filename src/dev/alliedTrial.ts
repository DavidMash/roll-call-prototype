import { worldGear } from './teamFixtures';
import {
  openEncounter,
  interventionLaunch,
  restoreTeam,
  restoreBattle,
  acceptedBattleCommand,
  type Launch,
} from '../game/battlePersistence';
import { currentQuest } from '../game/quests';
import { authoredBattle, configuredBattle } from './battleFixtures';
import { cloneGameState } from '../game/ledger';
import type { GameState } from '../game/types';
import { controllerVersion } from '../game/npcController';

export function enterLesson(state: GameState, pressure = false) {
  const run = cloneGameState(state);
  const retry = run.battleJournal?.retry;
  const q = currentQuest(run);
  if (!q?.lesson || (!retry && q.lesson.assistance !== 'guaranteed')) throw Error('No teaching Trial');
  const gear = worldGear(run, 'Police', run.seed + '/lesson');
  let opponent = gear.loadout,
    controller = gear.controller;
  if (pressure) {
    const f = authoredBattle('Police', 100, run.seed + '/pressure');
    opponent = configuredBattle(f).opponent;
    controller = { profile: 'Police', tier: f.combat!.tier, combat: f.combat! };
  }
  const launch: Launch = {
    version: controllerVersion,
    controller,
    offer: {
      source: 'lesson',
      kind: 'finalTrial',
      opponentName: 'Police',
      opponent,
      npcLevel: controller.combat.level,
      baseAP: gear.settings.baseAP,
      ...(pressure && { first: 'opponent' as const }),
    },
  };
  return openEncounter(run, automaticLaunch(run, launch));
}
export function automaticLaunch(run: GameState, launch: Launch) {
  return interventionLaunch(run, launch, { hostile: true }, (id, opportunity) => {
    const gear = worldGear(run, id, launch.offer.source === 'lesson' ? run.seed + '/lesson' : opportunity);
    const { characters, education } = run.npcProgression;
    return {
      ally: gear.loadout,
      allyAP: gear.ap,
      controllers: { ally: gear.controller, opponent: launch.controller },
      provenance: structuredClone({ characters, education }),
    };
  });
}
// Same training, AP and tactical profile as the tested Model E.
export function hexerGear(chapter:number,seed:string,curse:string){
  const settings=authoredBattle('Police',chapter,seed);
  settings.opponent.dice=[
    [['jealous',1],['bonus',2]],
    [['brittle',2],['bonus',3]],
    [['pandora',1],['diminished',3],['basic',2]],
    curse==='greedy'?[['greedy',2],['furnace',2]]:curse==='hollow'?[['hollow',2],['bonus',2]]:[],
    []
  ];
  settings.opponent.gold=20;
  const combat=settings.combat!;
  return {settings,loadout:configuredBattle(settings).opponent,controller:{profile:'Police' as const,combat,tier:combat.tier}};
}
export function streetLaunch(run:GameState){
  const stop=run.routing!.gate!.stop;
  if(stop.source==='hexer-revenge'){
    const q=run.quests?.contracts.at(-1);
    if((run.rulesRevision ?? 1) < 30 || run.shop?.road!=='hexer' || q?.character!=='hexer' || !q.curse || !q.failure || q.chapter*6!==stop.round || q.stage!=='unsuccessful')
      throw Error('Missing rejected gift');
    const gear=hexerGear(q.chapter,run.seed,q.curse.type);
    return automaticLaunch(run,{version:controllerVersion,controller:gear.controller,offer:{
      source:stop.source,kind:'additional',opponentName:'Hexer',opponent:gear.loadout,
      npcLevel:gear.controller.combat.level,baseAP:gear.settings.baseAP,initiative:stop.initiative
    }});
  }
  const police=stop.at==='patrol'||(run.shop?.road==='police'&&stop.source==='police');
  const opponentName=police?'Police':'Enforcer';
  const gear=worldGear(run,opponentName,JSON.stringify([run.seed,stop.source,stop.round]));
  return automaticLaunch(run,{version:controllerVersion,controller:gear.controller,offer:{
    source:stop.source,kind:stop.at==='patrol'?'interception':'additional',opponentName,
    opponent:gear.loadout,npcLevel:gear.controller.combat.level,baseAP:gear.settings.baseAP,
    initiative:stop.initiative
  }});
}
export function resumeLesson(run: GameState) {
  return run.battleJournal?.flight?.team ? restoreTeam(run) : restoreBattle(run);
}
export function saveLessonMove(state: GameState, b: ReturnType<typeof resumeLesson>) {
  const command = b.lastCommand;
  if (!command) throw Error('No accepted action');
  return acceptedBattleCommand(cloneGameState(state), b, command);
}
