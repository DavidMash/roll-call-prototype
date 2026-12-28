import { favorValue } from './relationships';
import { scorecardCycleRelevantHands, unavailableEncounterHands } from './bosses';
import { chapterNumberForRound } from './chapters';
import { encounterHandIds } from './hands';
import { removeItem, consumeItemInCheckpoint } from './items';
import { roundQuestPayment } from './questPayment';
import { addressedRng, randomIndex } from './rng';
import type { QuestBehavior } from './quests';
import type { Board, GameState, HandId } from './types';

export interface Hunt {
  favored: boolean;
  captures: Partial<Record<number, HandId>>;
  pendingRound?: number;
  delivered?: number;
}
export interface Prey { round: number; hand: HandId | null; step: number; captured: boolean }
export function hunterReward(count: number, favored: boolean) {
  const gold = roundQuestPayment(BigInt(count <= 2 ? count * 25 : (count - 1) * 50));
  const base = count < 2 ? 0 : count < 4 ? 1 : count === 4 ? 2 : 3;
  const selections = Math.min(3, base + Number(favored && base > 0)) as 0 | 1 | 2 | 3;
  return { gold, selections, favor: count === 0 ? -1 : count === 1 ? 0 : count < 4 ? 1 : 2 };
}
export const heldPelts = (state: Pick<Board, 'itemInventory'>) =>
  state.itemInventory.slots.filter(item => item?.type === 'pelt' && item.state === 'held').length;
export function activeHunt(state: GameState) {
  const q = state.quests?.contracts.at(-1);
  return q?.stage === 'active' && q.hunt && q.chapter === chapterNumberForRound(state.round) ? q : undefined;
}
export function preyHands(board: Board) {
  const unavailable = unavailableEncounterHands(board);
  return scorecardCycleRelevantHands(board).filter(hand => !unavailable.includes(hand));
}
export function placePrey(state: GameState) {
  delete state.prey;
  if (state.participant?.additional) return;
  const quest = activeHunt(state);
  if (!quest?.hunt) return;
  const captured = quest.hunt.captures[state.round];
  const eligible = preyHands(state);
  const rng = addressedRng(state.seed, 'hunter.placement', quest.id, state.round);
  state.prey = { round: state.round, hand: captured ?? (eligible.length ? eligible[randomIndex(rng, eligible.length)] : null),
    step: 0, captured: !!captured };
}
export function adjacentPrey(order: HandId[], eligible: HandId[], current: HandId | null, down: boolean) {
  if (!current || !order.includes(current)) return eligible[0] ?? null;
  const i = order.indexOf(current);
  const after = order.slice(i + 1).find(hand => eligible.includes(hand));
  const before = order.slice(0, i).reverse().find(hand => eligible.includes(hand));
  return (down ? after ?? before : before ?? after) ?? (eligible.includes(current) ? current : null);
}
export function trackPrey(state: GameState, roll: boolean) {
  const p = state.prey;
  if (!p || p.round !== state.round || p.captured || state.phase !== 'round') return;
  const available = preyHands(state);
  if (!p.hand && available.length) {
    const q = activeHunt(state);
    if (q) p.hand = available[randomIndex(addressedRng(state.seed, 'hunter.placement', q.id, state.round), available.length)];
    return;
  }
  if (!roll && p.hand && available.includes(p.hand)) return;
  const down = !roll || addressedRng(state.seed, 'hunter.movement', state.round, ++p.step).next() < .5;
  p.hand = adjacentPrey(encounterHandIds(state), available, p.hand, down);
}
export const huntIntroductions = {
  first: ['Quiet…', 'There’s something moving out there.', 'I’ve been tracking it for days.', 'Think you could help me bring back a few Pelts?'],
  returning: ['Back on the trail?', 'There are fresh tracks.'],
  favored: ['Good. You know the tracks.', 'Another hunt?'],
};

export function huntSettlementDialogue(n: number) {
  return n === 0 ? ['Empty-handed?', 'The wilderness isn’t very forgiving.']
      : n === 1 ? ['One good hide.', 'Here’s your share.'] : n < 4 ? ['Not bad.', 'You’ve got a hunter’s instinct.']
      : n < 6 ? ['A fine haul.', 'These will fetch a good price.'] : ['All these… in a single Chapter?', 'Perhaps I should be taking lessons from you.'];
}

export const hunterBehavior: QuestBehavior = {
  generate(state, _rng, favor) {
    const dialogue = favor >= 2 ? huntIntroductions.favored
      : state.quests?.contracts.some(q => q.hunt) ? huntIntroductions.returning : huntIntroductions.first;
    return { terms: { objective: 'Hunt for Pelts', requirements: [], highRisk: false, expectedGold: 0,
      failureConditions: [], settlementMode: 'confirm', dialogue }, hunt: { favored: favor >= 2, captures: {} } };
  },
  accepted(state, q) { q.hunt!.favored = favorValue(state.quests?.favor,'hunter') >= 2; },
  prepareSettlement(state, q) {
    const n = heldPelts(state);
    if(q.arrival)q.progress.pelts=n;
    q.terms.settlementDialogue = q.arrival?[`You brought ${n} Pelts.`]:huntSettlementDialogue(n);
  },
  compensation: (state, q) => q.arrival?20*heldPelts(state):hunterReward(heldPelts(state), q.hunt!.favored).gold,
  settled(state) {
    for (const item of state.itemInventory.slots) if (item?.type === 'pelt') {
      removeItem(state, item.id);
      consumeItemInCheckpoint(state, item.id);
    }
    delete state.prey;
  },
};
export function hunterSaleWarning(state: GameState, incomingPelt = false): string | undefined {
  const hunt = activeHunt(state)?.hunt;
  if (!hunt) return;
  const n = heldPelts(state);
  if (incomingPelt) return `You will still hold ${n} ${n === 1 ? 'Pelt' : 'Pelts'}. Your Hunter reward stays the same.`;
  if(activeHunt(state)?.arrival)return `Selling this Pelt reduces delivery payment by 20 Gold. Remaining Pelts: ${n-1}.`;
  const before = hunterReward(n, hunt.favored), after = hunterReward(Math.max(0, n - 1), hunt.favored);
  return `Your Hunter payment will decrease from ${before.gold}G to ${after.gold}G. Remaining Pelts: ${n - 1}.`
    + (before.selections !== after.selections ? ` Item selections decrease from ${before.selections} to ${after.selections}.` : '');
}
