import {chapterNumberForRound} from './chapters';
import { reachedRoundGoal } from './participantScope';
import { effectiveEffects } from './specialDice';
import { availableHandIds, HANDS, rankedBenchWarmerHands } from './hands';
import { flameInstances } from './flames';
import { collectibleDieById, ownedDice, rosterDice } from './inventory';
import { effectMaximumLevel, rewindableCapacity, isCollectibleCursed } from './specialDice';
import type {
  Board, CollectibleDie, GameState, ItemActiveState, ItemEnvironment, ItemInstance, ItemInventory, ItemRarity,
  ItemTarget, ItemTargetKind, ItemType, RandomSource,
} from './types';

import { CURRENT_RULES_REVISION } from './rulesRevision';

export interface ItemDefinition {
  type: ItemType;
  name: string;
  description: string;
  rarity: ItemRarity;
  sellValue?: number;
  environments: readonly ItemEnvironment[];
  target: ItemTargetKind | null;
  discovery: 'quest' | 'start' | 'chapterOne' | 'inferno' | 'hexer' | 'specialOffer';
}

const definition = (type: ItemType, name: string, description: string, rarity: ItemRarity,
  environments: readonly ItemEnvironment[], target: ItemTargetKind | null = null,
  discovery: ItemDefinition['discovery'] = 'start'): ItemDefinition => {
  if (!description.endsWith('Single use.')) throw new Error(`${name}'s description must end with "Single use."`);
  return { type, name, description, rarity, environments, target, discovery };
};

export const ITEMS: Record<ItemType, ItemDefinition> = {
  pelt: { type: 'pelt', name: 'Pelt', description: 'Collected by capturing PREY. The Hunter buys your Pelts at settlement. Each Pelt occupies one Item slot. Selling early reduces your final reward.',
    rarity: 'common', sellValue: 10, environments: [], target: null, discovery: 'quest' },
  playbook: definition('playbook', 'Playbook',
    'Arm to permanently raise the next Hand you manually play by 3 levels before it scores. Single use.', 'rare', ['round'], null, 'specialOffer'),
  whistle: definition('whistle', 'Whistle',
    'Permanently raise your six lowest-level Hands by 1 level each. Single use.', 'uncommon', ['round', 'shop'], null, 'specialOffer'),
  fairyInABottle: definition('fairyInABottle', 'Fairy in a Bottle',
    'Restore all Hearts. Single use.', 'uncommon', ['round', 'shop'], null, 'specialOffer'),
  taxEvasion: definition('taxEvasion', 'Tax Evasion',
    'Double your Interest and Interest cap for the next 4 Rounds. Single use.', 'uncommon', ['shop'], null, 'specialOffer'),
  silencer: definition('silencer', 'Silencer',
    'Disable the current Boss Effect for the rest of this Round. Single use.', 'rare', ['round'], null, 'specialOffer'),
  timeMachine: definition('timeMachine', 'Time Machine',
    'Return to the beginning of this Chapter. All progress made during this Chapter will be lost. Single use.', 'legendary', ['shop'], null, 'specialOffer'),
  littleInferno: definition('littleInferno', 'Little Inferno',
    'Choose a Hand. That Hand gains ×5 XMULT for the remainder of the Round. Single use.', 'rare', ['round'], 'hand'),
  batteryPack: definition('batteryPack', 'Battery Pack',
    'Use during a Round to triple stored Charge, up to Max Charge. Single use.', 'uncommon', ['round']),
  emergencyPack: definition('emergencyPack', 'Emergency Pack',
    'Gain 5 additional Manual Rerolls for the current Round. Single use.', 'common', ['round']),
  refreshment: definition('refreshment', 'Refreshment',
    'Refresh the entire Scorecard, restoring all consumed Hand uses. Single use.', 'uncommon', ['round']),
  rewinder: definition('rewinder', 'Rewinder',
    'Restore all limited-use Dice Effects to their maximum Round uses. Single use.', 'common', ['round']),
  escapeRope: definition('escapeRope', 'Escape Rope',
    'Retreat from the current Round without losing a Heart. Single use.', 'common', ['round']),
  cherryBomb: definition('cherryBomb', 'Cherry Bomb',
    'Instantly gain Score equal to 40% of the current Round Goal. Single use.', 'rare', ['round']),
  lifeInsurance: definition('lifeInsurance', 'Life Insurance',
    'If you Bust this Round, gain 10 Gold for every Hand played during this Round, up to 100 Gold. Single use.', 'uncommon', ['round']),
  hotIron: definition('hotIron', 'Hot Iron',
    'Earn 25 Temper if your next played Hand wins the Round. Single use.', 'rare', ['round']),
  discountCard: definition('discountCard', 'Discount Card',
    'All Dice purchases cost 50% less during the current Camp visit. Single use.', 'common', ['shop']),
  growthHormone: definition('growthHormone', 'Growth Hormone',
    'Choose a Die and raise each uncapped effect by 1 level. Single use.', 'legendary', ['shop'], 'die'),
  cloneMachine: definition('cloneMachine', 'Clone Machine',
    'Duplicate a Die of your choice. Single use.', 'legendary', ['shop'], 'die'),
  andresHammer: definition('andresHammer', "Andre's Hammer",
    'Perform your next Forge operation for no Temper cost. Single use.', 'rare', ['shop']),
  infernoLure: definition('infernoLure', 'Inferno Lure',
    "Multiply the Inferno's perceived power by 1.65 for the current Round's evaluation. Single use.", 'rare', ['round'], null, 'inferno'),
  hexerLure: definition('hexerLure', 'Hexer Lure',
    "Advance the Hexer's encounter calculation by five Rounds. Single use.", 'uncommon', ['round'], null, 'hexer'),
  firewood: definition('firewood', 'Firewood',
    'Stoke an Ember of your choice by 30. Single use.', 'common', ['round', 'shop'], 'ember', 'chapterOne'),
};

const itemSalePrices: Record<ItemRarity, number> = { common: 5, uncommon: 10, rare: 15, legendary: 20 };

export function itemSellValue({ rarity, sellValue }: Pick<ItemDefinition, 'rarity' | 'sellValue'>): number {
  return sellValue ?? itemSalePrices[rarity];
}

export function itemSellingEnabled(state: Pick<Board, 'rulesRevision'>): boolean {
  return (state.rulesRevision ?? 1) >= 9;
}

export function itemSaleError(state: Board, itemId: number): string | null {
  if (!itemSellingEnabled(state)) return 'Item selling is unavailable under these run rules.';
  if (state.phase !== 'merchant' && state.phase !== 'round' && state.phase !== 'shop') return 'Sell Items during a Round or at Camp.';
  if (state.phase === 'round' && reachedRoundGoal(state)) return 'The Round is already resolved.';
  const item = state.itemInventory.slots.find(copy => copy?.id === itemId);
  if (!item) return 'This Item is no longer held.';
  return item.state === 'held' ? null : 'Active Items cannot be sold.';
}

export const PLAYBOOK_LEVELS = 3;
export function isOrdinaryItemType(value: unknown, revision = CURRENT_RULES_REVISION): value is ItemType {
  return isItemType(value) && ITEMS[value].discovery !== 'quest' && (revision < 11 || value !== 'hexerLure') && (revision < 15 || value !== 'infernoLure');
}
const historicalItemTypes = Object.keys(ITEMS).filter((value): value is ItemType => isOrdinaryItemType(value, 10));
export const ITEM_TYPES = historicalItemTypes.filter(type => isOrdinaryItemType(type));
const merchantRevisionItems = historicalItemTypes.filter(type => isOrdinaryItemType(type, 14));
export const ordinaryItemsForRevision = (revision: number) => revision < 11 ? historicalItemTypes : revision < 15 ? merchantRevisionItems : ITEM_TYPES;
export const ITEM_RARITY_ORDER: readonly ItemRarity[] = ['common', 'uncommon', 'rare', 'legendary'];
export const ITEM_RARITY_WEIGHTS: Readonly<Record<ItemRarity, number>> = {
  common: 50, uncommon: 32, rare: 15, legendary: 3,
};
export const INITIAL_ITEM_CAPACITY = 3;
export const MAX_ITEM_CAPACITY = 5;

export const initialItemInventory = (): ItemInventory => ({
  capacity: INITIAL_ITEM_CAPACITY,
  slots: Array.from({ length: INITIAL_ITEM_CAPACITY }, () => null),
  nextItemId: 1,
});

export const initialItemDiscovery = () => ({
  chapterOneCompleted: false,
  infernoEncountered: false,
  curseReceived: false,
});

function isItemType(value: unknown): value is ItemType {
  return typeof value === 'string' && Object.hasOwn(ITEMS, value);
}

function activeMatchesType(item: ItemInstance): boolean {
  if (item.state === 'held') return item.active === null;
  if (!item.active) return false;
  return item.active.kind === item.type;
}

export function normalizeItemInventory(value: ItemInventory | undefined): ItemInventory {
  if (!value) return initialItemInventory();
  const capacity = Math.max(INITIAL_ITEM_CAPACITY, Math.min(MAX_ITEM_CAPACITY, Math.floor(value.capacity ?? INITIAL_ITEM_CAPACITY)));
  const seen = new Set<number>();
  const slots = Array.from({ length: capacity }, (_, index): ItemInstance | null => {
    const item = value.slots?.[index];
    if (!item || !Number.isSafeInteger(item.id) || item.id < 1 || seen.has(item.id) || !isItemType(item.type)) return null;
    const normalized = structuredClone(item);
    normalized.state = normalized.state === 'active' ? 'active' : 'held';
    if (!activeMatchesType(normalized)) {
      normalized.state = 'held';
      normalized.active = null;
    }
    seen.add(normalized.id);
    return normalized;
  });
  const largestId = slots.reduce((maximum, item) => Math.max(maximum, item?.id ?? 0), 0);
  return { ...(value.discovered === true && { discovered: true }), capacity, slots, nextItemId: Math.max(largestId + 1, Math.floor(value.nextItemId ?? 1)) };
}

export function itemById(state: Pick<GameState, 'itemInventory'>, id: number): ItemInstance | null {
  return state.itemInventory.slots.find(item => item?.id === id) ?? null;
}

export function itemSlotIndex(state: Pick<GameState, 'itemInventory'>, id: number): number {
  return state.itemInventory.slots.findIndex(item => item?.id === id);
}

export function effectiveForgePrice(state: Pick<GameState, 'itemInventory'>, ordinaryCost: bigint) {
  const hammerActive = activeItems(state, 'andresHammer').length > 0;
  return { hammerActive, cost: hammerActive ? 0n : ordinaryCost };
}

export function activeItems(state: Pick<GameState, 'itemInventory'>, type?: ItemType): ItemInstance[] {
  return state.itemInventory.slots.filter((item): item is ItemInstance => !!item && item.state === 'active'
    && (!type || item.type === type));
}

type ItemInventoryState = Pick<GameState, 'itemInventory'> & Partial<Pick<GameState, 'roundCheckpoint' | 'rulesRevision'>>;

export function inventoryVisible(board: Pick<Board, 'rulesRevision' | 'itemInventory'>) {
  return (board.rulesRevision ?? 1) < 29 || !!board.itemInventory.discovered || board.itemInventory.slots.some(Boolean);
}

function discoverInventory(state: ItemInventoryState) {
  if ((state.rulesRevision ?? 1) < 29) return;
  state.itemInventory.discovered = true;
  // Keep the flag with acquisitions preserved across a bust. Chapter openings
  // are separate snapshots and must never inherit this mutation.
  if (state.roundCheckpoint) state.roundCheckpoint.board.itemInventory.discovered = true;
}

function preserveItemInventorySlotsInCheckpoint(state: ItemInventoryState, slots: readonly number[]): void {
  const checkpoint = state.roundCheckpoint?.board.itemInventory;
  if (!checkpoint) return;
  checkpoint.capacity = state.itemInventory.capacity;
  while (checkpoint.slots.length < checkpoint.capacity) checkpoint.slots.push(null);
  if (checkpoint.slots.length > checkpoint.capacity) checkpoint.slots.length = checkpoint.capacity;
  for (const slot of slots) checkpoint.slots[slot] = structuredClone(state.itemInventory.slots[slot]);
  checkpoint.nextItemId = state.itemInventory.nextItemId;
}

export function replaceableHeldItems(state: Pick<GameState, 'itemInventory'>): ItemInstance[] {
  return state.itemInventory.slots.filter((item): item is ItemInstance => item?.state === 'held');
}

export function fullActiveInventoryReason(state: Pick<Board, 'rulesRevision'>): string {
  return itemSellingEnabled(state) ? 'Every inventory slot holds an active Item. Skip to continue.'
    : 'Every item slot is active; no replacement is legal.';
}

export function itemAcquisitionPossible(state: Pick<GameState, 'itemInventory'>): boolean {
  return state.itemInventory.slots.some(item => item === null || item.state === 'held');
}

export interface ItemAcquisitionResult {
  item: ItemInstance;
  slot: number;
  replaced: ItemInstance | null;
}

/** Authoritative natural/development acquisition with optional full-inventory replacement. */
export function acquireItem(state: ItemInventoryState, type: ItemType,
  replacedItemId?: number): ItemAcquisitionResult {
  if (!isItemType(type)) throw new Error('Unknown incoming Item.');
  const emptySlot = state.itemInventory.slots.findIndex(item => item === null);
  let slot = emptySlot;
  let replaced: ItemInstance | null = null;
  if (emptySlot >= 0) {
    if (replacedItemId !== undefined) throw new Error('An empty item slot is available.');
  } else {
    if (replacedItemId === undefined) throw new Error('Choose a held item to replace.');
    slot = state.itemInventory.slots.findIndex(item => item?.id === replacedItemId);
    if (slot < 0) throw new Error('The selected replacement item changed.');
    const candidate = state.itemInventory.slots[slot]!;
    if (candidate.state !== 'held') throw new Error('Active items cannot be replaced.');
    replaced = structuredClone(candidate);
  }
  const item: ItemInstance = { id: state.itemInventory.nextItemId, type, state: 'held', active: null };
  state.itemInventory.nextItemId++;
  state.itemInventory.slots[slot] = item;
  discoverInventory(state);
  preserveItemInventorySlotsInCheckpoint(state, [slot]);
  return { item, slot, replaced };
}

/** Atomically fills the currently empty slots in slot order. */
export function acquireItemsIntoEmptySlots(state: ItemInventoryState,
  types: readonly ItemType[]): ItemAcquisitionResult[] {
  const emptySlots = state.itemInventory.slots.flatMap((item, index) => item === null ? [index] : []);
  if (types.length > emptySlots.length) throw new Error('Not enough empty item slots.');
  const firstId = state.itemInventory.nextItemId;
  const results = types.map((type, index): ItemAcquisitionResult => ({
    item: { id: firstId + index, type, state: 'held', active: null },
    slot: emptySlots[index],
    replaced: null,
  }));
  for (const result of results) state.itemInventory.slots[result.slot] = result.item;
  state.itemInventory.nextItemId += results.length;
  if (results.length) discoverInventory(state);
  preserveItemInventorySlotsInCheckpoint(state, results.map(result => result.slot));
  return results;
}

/** Development/fixture grant sharing the authoritative acquisition transaction. */
export function grantItem(state: Pick<GameState, 'itemInventory' | 'roundCheckpoint'>, type: ItemType): ItemInstance {
  if (!state.itemInventory.slots.some(item => item === null)) throw new Error('Item inventory is full.');
  return acquireItem(state, type).item;
}

export function increaseItemCapacity(state: ItemInventoryState): number {
  if (state.itemInventory.capacity >= MAX_ITEM_CAPACITY) throw new Error('Item inventory is already at maximum capacity.');
  state.itemInventory.capacity++;
  state.itemInventory.slots.push(null);
  preserveItemInventorySlotsInCheckpoint(state, [state.itemInventory.capacity - 1]);
  return state.itemInventory.capacity;
}

export function eligibleItemTypes(state: Pick<GameState, 'itemDiscovery' | 'rulesRevision'>, specialOffer = false): ItemType[] {
  return ordinaryItemsForRevision(state.rulesRevision ?? 1).filter(type => {
    const discovery = ITEMS[type].discovery;
    return discovery === 'start' || (specialOffer && discovery === 'specialOffer')
      || (discovery === 'chapterOne' && state.itemDiscovery.chapterOneCompleted)
      || (discovery === 'inferno' && state.itemDiscovery.infernoEncountered)
      || (discovery === 'hexer' && state.itemDiscovery.curseReceived);
  });
}

export function generateItemType(state: Pick<GameState, 'itemDiscovery' | 'rulesRevision'>, rng: RandomSource,
  excluded: readonly ItemType[] = []): ItemType | null {
  return generateItemTypeWithDiagnostics(state, rng, excluded).type;
}

export interface ItemGenerationResult {
  type: ItemType | null;
  rolledRarity: ItemRarity | null;
  selectedRarity: ItemRarity | null;
  rarityFallback: boolean;
}

/** Same rarity-first generator with diagnostics; the compatibility wrapper above preserves every RNG call. */
export function generateItemTypeWithDiagnostics(state: Pick<GameState, 'itemDiscovery' | 'rulesRevision'>, rng: RandomSource,
  excluded: readonly ItemType[] = [], specialOffer = false): ItemGenerationResult {
  const candidates = eligibleItemTypes(state, specialOffer).filter(type => !excluded.includes(type));
  if (!candidates.length) return { type: null, rolledRarity: null, selectedRarity: null, rarityFallback: false };
  const roll = rng.next();
  if (!Number.isFinite(roll) || roll < 0 || roll >= 1) throw new Error('RNG must return a number in [0, 1).');
  let cursor = roll * 100;
  let rolled: ItemRarity = 'legendary';
  for (const rarity of ITEM_RARITY_ORDER) {
    cursor -= ITEM_RARITY_WEIGHTS[rarity];
    if (cursor < 0) { rolled = rarity; break; }
  }
  const start = ITEM_RARITY_ORDER.indexOf(rolled);
  const fallback = [rolled, ...[...ITEM_RARITY_ORDER.slice(0, start)].reverse(), ...ITEM_RARITY_ORDER.slice(start + 1)];
  const rarity = fallback.find(tier => candidates.some(type => ITEMS[type].rarity === tier));
  if (!rarity) return { type: null, rolledRarity: rolled, selectedRarity: null, rarityFallback: false };
  const pool = candidates.filter(type => ITEMS[type].rarity === rarity);
  const selection = rng.next();
  if (!Number.isFinite(selection) || selection < 0 || selection >= 1) throw new Error('RNG must return a number in [0, 1).');
  return { type: pool[Math.floor(selection * pool.length)], rolledRarity: rolled, selectedRarity: rarity,
    rarityFallback: rarity !== rolled };
}

export function clonePlacement(state: Pick<GameState, 'diceInventory'>, die: CollectibleDie):
  { area: 'roster' | 'storage'; index: number } | null {
  if (isCollectibleCursed(die)) {
    const roster = state.diceInventory.roster.indexOf(null);
    return roster < 0 ? null : { area: 'roster', index: roster };
  }
  const storage = state.diceInventory.storage.indexOf(null);
  if (storage >= 0) return { area: 'storage', index: storage };
  const roster = state.diceInventory.roster.indexOf(null);
  return roster < 0 ? null : { area: 'roster', index: roster };
}

export function discountedDicePrice(state: Pick<GameState, 'itemInventory' | 'shop'>, ordinaryPrice: number): number {
  const visitId = state.shop?.visitId;
  const active = activeItems(state, 'discountCard').some(item => item.active?.kind === 'discountCard'
    && item.active.shopVisitId === visitId);
  return active && ordinaryPrice > 0 ? Math.ceil(ordinaryPrice / 2) : ordinaryPrice;
}

export function littleInfernoFactor(state: Pick<GameState, 'itemInventory'>, hand: import('./types').HandId): number {
  return activeItems(state, 'littleInferno').reduce((factor, item) => item.active?.kind === 'littleInferno'
    && item.active.hand === hand ? factor * item.active.factor : factor, 1);
}

export function infernoLureFactor(state: Pick<GameState, 'itemInventory'>): number {
  return Number(activeItems(state, 'infernoLure').reduce((factor, item) => item.active?.kind === 'infernoLure'
    ? factor * item.active.factor : factor, 1).toFixed(12));
}

export function hexerLureRounds(state: Pick<GameState, 'itemInventory'>): number {
  return activeItems(state, 'hexerLure').reduce((rounds, item) => item.active?.kind === 'hexerLure'
    ? rounds + item.active.simulatedRounds : rounds, 0);
}

export function rewinderRestorableUses(state: GameState): number {
  let total = 0;
  for (const die of rosterDice(state)) for (const effect of effectiveEffects(die)) {
    const runtime = state.dieRoundState[die.id]?.effects[effect.id];
    if (!runtime) continue;
    if (effect.type === 'clockwork') total += Math.min(3 * effect.level, runtime.clockworkRolls);
    else total += Math.max(0, rewindableCapacity(effect) - runtime.invocationsRemaining);
  }
  return total;
}

export function whistleHands(state: Pick<Board, 'infernoRewards' | 'handLevels' | 'rulesRevision'>) {
  return rankedBenchWarmerHands(state.handLevels, availableHandIds(state), state.rulesRevision ?? 1).slice(0, 6);
}

export function itemDescription(type: ItemType, board: Board): string {
  if (type === 'timeMachine' && (board.rulesRevision ?? 1)<18) return 'Return to Round 1 of this Chapter with your current build and resources. Single use.';
  if (type === 'silencer' && (board.rulesRevision ?? 1) >= 24) return 'Suppress a detrimental Final Trial rule. Single use.';
  if (type === 'silencer' && (board.rulesRevision ?? 1) >= 13) return 'Suppress the current detrimental Treasury or Final Trial rule. Keep earned bonuses. Single use.';
  if (type === 'silencer' && (board.rulesRevision ?? 1) >= 12) return 'Disable the current Mini-Boss or Final Trial rule for the rest of this Round. Single use.';
  if (type === 'taxEvasion' && (board.rulesRevision ?? 1) < 16) return 'Double Interest for the next two Round payouts. Single use.';
  if (type === 'taxEvasion' && (board.rulesRevision ?? 1) >= 21)
    return 'Double Interest and its cap for 4 payouts. Police detection +25 percentage points before adjustments. Single use.';
  if (type === 'hotIron' && board.participant)
    return 'Earn 25 Temper if your next Hand puts your team ahead from tied or behind. Free Plays count. Single use.';
  if (type === 'cherryBomb' && board.participant)
    return 'Gain 40% of the Reference Goal as Score, rounded up. Single use.';
  if (type !== 'whistle') return ITEMS[type].description;
  return `Permanently raise ${whistleHands(board).map(hand => HANDS[hand].name).join(', ')} by 1 level each. Targets are your six lowest-level Hands. Single use.`;
}

export function itemUseWindow(type: ItemType, revision: number = CURRENT_RULES_REVISION): string {
  if (type === 'pelt') return 'Quest Item';
  if (type === 'silencer') return revision >= 24 ? 'Final Trial' : revision >= 13 ? 'Treasury or Final Trial' : revision >= 12 ? 'Mini-Boss or Final Trial' : 'Boss Round';
  return ITEMS[type].environments.map(window => window === 'round' ? 'a Round' : 'at Camp').join(' or ');
}

export function itemUseInstruction(type: ItemType, revision: number = CURRENT_RULES_REVISION): string {
  const window = itemUseWindow(type, revision);
  if (type === 'pelt') return revision >= 28 ? 'Deliver at your final Camp before the Guardian' : 'Deliver at Chapter’s end';
  if (type === 'silencer') return 'Use during a ' + window;
  return window === 'at Camp' ? 'Use at Camp' : 'Use during ' + window;
}

function silencerAvailable(state: Board): boolean {
  const boss = state.boss;
  if (!boss || state.bossSilenced) return false;
  if (state.treasury) return state.treasury.id === 'bank' || state.treasury.id === 'mine'
    || state.treasury.id === 'tax' && state.treasury.bonus > 0;
  switch (boss.type) {
    case 'tightrope': return false;
    case 'neglected': return !boss.restored;
    case 'magician': return !boss.returned && boss.missingDieId !== null;
    case 'warden': return boss.activeDieIds.length < boss.encounterDieIds.length || boss.startingDieId === null;
    case 'mugger': return !boss.spent;
    case 'fly': return !boss.caught;
    default: return true;
  }
}

export const cherryBombScore = (goal: bigint) => (goal * 2n + 4n) / 5n;

function itemActivationBaseError(state: GameState, itemId: number, target?: ItemTarget): string | null {
  const item = itemById(state, itemId);
  if (!item) return 'Choose a held item.';
  if (item.type==='timeMachine' && (state.rulesRevision??1)>=18 && state.chapterOpening?.chapter!==chapterNumberForRound(state.round + Number((state.rulesRevision ?? 1) >= 26 && state.shop?.kind === 'post_boss' && !state.bust)))
    return 'Chapter opening unavailable.';
  if (item.type === 'pelt') return (state.rulesRevision ?? 1) >= 28 ? 'Deliver to the Hunter at your final Camp before the Guardian or sell for Gold.' : 'Deliver to The Hunter at Chapter’s end or sell for Gold.';
  if (item.state !== 'held') return 'That item is already active.';
  const definition = ITEMS[item.type];
  if (state.participant) {
    const ordinaryOnly = ['lifeInsurance', 'infernoLure', 'hexerLure'].includes(item.type)
      || (item.type === 'silencer' && !state.boss);
    const requiresOutcome = ['escapeRope', 'cherryBomb', 'hotIron'].includes(item.type);
    if (ordinaryOnly || (requiresOutcome && !state.participant.referenceGoal))
      return 'This Item needs an ordinary Round or an encounter outcome.';
  }
  const environment: ItemEnvironment | null = state.phase === 'round' ? 'round' : state.phase === 'shop' ? 'shop' : null;
  if (!environment || !definition.environments.includes(environment))
    return definition.environments.length === 2 ? 'Use this Item during a Round or at Camp.'
      : definition.environments[0] === 'round' ? 'This item is only available during a Round.' : 'This Item is only available at Camp.';
  if (target && definition.target !== target.kind) return `Choose a valid ${definition.target === 'ember' ? 'Ember' : definition.target ?? 'target'}.`;
  if (!definition.target && target) return 'This item does not accept a target.';
  if (state.phase === 'round' && reachedRoundGoal(state)) return 'The Round is already resolved.';
  return null;
}

export function batteryPackRestriction(state: Pick<Board, 'chargeXMult' | 'maxCharge'>): string | null {
  if (state.maxCharge <= 1) return 'Your maximum is ×1. Raise it by stoking a Flame that builds Charge.';
  if (state.chargeXMult >= state.maxCharge - 1e-9) return 'Charge is full. Spend stored Charge to make room.';
  return null;
}

export function itemActivationError(state: GameState, itemId: number, target?: ItemTarget): string | null {
  const baseError = itemActivationBaseError(state, itemId, target);
  if (baseError) return baseError;
  const item = itemById(state, itemId)!;

  switch (item.type) {
    case 'littleInferno':
      return target?.kind === 'hand' && availableHandIds(state).includes(target.hand) ? null : 'Choose an unlocked Hand.';
    case 'fairyInABottle': return state.lives >= state.infernoRewards.upgrades.maxLives ? 'Lives are full.' : null;
    case 'silencer': return silencerAvailable(state) ? null : (state.rulesRevision ?? 1) >= 24 ? 'Requires a detrimental Final Trial rule.' : (state.rulesRevision ?? 1) >= 13 ? 'Requires a remaining detrimental Treasury or Final Trial rule.' : (state.rulesRevision ?? 1) >= 12 ? 'Requires an active, suppressible Mini-Boss or Final Trial rule.' : 'Requires an active, suppressible Boss Effect.';
    case 'taxEvasion': return activeItems(state, 'taxEvasion').length || state.specialOfferEffects.taxEvasionRounds > 0
      ? 'Tax Evasion is already active.' : null;
    case 'batteryPack': return batteryPackRestriction(state);
    case 'refreshment': return state.consumed.some(hand => availableHandIds(state).includes(hand)) ? null : 'No Hand uses can be restored.';
    case 'rewinder': return rewinderRestorableUses(state) > 0 ? null : 'No limited-use Dice Effects can be restored.';
    case 'escapeRope': return state.participant?.referenceGoal || state.roundCheckpoint ? null : 'No Round checkpoint is available.';
    case 'lifeInsurance': return activeItems(state, 'lifeInsurance').length ? 'Life Insurance is already active.' : null;
    case 'discountCard': return activeItems(state, 'discountCard').some(active => active.active?.kind === 'discountCard'
      && active.active.shopVisitId === state.shop?.visitId) ? 'A Discount Card is already active for this Camp visit.' : null;
    case 'growthHormone': {
      const die = target?.kind === 'die' ? collectibleDieById(state, target.dieId) : null;
      if (!die) return 'Choose an owned Die.';
      return die.effects.some(effect => effectMaximumLevel(effect.type) === null
        || effect.level < effectMaximumLevel(effect.type)!) ? null : 'No effects on this Die can level up.';
    }
    case 'cloneMachine': {
      const die = target?.kind === 'die' ? collectibleDieById(state, target.dieId) : null;
      if (!die) return 'Choose an owned Die.';
      return clonePlacement(state, die) ? null : isCollectibleCursed(die)
        ? 'A Cursed clone requires an empty Roster slot.' : 'Your Roster and Storage are full.';
    }
    case 'andresHammer': return activeItems(state, 'andresHammer').length ? "Andre's Hammer is already active." : null;
    case 'infernoLure': return (state.rulesRevision ?? 1) >= 15 ? 'This Item is retired.' : flameInstances(state).length ? null : 'An owned Flame is required.';
    case 'hexerLure': return (state.rulesRevision ?? 1) >= 11 ? 'This Item is retired.' : state.hexer.activated ? null : 'The Hexer has not entered this run.';
    case 'firewood': {
      const flame = target?.kind === 'ember'
        ? flameInstances(state).find(candidate => candidate.instanceId === target.flameInstanceId) : null;
      return flame?.stage === 'ember' ? null : 'Choose an owned Ember that is not complete.';
    }
    default: return null;
  }
}

export interface ItemActivationAvailability {
  error: string | null;
  targets: ItemTarget[];
}

/**
 * Player-facing availability derived from the same authoritative activation validator.
 * Targeted items expose every legal target without committing or consuming anything.
 */
export function itemActivationAvailability(state: GameState, itemId: number): ItemActivationAvailability {
  const baseError = itemActivationBaseError(state, itemId);
  if (baseError) return { error: baseError, targets: [] };
  const item = itemById(state, itemId)!;
  const definition = ITEMS[item.type];
  if (!definition.target) return { error: itemActivationError(state, itemId), targets: [] };

  let candidates: ItemTarget[];
  if (definition.target === 'hand') {
    candidates = availableHandIds(state).map(hand => ({ kind: 'hand', hand }));
  } else if (definition.target === 'die') {
    candidates = ownedDice(state).map(die => ({ kind: 'die', dieId: die.id }));
  } else {
    candidates = flameInstances(state).map(flame => ({ kind: 'ember', flameInstanceId: flame.instanceId }));
  }
  const targets = candidates.filter(target => itemActivationError(state, itemId, target) === null);
  if (targets.length) return { error: null, targets };

  if (item.type === 'littleInferno') return { error: 'No unlocked Hand is available.', targets };
  if (item.type === 'growthHormone') return { error: candidates.length
    ? 'No owned Die has an Effect level that can increase.' : 'No owned Die is available.', targets };
  if (item.type === 'cloneMachine') {
    if (!candidates.length) return { error: 'No owned Die is available.', targets };
    const errors = candidates.map(target => itemActivationError(state, itemId, target));
    return { error: errors.includes('Your Roster and Storage are full.')
      ? 'Your Roster and Storage are full.' : 'A Cursed clone requires an empty Roster slot.', targets };
  }
  return { error: 'No Ember is available to Stoke.', targets };
}

export function activateItemInstance(item: ItemInstance, active: ItemActiveState): void {
  item.state = 'active';
  item.active = active;
}

export function removeItem(state: Pick<GameState, 'itemInventory'>, itemId: number): ItemInstance {
  const slot = itemSlotIndex(state, itemId);
  if (slot < 0 || !state.itemInventory.slots[slot]) throw new Error('Item is no longer in its slot.');
  const item = state.itemInventory.slots[slot]!;
  state.itemInventory.slots[slot] = null;
  return item;
}

export function consumeItemInCheckpoint(state: GameState, itemId: number): void {
  const checkpoint = state.roundCheckpoint?.board.itemInventory;
  if (!checkpoint) return;
  const slot = checkpoint.slots.findIndex(item => item?.id === itemId);
  if (slot >= 0) checkpoint.slots[slot] = null;
  checkpoint.nextItemId = Math.max(checkpoint.nextItemId, state.itemInventory.nextItemId);
}

export function itemEffect(type: ItemType, board: Board): string {
  const revision=board.rulesRevision??1;
  const short: Record<ItemType,string> = {
    playbook:'Your next manual Hand gains 3 permanent levels.',
    whistle:'Train your 6 lowest-level Hands once.',
    fairyInABottle:'Restore all Hearts.',
    taxEvasion:revision<16?'Double Interest for 2 payouts.':'Double Interest and its cap for 4 Rounds.'+(revision>=21?' Police detection +25 percentage points.':''),
    silencer:revision>=24?'Suppress the harmful Final Trial rule this Round.':revision>=13?'Suppress the harmful Treasury or Final Trial rule this Round.':'Disable the Boss effect this Round.',
    timeMachine:revision>=18?'Restart this Chapter. All progress this Chapter will be lost.':'Restart this Chapter with your build and resources.',
    littleInferno:'Give one Hand ×5 XMULT this Round.',
    batteryPack:'Triple stored Charge, up to Max Charge.',
    emergencyPack:'+5 Manual Rerolls this Round.',
    refreshment:'Restore all spent Hands.',
    rewinder:'Restore all limited Die effect uses.',
    escapeRope:'Retreat without losing a Heart.',
    cherryBomb:board.participant?itemDescription(type,board):'Gain 40% of the Goal as Score.',
    lifeInsurance:'On a Bust this Round, earn 10 Gold per Hand played, up to 100.',
    hotIron:board.participant?itemDescription(type,board):'Earn 25 Temper if your next Hand wins this Round.',
    discountCard:'Half-price Dice this Camp.',
    growthHormone:'Raise each uncapped effect on a Die by 1 level.',
    cloneMachine:'Duplicate one Die.',
    andresHammer:'Your next Forge costs no Temper.',
    infernoLure:'×1.65 perceived power for this Round’s evaluation.',
    hexerLure:'Bring the Hexer 5 Rounds closer.',
    firewood:'Add 30 Stoke to one Ember.',
    pelt:'Deliver to the Hunter. Selling early reduces your reward.',
  };
  return short[type];
}
