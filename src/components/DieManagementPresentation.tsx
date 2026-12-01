import { Badge, Group, Paper, Stack, Text } from '@mantine/core';
import { IconLock } from '@tabler/icons-react';
import { availableRanks, baseAvailableRanks } from '../game/dice';
import { CURSED_ROSTER_LOCK_REASON, type DieDisposalQuote } from '../game/dieManagement';
import { dieValuationBreakdown } from '../game/forge';
import { isCollectibleCursed, isCursedEffect, SPECIAL_DICE } from '../game/specialDice';
import type { CollectibleDie, Rank } from '../game/types';
import { CurrencyAmount } from './CurrencyAmount';
import { DieTypeLabel } from './DieTypeLabel';

export function CursedRosterLock({ die, compact = false }: { die: CollectibleDie; compact?: boolean }) {
  if (!isCollectibleCursed(die)) return null;
  return <Badge className="cursed-roster-lock" color="violet" variant="light" size={compact ? 'xs' : 'sm'}
    leftSection={<IconLock size={compact ? 10 : 12} aria-hidden="true" />} title={CURSED_ROSTER_LOCK_REASON}
    aria-label={CURSED_ROSTER_LOCK_REASON}>{compact ? 'LOCK' : 'ROSTER LOCKED'}</Badge>;
}

function SignedGold({ value }: { value: number }) {
  return <CurrencyAmount currency="gold" value={Math.abs(value)} sign={value > 0 ? '+' : value < 0 ? '\u2212' : ''} />;
}

export function DisposalLabel({ quote }: { quote: DieDisposalQuote }) {
  return <span className="button-currency-label">{quote.actionLabel}
    {quote.kind === 'sell' && <> <CurrencyAmount currency="gold" value={quote.proceeds} accessible={false} /></>}
    {quote.kind === 'remove-paid' && <> <CurrencyAmount currency="gold" value={quote.cost} accessible={false} /></>}
  </span>;
}

export function DieValuationBreakdown({ die, compact = false }: { die: CollectibleDie; compact?: boolean }) {
  const sale = dieValuationBreakdown(die);
  const otherPositive = sale.componentSalvage + sale.complexityPremium;
  const cursed = die.effects.filter(effect => isCursedEffect(effect.type));
  return <Paper withBorder p={compact ? 'xs' : 'sm'} className="die-valuation-breakdown" data-testid="die-valuation-breakdown">
    <Stack gap={4}>
      <Group justify="space-between" wrap="nowrap"><Text size="xs">Other value contributions</Text>
        <Text size="xs" fw={800}><CurrencyAmount currency="gold" value={otherPositive} sign="+" /></Text></Group>
      {sale.vintageAppreciation > 0 && <Group justify="space-between" wrap="nowrap"><Text size="xs">Vintage accumulated value</Text>
        <Text size="xs" fw={800}><CurrencyAmount currency="gold" value={sale.vintageAppreciation} sign="+" /></Text></Group>}
      {cursed.map(effect => <Group key={effect.id} justify="space-between" wrap="nowrap"><Text size="xs"><DieTypeLabel type={effect.type} level={effect.level} /></Text>
        <Text size="xs" fw={800} c="red"><CurrencyAmount currency="gold" value={40 * effect.level} sign={'\u2212'} /></Text></Group>)}
      <Group className="die-valuation-total" justify="space-between" wrap="nowrap"><Text size={compact ? 'xs' : 'sm'} fw={900}>Final value</Text>
        <Text size={compact ? 'sm' : 'lg'} fw={950} c={sale.total < 0 ? 'red' : sale.total > 0 ? 'yellow' : undefined}><SignedGold value={sale.total} /></Text></Group>
    </Stack>
  </Paper>;
}

function sameRanks(left: readonly Rank[], right: readonly Rank[]): boolean {
  return left.length === right.length && left.every((rank, index) => rank === right[index]);
}

function RankRow({ ranks, label }: { ranks: readonly Rank[]; label: string }) {
  const available = new Set(ranks);
  return <div className="rank-pool-row" role="list" aria-label={`${label}: ${ranks.join(', ')}`}>
    {Array.from({ length: 9 }, (_, index) => index + 1 as Rank).map(rank => <span key={rank} role="listitem"
      className={`rank-pool-rank${available.has(rank) ? ' available' : ''}`} aria-label={`Rank ${rank}${available.has(rank) ? ', available' : ', unavailable'}`}>{rank}</span>)}
  </div>;
}

export function DieRankPool({ die, showEffective = false }: { die: CollectibleDie; showEffective?: boolean }) {
  const permanent = baseAvailableRanks(die);
  const effective = availableRanks(die);
  const specialized = permanent.length !== 6 || permanent.some((rank, index) => rank !== index + 1);
  if (!specialized && (!showEffective || sameRanks(permanent, effective))) return null;
  return <Paper withBorder p="xs" className="die-rank-pool" data-testid="die-rank-pool">
    <Text size="xs" fw={850} tt="uppercase" c="dimmed">Permanent available ranks</Text>
    <RankRow ranks={permanent} label="Permanent available ranks" />
    {permanent.length === 1 && <Text size="xs" c="orange">Ordinary rolls have one available outcome: rank {permanent[0]}. Forced outcomes can still apply.</Text>}
    {showEffective && !sameRanks(permanent, effective) && <><Text size="xs" fw={850} tt="uppercase" c="dimmed" mt={4}>Current effective outcomes</Text>
      <RankRow ranks={effective} label="Current effective outcomes" /></>}
  </Paper>;
}

export function CursedEffectsSummary({ die }: { die: CollectibleDie }) {
  const cursed = die.effects.filter(effect => isCursedEffect(effect.type));
  if (!cursed.length) return null;
  return <Text size="xs" c="dimmed">Cursed Effects: {cursed.map(effect => `${SPECIAL_DICE[effect.type].name} ${effect.level}`).join(', ')}</Text>;
}
