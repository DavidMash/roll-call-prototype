import { CONFIG, interestStart, interestThreshold } from '../game/config';
import { activeItems } from '../game/items';
import type { GameState } from '../game/types';
import { TREASURIES } from '../game/treasuries';
import { encounterInfo } from '../game/bosses';
import { fullChapterLabels } from '../game/chapters';
import { potLimit } from '../game/treasuryPot';

export type Coin = 'gold' | 'temper';
export type Row = {
  label: string;
  currency: Coin;
  value: number;
  origin: string;
  detail: string;
  source?: 'boss';
  cap?: number;
};
export function objective(s: GameState) {
  const t = s.roundSummary?.treasury?.trial ?? s.treasury;
  const boss = s.roundSummary?.bossType ?? s.boss?.type;
  return (
    (t ? TREASURIES[t.id].name : boss ? encounterInfo(s, s.round, boss)?.name : undefined)?.toUpperCase() ??
    (s.runMode === 'scenario' ? 'ROUND ' + s.round : fullChapterLabels(s.round).round)
  );
}

// The receipt owns the amounts. Attempt evidence is only for explaining limits.
export function collection(s: GameState) {
  const r = s.roundSummary;
  if (
    !r ||
    s.phase !== 'roundSummary' ||
    (s.rulesRevision ?? 1) < 30 ||
    r.round !== s.round ||
    r.goldAfter !== s.gold
  )
    return null;
  const a = r.sources,
    t = r.temper,
    u = s.infernoRewards.upgrades,
    attempt = s.stats.rounds.at(-1);
  const tax =
    s.specialOfferEffects.taxEvasionRounds > 0 ||
    !!s.roundCheckpoint?.board.specialOfferEffects.taxEvasionRounds ||
    !!activeItems(s, 'taxEvasion').length ||
    s.historyV2.some(
      (e) =>
        e.round === s.round &&
        e.attempt === s.roundAttemptNumber &&
        e.timelineId === s.historyV2TimelineId &&
        e.kind === 'item_lifecycle' &&
        e.itemType === 'taxEvasion' &&
        e.transition === 'applied',
    );
  const held = s.lastRoundPayout?.heldGoldSnapshot;
  const start = interestStart(s);
  const next = interestThreshold(a.interestGold / (tax ? 2 : 1) + 1, start);
  const maximum = u.interestCap * (tax ? 2 : 1);
  const rows: Row[] = [];
  const bar = '.live-score-panel, .duel-field';
  const badge = '[data-testid="stat-round"]';
  const add = (
    label: string,
    currency: Coin,
    value: number,
    origin: string,
    detail: string,
    cap?: number,
    source?: Row['source'],
  ) => {
    if (value > 0 || cap) rows.push({ label, currency, value, origin, detail, cap, source });
  };
  add('Round reward', 'gold', a.baseRewardGold, bar, 'Base Gold for clearing this Round.');
  const granted = attempt?.manualRerollsGranted;
  // Extra charges can raise the opportunity. Care Package charges are not redeemable.
  const rerolls =
    granted !== undefined &&
    granted >= a.unusedRerollGold &&
    (attempt?.manualRerollChargesSpent ?? 0) + a.unusedRerollGold === granted
      ? granted
      : undefined;
  add(
    'Unused rerolls',
    'gold',
    a.unusedRerollGold,
    '.reroll-action',
    'Each unused manual charge pays 1 Gold. Separate Care Package charges do not pay.',
    rerolls,
  );
  add(
    'Interest',
    'gold',
    a.interestGold,
    '[data-testid="stat-gold"]',
    (tax ? 'Tax Evasion doubles Interest and its limit. ' : '') +
      ((s.rulesRevision ?? 1) >= 32 && held !== undefined
        ? ((s.rulesRevision ?? 1) >= 33 ? `Interest starts at ${start}G. Each threshold doubles. ` : '') +
          `Gold held ${held}G.` +
          (a.interestGold < maximum ? ` Next Interest at ${next}G (${next - held}G more).` : '')
        : (tax ? 2 : 1) + ' Gold per ' + CONFIG.interestInterval + ' held before payout.'),
    maximum,
  );
  add(
    'Overkill',
    'temper',
    t.overkill,
    bar,
    'Each full 20% of the Goal scored beyond it earns 1 Temper.',
    u.overkillTemperCap,
  );
  add(
    'Scorecard refresh',
    'temper',
    t.boardRefresh,
    '.scorecard-panel',
    'Temper retained for refreshing the Scorecard during this attempt.',
  );
  add('Boss reward', 'gold', a.bossRewardGold, badge, 'Additional Gold for this encounter.', undefined, 'boss');
  add('Boss reward', 'temper', t.boss + t.miniBoss, badge, 'Additional Temper for this encounter.', undefined, 'boss');
  const paidIron = s.battleJournal?.awaiting ? (t.hotIron ?? 0) : 0;
  if (!paidIron)
    add(
      'Hot Iron',
      'temper',
      t.hotIron ?? 0,
      '[data-testid="item-inventory"]',
      '25 Temper per qualifying Hot Iron.',
    );
  if (r.treasury)
    add(
      'Treasury pot',
      'gold',
      a.treasuryGold ?? 0,
      '.pot-art',
      'The balance remaining in the pot on a successful clear.',
      r.treasury.trial.pot ? potLimit(r.treasury.trial) : undefined,
    );
  const total = { gold: 0, temper: 0 };
  for (const row of rows) total[row.currency] += row.value;
  if (
    total.gold !== s.lastRoundPayout?.totalRoundRewardGold ||
    total.temper + paidIron !== t.total ||
    total.gold > s.gold ||
    total.temper > s.temper
  )
    return null;
  const prior = [
    ['Golden', a.goldenGold],
    ['Jackpot', a.jackpotGold],
    ['Other', a.otherGold],
    ['Treasury', a.treasuryEarnedGold],
  ] as const;
  const paid = prior.filter(([, v]) => v).map(([k, v]) => k + ' +' + v + 'G');
  if (paidIron) paid.push('Hot Iron +' + paidIron + 'T');
  return { rows, total, delivered: paid.join(' · ') };
}
