import { initialProgression } from '../game/npcProgression';
import { emptyQuestJournal } from '../game/quests';
import { controllerVersion } from '../game/npcController';
import { reviewEducation } from './educationFixtures';
import { integrationFixture } from './integratedFixtures';
import { worldGear } from './teamFixtures';
import { automaticLaunch } from './alliedTrial';
import type { Launch } from '../game/battlePersistence';

const reviews = {
  both: [9, 'trial', 'Police', 'guardian'],
  graduate: [100, 'trial', 'Hunter', 'guardian'],
  rope: [3, 'trialEscape', 'Police', 'guardian'],
  police: [6, 'intercept', 'Police', 'failedEscape'],
  debt: [4, 'additional', 'Enforcer', 'debt'],
  ambush: [3, 'additional', 'Hunter', 'ambush'],
} as const;
export const interventionCases = Object.keys(reviews) as (keyof typeof reviews)[];
export function interventionFixture(name: (typeof interventionCases)[number]) {
  const [chapter, fixture, opponent, initiative] = reviews[name];
  const { run, offer } = integrationFixture(fixture, chapter);
  run.quests = emptyQuestJournal();
  run.quests.favor = { pilgrim: 3, hunter: 3 };
  run.npcProgression = initialProgression(chapter, run.quests.favor);
  if (name === 'graduate') {
    run.npcProgression.education = reviewEducation('Graduate', 7);
    run.lives = 1;
  }
  const enemy = worldGear(run, opponent, run.seed);
  const launch: Launch = {
    version: controllerVersion,
    controller: enemy.controller,
    offer: {
      kind: offer.kind,
      source: name,
      initiative,
      opponentName: enemy.controller.profile,
      opponent: enemy.loadout,
      npcLevel: enemy.controller.combat.level,
      baseAP: enemy.settings.baseAP,
      ...(name === 'both' && { first: 'opponent' }),
    },
  };
  return { run, launch: automaticLaunch(run, launch) };
}
