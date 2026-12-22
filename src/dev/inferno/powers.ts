import { dispatch } from '../../game/engine';
import { Resolver } from '../../game/effects';
import { quickenOffers } from '../../game/infernoRewards';
import type { GameState, Action } from '../../game/types';
import { controllerVersion } from '../../game/npcController';
import { openEncounter, type Launch } from '../../game/battlePersistence';
import { infernoFixture } from './fixture';
import { worldGear } from '../teamFixtures';
import { unlockFixtureShop } from '../kingdoms/fixtures';

// Fixed addresses in the real offer stream. Only the prior claim history is staged.
const seeds = [121, 1, 34, 18, 177, 25];
export function powerAction(s: GameState, a: Action) {
  const result = dispatch(s, s.infernoVisit ? { ...a, infernoActionId: s.nextActionId } : a, undefined, {
    questRegistry: {},
  });
  if (result.error) throw Error(result.error);
  return result.state;
}
export function powerFixture(tier: number) {
  let s = infernoFixture(tier === 4 ? 'tier4' : 'tier1', 'powers-' + seeds[tier]);
  s.infernoRewards.competitivePowers = true;
  s.infernoRewards.claimedOfferIds = quickenOffers.slice(0, tier);
  s.infernoRewards.screenCount = tier;
  s = powerAction(s, { type: 'NEXT_CHAPTER' });
  s = powerAction(s, { type: 'ADVANCE_INFERNO_VISIT', chapter: 2, stage: 'intro' });
  s = powerAction(s, { type: 'CONTINUE_INFERNO_METER' });
  s = powerAction(s, { type: 'ENGULF_NOW' });
  return powerAction(s, { type: 'CONTINUE_INFERNO_EVALUATION' });
}
export function powerCamp(s: GameState) {
  s = powerAction(s, { type: 'SKIP_FLAME_SELECTION' });
  s = powerAction(s, { type: 'ADVANCE_INFERNO_VISIT', chapter: 2, stage: 'closing' });
  // Fast-forward the first ordinary Round to the next interception opportunity.
  const r = new Resolver(s);
  s.score = s.target;
  r.evaluate();
  r.continueRoundSummary();
  unlockFixtureShop(s);
  return s;
}
export function powerBattle(run: GameState, stand: boolean) {
  const enemy = worldGear(run, 'Police', run.seed);
  const friend = worldGear(run, 'Wanderer', run.seed);
  const launch: Launch = {
    version: controllerVersion,
    controller: enemy.controller,
    offer: {
      kind: 'interception',
      source: 'power-review',
      opponentName: 'Police',
      opponent: enemy.loadout,
      baseAP: enemy.settings.baseAP,
      initiative: stand ? 'failedEscape' : 'policeAttack',
      endZone: 10000n,
    },
    team: {
      ally: friend.loadout,
      allyAP: friend.ap,
      controllers: { ally: friend.controller, opponent: enemy.controller },
    },
  };
  if (stand) launch.offer.opponent.initialScore = 10000n;
  return openEncounter(run, launch).battle;
}
