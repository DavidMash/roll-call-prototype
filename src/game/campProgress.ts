import type { Board, ShopStage } from './types';

type Progress = Pick<Board, 'rulesRevision' | 'campLevel'>;
export const progressive = (s: Progress) => (s.rulesRevision ?? 1) >= 25;
export const firstGift = (s: Progress & Pick<Board, 'infernoVisit'>) =>
  progressive(s) && s.infernoVisit?.chapter === 1;
export const arrivals = ['Visit', 'Trainer', 'Dealer', 'Inferno', 'Smith'] as const;
export type Arrival = (typeof arrivals)[number];
export const serviceOrder: ShopStage[] = ['train', 'shop', 'flames', 'forge'];
export function services(s: Progress) {
  return serviceOrder.slice(0, progressive(s) ? (s.campLevel ?? 0) : 4);
}
export const showTemper = (s: Progress) => services(s).includes('forge');
export const collectionOnly = (s: Progress) => progressive(s) && !services(s).includes('shop');

// Called only on the successful forward path, never for a shop detour or retry.
export function arrivalAfter(s: Progress & Pick<Board, 'round'>): Arrival {
  const level = s.campLevel ?? 0;
  return level < 4 && s.round === [1, 3, 6, 9][level] ? arrivals[level + 1] : 'Visit';
}
export function prepareServices(s: Board, clear: boolean) {
  const shop = s.shop!;
  if (!progressive(s)) return;
  const opening = clear && ((s.rulesRevision ?? 1) >= 26 ? shop.kind === 'post_boss' : s.round === 6 && s.chapterLifecycle[1]?.infernoCompleted);
  const arrival = clear ? arrivalAfter(s) : 'Visit';
  if (arrival !== 'Visit') s.campLevel = arrivals.indexOf(arrival);
  if (clear && !opening) shop.arrival = arrival;
  s.forgeUnlocked = showTemper(s);
  const stage = arrival !== 'Visit' || opening ? services(s).at(-1) : services(s)[0];
  shop.stage = stage ?? 'train';
  shop.navigationHistory = [shop.stage];
}
