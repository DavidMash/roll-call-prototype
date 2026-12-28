import {contractGold} from './assignment';
import { issueShipment } from './caravan';
import { contrabandLevels, hasPermanentContraband, collectionContraband } from './contraband';
import { contrabandComponentValue } from './forge';
import { ownedDice } from './inventory';
import { applyNpcInteraction } from './npcProgression';
import { surrenderOwnedDice } from './questInventory';
import type { Quest, QuestAction, QuestBehavior } from './quests';
import { adjustedFavor, favorValue } from './relationships';
import { contrabandTypes, SPECIAL_DICE } from './specialDice';
import { createCollectibleDie } from './dice';
import type { GameState, RandomSource } from './types';

export const policy = {
  neutral: [50, 35, 15],
  friendly: [15, 45, 40],
  distrusted: [100, 0, 0],
  composition: [1, 1, 1],
  complete: 2,
  partial: 1,
  retaliation: -2,
  component: 10,
  perLevel: 10,
  tax: 25,
  favor: 5,
  escape: 0.75,
  protectStorage: true,
};
function draw(r: RandomSource, weights: number[]) {
  let t = r.next() * weights.reduce((a, b) => a + b, 0);
  return weights.findIndex((w) => (t -= w) < 0);
}
export function shipment(r: RandomSource, d: RandomSource, favor: number) {
  const size = 2 + draw(d, favor >= 2 ? policy.friendly : favor <= -2 ? policy.distrusted : policy.neutral);
  return Array.from({ length: size }, () => contrabandTypes[draw(r, policy.composition)]);
}
export function manifest(s: GameState) {
  const bag = s.diceInventory;
  return ownedDice(s)
    .filter(hasPermanentContraband)
    .map((d) => {
      const slot = bag.roster.includes(d.id) ? ('roster' as const) : ('storage' as const);
      return {
        id: d.id,
        slot,
        index: bag[slot].indexOf(d.id),
        effects: d.effects.map(({ type, level }) => ({ type, level })),
        levels: contrabandLevels(d),
        value: contrabandComponentValue(d),
      };
    });
}
export interface Contract {
  surrendered?: true;
  room?: boolean;
  epoch?: number;
  shipment: ReturnType<typeof shipment>;
  issued?: number[];
  review?: {
    dice: ReturnType<typeof manifest>;
    selected: number[];
    epoch: number;
    decision?: 'handover' | 'keep';
  };
}
export function cartelQuote(q: Quest) {
  const r = q.cartel!.review!;
  const dice = r.dice.filter((d) => r.selected.includes(d.id));
  const levels: Record<string, number> = {};
  for (const t of contrabandTypes) levels[t] = dice.reduce((n, d) => n + d.levels[t], 0);
  const complete = q.terms.requirements.every((t) => levels[t.id] >= t.required);
  return {
    dice,
    levels,
    complete,
    gold: q.arrival?contractGold(q,levels,complete):dice.reduce((n, d) => n + d.value, 0) * (complete ? policy.complete : policy.partial),
  };
}
export function changeFavor(s: GameState, id: 'police' | 'cartel', delta: number) {
  const f = s.quests!.favor;
  f[id] = adjustedFavor(favorValue(f, id), delta);
  return f[id];
}
export const cartelBehavior: QuestBehavior = {
  generate(_, rng, favor) {
    const box = shipment(rng.parameters, rng.difficulty, favor);
    return {
      cartel: { shipment: box },
      terms: {
        objective: 'Special Delivery • Return these Contraband levels after the Final Trial.',
        requirements: contrabandTypes
          .map((id) => ({ id, label: SPECIAL_DICE[id].name, required: box.filter((t) => t === id).length }))
          .filter((r) => r.required),
        highRisk: true,
        failOnBust: false,
        settlementMode: 'confirm',
        expectedGold:
          policy.complete *
          box.reduce((n, t) => n + contrabandComponentValue(createCollectibleDie(0, t, 1)), 0),
        dialogue: [
          'We have a shipment that needs to make it across the kingdom.',
          "We'd prefer you didn't ask what's inside.",
        ],
        settlementDialogue: ["Let's see what made it through."],
        failureConditions: [
          'Active Contraband attracts Police. Storage protects it.',
          'Missing goods or refusal may bring the Enforcer.',
        ],
      },
    };
  },
  accepted(s, q) {
    issueShipment(s, q.cartel!);
  },
  measure(s) {
    return collectionContraband(s.diceInventory).collection;
  },
  prepareSettlement(s, q) {
    const dice = manifest(s);
    q.cartel!.review = { dice, selected: q.cartel!.surrendered?[]:dice.map((d) => d.id), epoch: s.nextActionId };
    q.progress = cartelQuote(q).levels;
  },
  compensation(_, q) {
    return cartelQuote(q).gold;
  },
  settled(s, q) {
    if (q.stage !== 'refused') surrenderOwnedDice(s, cartelQuote(q).dice);
    if (
      q.settlement!.outcome === 'completed' &&
      !applyNpcInteraction(
        s,
        {
          chapter: q.chapter,
          sequence: (s.npcProgression.last?.sequence ?? 0) + 1,
          source: 'cartel-delivery',
          target: 'Enforcer',
          growth: 1,
        },
        'Enforcer',
      )
    )
      throw Error('Invalid delivery receipt');
  },
};
export function validateCartel(s: GameState, q: Quest) {
  const c = q.cartel;
  if (!c) {
    if ((s.rulesRevision ?? 1) >= 21 && q.character === 'cartel') throw Error('Missing Cartel shipment');
    return;
  }
  const r = c.review;
  if (
    (s.rulesRevision ?? 1) < 21 ||
    q.chapter < 5 ||
    (c.surrendered!==undefined&&(!q.arrival||c.surrendered!==true||!q.failure||r?.selected.length)) ||
    !!c.issued !== !['encounter', 'offer', 'declined'].includes(q.stage) ||
    (c.issued &&
      (new Set(c.issued).size !== c.shipment.length ||
        c.issued.length !== c.shipment.length ||
        c.issued.some((id) => !Number.isSafeInteger(id) || id < 0))) ||
    (c.room && q.stage !== 'offer') ||
    q.character !== 'cartel' ||
    ((s.rulesRevision ?? 1) >= 29 && q.terms.expectedGold !== 15 * c.shipment.length) ||
    c.shipment.length < 2 ||
    c.shipment.length > 4 ||
    !c.shipment.every((t) => contrabandTypes.includes(t)) ||
    contrabandTypes.some(
      (t) =>
        c.shipment.filter((x) => x === t).length !==
        (q.terms.requirements.find((a) => a.id === t)?.required ?? 0),
    ) ||
    (q.stage === 'settlement' && !r) ||
    (r &&
      ((r.decision !== undefined && !['keep', 'handover'].includes(r.decision)) ||
        !Number.isSafeInteger(r.epoch) ||
        new Set(r.selected).size !== r.selected.length ||
        r.selected.some((id) => !r.dice.some((d) => d.id === id)) ||
        (q.stage === 'settlement' && JSON.stringify(r.dice) !== JSON.stringify(manifest(s)))))
  )
    throw Error('Invalid Cartel manifest');
}
export function cartelError(s: GameState, q: Quest, a: QuestAction) {
  const r = q.cartel!.review!;
  const error = 'Review the current shipment first.';
  if (r.epoch !== a.epoch || JSON.stringify(r.dice) !== JSON.stringify(manifest(s))) return error;
  if(q.cartel!.surrendered)return a.type==='SETTLE_QUEST'?null:error;
  if (r.decision)
    return a.type === 'CANCEL_QUEST_DECISION' ||
      a.type === (r.decision === 'keep' ? 'REFUSE_QUEST' : 'SETTLE_QUEST')
      ? null
      : error;
  if (a.type === 'REVIEW_REFUSAL' || (a.type === 'REVIEW_HANDOVER' && (r.selected.length || !r.dice.length)))
    return null;
  return a.type === 'SELECT_SPECIMEN' && (a.all === true || r.dice.some((d) => d.id === a.dieId))
    ? null
    : error;
}
