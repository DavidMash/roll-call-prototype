import { addressedRng, chapterBagChoice } from './rng';
import type { Board, BossType } from './types';

export const KINGDOMS = {
  draconian: {
    name: 'THE DRACONIAN KINGDOM', theme: 'Imprisonment and excessive laws', primary: '#22C7E8', secondary: '#385675',
    flavor: 'In this kingdom, there is a law for everything.\nAnd a cell for everyone.',
    trial: 'dungeon', trialName: 'THE DUNGEON', mechanic: 'warden', chapter: 2,
    rule: 'Choose one starting Die. Each manual Hand releases the next locked Die in Roster order.',
  },
  clockwork: {
    name: 'THE CLOCKWORK KINGDOM', theme: 'Compulsory precision', primary: '#D4A352', secondary: '#334875',
    flavor: 'Every citizen rises at the same hour.\nEvery citizen takes the same steps.\nEven the rebels march in time.',
    trial: 'pendulum', trialName: 'THE PENDULUM', mechanic: 'pendulum', chapter: 1,
    rule: 'Play the requested side to switch between Left and Right Hands. A wrong-side play scores ×0.5.',
  },
  hypnotized: {
    name: 'THE HYPNOTIZED KINGDOM', theme: 'Manufactured happiness', primary: '#B962EE', secondary: '#46D9C8',
    flavor: "The King assures his people that they are happy.\nThey couldn't agree more.",
    trial: 'grandIllusion', trialName: 'THE GRAND ILLUSION', mechanic: 'magician', chapter: 1,
    rule: 'One Die disappears. Play three called Left Hands to recover it. Start with twice the normal Manual Rerolls.',
  },
  corrupted: {
    name: 'THE CORRUPTED KINGDOM', theme: 'Corruption and neglect', primary: '#98B745', secondary: '#715078',
    flavor: "The King insists there's nothing wrong with the water.\nHe's had it shipped in from elsewhere for years.",
    trial: 'blight', trialName: 'THE BLIGHT', mechanic: 'infected', chapter: 2,
    rule: 'Scoring infects the exposed faces of scoring Dice. An exposed infected face loses 3 Pips and suppresses special effects.',
  },
  vassalized: {
    name: 'THE VASSALIZED KINGDOM', theme: 'Tribute and obedience', primary: '#985ACD', secondary: '#D4A741',
    flavor: 'The King answers to a greater power.\nYou answer to the King.',
    trial: 'royalDecree', trialName: 'THE ROYAL DECREE', mechanic: 'caller', chapter: 2,
    rule: 'Play the demanded Hand before its deadline or lose half your accumulated Round score. A clearing Hand escapes the penalty.',
  },
  feudal: {
    name: 'THE FEUDAL KINGDOM', theme: 'Endless tribute', primary: '#DBB15E', secondary: '#496744',
    flavor: 'By the time the last lord has collected his share,\nthe first has returned for more.',
    trial: 'endlessHarvest', trialName: 'THE ENDLESS HARVEST', mechanic: 'marathon', chapter: 3,
    rule: 'Reach an increased Goal. Each manual Hand returns after six other manual Hands.',
  },
  militant: {
    name: 'THE MILITANT KINGDOM', theme: 'Compulsory conformity', primary: '#BD4351', secondary: '#EBDFC6',
    flavor: 'One Crown. One banner. One people.\nOne.',
    trial: 'firstLegion', trialName: 'THE FIRST LEGION', mechanic: 'snakeEyes', chapter: 1,
    rule: 'Scored faces turn into Ones for the rest of this Trial.',
  },
} as const satisfies Record<string, { name: string; theme: string; primary: string; secondary: string; flavor: string;
  trial: string; trialName: string; mechanic: BossType; chapter: number; rule: string }>;

export type KingdomId = keyof typeof KINGDOMS;
export type Kingdom = typeof KINGDOMS[KingdomId];
export const KINGDOM_IDS = Object.keys(KINGDOMS) as KingdomId[];
export const HARVEST_GOAL_MULTIPLIER = 1.25;

export function kingdomForChapter(seed: string, chapter: number): KingdomId {
  return chapterBagChoice(chapter, n => KINGDOM_IDS.filter(id => KINGDOMS[id].chapter <= n),
    n => addressedRng(seed, 'kingdom.selection', n));
}

export function trialAt(board: Pick<Board, 'chapterPlans'>, round: number, mechanic?: BossType | null) {
  const id = round > 0 && round % 6 === 0 ? board.chapterPlans[Math.ceil(round / 6)]?.kingdom : undefined;
  const kingdom = id && KINGDOMS[id];
  return kingdom && (!mechanic || kingdom.mechanic === mechanic) ? kingdom : undefined;
}
