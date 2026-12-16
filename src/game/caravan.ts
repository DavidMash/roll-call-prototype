import { createCollectibleDie } from './dice';
import { caravanPayment } from './cargoEconomy';
import { cargoInventory } from './cargo';
import { ownedDice, syncActiveDiceProjection } from './inventory';
import { cargoTypes, isCargoType, isCollectibleCursed, SPECIAL_DICE, type CargoType } from './specialDice';
import { randomIndex } from './rng';
import { relationship, type Quest, type QuestBehavior } from './quests';
import type { DiceInventory, GameState, RandomSource } from './types';

export const caravanBalance = {
  quantities: [3, 4, 5, 6], neutral: [50, 30, 15, 5], favored: [0, 20, 45, 35], distrusted: [100, 0, 0, 0],
  highRiskMinimum: 5, fragileLimit: 2,
} as const;
export const cargoKeys = { liveCargo: 'live', heavyCargo: 'heavy', fragileCargo: 'fragile' } as const;

export function generateShipment(parameters: RandomSource, difficulty: RandomSource, favor: number) {
  let ticket = difficulty.next() * 100;
  const weights = caravanBalance[relationship(favor)];
  const size = caravanBalance.quantities[weights.findIndex(weight => (ticket -= weight) < 0)];
  const shipment: CargoType[] = [];
  for (let slot = 0; slot < size; slot++) {
    const choices = cargoTypes.filter(type =>
      !(type === 'fragileCargo' && shipment.filter(t => t === type).length >= caravanBalance.fragileLimit)
      && !(slot === size - 1 && shipment.every(t => t === type)));
    shipment.push(choices[randomIndex(parameters, choices.length)]);
  }
  return shipment;
}
export const availableCargoSlots = (inventory: DiceInventory) =>
  [...inventory.storage, ...inventory.roster].filter(id => id === null).length;
const lines = {
  first: ["Greetings, traveler!", "Hello there! There's room at our fire."],
  returning: ["There's a familiar face!", "Our paths cross again, traveler!"],
  favored: ["We saved this shipment for you!", "Just the traveler we hoped to see!"],
  distrusted: ["A small shipment this time.", "Let's start with a few crates."],
  accept: ["We'll see you at Chapter's end!", "Safe travels, friend!"],
  decline: ["Another time, then!", "We'll find another wagon."],
  success: ["Everything seems to be in order.", "Every crate accounted for!"],
  partial: ["Oh dear... Some of our goods didn't make it.", "A rough road? Let's see what came through."],
  keep: ["You're keeping our merchandise?", "So the crates are staying with you?"],
  cursed: ["I don't remember this crate whispering when we gave it to you.", "That crate keeps knocking. From the inside."],
} as const;

export interface Delivery {
  shipment: CargoType[];
  dialogueIndex: number;
  epoch?: number;
  room?: boolean;
  decision?: 'handover' | 'keep';
  quote?: ReturnType<typeof cargoSnapshot>;
  issued?: number[];
}
export function caravanLine(kind: keyof typeof lines, index: number) { return lines[kind][index % lines[kind].length]; }

export function cargoSnapshot(state: Pick<GameState,'diceInventory' | 'rulesRevision'>) {
  const inventory = state.diceInventory;
  const totals = cargoInventory(inventory, undefined, state.rulesRevision ?? 1);
  const dice = ownedDice(state).filter(d => d.effects.some(e => isCargoType(e.type))).map(d => ({
    id: d.id, slot: inventory.roster.includes(d.id) ? 'roster' as const : 'storage' as const,
    index: inventory.roster.includes(d.id) ? inventory.roster.indexOf(d.id) : inventory.storage.indexOf(d.id),
    effects: d.effects.map(e => ({type:e.type, level:e.level})), cursed: isCollectibleCursed(d),
  }));
  return { ...totals, dice };
}

function grantShipment(state: GameState, q: Quest) {
  const delivery = q.delivery!;
  const bag = state.diceInventory;
  if (delivery.issued || availableCargoSlots(bag) < delivery.shipment.length) throw new Error('Shipment cannot be received.');
  delivery.issued = delivery.shipment.map(type => {
    const slots = bag.storage.includes(null) ? bag.storage : bag.roster;
    const die = createCollectibleDie(bag.nextDieId++, type, 1);
    slots[slots.indexOf(null)] = die.id;
    bag.instances[die.id] = die;
    return die.id;
  });
  delete delivery.room;
  syncActiveDiceProjection(state);
}

function surrender(state: GameState, q: Quest) {
  if (q.settlement?.outcome === 'refused') return;
  const inventory = state.diceInventory;
  for (const {id,slot,index} of q.delivery!.quote!.dice) {
    inventory[slot][index] = null;
    delete inventory.instances[id];
    delete state.dieRoundState[id];
  }
  if (!inventory.roster.some(id => id !== null)) {
    const spare = inventory.storage.findIndex(id => id !== null);
    if (spare >= 0) {
      inventory.roster[0] = inventory.storage[spare];
      inventory.storage[spare] = null;
    } else {
      const die = createCollectibleDie(inventory.nextDieId++, 'basic', 1);
      inventory.instances[die.id] = die;
      inventory.roster[0] = die.id;
    }
  }
  syncActiveDiceProjection(state);
}
export function assertDelivery(q: Quest) {
  const d = q.delivery;
  if (!d) return;
  const shipment = d.shipment;
  if (q.character !== 'caravan' || !Array.isArray(shipment) || shipment.length < 3 || shipment.length > 6
    || !shipment.every(type => cargoTypes.includes(type)) || new Set(shipment).size < 2
    || shipment.filter(t => t === 'fragileCargo').length > caravanBalance.fragileLimit
    || !Number.isInteger(d.dialogueIndex) || d.dialogueIndex < 0
    || (d.epoch !== undefined && (!Number.isSafeInteger(d.epoch) || d.epoch < 1))
    || (d.room !== undefined && (d.room !== true || q.stage !== 'offer'))
    || (d.decision !== undefined && (q.stage !== 'settlement' || !['handover','keep'].includes(d.decision))))
    throw new Error('Invalid Caravan shipment or decision.');
  for (const type of cargoTypes) {
    if ((q.terms.requirements.find(r => r.id === cargoKeys[type])?.required ?? 0) !== shipment.filter(t => t === type).length)
      throw new Error('The Cargo manifest differs from its delivery requirements.');
  }
  const issued = !['encounter','offer','declined'].includes(q.stage);
  if (issued !== !!d.issued || (d.issued && (d.issued.length !== shipment.length || new Set(d.issued).size !== shipment.length
    || !d.issued.every(id => Number.isSafeInteger(id) && id >= 0)))) throw new Error('Invalid Caravan shipment receipt.');
  if ((q.continuation !== undefined) !== !!d.quote || (d.quote && (!Array.isArray(d.quote.dice)
    || d.quote.dice.length !== d.quote.physicalDice || !Number.isSafeInteger(d.quote.value) || d.quote.value < 0
    || !Number.isInteger(d.quote.totalLevels) || d.quote.totalLevels < 0
    || new Set(d.quote.dice.map(die => die.id)).size !== d.quote.physicalDice))) throw new Error('Invalid Caravan settlement quote.');
}

export const caravanBehavior: QuestBehavior = {
  generate(state, rng, favor) {
    const shipment = generateShipment(rng.parameters, rng.difficulty, favor);
    const dialogueIndex = randomIndex(rng.parameters, 2);
    const standing = relationship(favor);
    const greeting = standing !== 'neutral' ? standing : state.quests?.contracts.some(q => q.character === 'caravan') ? 'returning' : 'first';
    const requirements = cargoTypes.map(type => ({ id: cargoKeys[type], label: SPECIAL_DICE[type].name,
      required: shipment.filter(t => t === type).length })).filter(r => r.required > 0);
    return { delivery: {shipment, dialogueIndex}, terms: {
      objective: "Deliver the requested Cargo by Chapter's end.", requirements,
      highRisk: shipment.length >= caravanBalance.highRiskMinimum, expectedGold: caravanPayment(shipment.length, true, state.rulesRevision ?? 1),
      failureConditions: [...(shipment.includes('fragileCargo') ? ['Breaking Fragile Cargo will fail this Quest.'] : []),
        'Selling below a required quantity will fail this Quest.'],
      settlementMode: 'confirm', dialogue: [caravanLine(greeting, dialogueIndex), "We've got more cargo than we can carry.", "Would you mind taking some of it off our hands?"],
    }};
  },
  accepted: grantShipment,
  prepareSettlement(state, q) {
    const snapshot = cargoSnapshot(state);
    q.delivery!.quote = snapshot;
    q.progress = { ...snapshot.levels };
  },
  compensation(state, q, success) {
    const snapshot = q.delivery!.quote!;
    const index = q.delivery!.dialogueIndex;
    q.terms.settlementDialogue = ["There you are!", caravanLine(success ? 'success' : 'partial', index)];
    if (snapshot.dice.some(d => d.cursed)) q.terms.settlementDialogue.push(caravanLine('cursed', index));
    return caravanPayment(snapshot.totalLevels, success, state.rulesRevision ?? 1);
  },
  settled: surrender,
};
