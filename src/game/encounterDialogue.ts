import { hashSeed } from './rng';
import type { Quest } from './quests';
import type { GameState } from './types';

// A read-only address for occasional observations. Opening a screen never advances a stream.
export function observationDue(seed: string, speaker: string, chapter: number) {
  return hashSeed(JSON.stringify([seed, 'dialogue', speaker, chapter])) % 4 === 0;
}

export const questGreetings = {
  caravan: {
    returning: ["Heading east? So are we!", "We're getting quite good at packing up on short notice!",
      "There you are! We've saved you a seat by the fire."],
    favored: "When we finally settle down, you'll have to come visit!",
    distrusted: "A small shipment this time.",
    late: "We used to make this journey both ways.",
    kingdom: "Best keep your papers somewhere handy. All thirty-seven of them.",
  },
  collector: {
    returning: ["You simply wouldn't believe what I found yesterday!", "I've been looking everywhere for one of these!",
      "Back from the road? Do tell!"],
    favored: "My dear fellow enthusiast! I saved a page for your next find!",
    late: "Some of these specimens are getting awfully difficult to find.",
    kingdom: "Everyone around here seems terribly fond of Ones. Dreadfully monotonous.",
  },
  hunter: {
    returning: ["Plenty of game around here.", "Wind’s in our favor.", "Shall we see what passed this way?"],
    favored: "Good. You know the tracks.",
    late: "They've started moving before we even arrive.",
  },
} as const;

export function questGreeting(state: GameState, quest: Quest, favor: number) {
  const id = quest.character;
  if (id !== 'caravan' && id !== 'collector' && id !== 'hunter') return;
  const previous = state.quests?.contracts.filter(contract => contract.character === id) ?? [];
  if (!previous.length) return; // The issuer supplies the first meeting and the actual request.
  const lines = questGreetings[id];
  const chapter = quest.chapter;
  const kingdom = state.chapterPlans[chapter]?.kingdom;
  const lastLine = previous.at(-1)?.terms.dialogue?.[0];
  let greeting: string | undefined;
  if (observationDue(state.seed, id, chapter)) {
    if (id === 'caravan' && kingdom === 'draconian') greeting = questGreetings.caravan.kingdom;
    else if (id === 'collector' && kingdom === 'militant') greeting = questGreetings.collector.kingdom;
    else if (chapter >= 8) greeting = lines.late;
  }
  if (!greeting && favor >= 2) greeting = lines.favored;
  if (!greeting && favor <= -2 && id === 'caravan') greeting = questGreetings.caravan.distrusted;
  if (greeting && greeting !== lastLine) return greeting;
  const offset = (previous.length - 1) % lines.returning.length;
  const ordinary = lines.returning[offset];
  return ordinary === lastLine ? lines.returning[(offset + 1) % lines.returning.length] : ordinary;
}

export const hexerRemarks = {
  returning: ["Still going, are we?", "How troublesome."],
  chuckle: ["Hehehe...", "Let's see if this slows you down."],
  kingdom: ["Oh, don't look at me.", "It was like this when I got here."],
  inferno: ["Oh, you've been talking to it again.", "Hehehe..."],
  promises: ["Oh dear.", "You've been making promises again."],
  late: ["You know, I've been doing my very best to help you.", "Hehehe... Believe it or not."],
} as const;

export function chapterHexerRemark(state: GameState, chapter: number, visit: number) {
  if (visit <= 1) return;
  if (observationDue(state.seed, 'hexer', chapter)) {
    if (state.chapterPlans[chapter]?.kingdom === 'corrupted') return hexerRemarks.kingdom;
    if (state.engulfmentLevel >= 2) return hexerRemarks.promises;
    if (chapter >= 8) return hexerRemarks.late;
    if (Object.values(state.chapterLifecycle).some(entry => entry?.infernoCompleted)) return hexerRemarks.inferno;
  }
  if (visit % 4 === 2) return hexerRemarks.returning;
  if (visit % 4 === 3) return hexerRemarks.chuckle;
}

export const merchantGreetings = {
  first: ['Ah! A new customer!', 'A traveler such as yourself should never venture forth unprepared.',
    'Fortunately, I have everything you’ll need!'],
  returning: ['Fancy seeing you here!', 'I’ve just received a fresh shipment.'],
  familiar: ['Ah, there you are!', 'Have a look at what I’ve brought you this time.'],
  opportunity: ['Another kingdom, another opportunity!', 'See anything you like?'],
  business: ['Business has been wonderful since you came along!', 'I had a feeling I’d find you here.'],
  regular: ['You’re becoming quite a regular!', 'I’ve just received a fresh shipment.'],
  free: ['Fancy seeing you here!', 'Go on! Your first refresh is on the house!'],
  favored: ['For one of my favorite customers?', 'I suppose I could make an exception.'],
  specialty: ['I had a feeling you’d appreciate this one.', 'I put it aside especially for you.'],
  late: ["You're about the only customer I can count on these days.", 'Anyway! See anything you like?'],
  clockwork: ["You're early!", "That's illegal here, you know."],
};

export const merchantReactions = {
  purchase: 'Excellent taste!',
  additional: 'Now that’s a customer!',
  expensive: 'Worth every last coin!',
  refresh: 'I’ve just received a fresh shipment.',
  farewell: 'Until we meet again!',
  browsing: 'Just browsing, were we?',
};

export function merchantGreeting(state: GameState) {
  const { chapter, benefits } = state.merchant!;
  if (chapter === 1 && !benefits) return merchantGreetings.first;
  const ordinary = [merchantGreetings.returning, merchantGreetings.familiar, merchantGreetings.opportunity,
    merchantGreetings.business, merchantGreetings.regular];
  let lines = ordinary[Math.max(0, chapter - 2) % ordinary.length];
  if (observationDue(state.seed, 'merchant', chapter)) {
    if (state.chapterPlans[chapter]?.kingdom === 'clockwork') lines = merchantGreetings.clockwork;
    else if (chapter >= 8) lines = merchantGreetings.late;
  }
  if (benefits >= 2) return chapter % 2 ? merchantGreetings.specialty : [lines[0], merchantGreetings.specialty[1]];
  if (benefits >= 1) return [lines[0], merchantGreetings.free[1]];
  return lines;
}
