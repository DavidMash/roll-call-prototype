import { battleTerms } from '../game/battleTerms';
import { encounterIdentity } from '../game/runBattle';
import type { Launch } from '../game/battlePersistence';
import type { GameState } from '../game/types';
import { createCollectibleDie } from '../game/dice';
import { rosterDice, syncActiveDiceProjection } from '../game/inventory';
import { createDieEffect } from '../game/specialDice';
import { HAND_IDS, leftHand } from '../game/hands';
import { placeFlameInstance, recalculateMaxCharge } from '../game/flames';
import { reviewEducation } from './educationFixtures';
import { graduatedKing, kingProfile } from './king';
import { reviewModel } from './guardianModels';
import { unlockFixtureShop } from './kingdoms/fixtures';

export const zones = [100, 75, 50, 33, 25];
export function experimentalZone(goal: bigint, pct: number) {
  if (!zones.includes(pct)) throw Error('Unknown comparison');
  return goal > 0n ? (goal * BigInt(pct) + 99n) / 100n : 1n;
}

export function pressureLaunch(s: GameState, launch: Launch, model: string | null, pct: number) {
  const { chapter, round } = encounterIdentity(s, launch.offer);
  if (launch.offer.kind === 'finalTrial' && model && ['A', 'B', 'C', 'D', 'E'].includes(model)) {
    launch.offer.opponent = kingProfile(s.seed, chapter).opponent;
    reviewModel(launch, model, s.chapterPlans[chapter]!.kingdom!);
  }
  if (model === 'G' && launch.offer.kind === 'finalTrial')
    launch.offer.opponent = graduatedKing(s.seed,chapter).opponent;
  // Explicit stress demonstration, never used by the comparison matrix.
  if (model === 'spar') {
    for (const d of Object.values(launch.offer.opponent.inventory.instances))
      d.effects = [createDieEffect(d.id, 'basic', 8)];
  }
  const terms = battleTerms(s, round, launch.offer, s.routing?.gate?.stop);
  launch.offer.endZone = experimentalZone(terms.referenceGoal, pct);
  return terms.referenceGoal;
}

export function equipReview(s: GameState, ch: number, build: string) {
  s.rulesRevision = 23;
  if (build === 'graduated' || build === 'student') {
    s.npcProgression.education =
      build === 'student' ? reviewEducation('Taught', 2) : reviewEducation('Graduate', 6);
  }
  if (['starter', 'solo', 'aided', 'student', 'graduated', 'hunter', 'archive', 'lesson'].includes(build))
    return s;
  const inv = s.diceInventory;
  if (build === 'seven')
    while (inv.roster.length < 7) {
      const id = inv.nextDieId++;
      inv.instances[id] = createCollectibleDie(id);
      inv.roster.push(id);
    }
  for (const h of HAND_IDS) {
    const base = ch + 2;
    s.handLevels[h] = ['left', 'right'].includes(build)
      ? leftHand(h) === (build === 'left')
        ? 2 * base
        : 1
      : base;
  }
  if (build === 'spar') {
    for (const h of HAND_IDS) s.handLevels[h] = 1;
    for (const d of rosterDice(s)) d.effects = [createDieEffect(d.id, 'basic', 6)];
    syncActiveDiceProjection(s);
  }
  if (ch >= 3 || build === 'seven') {
    for (const [i, d] of rosterDice(s).entries()) {
      d.effects = [createDieEffect(d.id, 'basic', Math.ceil(ch / 2))];
      if (i === 0) d.effects.push(createDieEffect(d.id, 'weighted', 2));
      if (i === 1 || build === 'seven') d.effects.push(createDieEffect(d.id, 'bonus', Math.ceil(ch / 5)));
    }
    syncActiveDiceProjection(s);
  }
  if (['charge', 'extreme'].includes(build)) placeFlameInstance(s, 'thirdRail', 100);
  if (['heart', 'extreme'].includes(build)) {
    s.lives = 1;
    placeFlameInstance(s, 'epinephrine', 100);
  }
  if (['left', 'extreme', 'punch'].includes(build)) {
    s.shop!.diePurchased = true;
    placeFlameInstance(s, 'punchCard', 100);
  }
  if (['left', 'extreme', 'quick', 'flurry'].includes(build))
    s.battleUpgrades = { quicken: build === 'extreme' ? 5 : build === 'flurry' ? 0 : 2, flurry: true };
  if (build === 'grace') placeFlameInstance(s, 'fullOfGrace', 100);
  if (build === 'allIn') placeFlameInstance(s, 'allIn', 100);
  if (build === 'double') placeFlameInstance(s, 'doubleOrNothing', 100);
  recalculateMaxCharge(s);
  if (s.shop) unlockFixtureShop(s);
  return s;
}
