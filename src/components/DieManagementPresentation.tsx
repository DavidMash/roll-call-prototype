import { useRulesRevision } from './RulesRevisionContext';
import { CURRENT_RULES_REVISION, type RulesRevision } from '../game/rulesRevision';
import { useState, type CSSProperties } from 'react';
import { Badge, Group, Paper, Stack, Text, Tooltip } from '@mantine/core';
import { useClickOutside } from '@mantine/hooks';
import { IconLock } from '@tabler/icons-react';
import { availableRankFaces, baseAvailableRanks, lowestAvailableRank, rollWeights, wholeDieEffectSuppressed } from '../game/dice';
import { CURSED_ROSTER_LOCK_REASON, type DieDisposalQuote } from '../game/dieManagement';
import { cargoValue, dieValuationBreakdown } from '../game/forge';
import { effectOf, isCollectibleCursed, isCursedEffect, SPECIAL_DICE } from '../game/specialDice';
import type { Board, CollectibleDie } from '../game/types';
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

export function DieValuationBreakdown({ die, compact = false, revision = CURRENT_RULES_REVISION }: { die: CollectibleDie; compact?: boolean; revision?: RulesRevision }) {
  const sale = dieValuationBreakdown(die, revision);
  const cargo = cargoValue(die, revision);
  const otherPositive = sale.componentSalvage - cargo + sale.complexityPremium;
  const cursed = die.effects.filter(effect => isCursedEffect(effect.type));
  return <Paper withBorder p={compact ? 'xs' : 'sm'} className="die-valuation-breakdown" data-testid="die-valuation-breakdown">
    <Stack gap={4}>
      {cargo > 0 && <Group justify="space-between" wrap="nowrap"><Text size="xs">Cargo component value</Text>
        <Text size="xs" fw={800}><CurrencyAmount currency="gold" value={cargo} sign="+" /></Text></Group>}
      {(otherPositive > 0 || cargo === 0) && <Group justify="space-between" wrap="nowrap"><Text size="xs">Other value contributions</Text>
        <Text size="xs" fw={800}><CurrencyAmount currency="gold" value={otherPositive} sign="+" /></Text></Group>}
      {!!sale.blackMarketAppreciation && <Group justify="space-between"><Text size="xs">Black Market appreciation</Text>
        <CurrencyAmount currency="gold" value={sale.blackMarketAppreciation} sign="+" /></Group>}
      {sale.vintageAppreciation > 0 && <Group justify="space-between" wrap="nowrap"><Text size="xs">Vintage accumulated value</Text>
        <Text size="xs" fw={800}><CurrencyAmount currency="gold" value={sale.vintageAppreciation} sign="+" /></Text></Group>}
      {cursed.map(effect => <Group key={effect.id} justify="space-between" wrap="nowrap"><Text size="xs"><DieTypeLabel type={effect.type} level={effect.level} /></Text>
        <Text size="xs" fw={800} c="red"><CurrencyAmount currency="gold" value={40 * effect.level} sign={'\u2212'} /></Text></Group>)}
      <Group className="die-valuation-total" justify="space-between" wrap="nowrap"><Text size={compact ? 'xs' : 'sm'} fw={900}>Final value</Text>
        <Text size={compact ? 'sm' : 'lg'} fw={950} c={sale.total < 0 ? 'red' : sale.total > 0 ? 'yellow' : undefined}><SignedGold value={sale.total} /></Text></Group>
    </Stack>
  </Paper>;
}

export function DieRankPool({ die, fetchTarget }: { die: CollectibleDie; fetchTarget?: Board['fetchTarget'] }) {
  const revision = useRulesRevision();
  const [preview, setPreview] = useState<number | null>(null);
  const [pinned, setPinned] = useState<number | null>(null);
  function dismiss() { setPreview(null); setPinned(null); }
  const rowRef = useClickOutside<HTMLDivElement>(dismiss);
  const weighted = effectOf(die, 'weighted');
  const chameleon = effectOf(die, 'chameleon');
  const bean = effectOf(die, 'jumpingBean');
  const lowest = lowestAvailableRank(die);
  const suppressed = wholeDieEffectSuppressed(die);
  const weights = rollWeights(die, undefined, suppressed ? undefined : weighted?.level);
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
  const base = baseAvailableRanks(die);
  const faces = availableRankFaces(die).map((face, index) => {
    const slot = index + 1;
    const mutation = face.bossMutation;
    const permanent = mutation?.kind === 'snakeEyes' ? mutation.originalRank : face.rank;
    const changed = !!chameleon && permanent !== base[index];
    const jumps = !!bean && face.rank === lowest && mutation?.kind !== 'infected';
    const fetch = fetchTarget?.dieId === die.id && fetchTarget.physicalFace === slot;
    const details: string[] = [];
    if (changed) details.push(`Changed with Chameleon (${base[index]} → ${permanent})`);
    if (jumps) details.push('Jumping Bean face');
    if (weighted) details.push(`Weighted ${(100 * weights[index] / totalWeight).toFixed(1)}% · chance for this face on an ordinary roll${suppressed ? ' (weighting suppressed)' : ''}`);
    if (mutation?.kind === 'snakeEyes') details.push(`${revision >= 19 ? 'The Snake Eyes' : revision >= 12 ? 'The First Legion' : 'Snake Eyes'} · encounter change (${permanent} → ${face.rank})`);
    if (mutation?.kind === 'infected') details.push(`Infected · −3 Pips while exposed. Special effects on this Die: ${die.effects.map(effect => SPECIAL_DICE[effect.type].name).join(', ') || 'none'}.`);
    if (fetch) details.push('FETCH target');
    return { slot, rank: face.rank, changed, jumps, mutation, fetch, details };
  });
  if (!chameleon && !bean && !weighted && !effectOf(die, 'pandora') && !effectOf(die, 'diminished')
    && !faces.some(face => face.mutation || face.fetch)) return null;
  const current = pinned ?? preview;
  return <Paper withBorder p="xs" className="die-rank-pool" data-testid="die-rank-pool"
    style={{ '--chameleon': SPECIAL_DICE.chameleon.color, '--bean': SPECIAL_DICE.jumpingBean.color } as CSSProperties}>
    <Text size="xs" fw={850} tt="uppercase" c="dimmed">Die faces</Text>
    <div className="rank-pool-row" role="group" aria-label="Die faces" ref={rowRef}>{faces.map((face, index) =>
      <Tooltip key={face.slot} opened={current === face.slot} withinPortal withArrow multiline
        maw="min(18rem, calc(100vw - 1rem))" floatingStrategy="fixed" transitionProps={{ duration: 0 }}
        label={<><strong>Face {face.slot} · Rank {face.rank}</strong>
          {face.details.map(detail => <div key={detail}>{detail}</div>)}</>}>
        <button type="button" className="rank-pool-rank"
          data-changed={face.changed || undefined} data-jumps={face.jumps || undefined}
          style={{ borderColor: weighted ? `color-mix(in srgb, ${SPECIAL_DICE.weighted.color} ${35 + 65 * (weights[index] - 1) / 4}%, #343a40)` : undefined }}
          aria-label={[`Face ${face.slot}, rank ${face.rank}`, ...face.details].join('. ')}
          aria-pressed={pinned === face.slot} data-mantine-stop-propagation={current !== null || undefined}
          onPointerEnter={event => { if (event.pointerType !== 'touch') setPreview(face.slot); }}
          onPointerLeave={() => setPreview(null)} onFocus={() => setPreview(face.slot)} onBlur={dismiss}
          onClick={() => { setPinned(pinned === face.slot ? null : face.slot); setPreview(null); }}
          onKeyDown={event => {
            if (event.key === 'Escape' && current !== null) {
              event.stopPropagation(); dismiss();
            }
          }}>
          {face.rank}
          {face.mutation && <span className="rank-face-mark" aria-hidden="true">{face.mutation.kind === 'infected' ? 'INF' : revision >= 12 ? '→1' : 'EYES'}</span>}
          {face.fetch && <span className="rank-face-mark" aria-hidden="true">FETCH</span>}
        </button>
      </Tooltip>)}</div>
    {faces.length === 1 && <Text size="xs" c="orange">Ordinary rolls have one available outcome: rank {faces[0].rank}. Forced outcomes can still apply.</Text>}
  </Paper>;
}

export function CursedEffectsSummary({ die }: { die: CollectibleDie }) {
  const cursed = die.effects.filter(effect => isCursedEffect(effect.type));
  if (!cursed.length) return null;
  return <Text size="xs" c="dimmed">Cursed Effects: {cursed.map(effect => `${SPECIAL_DICE[effect.type].name} ${effect.level}`).join(', ')}</Text>;
}
