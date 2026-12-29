import type { OwnerPlayerProfile } from '../../server/playerProfileStore';
import { classifyRunHistoryV2Timelines } from '../game/runHistoryV2Timeline';
import { ledgerForState } from '../game/ledger';
import type { GameState } from '../game/types';
import { BADGES_BY_KEY } from './catalog';
import { originAt } from './conquestOrigin';

export function recapBadges(run: GameState, profile: OwnerPlayerProfile | null) {
  if (!profile || run.runMode !== 'normal') return [];
  const ledger = ledgerForState(run);
  const events = classifyRunHistoryV2Timelines(
    ledger.events,
    ledger.coverage,
    (e) => e.reason !== 'bust' && e.reason !== 'retreat',
  )
    .canonicalEvents()
    .filter((e) => Math.ceil(e.round / 6) === run.round / 6);
  return profile.achievements.flatMap((row) => {
    const badge = BADGES_BY_KEY.get(row.key);
    if (!badge || row.earnedAt == null || !row.origin || !profile.earnedBadgeKeys.includes(row.key))
      return [];
    return events.some((e) => originAt(ledger.runId, row.key, e) === row.origin) ? [badge] : [];
  });
}
