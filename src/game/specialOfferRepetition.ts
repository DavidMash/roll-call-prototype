import type {
  GameState, ItemType, SpecialOffer, SpecialOfferIdentity, SpecialOfferRepetitionState, SpecialOfferType,
} from './types';

/** Central playtest knobs, measured in subsequently generated experienced Special Offer screens. */
export const SPECIAL_OFFER_REPETITION_COOLDOWNS = {
  acceptedScreens: 3,
  unselectedScreens: 1,
} as const;

export const initialSpecialOfferRepetitionState = (): SpecialOfferRepetitionState => ({
  screenOrdinal: 0,
  lastPresented: null,
  recentAccepted: [],
});

const isIdentity = (value: unknown): value is SpecialOfferIdentity => typeof value === 'string'
  && (value.startsWith('ordinary:') || value.startsWith('item:'));

export function normalizeSpecialOfferRepetitionState(value: SpecialOfferRepetitionState | undefined): SpecialOfferRepetitionState {
  const screenOrdinal = Math.max(0, Math.floor(value?.screenOrdinal ?? 0));
  const last = value?.lastPresented;
  const lastPresented = last && Number.isSafeInteger(last.screenOrdinal) && last.screenOrdinal > 0
    && last.screenOrdinal <= screenOrdinal
    ? { screenOrdinal: last.screenOrdinal, identities: [...new Set((last.identities ?? []).filter(isIdentity))].slice(0, 3) }
    : null;
  const latest = new Map<SpecialOfferIdentity, number>();
  for (const accepted of value?.recentAccepted ?? []) {
    if (!isIdentity(accepted.identity) || !Number.isSafeInteger(accepted.screenOrdinal)
      || accepted.screenOrdinal < 0 || accepted.screenOrdinal > screenOrdinal) continue;
    latest.set(accepted.identity, Math.max(latest.get(accepted.identity) ?? -1, accepted.screenOrdinal));
  }
  const recentAccepted = [...latest].map(([identity, acceptedOrdinal]) => ({ identity, screenOrdinal: acceptedOrdinal }))
    .filter(accepted => screenOrdinal - accepted.screenOrdinal <= SPECIAL_OFFER_REPETITION_COOLDOWNS.acceptedScreens)
    .sort((left, right) => left.screenOrdinal - right.screenOrdinal || left.identity.localeCompare(right.identity));
  return { screenOrdinal, lastPresented, recentAccepted };
}

export function specialOfferIdentity(offer: SpecialOffer): SpecialOfferIdentity {
  return offer.type === 'item' ? `item:${offer.itemType}` : `ordinary:${offer.type}`;
}

/** Preserve experienced-screen exclusions across a journaled rules transition. */
export function migrateLegacyOfferIdentities(state: Pick<GameState, 'specialOfferRepetition'>): void {
  const aliases: Partial<Record<SpecialOfferIdentity, SpecialOfferIdentity>> = {
    'ordinary:focus': 'item:playbook', 'ordinary:teamTraining': 'item:whistle',
    'ordinary:bottledFairy': 'item:fairyInABottle', 'ordinary:greatFairy': 'item:fairyInABottle',
    'ordinary:taxEvasion': 'item:taxEvasion', 'ordinary:silence': 'item:silencer',
    'ordinary:timeTravel': 'item:timeMachine',
  };
  const memory = state.specialOfferRepetition;
  if (memory.lastPresented) memory.lastPresented.identities = memory.lastPresented.identities.map(id => aliases[id] ?? id);
  for (const entry of memory.recentAccepted) entry.identity = aliases[entry.identity] ?? entry.identity;
}

export const ordinaryOfferIdentity = (type: SpecialOfferType): SpecialOfferIdentity => `ordinary:${type}`;
export const itemOfferIdentity = (type: ItemType): SpecialOfferIdentity => `item:${type}`;

export interface SpecialOfferRepetitionPlan {
  screenOrdinal: number;
  ordinaryCandidates: SpecialOfferType[];
  itemCandidates: ItemType[];
  excluded: { unselected: SpecialOfferIdentity[]; accepted: SpecialOfferIdentity[] };
  relaxed: { unselected: SpecialOfferIdentity[]; accepted: SpecialOfferIdentity[] };
}

/**
 * Applies restrictions to already-legitimate candidate pools. Relaxation changes only repetition protection:
 * discovery and gameplay eligibility never enter the relaxed sets.
 */
export function planSpecialOfferRepetition(
  state: Pick<GameState, 'specialOfferRepetition'>,
  ordinaryEligible: readonly SpecialOfferType[],
  itemEligible: readonly ItemType[],
  ordinaryNeeded: number,
  itemsNeeded: number,
  enabled = true,
): SpecialOfferRepetitionPlan {
  const repetition = normalizeSpecialOfferRepetitionState(state.specialOfferRepetition);
  const screenOrdinal = repetition.screenOrdinal + 1;
  const accepted = repetition.recentAccepted
    .filter(entry => screenOrdinal - entry.screenOrdinal <= SPECIAL_OFFER_REPETITION_COOLDOWNS.acceptedScreens)
    .sort((left, right) => left.screenOrdinal - right.screenOrdinal || left.identity.localeCompare(right.identity));
  const acceptedSet = new Set(accepted.map(entry => entry.identity));
  const unselected = repetition.lastPresented?.screenOrdinal === screenOrdinal - 1
    ? repetition.lastPresented.identities.filter(identity => !acceptedSet.has(identity)) : [];
  const excluded = enabled ? {
    unselected: [...new Set(unselected)],
    accepted: accepted.map(entry => entry.identity),
  } : { unselected: [], accepted: [] };
  const blocked = new Set<SpecialOfferIdentity>([...excluded.unselected, ...excluded.accepted]);
  const relaxed = { unselected: [] as SpecialOfferIdentity[], accepted: [] as SpecialOfferIdentity[] };
  const enough = () => ordinaryEligible.filter(type => !blocked.has(ordinaryOfferIdentity(type))).length >= ordinaryNeeded
    && itemEligible.filter(type => !blocked.has(itemOfferIdentity(type))).length >= itemsNeeded;

  if (!enough() && excluded.unselected.length) {
    for (const identity of excluded.unselected) blocked.delete(identity);
    relaxed.unselected.push(...excluded.unselected);
  }
  for (const entry of accepted) {
    if (enough()) break;
    blocked.delete(entry.identity);
    relaxed.accepted.push(entry.identity);
  }

  return {
    screenOrdinal,
    ordinaryCandidates: ordinaryEligible.filter(type => !blocked.has(ordinaryOfferIdentity(type))),
    itemCandidates: itemEligible.filter(type => !blocked.has(itemOfferIdentity(type))),
    excluded,
    relaxed,
  };
}

export function commitSpecialOfferPresentation(state: Pick<GameState, 'specialOfferRepetition'>,
  screenOrdinal: number, offers: readonly SpecialOffer[]): void {
  const repetition = normalizeSpecialOfferRepetitionState(state.specialOfferRepetition);
  if (screenOrdinal !== repetition.screenOrdinal + 1)
    throw new Error('Special Offer screen ordinal must advance exactly once.');
  repetition.screenOrdinal = screenOrdinal;
  repetition.lastPresented = { screenOrdinal, identities: offers.map(specialOfferIdentity) };
  repetition.recentAccepted = repetition.recentAccepted.filter(entry =>
    screenOrdinal - entry.screenOrdinal <= SPECIAL_OFFER_REPETITION_COOLDOWNS.acceptedScreens);
  state.specialOfferRepetition = repetition;
}

export function commitSpecialOfferAcceptance(state: Pick<GameState, 'specialOfferRepetition' | 'specialOffer'>,
  offer: SpecialOffer): { identity: SpecialOfferIdentity; screenOrdinal: number } {
  const repetition = normalizeSpecialOfferRepetitionState(state.specialOfferRepetition);
  const screenOrdinal = state.specialOffer?.screenOrdinal ?? repetition.screenOrdinal;
  if (screenOrdinal !== repetition.screenOrdinal)
    throw new Error('Special Offer acceptance does not match the current experienced screen.');
  const identity = specialOfferIdentity(offer);
  repetition.recentAccepted = repetition.recentAccepted.filter(entry => entry.identity !== identity);
  repetition.recentAccepted.push({ screenOrdinal, identity });
  repetition.recentAccepted.sort((left, right) => left.screenOrdinal - right.screenOrdinal
    || left.identity.localeCompare(right.identity));
  state.specialOfferRepetition = repetition;
  return { identity, screenOrdinal };
}
