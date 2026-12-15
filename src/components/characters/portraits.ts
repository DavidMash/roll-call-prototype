export type Pose = 'entrance' | 'idle' | 'speaking' | 'pleased' | 'displeased' | 'exit';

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
export const roster = Object.keys(characters) as Character[];

// Left eye, centered at the origin. The right lid reflects across the nose.
export const apertures = {
  host: 'M-30 2 C-24 -17 1 -19 21 -10 Q29 -6 30 1 C15 14 -13 17 -30 2Z',
  crescent: 'M-28 5 C-25 -17 9 -22 27 -2 C10 -8 -10 0 -28 5Z',
  round: 'M-22 1 C-22 -19 -4 -22 9 -17 C23 -13 26 3 18 12 C7 24 -18 17 -22 1Z',
  rake: 'M-33 -10 L-17 -9 Q10 -7 30 5 L21 10 Q-10 9 -33 -10Z',
  lens: 'M-30 -1 C-30 -18 -9 -25 10 -21 C26 -18 35 -1 27 11 C12 27 -17 25 -30 -1Z',
  wager: 'M-33 -7 Q-25 -4 -18 -12 Q-1 -25 29 -1 Q20 13 -1 15 Q-23 16 -33 -7Z',
  ledger: 'M-29 -5 Q-4 -12 26 -4 L29 0 Q4 9 -21 5Z',
  weary: 'M-30 1 Q-24 -5 -13 -4 Q4 1 28 -8 C25 7 6 17 -12 14 Q-24 12 -30 1Z',
  talon: 'M-34 -12 Q-21 -10 -12 -11 L31 1 Q17 4 4 10 Q-12 17 -24 3Z',
  blade: 'M-34 0 L-13 -3 L29 -1 L19 2 L-20 3Z',
  patrol: 'M-29 -6 L-21 -12 Q-2 -12 29 -4 L25 4 Q8 15 -13 10Z',
  brute: 'M-35 -15 L-19 -12 Q-2 -10 13 -3 L31 3 L24 11 Q13 17 -3 13 Q-20 9 -29 -2Z',
} as const;

export type EyeShape = keyof typeof apertures;
type Member = { x: number; y: number; scale: number; shape: EyeShape; color?: string; tilt?: number; delay?: number };
// Back to front. The last pair carries the dialogue and expression.
export const ensembles: Record<NewCharacter, Member[]> = {
  caravan: [
    { x: 104, y: 62, scale: .63, shape: 'crescent', color: '#e4ac62', tilt: -9, delay: .25 },
    { x: 321, y: 43, scale: .56, shape: 'round', color: '#e2b65f', tilt: 7, delay: .78 },
    { x: 387, y: 100, scale: .74, shape: 'host', color: '#d58b53', tilt: -8, delay: .48 },
    { x: 146, y: 134, scale: .65, shape: 'round', color: '#e3ab5a', tilt: 6, delay: 1.02 },
    { x: 232, y: 88, scale: 1.15, shape: 'host', tilt: -4, delay: .06 },
  ],
  cartel: [
    { x: 95, y: 70, scale: .73, shape: 'rake', color: '#cc5542', delay: .1 },
    { x: 385, y: 70, scale: .73, shape: 'rake', color: '#cc5542', delay: .25 },
    { x: 240, y: 103, scale: 1.47, shape: 'rake', delay: 1.05 },
  ],
  collector: [{ x: 239, y: 88, scale: 1.32, shape: 'lens', tilt: -7 }],
  gambler: [{ x: 240, y: 89, scale: 1.38, shape: 'wager', tilt: -6 }],
  broker: [{ x: 240, y: 87, scale: 1.38, shape: 'ledger' }],
  pilgrim: [{ x: 335, y: 119, scale: .44, shape: 'round', color: '#cfbb8f', delay: .9 },
    { x: 221, y: 81, scale: 1.28, shape: 'weary', tilt: 6 }],
  hunter: [{ x: 240, y: 87, scale: 1.48, shape: 'talon', tilt: -3 }],
  hitman: [{ x: 240, y: 87, scale: 1.43, shape: 'blade', tilt: 2 }],
  police: [{ x: 105, y: 90, scale: .7, shape: 'patrol', color: '#d27c81', delay: .15 },
    { x: 374, y: 81, scale: .73, shape: 'patrol', color: '#719ed2', delay: .55 },
    { x: 240, y: 110, scale: 1.19, shape: 'patrol', delay: .8 }],
  enforcer: [{ x: 240, y: 86, scale: 2.89, shape: 'brute', tilt: 1 }],
};
