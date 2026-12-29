import { validateLesson,type Lesson } from './teaching';
import { applyNpcInteraction } from './npcProgression';
import { cartelBehavior, cartelError, cartelQuote, validateCartel, type Contract } from './cartel';
import { adjustedFavor, favorValue, validFavor, type Favor } from './relationships';
import { questGreeting } from './encounterDialogue';
import { ALL_HAND_IDS } from './hands';
import { hunterBehavior, hunterReward, heldPelts, type Hunt } from './hunter';
import { collectorBehavior, collectionDecisionError, collectionQuote, validateCollection, type CollectionRequest } from './collector';
import { quoteDieDisposal } from './dieManagement';
import { assignWindow,contractGold } from './assignment';
import { caravanPayment } from './cargoEconomy';
import { assertDelivery, availableCargoSlots, cargoSnapshot, caravanBehavior, type Delivery } from './caravan';
import { chapterNumberForRound, firstRoundOfChapter } from './chapters';
import type { Resolver } from './effects';
import { canInflictCurse } from './hexer';
import { characters, ordinaryCharacters, chapterCharacters, isQuestIssuer, type ChapterCharacter, type OrdinaryCharacter } from './characters';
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
  arrival?: number;
  curse?: {dieId:number;type:import('./types').HexerCurseType;level:number;cost:number};
  id: string; rewind?: number; character: ChapterCharacter; chapter: number; stage: QuestStage;
  terms: QuestTerms; allowance: ItemRewardRequest['allowance']; progress: Record<string, number>;
  cartel?:Contract; lesson?:Lesson; hunt?: Hunt; collection?: CollectionRequest; delivery?: Delivery; data?: JsonData; failure?: string;
  continuation?: ItemRewardRequest['continuation'];
  settlementGold?: number;
  settlement?: { id: string; outcome: QuestOutcome; gold: number };
}
export interface QuestJournal {
  opportunities: number[];
  contracts: Quest[];
  favor: Favor;
  excluded: OrdinaryCharacter[];
}
export type QuestAction =
  | { type: 'ACK_LESSON' | 'SHOW_QUEST_OFFER' | 'ACCEPT_QUEST' | 'DECLINE_QUEST' | 'SETTLE_QUEST' | 'REFUSE_QUEST' | 'REVIEW_HANDOVER' | 'REVIEW_REFUSAL' | 'CANCEL_QUEST_DECISION' | 'SELECT_SPECIMEN'; questId: string; rewind?: number; epoch?: number; all?:true; dieId?: number };

export function questCommand(q: Quest, type: QuestAction['type']): QuestAction {
  const epoch = q.cartel?.review?.epoch ?? q.cartel?.epoch ?? q.collection?.review?.epoch ?? q.delivery?.epoch;
  return { type, questId: q.id, ...(q.rewind && {rewind:q.rewind}), ...(epoch !== undefined && {epoch}) };
}

export interface QuestBehavior {
  eligible?(state: GameState): boolean;
  generate(state: GameState, random: { parameters: RandomSource; difficulty: RandomSource }, favor: number):
    { terms: QuestTerms; progress?: Quest['progress']; data?: JsonData; cartel?:Contract; lesson?:Lesson; hunt?: Hunt; delivery?: Delivery; collection?: CollectionRequest; allowance?: Quest['allowance'] };
  /** Pure projection of objectives derived from mutable game state, including the Roster and Storage. */
  measure?(state: Readonly<GameState>, quest: Readonly<Quest>): Quest['progress'];
  observe?(state: GameState, quest: Quest, event: QuestEvent, random: RandomSource): void;
  accepted?(state: GameState, quest: Quest): void;
  settled?(state: GameState, quest: Quest): void;
  prepareSettlement?(state: GameState, quest: Quest): void;
  compensation?(state: GameState, quest: Quest, success: boolean): number;
}
interface ImmediateEncounterBehavior extends Partial<QuestBehavior> {
  eligible?(state: GameState): boolean;
  resolve(resolver: Resolver, chapter: number): void;
}
export type QuestRegistry = Partial<Record<OrdinaryCharacter, QuestBehavior>>
  & Partial<Record<Exclude<ChapterCharacter, OrdinaryCharacter>, ImmediateEncounterBehavior>>;
// Register only finished, versioned gameplay here. The development harness supplies its own registry.
const emptyRegistry: Readonly<QuestRegistry> = Object.freeze({});
import {teacher} from './teaching';
export function liveQuestRegistry(revision: RulesRevision = 1): Readonly<QuestRegistry> {
  if (revision >= 11) return { ...(revision>=21 && {cartel:cartelBehavior}), ...(revision>=19 && {pilgrim:teacher}), caravan: caravanBehavior, collector: collectorBehavior, hunter: hunterBehavior,
    hexer: { eligible: canInflictCurse, resolve: (resolver, chapter) => resolver.openChapterHexer(chapter) } };
  if (revision >= 10) return { caravan: caravanBehavior, collector: collectorBehavior, hunter: hunterBehavior };
  if (revision >= 7) return { caravan: caravanBehavior, collector: collectorBehavior };
  return revision >= 5 ? { caravan: caravanBehavior } : emptyRegistry;
}
export const emptyQuestJournal = (): QuestJournal => ({ opportunities: [], contracts: [], favor: {}, excluded: [] });
const terminal = (stage: QuestStage) => ['declined', 'refused', 'unsuccessful', 'completed'].includes(stage);
export function currentQuest(state: Pick<GameState, 'quests'>) {
  const last = state.quests?.contracts.at(-1);
  return last && !terminal(last.stage) ? last : undefined;
}
// Historical inspection fixtures used the Cartel identity without a shipment.
export const mandatoryQuest = (q: Quest) =>
  q.character==="hexer" || (!!q.arrival && !!q.cartel) || ordinaryCharacters[q.character].mandatory || (q.character === 'cartel' && !q.cartel);
export function questComplete(q: Quest) {
  return !q.failure && q.terms.requirements.every(r => (q.progress[r.id] ?? 0) >= r.required);
}
export function questRandom(seed: string, chapter: number, domain: string, ...address: (number | string)[]) {
  return addressedRng(seed, 'quest.' + domain, chapter, ...address);
}

function chooseCharacter(pool: ChapterCharacter[], rng: RandomSource, revision: number): ChapterCharacter {
  if (revision >= 11) {
    const weight = (id: ChapterCharacter) => questRarityWeights[chapterCharacters[id].rarity];
    let ticket = rng.next() * pool.reduce((sum, id) => sum + weight(id), 0);
    return pool.find(id => (ticket -= weight(id)) < 0)!;
  }
  const tiers = (Object.keys(questRarityWeights) as (keyof typeof questRarityWeights)[]).filter(t => pool.some(id => chapterCharacters[id].rarity === t));
  let ticket = rng.next() * tiers.reduce((sum, tier) => sum + questRarityWeights[tier], 0);
  const tier = tiers.find(t => (ticket -= questRarityWeights[t]) < 0)!;
  const candidates = pool.filter(id => chapterCharacters[id].rarity === tier);
  return candidates[randomIndex(rng, candidates.length)];
}

// Reserve at Chapter entry, before the opening Camp and its spending decisions.
// Timing, fallback order and assignment have independent random addresses.
export function reservePresenters(s:GameState,ch:number) {
  const plan=s.chapterPlans[ch];
  if((s.rulesRevision??1)<28||ch<3||s.runMode!=='normal'||!plan||plan.presenterOrder)return;
  const registry=liveQuestRegistry(28);
  const opening={...s,round:firstRoundOfChapter(ch)};
  const pool=(Object.keys(chapterCharacters) as ChapterCharacter[]).filter(id=>
    registry[id] && chapterCharacters[id].chapter<=ch && (registry[id]?.eligible?.(opening)??true) && !(id!=='hexer' && s.quests?.excluded.includes(id)));
  const last=s.quests?.contracts.at(-1);
  const previous=last?.chapter===ch-1?last.character:undefined;
  const order:ChapterCharacter[]=[];
  while(pool.length){
    const pick=chooseCharacter(pool,order.length?questRandom(s.seed,ch,'reserve',order.length):questRandom(s.seed,ch,'character'),28);
    pool.splice(pool.indexOf(pick),1);
    order.push(pick);
  }
  if(previous && order.includes(previous))order.push(...order.splice(order.indexOf(previous),1));
  plan.presenterOrder=order;
}
// A compulsory shipment must never strand a player in Make Room.
function canReceive(s:GameState,ch:number,registry:QuestRegistry){
  const free=availableCargoSlots(s.diceInventory);
  if(free>=4)return true;
  const need=registry.cartel!.generate(s,{parameters:questRandom(s.seed,ch,'parameters','cartel'),difficulty:questRandom(s.seed,ch,'difficulty','cartel')},s.quests?.favor.cartel??0).cartel!.shipment.length-free;
  if(need<=0)return true;
  const bag=s.diceInventory;
  return bag.roster.some(keep=>keep!==null&&[...bag.storage,...bag.roster].filter((id):id is number=>id!==null&&id!==keep)
    .map(id=>quoteDieDisposal(bag.instances[id],s.gold,28).value).sort((x,y)=>y-x).slice(0,need)
    .reduce((gold,value)=>gold+value,s.gold)>=0);
}
export function duePresenter(s:GameState,round:number,registry=liveQuestRegistry(28)){
  const ch=chapterNumberForRound(round),leg=round-firstRoundOfChapter(ch)+1;
  if((s.rulesRevision??1)<28||s.runMode!=='normal'||s.participant||ch<3||leg>3||
    currentQuest(s)||s.quests?.opportunities.includes(ch)||
    addressedRng(s.seed,'study.arrival',ch,leg).next()>=[.6,.75,1][leg-1])return;
  const at={...s,round};
  return s.chapterPlans[ch]?.presenterOrder?.find(id=>registry[id] && (id!=='cartel'||canReceive(at,ch,registry)) &&
    (id==='hexer'||!s.quests?.excluded.includes(id)) && (registry[id]?.eligible?.(at)??true));
}

export function selectChapterCharacter(state: GameState, chapter: number, registry: QuestRegistry, resuming=false): ChapterCharacter | undefined {
  const revision = state.rulesRevision ?? 1;
  if(revision>=28){
    const chosen=duePresenter(state,state.round,registry);
    if(chosen)(state.quests??=emptyQuestJournal()).opportunities.push(chapter);
    return chosen;
  }
  if (chapter < (revision===27?3:2) || revision < 4 || state.runMode !== 'normal' || currentQuest(state)
    || (!resuming && state.presentedChapters.includes(chapter)) || state.quests?.opportunities.includes(chapter)) return;
  const pool = (Object.keys(chapterCharacters) as ChapterCharacter[]).filter(id => registry[id]
    && chapterCharacters[id].chapter <= chapter
    && !(id === 'collector' && chapter === 2 && revision < 8)
    && (id === 'hexer' ? revision >= 11 : !state.quests?.excluded.includes(id))
    && (registry[id]?.eligible?.(state) ?? true));
  if (!pool.length) return;
  const journal = state.quests ??= emptyQuestJournal();
  journal.opportunities.push(chapter);
  if (revision < 20 && !probabilityCheck(questRandom(state.seed, chapter, 'opportunity'), encounterChance(chapter))) return;
  const selected = chooseCharacter(pool, questRandom(state.seed, chapter, 'character'), revision);
  // A displaced opening can still deliver physical goods or review inventory.
  // Never shorten a lesson, hunt or authored one-off encounter.
  if (revision===27 && state.round%6===2 && !['caravan','cartel','collector'].includes(selected)) return;
  // Keep the original mandatory encounter draw and every non-repeat intact.
  const previous = journal.contracts.at(-1);
  if (revision < 23 || previous?.chapter !== chapter - 1 || previous.character !== selected) return selected;
  const alternatives = pool.filter(id => id !== selected && isQuestIssuer(id) &&
    (revision!==27 || state.round%6!==2 || ['caravan','cartel','collector'].includes(id)));
  return alternatives.length
    ? chooseCharacter(alternatives, questRandom(state.seed, chapter, 'alternate-presenter'), revision)
    : selected;
}

export function createChapterQuest(state: GameState, chapter: number, character: OrdinaryCharacter, registry: QuestRegistry): Quest {
  const journal = state.quests!;
  const favor = favorValue(journal.favor,character);
  const draft = registry[character]!.generate(state, { parameters: questRandom(state.seed, chapter, 'parameters', character),
    difficulty: questRandom(state.seed, chapter, 'difficulty', character) }, favor);
  const quest: Quest = { ...structuredClone(draft), ...(state.chapterOpening?.rewinds && {rewind:state.chapterOpening.rewinds}), progress: structuredClone(draft.progress ?? {}),
    chapter, character, id: state.seed + '/' + chapter + '/' + character, stage: 'encounter', allowance: draft.allowance ?? questAllowance(draft.terms.highRisk, favor) };
  if ((state.rulesRevision ?? 1) >= 15 && quest.terms.dialogue?.length && (quest.delivery || quest.collection || quest.hunt)) {
    const greeting = questGreeting(state, quest, favor);
    if (greeting) quest.terms.dialogue[0] = greeting;
  }
  if((state.rulesRevision??1)>=28)assignWindow(quest,state.round,state.rulesRevision);
  validateContract(quest);
  journal.contracts.push(quest);
  return quest;
}
/** Quest-only preview for development seeds. Gameplay dispatches the selected interaction directly. */
export function offerChapterQuest(state: GameState, chapter: number, registry: QuestRegistry) {
  const id = selectChapterCharacter(state, chapter, registry);
  if (id && isQuestIssuer(id)) return createChapterQuest(state, chapter, id, registry);
}
export function failQuestObjective(quest: Quest, reason: string): boolean {
  if (quest.stage !== 'active') return false;
  quest.failure ??= reason;
  quest.stage = 'failed';
  return true;
}

export function observeQuest(state: GameState, registry: QuestRegistry, event: QuestEvent) {
  const quest = currentQuest(state);
  if (!quest || (quest.stage !== 'active' && quest.stage !== 'failed')) return;
  const priorFailure = quest.failure;
  registry[quest.character]?.observe?.(state, quest, event,
    questRandom(state.seed, quest.chapter, 'event', quest.character, event, state.round, state.roundAttemptNumber));
  quest.failure = priorFailure ?? quest.failure;
  if (!quest.failure && event === 'bust' && (quest.terms.failOnBust ?? quest.terms.highRisk)) quest.failure = quest.terms.highRisk ? 'Busted during a High Risk Quest.' : 'Busted during the Quest.';
  if (quest.failure) failQuestObjective(quest, quest.failure);
}
export function isQuestAction(action: { type: string }): action is QuestAction {
  return ['ACK_LESSON','SHOW_QUEST_OFFER','ACCEPT_QUEST','DECLINE_QUEST','SETTLE_QUEST','REFUSE_QUEST','REVIEW_HANDOVER','REVIEW_REFUSAL','CANCEL_QUEST_DECISION','SELECT_SPECIMEN'].includes(action.type);
}
function sameCargoSnapshot(a: ReturnType<typeof cargoSnapshot>, b: ReturnType<typeof cargoSnapshot>) {
  return a.totalLevels === b.totalLevels && a.value === b.value && a.dice.length === b.dice.length && a.dice.every((d,i) => {
    const other = b.dice[i];
    return d.id === other.id && d.slot === other.slot && d.index === other.index && d.effects.length === other.effects.length
      && d.effects.every((e,j) => e.type === other.effects[j].type && e.level === other.effects[j].level);
  });
}
export function questActionError(state: GameState, action: QuestAction): string | null {
  const quest = currentQuest(state);
  if (state.phase !== 'quest' || !quest || action.rewind !== quest.rewind || action.questId !== quest.id) return 'This Quest decision has expired.';
  if(action.type==='ACK_LESSON'||quest.lesson?.pending)return action.type==='ACK_LESSON'&&quest.lesson?.pending?null:'Lesson is not pending.';
  if((quest.lesson||quest.curse)&&action.type==='REFUSE_QUEST')return 'Confirm the Quest outcome.';
  if (quest.cartel && quest.stage === 'settlement') return cartelError(state, quest, action);
  if (quest.collection && quest.stage === 'settlement') return collectionDecisionError(state, quest, action);
  if (quest.hunt && action.type === 'REFUSE_QUEST') return 'Confirm delivery to finish the Hunt.';
  if (action.type === 'SELECT_SPECIMEN') return 'No collection selection is available.';
  const d = quest.delivery;
  const shipment=quest.cartel??d;
  if (action.epoch !== shipment?.epoch) return 'This Quest decision has expired.';
  if (action.type === 'CANCEL_QUEST_DECISION') return shipment && ((quest.stage === 'offer' && shipment.room) || (quest.stage === 'settlement' && d?.decision)) ? null : 'No decision to cancel.';
  if (action.type === 'REVIEW_HANDOVER' || action.type === 'REVIEW_REFUSAL') {
    if (!d?.quote || quest.stage !== 'settlement' || d.decision || !d.quote.physicalDice) return 'No Cargo decision is available.';
    return null;
  }
  if (d && quest.stage === 'settlement') {
    if (!d.quote || !sameCargoSnapshot(d.quote, cargoSnapshot(state)) || quest.settlementGold !== (quest.arrival?contractGold(quest,d.quote.levels,questComplete(quest)):caravanPayment(d.quote.totalLevels, questComplete(quest), state.rulesRevision ?? 1))) return 'Cargo ownership or compensation has changed.';
    if (action.type === 'REFUSE_QUEST' && (!d.quote.physicalDice || d.decision !== 'keep')) return 'Confirm keeping the Cargo first.';
    if (action.type === 'SETTLE_QUEST' && d.quote.physicalDice && d.decision !== 'handover') return 'Review the Cargo handover first.';
  }
  if (action.type === 'SHOW_QUEST_OFFER') return quest.stage === 'encounter' ? null : 'The encounter has already advanced.';
  if (action.type === 'ACCEPT_QUEST' || action.type === 'DECLINE_QUEST') {
    if (quest.stage !== 'offer') return 'This offer is no longer pending.';
    if (shipment?.room && action.type === 'ACCEPT_QUEST' && availableCargoSlots(state.diceInventory) < shipment.shipment.length) return 'More free Dice slots are required.';
    return action.type === 'DECLINE_QUEST' && mandatoryQuest(quest) ? 'This encounter is mandatory.' : null;
  }
  return quest.stage === 'settlement' && !quest.settlement ? null : 'This settlement is no longer pending.';
}
export function commitQuestSettlement(state: GameState, q: Quest, refuse: boolean) {
  if (q.stage !== 'settlement' || q.settlement) throw new Error('Quest already settled.');
  if(q.cartel){
    const quote=cartelQuote(q);
    q.progress=refuse?{}:quote.levels;
    q.settlementGold=refuse?0:quote.gold;
  }
  const collection = q.collection && collectionQuote(q);
  const success = collection ? collection.complete : questComplete(q);
  if (collection) {
    q.settlementGold = refuse ? 0 : collection.gold;
    q.progress = { [q.collection!.type]: refuse ? 0 : collection.levels };
  }
  const hunt = q.hunt;
  const reward = hunt ? hunterReward(heldPelts(state), hunt.favored) : undefined;
  if (hunt && reward) {
    hunt.delivered = heldPelts(state);
    q.settlementGold = q.arrival?20*hunt.delivered:reward.gold;
    if (!q.arrival&&reward.selections) q.allowance = reward.selections;
  }
  const outcome = refuse ? 'refused' : success ? 'completed' : 'unsuccessful';
  const gold = refuse ? 0 : q.settlementGold!;
  if (!Number.isSafeInteger(gold) || gold < 0) throw new Error('Invalid Quest compensation.');
  q.settlement = { id: q.id + '/settled', outcome, gold };
  q.stage = outcome === 'completed' && (q.arrival || !reward || reward.selections > 0) ? 'rewards' : outcome;
  const favor = state.quests!.favor;
  let change = reward?.favor ?? (refuse ? -3 : success ? 1 : -1);
  if (q.collection) {
    const owned = q.collection.review!.dice.reduce((sum, die) => sum + die.level, 0);
    change = Number(success);
    if (refuse) change = owned === 0 ? 0 : owned >= q.terms.requirements[0].required ? -2 : -1;
  }
  // The contract guards the whole settlement. Do not add a second meeting to memory.
  if ((state.rulesRevision ?? 1) >= 17 && (hunt?.delivered ?? 0) >= 4) {
    const receipt = {sequence: (state.npcProgression.last?.sequence ?? 0) + 1, chapter: q.chapter,
      source: 'pelt-delivery', target: 'Hunter', growth: 1} as const;
    if (!applyNpcInteraction(state, receipt, 'Hunter')) throw Error('Invalid Hunter settlement');
  }
  if(!q.lesson&&!q.cartel?.surrendered)favor[q.character] = adjustedFavor(favorValue(favor,q.character),change);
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
  if (q.hunt) {
    const h = q.hunt;
    const validRound = (r: number) => Number.isInteger(r) && chapterNumberForRound(r) === q.chapter;
    if (q.character !== 'hunter' || typeof h.favored !== 'boolean' || !h.captures || Array.isArray(h.captures)
      || !Object.entries(h.captures).every(([r, hand]) => validRound(Number(r)) && hand !== undefined && ALL_HAND_IDS.includes(hand))
      || (h.pendingRound !== undefined && (q.stage !== 'active' || !h.captures[h.pendingRound]))
      || (h.delivered !== undefined && (!whole(h.delivered) || h.delivered > 6))) throw new Error('Invalid Hunter contract.');
  }
  assertDelivery(q);
  validateLesson(q);
  validateCollection(q);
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
  const known = (id: string) => ((state.rulesRevision??1)>=28&&id==='hexer')||Object.hasOwn(ordinaryCharacters, id);
  if (!Array.isArray(j.opportunities) || new Set(j.opportunities).size !== j.opportunities.length
    || !j.opportunities.every(n => Number.isSafeInteger(n) && n >= 2) || !Array.isArray(j.contracts)
    || !Array.isArray(j.excluded) || !j.excluded.every(known)
    || new Set(j.excluded).size !== j.excluded.length || !j.favor || Array.isArray(j.favor) || !Object.entries(j.favor).every(([id, n]) => (known(id) || id === 'merchant' || id === 'police') && validFavor(n)))
    throw new Error('Invalid Quest journal.');
  const stages: QuestStage[] = ['encounter', 'offer', 'active', 'failed', 'settlement', 'rewards', 'completed', 'unsuccessful', 'refused', 'declined'];
  if (new Set(j.contracts.map(q => q.chapter)).size !== j.contracts.length) throw new Error('Duplicate Quest opportunity.');
  for (const q of j.contracts) {
    if ((q.hunt && ((state.rulesRevision ?? 1) < 10 || q.character !== 'hunter')) || (q.collection && (state.rulesRevision ?? 1) < 7) || (q.delivery && (state.rulesRevision ?? 1) < 5) || !known(q.character) || !j.opportunities.includes(q.chapter) || q.id !== state.seed + '/' + q.chapter + '/' + q.character
      || !stages.includes(q.stage) || ![1, 2, 3].includes(q.allowance)
      || (q !== j.contracts.at(-1) && !terminal(q.stage))) throw new Error('Invalid saved Quest identity or stage.');
    if((state.rulesRevision??1)<28&&(q.arrival!==undefined||q.curse))throw Error('Incompatible assignment revision');
    if((state.rulesRevision??1)>=28&&(![1,2,3].includes(q.arrival!)||q.allowance!==1||!!q.curse!==(q.character==='hexer')||
      (q.curse&&(!Number.isSafeInteger(q.curse.cost)||q.curse.cost<0||q.terms.expectedGold!==2*q.curse.cost))))throw Error('Invalid final Camp assignment');
    validateContract(q);
    validateCartel(state,q);
    if (q.lesson?.assistance && state.npcProgression.education?.[q.lesson.hand]?.chapter !== q.chapter)
      throw Error('Missing learned Hand.');
  }
  const q = currentQuest(state);
  const p = state.prey;
  if (p && ((state.rulesRevision ?? 1) < 10 || !Number.isSafeInteger(p.step) || p.step < 0
    || (p.hand !== null && !ALL_HAND_IDS.includes(p.hand)) || typeof p.captured !== 'boolean'
    || (state.phase === 'round' && (!q?.hunt || p.round !== state.round ||
      p.captured !== !!q.hunt.captures[p.round] || p.captured && q.hunt.captures[p.round] !== p.hand)))) {
    throw new Error('Invalid saved PREY.');
  }
  if (q?.hunt?.pendingRound !== undefined && (q.hunt.pendingRound !== state.round || !q.hunt.captures[state.round]))
    throw new Error('Invalid pending Pelt.');
  const reward = state.specialOffer?.reward;
  // Opening dialogue leads directly to the first Round. Only settlement resumes a payout or Camp.
  const hasQuestDestination = q?.lesson?.pending ? !!state.roundSummary : q?.stage === 'settlement'
    ? (q.continuation === 'postRound' ? !!state.roundSummary : !!state.shop)
    : q && (state.round === firstRoundOfChapter(q.chapter) ||
      ((state.rulesRevision??1)>=28 && state.round===firstRoundOfChapter(q.chapter)+q.arrival!-1) ||
      (state.rulesRevision===27 && state.chapterPlans[q.chapter]?.displacedOpening &&
       state.round===firstRoundOfChapter(q.chapter)+1));
  if ((state.phase === 'quest' && (!hasQuestDestination || q?.chapter !== chapterNumberForRound(state.round)))
    || (state.phase === 'quest') !== (!!q && (!!q.lesson?.pending||['offer','encounter','settlement'].includes(q.stage)))
    || (q?.stage === 'rewards' || state.specialOffer?.reward?.settlementId !== undefined)
      && (!q?.settlement || q.stage !== 'rewards' || reward?.settlementId !== q.settlement.id
        || state.phase !== 'specialOffer' || reward.source !== 'quest' || reward.allowance !== q.allowance || reward.continuation !== q.continuation))
    throw new Error('Invalid Quest continuation.');
}
export const questName = (quest: Quest) => characters[quest.character][0];
