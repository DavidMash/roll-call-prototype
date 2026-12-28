import { chapterHexerRemark } from './encounterDialogue';
import { HEXER_CONFIG } from './config';
import { availableRanks, createCollectibleDie, reconcileDieRankPool } from './dice';
import { dieValuationBreakdown } from './forge';
import { assertDiceInventory, rosterDice, syncActiveDiceProjection } from './inventory';
import { randomIndex } from './rng';
import {
  createDieEffect, effectMaximumLevel, effectOf, initialDieRoundRuntime, isCollectibleCursed,
  normalizeDieRoundRuntime, SPECIAL_DICE,
} from './specialDice';
import type {
  CollectibleDie, GameState, HexerCurseType, HexerEncounter, HexerEventRecord, HexerState, RandomSource,
} from './types';

export const HEXER_CURSES: readonly HexerCurseType[] = [
  'jealous', 'brittle', 'greedy', 'hollow', 'pandora', 'diminished',
];

export const initialHexerState = (): HexerState => ({
  activated: false,
  cooldownRemaining: 0,
  accumulatedBaseChanceBps: 0,
  encounterCount: 0,
  curseBag: [],
  lastInflictedCurse: null,
  pendingEncounter: null,
  lastProcessedRoundKey: null,
  nextEncounterId: 1,
});

const isHexerCurse = (value: unknown): value is HexerCurseType =>
  typeof value === 'string' && HEXER_CURSES.includes(value as HexerCurseType);

export function normalizeHexerState(value: HexerState | undefined): HexerState {
  const fallback = initialHexerState();
  if (!value) return fallback;
  const bag = Array.isArray(value.curseBag) ? value.curseBag.filter(isHexerCurse) : [];
  return {
    activated: value.activated === true,
    cooldownRemaining: Math.max(0, Math.floor(value.cooldownRemaining ?? 0)),
    accumulatedBaseChanceBps: Math.max(0, Math.min(HEXER_CONFIG.maximumChanceBps,
      Math.floor(value.accumulatedBaseChanceBps ?? 0))),
    encounterCount: Math.max(0, Math.floor(value.encounterCount ?? 0)),
    curseBag: [...new Set(bag)],
    lastInflictedCurse: isHexerCurse(value.lastInflictedCurse) ? value.lastInflictedCurse : null,
    pendingEncounter: value.pendingEncounter ?? null,
    lastProcessedRoundKey: typeof value.lastProcessedRoundKey === 'string' ? value.lastProcessedRoundKey : null,
    nextEncounterId: Math.max(1, Math.floor(value.nextEncounterId ?? 1)),
  };
}

export const hexerRoundKey = (state: Pick<GameState, 'round' | 'roundAttemptNumber' | 'historyV2TimelineId'>): string =>
  `${state.historyV2TimelineId}:${state.round}:${state.roundAttemptNumber}`;

function shuffledCurses(rng: RandomSource, avoidFirst: HexerCurseType | null): HexerCurseType[] {
  const bag = [...HEXER_CURSES];
  for (let index = bag.length - 1; index > 0; index--) {
    const other = randomIndex(rng, index + 1);
    [bag[index], bag[other]] = [bag[other], bag[index]];
  }
  if (avoidFirst && bag[0] === avoidFirst) {
    const replacement = bag.findIndex(item => item !== avoidFirst);
    [bag[0], bag[replacement]] = [bag[replacement], bag[0]];
  }
  return bag;
}

export type HexerHistoryRecorder = (event: HexerEventRecord) => void;

function record(state: GameState, event: Omit<HexerEventRecord, 'round' | 'attempt' | 'roundKey'>,
  historyRecorder?: HexerHistoryRecorder): void {
  const complete = { round: state.round, attempt: state.roundAttemptNumber,
    roundKey: hexerRoundKey(state), ...event };
  state.stats.hexerEvents.push(complete);
  historyRecorder?.(structuredClone(complete));
}

/** Activates only when an actual Inferno Deal is first presented. The activating round is consumed. */
export function activateHexer(state: GameState, rng: RandomSource, historyRecorder?: HexerHistoryRecorder): boolean {
  if ((state.rulesRevision ?? 1) >= 11 || state.hexer.activated) return false;
  const bagBefore = [...state.hexer.curseBag];
  state.hexer.activated = true;
  state.hexer.cooldownRemaining = HEXER_CONFIG.protectedRounds;
  state.hexer.accumulatedBaseChanceBps = 0;
  state.hexer.curseBag = shuffledCurses(rng, null);
  state.hexer.lastProcessedRoundKey = hexerRoundKey(state);
  record(state, { kind: 'activated', cooldownBefore: 0, cooldownAfter: HEXER_CONFIG.protectedRounds,
    baseChanceBps: 0, committedHandPlayCount: state.roundPlayCount, bagBefore,
    bagAfter: [...state.hexer.curseBag], bagRefilledBeforeDraw: true }, historyRecorder);
  return true;
}

const manifestationDestination = (state: GameState): { rosterSlot: number; storageSlot: number | null;
  displaced: CollectibleDie | null } | null => {
  const emptyRoster = state.diceInventory.roster.indexOf(null);
  if (emptyRoster >= 0) return { rosterSlot: emptyRoster, storageSlot: null, displaced: null };
  const storageSlot = state.diceInventory.storage.indexOf(null);
  if (storageSlot < 0) return null;
  for (let slot = state.diceInventory.roster.length - 1; slot >= 0; slot--) {
    const id = state.diceInventory.roster[slot];
    const die = id === null ? null : state.diceInventory.instances[id];
    if (die && !isCollectibleCursed(die)) return { rosterSlot: slot, storageSlot, displaced: die };
  }
  return null;
};

const afflictionCandidates = (state: GameState, curse: HexerCurseType): CollectibleDie[] =>
  rosterDice(state).filter(die => {
    const current = effectOf(die, curse)?.level ?? 0;
    const maximum = effectMaximumLevel(curse);
    return maximum === null || current < maximum;
  });

function consumeCurse(state: GameState, rng: RandomSource, curse: HexerCurseType): boolean {
  const index = state.hexer.curseBag.indexOf(curse);
  if (index < 0) throw new Error(`Hexer Curse bag does not contain ${curse}.`);
  state.hexer.curseBag.splice(index, 1);
  state.hexer.lastInflictedCurse = curse;
  if (!state.hexer.curseBag.length) {
    state.hexer.curseBag = shuffledCurses(rng, curse);
    return true;
  }
  return false;
}

export function canInflictCurse(state: GameState): boolean {
  const bag = state.hexer.curseBag.length ? state.hexer.curseBag : HEXER_CURSES;
  return !!manifestationDestination(state) || bag.some(curse => afflictionCandidates(state, curse).length > 0);
}

const MANIFESTATION_DIALOGUE: readonly (readonly [string, string])[] = [
  ['I have been sent to stop you from going further.', "Here's a little gift..."],
  ["You're still here?", 'Perhaps another gift will do the trick.'],
  ["You're proving rather difficult to get rid of.", "Let's try this one..."],
  ["Surely you've had enough by now.", 'No? Very well.'],
  ['How are you still managing?', 'Here. Deal with this.'],
  ['This is becoming rather embarrassing.', 'Another one, then.'],
  ["You weren't supposed to make it this far.", 'I can keep this up, you know.'],
  ["I'm beginning to take this personally.", 'Have another.'],
  ['What is it going to take?', 'Try this.'],
  ['You are an extraordinarily irritating individual.', 'Here.'],
];
const REPEAT_DIALOGUE: readonly (readonly [string, string])[] = [
  ['You are testing the limits of my patience.', 'Take this.'],
  ['This should have ended several encounters ago.', 'Another gift.'],
  ['I refuse to be outlasted.', 'Try again.'],
];
const AFFLICTION_LINES = [
  "I'll just improve one of yours...", 'Allow me to make a small adjustment.', "I'll make do.",
  "Let's change that.", 'This one will do nicely...',
] as const;

export function hexerDialogue(encounterCount: number, kind: 'manifestation' | 'affliction'): {
  id: string; firstLine: string; secondLine: string;
} {
  const index = Math.max(0, encounterCount - 1);
  const pair = index < MANIFESTATION_DIALOGUE.length
    ? MANIFESTATION_DIALOGUE[index]
    : REPEAT_DIALOGUE[(index - MANIFESTATION_DIALOGUE.length) % REPEAT_DIALOGUE.length];
  return { id: `${kind}:${encounterCount}`, firstLine: pair[0],
    secondLine: kind === 'affliction' ? AFFLICTION_LINES[index % AFFLICTION_LINES.length] : pair[1] };
}

export interface HexerRandomSources {
  check: RandomSource;
  bag: RandomSource;
  target: RandomSource;
}

const hexerSources = (random: RandomSource | HexerRandomSources): HexerRandomSources =>
  'next' in random ? { check: random, bag: random, target: random } : random;

export function commitChapterHexer(state: GameState, chapter: number, bag: RandomSource, target: RandomSource,
  historyRecorder?: HexerHistoryRecorder): HexerEncounter | null {
  if ((state.rulesRevision ?? 1) < 11 || state.hexer.pendingEncounter || !canInflictCurse(state)) return null;
  const encounter = commitEncounter(state, { bag, target }, historyRecorder, chapter);
  if (encounter) state.itemDiscovery.curseReceived = true;
  return encounter;
}

function commitEncounter(state: GameState, { bag: bagRng, target: targetRng }: Pick<HexerRandomSources, 'bag' | 'target'>,
  historyRecorder?: HexerHistoryRecorder, chapter?: number): HexerEncounter | null {
  const bagRefilledBeforeDraw = !state.hexer.curseBag.length;
  if (bagRefilledBeforeDraw)
    state.hexer.curseBag = shuffledCurses(bagRng, state.hexer.lastInflictedCurse);
  const bagBefore = [...state.hexer.curseBag];
  const manifestation = manifestationDestination(state);
  let curse: HexerCurseType;
  let die: CollectibleDie;
  let displacedDieId: number | null = null;
  let previousLevel = 0;
  let kind: HexerEncounter['kind'];

  if (manifestation) {
    curse = state.hexer.curseBag[0];
    die = createCollectibleDie(state.diceInventory.nextDieId++, curse, 1);
    state.diceInventory.instances[die.id] = die;
    if (manifestation.displaced && manifestation.storageSlot !== null) {
      displacedDieId = manifestation.displaced.id;
      state.diceInventory.storage[manifestation.storageSlot] = displacedDieId;
    }
    state.diceInventory.roster[manifestation.rosterSlot] = die.id;
    state.dieRoundState[die.id] = initialDieRoundRuntime(die);
    kind = 'manifestation';
  } else {
    const choices = state.hexer.curseBag.map(item => ({ curse: item, candidates: afflictionCandidates(state, item) }))
      .filter(item => item.candidates.length > 0);
    const selection = chapter && state.hexer.curseBag.length === HEXER_CURSES.length
      ? choices.find(item => item.curse !== state.hexer.lastInflictedCurse) ?? choices[0] : choices[0];
    if (!selection) return null;
    curse = selection.curse;
    die = selection.candidates[randomIndex(targetRng, selection.candidates.length)];
    const existing = effectOf(die, curse);
    previousLevel = existing?.level ?? 0;
    if (existing) existing.level++;
    else die.effects.push(createDieEffect(die.id, curse, 1));
    reconcileDieRankPool(die);
    state.dieRoundState[die.id] = normalizeDieRoundRuntime(die, state.dieRoundState[die.id]);
    kind = 'affliction';
  }

  const bagRefilledAfterDraw = consumeCurse(state, bagRng, curse);
  syncActiveDiceProjection(state);
  assertDiceInventory(state.diceInventory, state.encounterDice);
  const resultingLevel = effectOf(die, curse)!.level;
  const encounterCount = state.hexer.encounterCount + 1;
  const baseChanceBeforeReset = state.hexer.accumulatedBaseChanceBps;
  const dialogue = hexerDialogue(encounterCount, kind);
  const remark = chapter && (state.rulesRevision ?? 1) >= 15 && chapterHexerRemark(state, chapter, encounterCount);
  if (remark) {
    dialogue.firstLine = remark[0];
    if (kind === 'manifestation') dialogue.secondLine = remark[1];
  }
  const ordinal = state.hexer.nextEncounterId++;
  const encounter: HexerEncounter = {
    id: chapter ? `${state.seed}/${chapter}/hexer` : `hexer:${ordinal}`,
    ...(chapter && { chapter }),
    round: state.round,
    attempt: state.roundAttemptNumber,
    encounterCount,
    kind,
    curse,
    dieId: die.id,
    targetDieId: kind === 'affliction' ? die.id : null,
    displacedDieId,
    previousLevel,
    resultingLevel,
    valuation: dieValuationBreakdown(die, state.rulesRevision ?? 1).total,
    firstLine: dialogue.firstLine,
    secondLine: dialogue.secondLine,
    dialogueId: dialogue.id,
    presentationPending: true,
  };
  state.hexer.encounterCount = encounterCount;
  state.hexer.pendingEncounter = encounter;
  if (!chapter) {
    state.hexer.accumulatedBaseChanceBps = 0;
    state.hexer.cooldownRemaining = HEXER_CONFIG.protectedRounds;
  }
  record(state, { kind, curse, dieId: die.id, targetDieId: die.id,
    displacedDieId: displacedDieId ?? undefined,
    ...(displacedDieId !== null && manifestation && manifestation.storageSlot !== null
      ? { displacedDestination: { area: 'storage' as const, index: manifestation.storageSlot } } : {}),
    previousLevel, resultingLevel, bagBefore, bagAfter: [...state.hexer.curseBag],
    bagRefilledBeforeDraw, bagRefilledAfterDraw, encounterCount,
    ...(chapter ? { chapter, character: 'hexer' as const, encounterId: encounter.id } : {
      committedHandPlayCount: state.roundPlayCount, baseChanceBps: baseChanceBeforeReset,
      accumulatedBaseChanceAfter: 0, cooldownBefore: 0, cooldownAfter: HEXER_CONFIG.protectedRounds }) }, historyRecorder);
  return encounter;
}

export interface HexerRoundResult {
  processed: boolean;
  encounter: HexerEncounter | null;
  reason: 'inactive' | 'duplicate' | 'cooldown' | 'inferno_deferred' | 'chance_miss' | 'no_legal_target' | 'encounter';
}

/** Processes one successfully cleared Round after Inferno and before the next post-Round destination. */
export function processHexerRound(state: GameState, random: RandomSource | HexerRandomSources, actualInfernoDeal: boolean,
  historyRecorder?: HexerHistoryRecorder): HexerRoundResult {
  const sources = hexerSources(random);
  if ((state.rulesRevision ?? 1) >= 11 || !state.hexer.activated) return { processed: false, encounter: null, reason: 'inactive' };
  const roundKey = hexerRoundKey(state);
  if (state.hexer.lastProcessedRoundKey === roundKey)
    return { processed: false, encounter: state.hexer.pendingEncounter, reason: 'duplicate' };
  state.hexer.lastProcessedRoundKey = roundKey;

  if (state.hexer.cooldownRemaining > 0) {
    const before = state.hexer.cooldownRemaining;
    state.hexer.cooldownRemaining--;
    record(state, { kind: 'cooldown_advanced', cooldownBefore: before,
      cooldownAfter: state.hexer.cooldownRemaining, committedHandPlayCount: state.roundPlayCount,
      reason: actualInfernoDeal ? 'inferno_deal' : 'protected_round' }, historyRecorder);
    return { processed: true, encounter: null, reason: 'cooldown' };
  }
  const performanceBonusBps = Math.max(0, HEXER_CONFIG.performanceHandThreshold - state.roundPlayCount)
    * HEXER_CONFIG.performanceBonusPerMissingHandBps;
  const finalChanceBps = Math.min(HEXER_CONFIG.maximumChanceBps,
    state.hexer.accumulatedBaseChanceBps + performanceBonusBps);
  if (actualInfernoDeal) {
    record(state, { kind: 'deferred', reason: 'inferno_deal', baseChanceBps: state.hexer.accumulatedBaseChanceBps,
      performanceBonusBps, finalChanceBps, committedHandPlayCount: state.roundPlayCount,
      accumulatedBaseChanceAfter: state.hexer.accumulatedBaseChanceBps,
      bagBefore: [...state.hexer.curseBag], bagAfter: [...state.hexer.curseBag] }, historyRecorder);
    return { processed: true, encounter: null, reason: 'inferno_deferred' };
  }

  const rngOutcome = sources.check.next();
  if (!Number.isFinite(rngOutcome) || rngOutcome < 0 || rngOutcome >= 1)
    throw new Error('RNG must return a number in [0, 1).');
  const success = rngOutcome < finalChanceBps / HEXER_CONFIG.maximumChanceBps;
  const accumulatedBaseChanceAfter = success ? state.hexer.accumulatedBaseChanceBps : Math.min(HEXER_CONFIG.maximumChanceBps,
    state.hexer.accumulatedBaseChanceBps + HEXER_CONFIG.baseChanceIncrementBps);
  record(state, { kind: 'check', baseChanceBps: state.hexer.accumulatedBaseChanceBps,
    performanceBonusBps, finalChanceBps, rngOutcome, success,
    committedHandPlayCount: state.roundPlayCount, accumulatedBaseChanceAfter }, historyRecorder);
  if (!success) {
    state.hexer.accumulatedBaseChanceBps = accumulatedBaseChanceAfter;
    return { processed: true, encounter: null, reason: 'chance_miss' };
  }
  const encounter = commitEncounter(state, sources, historyRecorder);
  if (!encounter) {
    record(state, { kind: 'deferred', reason: 'no_legal_target', baseChanceBps: state.hexer.accumulatedBaseChanceBps,
      performanceBonusBps, finalChanceBps, committedHandPlayCount: state.roundPlayCount,
      accumulatedBaseChanceAfter: state.hexer.accumulatedBaseChanceBps,
      bagBefore: [...state.hexer.curseBag], bagAfter: [...state.hexer.curseBag] }, historyRecorder);
    return { processed: true, encounter: null, reason: 'no_legal_target' };
  }
  state.itemDiscovery.curseReceived = true;
  return { processed: true, encounter, reason: 'encounter' };
}

export function hexerCurseName(curse: HexerCurseType): string {
  return SPECIAL_DICE[curse].name;
}

/** Reveal-only copy: drawbacks remain accurate while secret benefits stay in ordinary details. */
export function hexerDrawbackDescription(die: CollectibleDie, contract=false): string {
  const effects = die.effects.filter(effect => HEXER_CURSES.includes(effect.type as HexerCurseType));
  const lines: string[] = [];
  for (const effect of effects) {
    if (effect.type === 'jealous') lines.push('Required in every manual Hand while available. Automatic Free Plays are exempt.');
    else if (effect.type === 'brittle')
      lines.push('Breaks after being played once, rendering it unusable until the end of the Round.');
    else if (effect.type === 'greedy')
      lines.push(`Consumes ${effect.level} Gold whenever played, if available.`);
    else if (effect.type === 'hollow') lines.push('Contributes no natural scoring pips.');
  }
  const pandora = effectOf(die, 'pandora');
  const diminished = effectOf(die, 'diminished');
  if (pandora || diminished) {
    const ranks = availableRanks(die);
    const contiguous = ranks.every((rank, index) => index === 0 || rank === ranks[index - 1] + 1);
    const range = contiguous && ranks.length > 1 ? `ranks ${ranks[0]} through ${ranks.at(-1)}`
      : ranks.length === 1 ? `rank ${ranks[0]}` : `ranks ${ranks.join(', ')}`;
    lines.push(`${diminished ? 'Can only roll' : 'Can roll any of'} ${range}.`);
  }
  if(contract)return lines.join('\n\n');
  return `${lines.join('\n\n')}\n\nThis die cannot be removed from the Roster.`;
}
