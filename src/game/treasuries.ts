import { addressedRng, chapterBagChoice } from './rng';
import type { Board, HandId, HandPlaySource, MidpointMechanic } from './types';

export const TREASURY_GOLD = 15;
export const TREASURY_TEMPER = 2;
export const RESERVE = 25;
export const STEP = 5;
export const MINING_DICE_PER_STEP = 2;
const BANK_THRESHOLDS = [[100,25], [50,15], [25,10], [10,5]] as const;
const LEGACY_MINT_FACE_GOLD = [0,0,0,0,2,5,10,15,15,15] as const;
const MINT_FACE_GOLD = [0,1,1,1,3,5,10,15,15,15] as const;
export const VAULT_GOAL = 0.75;
export const BANK_GOAL = 0.75;
interface TreasuryDefinition {
  name: string;
  flavor: string;
  primary: string;
  secondary: string;
  mechanic: MidpointMechanic;
  chapter: number;
  currency: 'Gold' | 'Temper';
  rule: string;
}
function mintRule(rewards: readonly number[]) {
  return `Manually Play a Left Hand to roll an extra available Die and earn Gold. Faces 1–3 earn ${rewards[1]} Gold, 4 earns ${rewards[4]}, 5 earns ${rewards[5]}, 6 earns ${rewards[6]} and 7–9 earn ${rewards[7]}. Maximum ${RESERVE} Gold.`;
}
export const TREASURIES = {
  bank: { name: 'THE ROYAL BANK', flavor: 'You get one shot to grab what you can. Make it count.',
    primary: '#E4B840', secondary: '#FFE293', mechanic: 'quickdraw', chapter: 1, currency: 'Gold',
    rule: 'Your first Right Hand scores normally. Earn 5, 10, 15 or 25 Gold for reaching 10%, 25%, 50% or 100% of the Goal with it. Later Right Hands score ×0.25.' },
  tax: { name: 'THE TAX OFFICE', flavor: 'The less you spend, the more you steal.',
    primary: '#32B982', secondary: '#98E5B9', mechanic: 'capitalReturn', chapter: 1, currency: 'Gold',
    rule: 'On completion, collect up to 25 bonus Gold. Each Right Hand reduces it by 5 Gold.' },
  mine: { name: 'THE GOLD MINE', flavor: "There's Gold in every roll. Dig deep.",
    primary: '#C87C50', secondary: '#F2BB85', mechanic: 'crawler', chapter: 1, currency: 'Gold',
    rule: 'Only one scoring Die rerolls after a manual Hand. Earn 5 Gold for every two physical Dice that score, up to 25 Gold. Free Plays count.' },
  vault: { name: 'THE ROYAL VAULT', flavor: 'Every mistake has a price.',
    primary: '#759FCA', secondary: '#BFD9F3', mechanic: 'tightrope', chapter: 1, currency: 'Gold',
    rule: 'Start with zero ordinary Manual Rerolls. Buy a reroll for 5 Gold from the 25 Gold Treasury reserve. Keep the remaining reserve on clear.' },
  mint: { name: 'THE ROYAL MINT', flavor: "Let's make some money.",
    primary: '#64CEA7', secondary: '#C2F2D8', mechanic: 'juggler', chapter: 1, currency: 'Gold',
    rule: mintRule(MINT_FACE_GOLD) },
  archive: { name: 'THE ARCHIVE', flavor: 'Fortune favors the forgotten.',
    primary: '#D1BE95', secondary: '#F5EBCB', mechanic: 'archive', chapter: 1, currency: 'Gold',
    rule: 'Play a marked Hand unused in the preceding Rounds this Chapter to earn 5 Gold, once per Hand, up to 25 Gold. Free Plays count.' },
  foundry: { name: 'THE FOUNDRY', flavor: 'Every strike strengthens the steel.',
    primary: '#EE8144', secondary: '#FFD390', mechanic: 'foundry', chapter: 1, currency: 'Temper',
    rule: 'Earn 1 bonus Temper for each distinct Hand you play manually. The clearing Hand counts.' },
} as const satisfies Record<string, TreasuryDefinition>;
export type TreasuryId = keyof typeof TREASURIES;
export const POT_RULES = {
  mint: 'Score the highlighted Die to earn 5 Gold.',
  mine: 'Earn 1 Gold for every Die you score.',
  archive: 'Earn 5 Gold for each highlighted Hand you play.',
  vault: 'Each Manual Reroll removes 5 Gold from the Vault.',
  tax: 'Each Right Hand removes 5 Gold from your reward.',
  bank: "Earn up to 25 Gold based on your first Right Hand's Score.",
} as const;
export type PotId = keyof typeof POT_RULES;
export const POT_IDS = Object.keys(POT_RULES) as PotId[];
export const POT_DETAILS: Record<PotId,string> = {
  mint:'Free Plays count. The highlight moves after each hit.',
  mine:'Each physical Die counts once per Hand. Free Plays count.',
  archive:'The Archive highlights four of your least-played Hands this Chapter. Play each one manually to earn 5 Gold once.',
  vault:'Start with 25 Gold in the Vault. Each Manual Reroll reduces your reward by 5 Gold.',
  tax:'Start with 25 Gold. Each Right Hand you play manually reduces your reward by 5 Gold.',
  bank:'Score 100% of the Goal with your first manual Right Hand to earn 25 Gold. Smaller Scores earn a proportional reward.',
};
export function treasuryRule(id: TreasuryId, revision: number) {
  if (revision>=24 && id!=='foundry') return POT_RULES[id];
  if (id === 'mint' && revision < 16) return mintRule(LEGACY_MINT_FACE_GOLD);
  return TREASURIES[id].rule;
}
export const TREASURY_IDS = Object.keys(TREASURIES) as TreasuryId[];
export const treasuryForChapter = (seed: string, chapter: number, revision=23) => chapterBagChoice(chapter,
  n => revision>=24 ? POT_IDS : TREASURY_IDS.filter(id => TREASURIES[id].chapter <= n), n => addressedRng(seed, 'treasury.selection', n));
export function treasuryAt(board: Pick<Board, 'chapterPlans'>, round: number) {
  return round % 6 === 3 ? board.chapterPlans[Math.ceil(round / 6)]?.treasury : undefined;
}
export interface TreasuryState {
  pot?: true;
  targetId?: number;
  id: TreasuryId;
  bonus: number;
  credited?: number;
  progress: number;
  eligible: HandId[];
  rewarded: HandId[];
  attemptKey: string;
  bankPackage?: string;
  bankScore?: bigint;
  mintRoll?: { dieId: number; face: number; earned: number };
  settledPreviously: boolean;
}
export function beginTreasury(id: TreasuryId, eligible: HandId[], settledPreviously: boolean, attemptKey: string): TreasuryState {
  return { id, eligible, attemptKey, rewarded: [], progress: 0, bonus: id === 'tax' || id === 'vault' ? RESERVE : 0, settledPreviously };
}
export function bankReward(score: bigint, goal: bigint) {
  if (goal <= 0n) return 0;
  for (const [percent, reward] of BANK_THRESHOLDS) {
    if (score * 100n >= BigInt(percent) * goal) return reward;
  }
  return 0;
}
export function recordTreasuryHand(t: TreasuryState, hand: HandId, source: HandPlaySource, right: boolean,
  participants: readonly number[], score: bigint, goal: bigint, packageId: string, silenced: boolean) {
  if (t.id === 'bank' && right && t.bankPackage === undefined) {
    t.bankPackage = packageId;
    t.bankScore = score;
    t.bonus = bankReward(score, goal);
  } else if (t.id === 'tax' && right && !silenced) {
    t.progress++;
    t.bonus = Math.max(0, t.bonus - STEP);
  } else if (t.id === 'mine') {
    t.progress += new Set(participants).size;
    t.bonus = Math.min(RESERVE, STEP * Math.floor(t.progress / MINING_DICE_PER_STEP));
  } else if (!t.rewarded.includes(hand)) {
    const archiveHand = t.id === 'archive' && t.eligible.includes(hand) && t.bonus < RESERVE;
    const foundryHand = t.id === 'foundry' && source === 'manual';
    if (archiveHand || foundryHand) {
      t.rewarded.push(hand);
      t.bonus += archiveHand ? STEP : 1;
    }
  }
}
export function recordMintRoll(t: TreasuryState, dieId: number, face: number, revision: number) {
  const rewards = revision >= 16 ? MINT_FACE_GOLD : LEGACY_MINT_FACE_GOLD;
  const earned = Math.min(RESERVE - t.bonus, rewards[face] ?? 0);
  t.bonus += earned;
  t.progress++;
  t.mintRoll = { dieId, face, earned };
}
export function treasuryStatus(t: TreasuryState, dieLabel = 'Extra Die') {
  if (t.settledPreviously) return t.id === 'vault' ? 'Reward already collected · ' + t.bonus + ' Gold reroll reserve' : 'Treasury reward already collected this Chapter';
  const amount = t.id === 'foundry' ? (t.credited ? 'Temper earned · ' : 'Bonus Temper · ') + t.bonus
    : t.credited ? 'Gold earned · ' + t.bonus + ' / 25' : 'Bonus · ' + t.bonus + ' / 25 Gold';
  let progress = '';
  switch (t.id) {
    case 'bank': progress = t.bankPackage ? 'First Right Hand settled' : 'First Right Hand available'; break;
    case 'mine': progress = Math.min(10,t.progress) + ' / 10 scoring participations'; break;
    case 'archive': case 'foundry': progress = t.rewarded.length + ' distinct Hands'; break;
    case 'vault': progress = t.progress + ' rerolls bought'; break;
    case 'mint':
      if (t.mintRoll) progress = dieLabel + ' rolled ' + t.mintRoll.face + ' (+' + t.mintRoll.earned + ' Gold)';
      break;
  }
  return progress ? amount + ' · ' + progress : amount;
}
