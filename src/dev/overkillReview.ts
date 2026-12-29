import { progressionReview } from './progressionReview';
import { dungeonReview } from './dungeonReview';
import { pocketReview } from './pocketReview';
import { createBossRuntime } from '../game/bosses';
import { createCollectibleDie } from '../game/dice';
import { visitorRetry } from './visitorRetry';
import { newRun } from '../game/engine';
import { placeFlameInstance, recalculateMaxCharge } from '../game/flames';
import { createDieEffect, resetDieRoundState } from '../game/specialDice';
import { rosterDice, syncActiveDiceProjection } from '../game/inventory';
import { grantItem } from '../game/items';
import { canonicalPlayPreview } from '../game/playPreview';
import { legalHandCombinations } from '../game/selection';
import { assignmentReview } from './assignmentReview';

// Controlled checkpoints, never loaded from a player's slot.
export function overkillReview(key: string) {
  if (key.startsWith('econ-')) return progressionReview(key.slice(5));
  if (key === 'dungeon-camp') return dungeonReview();
  if (key === 'mature') {
    const s = pocketReview('ally',30);
    placeFlameInstance(s,'sixPack',20);
    const [first,second]=rosterDice(s);
    first.effects=[createDieEffect(first.id,'kingpin',2)];
    second.effects=[createDieEffect(second.id,'bootleg')];
    syncActiveDiceProjection(s);
    return s;
  }
  if (key === 'items') {
    const s = newRun('items-31',undefined,{rulesRevision:31}).state;
    grantItem(s,'littleInferno');
    grantItem(s,'emergencyPack');
    return s;
  }
  if (key === 'teaching') return visitorRetry(30, false, true);
  if (key.startsWith('pelt')) {
    const s = assignmentReview('hunter', 1, 'active', 30);
    s.prey!.hand = 'chance';
    if (key === 'pelt-next') grantItem(s, 'pelt');
    if (key === 'pelt-held') grantItem(s, 'whistle');
    if (key === 'pelt-full') for (const id of ['whistle', 'silencer', 'firewood'] as const) grantItem(s, id);
    return s;
  }
  const s = newRun(key === 'free' ? 'fifths-4' : 'fifths-1', undefined, { rulesRevision: 30 }).state;
  if (key === 'boss') {
    s.boss = createBossRuntime(s.seed, s.round, 'tightrope');
    s.manualRerollsRemaining = 0;
    s.stats.rounds[0].manualRerollsGranted = 0;
  }
  if (key === 'seven') {
    for (let i = 5; i < 7; i++) {
      s.diceInventory.instances[i] = createCollectibleDie(i);
      s.diceInventory.roster.push(i);
    }
    s.diceInventory.nextDieId = 7;
    s.gold = 123456789;
    s.stats.rounds[0].goldBefore = s.gold;
  }
  const dice = rosterDice(s);
  if (key === 'terminal') {
    dice[0].effects = [createDieEffect(dice[0].id, 'jackpot', 2)];
    dice[1].effects = [createDieEffect(dice[1].id, 'brittle')];
    dice[2].effects = [createDieEffect(dice[2].id, 'golden')];
  }
  if (key === 'free') for (const d of dice) d.effects = [createDieEffect(d.id, 'jumpingBean')];
  if (key === 'charge') {
    placeFlameInstance(s, 'momentum', 100);
    recalculateMaxCharge(s);
    s.chargeXMult = s.maxCharge;
  }
  if (key === 'timed') placeFlameInstance(s, 'speedDemon', 100);
  syncActiveDiceProjection(s);
  s.dieRoundState = resetDieRoundState(dice);
  s.infernoMultiplier = key === 'extreme' ? 10n ** 405n : key === 'sliver' ? 1000n : 10n;
  const amount = canonicalPlayPreview(s, 'chance', legalHandCombinations(s, 'chance')[0]).score;
  s.roundPlayCount = key === 'first' ? 0 : 1;
  s.score = key === 'first' ? 0n : key === 'sliver' ? 995n : 10n;
  const total = s.score + amount;
  s.target =
    key === 'short'
      ? total + 1n
      : key === 'exact' || key === 'charge'
        ? total
        : key === 'moderate'
          ? (total * 2n) / 3n
          : key === 'strong'
            ? total / 4n
            : key === 'extreme' || key === 'sliver'
              ? 1000n
              : key === 'free'
                ? total + 1n
                : total - 1n;
  if (key === 'bust' || key === 'final') {
    s.target = 1000000n;
    s.consumed = (Object.keys(s.handLevels) as typeof s.consumed).filter((k) => k !== 'chance');
    s.manualRerollsRemaining = 0;
    if (key === 'final') {
      s.lives = 1;
      if (s.roundCheckpoint) s.roundCheckpoint.board.lives = 1;
    }
  }
  if (key === 'rich' || key === 'partial') {
    s.gold = 100;
    s.stats.rounds[0].goldBefore = 100;
    s.target = 25n;
    s.infernoRewards.upgrades.overkillTemperCap = 15;
    if (key === 'partial') {
      s.manualRerollsRemaining--;
      s.stats.rounds[0].manualRerollChargesSpent++;
    }
  }
  s.stats.rounds[0].target = s.target;
  return s;
}
