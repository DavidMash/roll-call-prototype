export const characters = {
  caravan: ['The Caravan', 'Traveling merchants', '#ffc579', [
    'Greetings, traveler!', "We’ve got more cargo than we can carry.", 'Would you mind taking some of it off our hands?',
  ]],
  cartel: ['The Cartel', 'The syndicate', '#dc5745', [
    'We have a job for you.', 'You’ll be transporting some merchandise.', 'We expect everything to arrive safely.',
  ]],
  collector: ['The Collector', 'Curator of curiosities', '#f4d564', [
    'Well, well…', 'What an extraordinary collection you have.', 'Perhaps you could help me complete mine.',
  ]],
  gambler: ['The Gambler', 'Inveterate risk-taker', '#77e5a3', [
    'Feeling lucky?', 'Of course you are.', 'How about we make things a little more interesting?',
  ]],
  broker: ['The Broker', 'Investment dealer', '#8ad9e9', [
    'Your Gold could be working much harder for you.', 'I have an investment opportunity.', 'One I think you’ll find quite profitable.',
  ]],
  pilgrim: ['The Pilgrim', 'Wayfarer and companion', '#e9dab5', [
    'Forgive the interruption, traveler.', 'My companion and I have come a long way.', 'Would you help us finish our journey?',
  ]],
  hunter: ['The Hunter', 'Patient tracker', '#ebbb63', [
    'Quiet.', 'There’s something moving out there.', 'Help me track it down.',
  ]],
  hitman: ['The Hitman', 'Contract killer', '#d1d3d2', [
    'I need someone removed.', 'You’ll know them when you see them.', 'Interested?',
  ]],
  police: ['The Police', 'Patrol detail', '#a2bfec', [
    'Hold it right there.', 'We’ve received reports of suspicious activity.', 'Mind telling us what you’re carrying?',
  ]],
  enforcer: ['The Enforcer', 'Cartel muscle', '#bf4537', [
    'You’re late.', 'The Cartel wants its merchandise.', 'Let’s settle this.',
  ]],
  hexer: ['The Hexer', 'Original encounter', '#b4d798', [
    'I have been sent to stop you from going further.', "Here's a little gift...",
  ]],
} as const;

export type Character = keyof typeof characters;
export type NewCharacter = Exclude<Character, 'hexer'>;
export type OrdinaryCharacter = Exclude<NewCharacter, 'police' | 'enforcer'>;
type CatalogEntry = { rarity: 'common' | 'uncommon' | 'rare' | 'legendary'; chapter: number; mandatory?: true };
export const ordinaryCharacters: Record<OrdinaryCharacter, CatalogEntry> = {
  caravan: { rarity: 'common', chapter: 2 }, pilgrim: { rarity: 'common', chapter: 2 }, hunter: { rarity: 'common', chapter: 2 },
  collector: { rarity: 'uncommon', chapter: 2 }, gambler: { rarity: 'uncommon', chapter: 3 }, broker: { rarity: 'uncommon', chapter: 4 },
  cartel: { rarity: 'rare', chapter: 5, mandatory: true }, hitman: { rarity: 'legendary', chapter: 8 },
};
export const chapterCharacters = {
  ...ordinaryCharacters,
  hexer: { rarity: 'rare', chapter: 2, mandatory: true },
} as const;
export type ChapterCharacter = keyof typeof chapterCharacters;
export function isQuestIssuer(id: ChapterCharacter): id is OrdinaryCharacter {
  return Object.hasOwn(ordinaryCharacters, id);
}
export const specialCharacters = ['police', 'enforcer', 'inferno'] as const;


