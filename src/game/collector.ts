import { DICE_OFFER_COUNT, DICE_RARITY_ORDER, DICE_RARITY_WEIGHTS, shopDiceByRarity } from './diceEconomy';
import { ownedDice } from './inventory';
import { surrenderOwnedDice } from './questInventory';
import { roundQuestPayment } from './questPayment';
import { addressedRng, hashSeed, randomIndex } from './rng';
import { permanentEffectOf, SHOP_SPECIAL_DIE_TYPES, SPECIAL_DICE } from './specialDice';
import type { Quest, QuestAction, QuestBehavior } from './quests';
import type { DiceOffer, DiceRarity, GameState, SpecialDieType, RandomSource } from './types';

export const collectorWeights = [
  [80,20,0,0], [65,30,5,0], [50,35,15,0], [40,30,25,5],
  [25,35,30,10], [15,25,40,20], [5,15,45,35],
] as const;
const quantities: Record<DiceRarity, readonly number[]> = {
  common: [3,4,5], uncommon: [2,3], rare: [1], legendary: [1],
};

function counts(rarity:DiceRarity,leg=1){
 if(leg===2&&rarity==='common')return [3,4];
 if(leg===3&&rarity==='common')return [2,3];
 if(leg===2&&rarity==='uncommon')return [2];
 if(leg===3&&rarity==='uncommon')return [1,2];
 return quantities[rarity];
}
export interface CollectionRequest {
  unitPrice?:number;
  type: SpecialDieType;
  review?: {
    dice: ReturnType<typeof specimens>;
    selected: number[];
    epoch: number;
    decision?: 'keep' | 'handover';
  };
}
type Ownership = Pick<GameState, 'diceInventory'>;
export function collectedLevels(state: Ownership, type: SpecialDieType) {
  return ownedDice(state).reduce((n, d) => Math.min(Number.MAX_SAFE_INTEGER, n + (permanentEffectOf(d, type)?.level ?? 0)), 0);
}
export function specimens(state: Ownership, type: SpecialDieType) {
  return (['roster','storage'] as const).flatMap(slot => state.diceInventory[slot].flatMap((id,index) => {
    if (id === null) return [];
    const die = state.diceInventory.instances[id];
    const level = permanentEffectOf(die, type)?.level;
    return level ? [{ id, slot, index, level, effects: die.effects.map(e => [
      e.id, e.type, e.level, e.persistent.vintageAppreciation, e.persistent.greedyVintageInvestment,
      e.persistent.weightedFace, e.persistent.jumpingBeanNumber,
    ] as const) }] : [];
  }));
}
export function collectorPayment(type: SpecialDieType, levels: number) {
  return roundQuestPayment(BigInt(SPECIAL_DICE[type].componentSalvage) * BigInt(levels) * 3n, 2n);
}
export function eligibleRequests(state: GameState) {
  const candidates = SHOP_SPECIAL_DIE_TYPES.flatMap(type => {
    const rarity = SPECIAL_DICE[type].rarity;
    const held = collectedLevels(state, type);
    const amounts = counts(rarity,(state.rulesRevision??1)>=28?(state.round-1)%6+1:1).filter(q => q > held);
    return amounts.length ? [{type, rarity, amounts}] : [];
  });
  const previous = state.quests?.contracts.slice().reverse().find(q => q.collection)?.collection?.type;
  const alternatives = candidates.filter(c => c.type !== previous);
  return alternatives.length ? alternatives : candidates;
}
export function generateRequest(state: GameState, favor: number, rarityRng: RandomSource, requestRng: RandomSource) {
  const candidates = eligibleRequests(state);
  const weights = collectorWeights[favor + 3];
  const available = DICE_RARITY_ORDER.map((rarity,i) => ({rarity, weight:weights[i]}))
    .filter(t => candidates.some(c => c.rarity === t.rarity));
  const total = available.reduce((sum,t) => sum+t.weight,0);
  let ticket = rarityRng.next() * total;
  const rarity = (available.find(t => (ticket -= t.weight) < 0) ?? available[0]).rarity;
  const tier = candidates.filter(c => c.rarity === rarity);
  const {type, amounts} = tier[randomIndex(requestRng,tier.length)];
  return {type, required: amounts[randomIndex(requestRng,amounts.length)]};
}
export function naturalAppearance(type: SpecialDieType, count = DICE_OFFER_COUNT) {
  const rarity = SPECIAL_DICE[type].rarity;
  const total = Object.values(DICE_RARITY_WEIGHTS).reduce((a,b) => a+b,0);
  const slot = DICE_RARITY_WEIGHTS[rarity] / total / shopDiceByRarity[rarity].length;
  return 1 - (1-slot) ** count;
}
export function assistCollectorOffers(offers: DiceOffer[], type: SpecialDieType, depth: number, rng: RandomSource) {
  if (depth < 1 || !offers.length || offers.some(o => o.dieType === type)) return;
  const p = naturalAppearance(type, offers.length);
  const target = Math.min(.5, p + (depth === 1 ? .1 : depth === 2 ? .3 : .5));
  if (target <= p || rng.next() >= (target-p)/(1-p)) return;
  const offer = offers[randomIndex(rng,offers.length)];
  Object.assign(offer, {dieType:type, rarity:SPECIAL_DICE[type].rarity, price:SPECIAL_DICE[type].purchasePrice});
}
export function assistCollectorShop(s: GameState, q: Quest | undefined, depth: number) {
  const type = q?.collection?.type;
  if (!type || q.stage !== 'active' || collectedLevels(s,type) >= q.terms.requirements[0].required) return;
  const shop = s.shop!;
  assistCollectorOffers(shop.offers,type,depth,addressedRng(s.seed,'quest.collector.shop',q.id,shop.visitId ?? s.round,depth));
}

export function selectedSpecimens(q: Quest) {
  const review = q.collection!.review!;
  return review.dice.filter(d => review.selected.includes(d.id));
}
export function collectionQuote(q: Quest) {
  const levels = selectedSpecimens(q).reduce((n,d) => Math.min(Number.MAX_SAFE_INTEGER,n+d.level),0);
  const need=q.terms.requirements[0].required;
  if(q.arrival)return {levels,gold:levels>=need?q.terms.expectedGold:q.collection!.unitPrice!*levels,complete:levels>=need};
  return {levels, gold:collectorPayment(q.collection!.type, levels), complete:levels >= q.terms.requirements[0].required};
}
export function collectionDecisionError(s: GameState, q: Quest, action: QuestAction) {
  const {type, review} = q.collection!;
  if (!review || review.epoch !== action.epoch || q.stage !== 'settlement') return 'This collection decision has expired.';
  const live = specimens(s,type);
  if (live.length !== review.dice.length || live.some((d,i) => {
    const old = review.dice[i];
    return d.level !== old.level || d.id !== old.id || d.slot !== old.slot || d.index !== old.index || d.effects.length !== old.effects.length
      || d.effects.some((effect,j) => effect.some((field,k) => field !== old.effects[j][k]));
  })) return 'The collection has changed.';
  switch (action.type) {
    case 'SELECT_SPECIMEN': return !review.decision && live.some(d => d.id === action.dieId) ? null : 'Choose an available specimen.';
    case 'REVIEW_HANDOVER': return !review.decision && review.selected.length ? null : 'Select at least one Die.';
    case 'REVIEW_REFUSAL': return !review.decision && live.length ? null : 'There are no Dice to keep.';
    case 'CANCEL_QUEST_DECISION': return review.decision ? null : 'No decision to cancel.';
    case 'REFUSE_QUEST': return live.length && review.decision === 'keep' ? null : 'Confirm keeping the collection first.';
    case 'SETTLE_QUEST': return !live.length || review.decision === 'handover' ? null : 'Review the selected Dice first.';
    default: return 'The collection is awaiting settlement.';
  }
}
export const collectorIntroductions = {
  first: ['Oh! A fellow enthusiast!', 'Come closer! Let me see those Dice!'],
  returning: ['You again! How delightful!', 'Back from the road? Do tell!'],
  favored: ['My dear fellow enthusiast!', 'I saved a page for your next find!'],
};

export const collectorReplies = {
  accept: ["Oh, splendid! I'll bring my specimen case!", "I'll keep a space on the shelf!"],
  decline: ["Of course! Keep an eye out for me, won't you?", "Another time, then. Happy collecting!"],
  complete: ["YOU FOUND THEM?! They're even more beautiful than I imagined!", "My collection at last! Here, take these. Please, I insist!"],
  partial: ["That's more than I had yesterday! Thank you, truly.", "Every specimen counts. May I take these off your hands?"],
  empty: ["Perhaps next time!", "Don't worry! The search is half the fun."],
  keep: ["Oh… you're keeping them? Well, yes. I suppose I would too.", "Back into your case, then. I quite understand."],
  forged: ["Oh! A combination! I do prefer pure specimens, but these will do nicely!", "Two curiosities in one! A little unusual for my shelves, but most welcome."],
  cursed: ["My goodness! Is that a Curse?! What an extraordinary specimen!", "Is it meant to whisper like that? Remarkable!"],
};
export function collectorReply(q: Quest, occasion: 'accept' | 'decline' | 'complete' | 'partial' | 'empty' | 'keep' | 'forged' | 'cursed') {
  return collectorReplies[occasion][hashSeed(q.id) % 2];
}
export function collectionReaction(q: Quest) {
  const review = q.collection!.review!;
  if (review.decision === 'keep') return collectorReply(q,'keep');
  const selected = selectedSpecimens(q);
  if (selected.some(d => d.effects.some(([,type]) => SPECIAL_DICE[type].cursed))) return collectorReply(q,'cursed');
  if (selected.some(d => d.effects.length > 1)) return collectorReply(q,'forged');
  const {levels,complete} = collectionQuote(q);
  return complete ? collectorReply(q,'complete') :
    `You found ${levels}! That's ${levels} more than I had yesterday!`;
}
export const collectorBehavior: QuestBehavior = {
  eligible: state => eligibleRequests(state).length > 0,
  generate(state, rng, favor) {
    const {type,required} = generateRequest(state,favor,rng.difficulty,rng.parameters);
    const {name,rarity} = SPECIAL_DICE[type];
    const rare = rarity === 'rare' || rarity === 'legendary';
    const noun = name + (required === 1 ? ' Die' : ' Dice');
    const greeting = favor >= 2 ? collectorIntroductions.favored
      : state.quests?.contracts.some(q => q.collection) ? collectorIntroductions.returning : collectorIntroductions.first;
    const article = /^[aeiou]/i.test(name) ? 'an' : 'a';
    return {collection:{type}, allowance:(1 + Number(rare) + Number(favor >= 2)) as 1|2|3,
      terms:{objective:`Collect ${required} ${noun} by Chapter’s end.`, requirements:[{id:type,label:name,required}],
        expectedGold:collectorPayment(type,required), highRisk:false, settlementMode:'confirm', failureConditions:[],
        dialogue:[greeting[randomIndex(rng.parameters,2)], rare ? `Have you ever seen ${article} ${name} Die? I've read about them for years!` : `Do you know where I could find some ${name} Dice?`,
          rare ? 'But to actually hold one…' : `Just ${required} would do! I'd be ever so grateful!`]}};
  },
  prepareSettlement(state,q) {
    const dice = specimens(state,q.collection!.type);
    q.collection!.review = {dice,selected:[],epoch:state.nextActionId};
    q.terms.settlementDialogue = dice.length ? ['There you are!', 'May I see what you found?'] :
      ['No luck, then?', "Don't worry yourself! I've been searching for years. Perhaps next time!"];
  },
  compensation: () => 0,
  settled(s,q) {
    if (q.settlement!.outcome !== 'refused') surrenderOwnedDice(s,selectedSpecimens(q));
  },
};

export function validateCollection(q: Quest) {
  const c = q.collection;
  if (!c) return;
  const requirement = q.terms.requirements[0];
  if (q.character !== 'collector' || q.delivery || !SHOP_SPECIAL_DIE_TYPES.includes(c.type)
    || q.terms.requirements.length !== 1 || requirement.id !== c.type
    || !counts(SPECIAL_DICE[c.type].rarity,q.arrival).includes(requirement.required)
    || (q.arrival?c.unitPrice!==SPECIAL_DICE[c.type].purchasePrice||q.terms.expectedGold!==Math.round(c.unitPrice*requirement.required*1.5):q.terms.expectedGold !== collectorPayment(c.type, requirement.required))
    || !!q.continuation !== !!c.review) throw new Error('Invalid collection request.');
  const r = c.review;
  if (r && (!Number.isSafeInteger(r.epoch) || r.epoch < 0 || !Array.isArray(r.dice) || !Array.isArray(r.selected)
    || new Set(r.selected).size !== r.selected.length || new Set(r.dice.map(d => d.id)).size !== r.dice.length
    || r.dice.some(d => !Number.isSafeInteger(d.id) || !Number.isSafeInteger(d.level) || d.level < 1
      || !Array.isArray(d.effects) || !d.effects.some(([,type,level]) => type === c.type && level === d.level))
    || !r.selected.every(id => r.dice.some(d => d.id === id))
    || (r.decision !== undefined && !['keep','handover'].includes(r.decision))
    || (r.decision === 'keep' && !r.dice.length) || (r.decision === 'handover' && !r.selected.length))) throw new Error('Invalid collection handover.');
}
