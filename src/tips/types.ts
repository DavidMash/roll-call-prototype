import type { GameEvent, GameState, HandId } from '../game/types';

export type TipTopicId =
  | 'welcome' | 'round-goal' | 'play-hand' | 'read-score' | 'used-hands' | 'reroll-dice'
  | 'round-payout' | 'first-shop' | 'boss-rounds' | 'flames' | 'stoke-flame' | 'charge'
  | 'scorecard-refresh' | 'inferno' | 'forging' | 'bust' | 'roster-storage';

export type TipLifetime = 'opening' | 'screen' | 'context' | 'event';

export interface ScoreTipSnapshot {
  hand: HandId;
  handName: string;
  diceDescription: string;
  pipsCount: number;
  handMultiplier: number;
  consumed: boolean;
}

export interface StorageTipSnapshot {
  dieId: number;
  dieName: string;
  storageIndex: number;
}

export interface TipsRuntimeFacts {
  state: GameState;
  event: GameEvent | null;
  openingStage: 'welcome' | 'goal' | 'done';
  scoreSnapshot: ScoreTipSnapshot | null;
  naturalRefreshSeen: boolean;
  storageSnapshot: StorageTipSnapshot | null;
}

export interface TipPresentation {
  topicId: TipTopicId;
  variantId: string;
  seenKey: string;
  title: string;
  message: string;
  priority: number;
  lifetime: TipLifetime;
  anchor?: string;
  placement?: 'default' | 'below-anchor';
}

export interface TipVariant {
  id: string;
  message: string | ((facts: TipsRuntimeFacts) => string);
  when?: (facts: TipsRuntimeFacts) => boolean;
}

export interface TipCatalogEntry {
  id: TipTopicId;
  revision: number;
  title: string;
  priority: number;
  lifetime: TipLifetime;
  eligibility: (facts: TipsRuntimeFacts) => boolean;
  anchor?: string | ((facts: TipsRuntimeFacts) => string | undefined);
  placement?: 'default' | 'below-anchor';
  trackVariantsSeparately?: boolean;
  variants: readonly TipVariant[];
}
