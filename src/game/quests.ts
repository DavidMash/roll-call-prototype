import { chapterNumberForRound } from './chapters';
import { characters, ordinaryCharacters, type OrdinaryCharacter } from './characters';
import type { RulesRevision } from './rulesRevision';
import { addressedRng, probabilityCheck, randomIndex } from './rng';
import type { GameState, ItemRewardRequest, RandomSource } from './types';

export const questChances = [[21, .9], [15, .8], [10, .7], [5, .55], [2, .4], [1, 0]] as const;
export const questRarityWeights = { common: 50, uncommon: 32, rare: 15, legendary: 3 } as const;
export const encounterChance = (chapter: number) => questChances.find(([first]) => chapter >= first)?.[1] ?? 0;
export const relationship = (favor: number) => favor >= 2 ? 'favored' : favor <= -2 ? 'distrusted' : 'neutral';
export function questAllowance(highRisk: boolean, favor: number): ItemRewardRequest['allowance'] {
  return (1 + Number(highRisk) + Number(relationship(favor) === 'favored')) as 1 | 2 | 3;
}

export type QuestStage = 'encounter' | 'offer' | 'active' | 'failed' | 'settlement' | 'rewards' | 'completed' | 'unsuccessful' | 'refused' | 'declined';
type QuestOutcome = 'completed' | 'unsuccessful' | 'refused';
export type QuestEvent = 'roundCleared' | 'bust' | 'retreat' | 'settlementDue';
type QuestScalar = null | boolean | number | string;
type QuestRow = Record<string, QuestScalar>;
type JsonData = Record<string, QuestScalar | QuestScalar[] | QuestRow | QuestRow[]>;
export interface QuestTerms {
  objective: string;
  requirements: { id: string; label: string; required: number }[];
  highRisk: boolean;
  failOnBust?: boolean;
  expectedGold: number;
  failureConditions: string[];
  settlementMode: 'confirm' | 'automatic';
  dialogue?: string[];
  settlementDialogue?: string[];
}
export interface Quest {
  id: string; character: OrdinaryCharacter; chapter: number; stage: QuestStage;
  terms: QuestTerms; allowance: ItemRewardRequest['allowance']; progress: Record<string, number>;
  data?: JsonData; failure?: string;
  continuation?: ItemRewardRequest['continuation'];
  settlementGold?: number;
  settlement?: { id: string; outcome: QuestOutcome; gold: number };
}
export interface QuestJournal {
  opportunities: number[];
  contracts: Quest[];
  favor: Partial<Record<OrdinaryCharacter, number>>;
  excluded: OrdinaryCharacter[];
}
export type QuestAction =
  | { type: 'SHOW_QUEST_OFFER' | 'ACCEPT_QUEST' | 'DECLINE_QUEST' | 'SETTLE_QUEST' | 'REFUSE_QUEST'; questId: string };

export interface QuestBehavior {
  eligible?(state: GameState): boolean;
  generate(state: GameState, random: { parameters: RandomSource; difficulty: RandomSource }, favor: number):
    { terms: QuestTerms; progress?: Quest['progress']; data?: JsonData };
  /** Pure projection of objectives derived from mutable game state, including the Roster and Storage. */
  measure?(state: Readonly<GameState>, quest: Readonly<Quest>): Quest['progress'];
  observe?(state: GameState, quest: Quest, event: QuestEvent, random: RandomSource): void;
  accepted?(state: GameState, quest: Quest): void;
  settled?(state: GameState, quest: Quest): void;
  compensation?(state: GameState, quest: Quest, success: boolean): number;
}
export type QuestRegistry = Partial<Record<OrdinaryCharacter, QuestBehavior>>;
// Register only finished, versioned gameplay here. The development harness supplies its own registry.
const emptyRegistry: Readonly<QuestRegistry> = Object.freeze({});
const liveRegistries: Partial<Record<RulesRevision, Readonly<QuestRegistry>>> = {};
export function liveQuestRegistry(revision: RulesRevision = 1): Readonly<QuestRegistry> {
  return liveRegistries[revision] ?? emptyRegistry;
}
export const emptyQuestJournal = (): QuestJournal => ({ opportunities: [], contracts: [], favor: {}, excluded: [] });
const terminal = (stage: QuestStage) => ['declined', 'refused', 'unsuccessful', 'completed'].includes(stage);
export function currentQuest(state: Pick<GameState, 'quests'>) {
  const last = state.quests?.contracts.at(-1);
  return last && !terminal(last.stage) ? last : undefined;
}
export function questComplete(q: Quest) {
  return !q.failure && q.terms.requirements.every(r => (q.progress[r.id] ?? 0) >= r.required);
}
export function questRandom(seed: string, chapter: number, domain: string, ...address: (number | string)[]) {
  return addressedRng(seed, 'quest.' + domain, chapter, ...address);
}

export function offerChapterQuest(state: GameState, chapter: number, registry: QuestRegistry): Quest | undefined {
  if (chapter < 2 || (state.rulesRevision ?? 1) < 4 || state.runMode !== 'normal' || currentQuest(state)
    || state.presentedChapters.includes(chapter) || state.quests?.opportunities.includes(chapter)) return;
  const pool = (Object.keys(ordinaryCharacters) as OrdinaryCharacter[]).filter(id => registry[id]
    && ordinaryCharacters[id].chapter <= chapter && !state.quests?.excluded.includes(id) && (registry[id]?.eligible?.(state) ?? true));
  if (!pool.length) return;
  const journal = state.quests ??= emptyQuestJournal();
  journal.opportunities.push(chapter);
  if (!probabilityCheck(questRandom(state.seed, chapter, 'opportunity'), encounterChance(chapter))) return;
  const tiers = (Object.keys(questRarityWeights) as (keyof typeof questRarityWeights)[]).filter(t => pool.some(id => ordinaryCharacters[id].rarity === t));
  const rng = questRandom(state.seed, chapter, 'character');
  let ticket = rng.next() * tiers.reduce((sum, tier) => sum + questRarityWeights[tier], 0);
  const tier = tiers.find(t => (ticket -= questRarityWeights[t]) < 0)!;
  const candidates = pool.filter(id => ordinaryCharacters[id].rarity === tier);
  const character = candidates[randomIndex(rng, candidates.length)];
  const favor = journal.favor[character] ?? 0;
  const draft = registry[character]!.generate(state, { parameters: questRandom(state.seed, chapter, 'parameters', character),
    difficulty: questRandom(state.seed, chapter, 'difficulty', character) }, favor);
  const quest: Quest = { ...structuredClone(draft), progress: structuredClone(draft.progress ?? {}),
    chapter, character, id: state.seed + '/' + chapter + '/' + character, stage: 'encounter', allowance: questAllowance(draft.terms.highRisk, favor) };
  validateContract(quest);
  journal.contracts.push(quest);
  return quest;
}
export function observeQuest(state: GameState, registry: QuestRegistry, event: QuestEvent) {
  const quest = currentQuest(state);
  if (!quest || (quest.stage !== 'active' && quest.stage !== 'failed')) return;
  const priorFailure = quest.failure;
  registry[quest.character]?.observe?.(state, quest, event,
    questRandom(state.seed, quest.chapter, 'event', quest.character, event, state.round, state.roundAttemptNumber));
  quest.failure = priorFailure ?? quest.failure;
  if (!quest.failure && event === 'bust' && (quest.terms.failOnBust ?? quest.terms.highRisk)) quest.failure = quest.terms.highRisk ? 'Busted during a High Risk Quest.' : 'Busted during the Quest.';
  if (quest.failure) quest.stage = 'failed';
}
export function isQuestAction(action: { type: string }): action is QuestAction {
  return ['SHOW_QUEST_OFFER','ACCEPT_QUEST','DECLINE_QUEST','SETTLE_QUEST','REFUSE_QUEST'].includes(action.type);
}
export function questActionError(state: GameState, action: QuestAction): string | null {
  const quest = currentQuest(state);
  if (state.phase !== 'quest' || !quest || action.questId !== quest.id) return 'This Quest decision has expired.';
  if (action.type === 'SHOW_QUEST_OFFER') return quest.stage === 'encounter' ? null : 'The encounter has already advanced.';
  if (action.type === 'ACCEPT_QUEST' || action.type === 'DECLINE_QUEST') {
    if (quest.stage !== 'offer') return 'This offer is no longer pending.';
    return action.type === 'DECLINE_QUEST' && ordinaryCharacters[quest.character].mandatory ? 'This encounter is mandatory.' : null;
  }
  return quest.stage === 'settlement' && !quest.settlement ? null : 'This settlement is no longer pending.';
}
export function commitQuestSettlement(state: GameState, q: Quest, refuse: boolean) {
  if (q.stage !== 'settlement' || q.settlement) throw new Error('Quest already settled.');
  const success = questComplete(q);
  const outcome = refuse ? 'refused' : success ? 'completed' : 'unsuccessful';
  const gold = refuse ? 0 : q.settlementGold!;
  if (!Number.isSafeInteger(gold) || gold < 0) throw new Error('Invalid Quest compensation.');
  q.settlement = { id: q.id + '/settled', outcome, gold };
  q.stage = outcome === 'completed' ? 'rewards' : outcome;
  const favor = state.quests!.favor;
  favor[q.character] = Math.min(3, Math.max(-3, (favor[q.character] ?? 0) + (refuse ? -3 : success ? 1 : -1)));
  return q.settlement;
}

function validateContract(q: Quest) {
  const whole = (n: unknown) => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0;
  const text = (s: unknown) => typeof s === 'string' && !!s.trim();
  const lines = (list: unknown) => Array.isArray(list) && list.every(text);
  const t = q.terms;
  if (!t || !text(t.objective) || !whole(t.expectedGold) || typeof t.highRisk !== 'boolean'
    || (t.failOnBust !== undefined && typeof t.failOnBust !== 'boolean') || !['automatic', 'confirm'].includes(t.settlementMode)
    || !lines(t.failureConditions) || [t.dialogue, t.settlementDialogue].some(d => d !== undefined && (!lines(d) || !d.length))
    || !Array.isArray(t.requirements) || !t.requirements.every(r => text(r.id) && text(r.label) && whole(r.required) && r.required > 0)
    || new Set(t.requirements.map(r => r.id)).size !== t.requirements.length
    || !q.progress || typeof q.progress !== 'object' || Array.isArray(q.progress) || !Object.values(q.progress).every(whole))
    throw new Error('Invalid Quest terms or progress.');
  const committed = ['rewards', 'completed', 'unsuccessful', 'refused'].includes(q.stage);
  if ((q.stage === 'settlement' || committed) !== (q.continuation !== undefined)
    || (q.continuation && !['openShop', 'resumeShop', 'postRound'].includes(q.continuation))
    || (q.stage === 'failed' && !q.failure) || ((q.stage === 'settlement' || committed) && !whole(q.settlementGold))
    || committed !== !!q.settlement || (q.settlement && (q.settlement.id !== q.id + '/settled'
      || q.settlement.outcome !== (q.stage === 'rewards' ? 'completed' : q.stage)
      || q.settlement.gold !== (q.stage === 'refused' ? 0 : q.settlementGold))))
    throw new Error('Invalid Quest settlement.');
}

export function assertQuestJournal(state: GameState) {
  const j = state.quests;
  if (!j) {
    if (state.phase === 'quest' || state.specialOffer?.reward?.settlementId) throw new Error('Missing Quest contract.');
    return;
  }
  const known = (id: string) => Object.hasOwn(ordinaryCharacters, id);
  if (!Array.isArray(j.opportunities) || new Set(j.opportunities).size !== j.opportunities.length
    || !j.opportunities.every(n => Number.isSafeInteger(n) && n >= 2) || !Array.isArray(j.contracts)
    || !Array.isArray(j.excluded) || !j.excluded.every(known)
    || new Set(j.excluded).size !== j.excluded.length || !j.favor || Array.isArray(j.favor) || !Object.entries(j.favor).every(([id, n]) => known(id) && Number.isInteger(n) && n >= -3 && n <= 3))
    throw new Error('Invalid Quest journal.');
  const stages: QuestStage[] = ['encounter', 'offer', 'active', 'failed', 'settlement', 'rewards', 'completed', 'unsuccessful', 'refused', 'declined'];
  if (new Set(j.contracts.map(q => q.chapter)).size !== j.contracts.length) throw new Error('Duplicate Quest opportunity.');
  for (const q of j.contracts) {
    if (!known(q.character) || !j.opportunities.includes(q.chapter) || q.id !== state.seed + '/' + q.chapter + '/' + q.character
      || !stages.includes(q.stage) || ![1, 2, 3].includes(q.allowance)
      || (q !== j.contracts.at(-1) && !terminal(q.stage))) throw new Error('Invalid saved Quest identity or stage.');
    validateContract(q);
  }
  const q = currentQuest(state);
  const reward = state.specialOffer?.reward;
  if ((state.phase === 'quest' && ((q?.continuation === 'postRound' ? !state.roundSummary : !state.shop) || q?.chapter !== chapterNumberForRound(state.round)))
    || (state.phase === 'quest') !== (!!q && ['offer','encounter','settlement'].includes(q.stage))
    || (q?.stage === 'rewards' || state.specialOffer?.reward?.settlementId !== undefined)
      && (!q?.settlement || q.stage !== 'rewards' || reward?.settlementId !== q.settlement.id
        || state.phase !== 'specialOffer' || reward.source !== 'quest' || reward.allowance !== q.allowance || reward.continuation !== q.continuation))
    throw new Error('Invalid Quest continuation.');
}
export const questName = (quest: Quest) => characters[quest.character][0];
