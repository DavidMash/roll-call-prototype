// A bounded opportunity study. Rolls are independent samples, not played campaigns.
import { createCollectibleDie, rollPhysicalDie } from '../../../src/game/dice';
import { addressedRng } from '../../../src/game/rng';
import { FINAL_RIGHT_HAND_ORDER as hands, HANDS, handOptions } from '../../../src/game/hands';
import { demonstrations } from '../../../src/game/teaching';
import { handScore } from '../../../src/game/scoring';
import { generateCombat } from '../../../src/game/combatProfiles';
import { encounterChance } from '../../../src/game/quests';
const n = 64;
for (const [size, type] of [
  [5, 'normal'],
  [6, 'normal'],
  [6, 'weighted'],
] as const) {
  const dice = Array.from({ length: size }, (_, i) => createCollectibleDie(i, type));
  const complete = hands.map(() => [0, 0, 0, 0]);
  for (let sample = 0; sample < n; sample++) {
    const totals = hands.map(() => [0, 0, 0, 0]);
    for (let round = 1; round <= 5; round++) {
      const seen = new Set<string>();
      for (let board = 0; board < 2; board++) {
        const rng = addressedRng('lesson-review', 'boards', sample, round, board);
        for (const d of dice)
          d.value = rollPhysicalDie(d, rng, undefined, type === 'weighted' ? 1 : undefined).physicalFace;
        for (const h of handOptions(dice, [], [], undefined, hands)) seen.add(h.id);
        hands.forEach((h, i) => {
          if (!seen.has(h)) return;
          totals[i][board * 2]++;
          if (round !== 3) totals[i][board * 2 + 1]++;
        });
      }
    }
    totals.forEach((row, i) =>
      row.forEach((v, j) => {
        if (v >= demonstrations[hands[i]]!) complete[i][j]++;
      }),
    );
  }
  console.log(size, type, JSON.stringify(Object.fromEntries(hands.map((h, i) => [h, complete[i]]))));
}
let contacts = 0;
for (let ch = 2; ch <= 100; ch++) contacts += (encounterChance(ch) * 50) / 197;
console.log('expected contacts through 100, always eligible', contacts);
for (const l of [1, 15, 30, 40, 50, 100]) {
  const g = generateCombat('Wanderer', l, 'study', { pair: { baseline: 5, chapter: 2, level: 1 } });
  const dice = [createCollectibleDie(0), createCollectibleDie(1)];
  dice.forEach((d) => (d.value = 6));
  console.log(
    l,
    g.dice.length,
    g.training.pair,
    String(handScore(dice, 'pair', [0, 1], g.training.pair).score),
    g.hands.length,
  );
}
console.log(
  'Hand sizes',
  hands.map((h) => HANDS[h].size),
);

const six = Array.from({ length: 6 }, (_, i) => createCollectibleDie(i));
const frequency = hands.map(() => 0);
const factorial = [1, 1, 2, 6, 24, 120, 720];
function enumerate(index: number, lo: number) {
  if (index < 6) {
    for (let rank = lo; rank <= 6; rank++) {
      six[index].value = rank as (typeof six)[number]['value'];
      enumerate(index + 1, rank);
    }
    return;
  }
  let weight = 720;
  for (let n = 1; n <= 6; n++) weight /= factorial[six.filter((d) => d.value === n).length];
  for (const h of handOptions(six, [], [], undefined, hands)) frequency[hands.indexOf(h.id)] += weight;
}
enumerate(0, 1);
for (const boards of [1, 2]) {
  let total = 0;
  for (const [i, h] of hands.entries()) {
    const p = 1 - (1 - frequency[i] / 46656) ** boards;
    let success = 0;
    for (let k = demonstrations[h]!; k <= 5; k++)
      success += (factorial[5] / factorial[k] / factorial[5 - k]) * p ** k * (1 - p) ** (5 - k);
    total += 1 / success;
    if (boards === 1) console.log(h, frequency[i], (100 * success).toFixed(3), (1 / success).toFixed(2));
  }
  console.log('expected eligible teaching encounters at', boards, 'boards per Round', total);
}
