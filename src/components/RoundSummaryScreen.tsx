import {showTemper} from '../game/campProgress';
import { Button, Group, Paper, Stack, Text, Title } from '@mantine/core';
import { encounterInfo } from '../game/bosses';
import type { Action, Board } from '../game/types';
import { formatPlayerNumber, formatScoreProgress } from '../game/copy';
import { fullChapterLabels } from '../game/chapters';
import { RunActionPortal } from './RunActionRow';
import { RichDescription } from './RichDescription';
import { term } from '../game/richText';
import { CurrencyAmount } from './CurrencyAmount';

const labelIsTreasury = (label: string) => label.includes('Treasury');

export function RoundSummaryScreen({ board, busy, submit, discoveredTemper = false }: { board: Board; discoveredTemper?: boolean; busy: boolean; submit: (action: Action) => void }) {
  const summary = board.roundSummary!;
  const encounter = summary.bossType && encounterInfo(board, summary.round, summary.bossType);
  const miniBoss = encounter && encounter.mini;
  const kingdom = encounter && encounter.kingdom;
  const labels = fullChapterLabels(summary.round);
  const displayLabels = board.runMode === 'scenario'
    ? { chapter: 'SCENARIO', round: `ROUND ${formatPlayerNumber(summary.round)}` } : labels;
  const rows: { label: string; amount: number }[] = [
    { label: 'Base Reward', amount: summary.sources.baseRewardGold },
    { label: 'Unused Rerolls', amount: summary.sources.unusedRerollGold },
    { label: 'Interest', amount: summary.sources.interestGold },
    { label: 'Golden', amount: summary.sources.goldenGold },
    { label: 'Jackpot', amount: summary.sources.jackpotGold },
    { label: 'Other Gold', amount: summary.sources.otherGold },
    ...(summary.treasury?.trial.pot ? [{ label: 'Treasury pot', amount: summary.treasury.bonusGold }] : summary.treasury ? [
      { label: 'Treasury reward', amount: summary.treasury.guaranteedGold },
      { label: 'Treasury bonus Gold', amount: summary.treasury.bonusGold },
    ] : []),
    { label: miniBoss ? 'Mini-Boss Reward' : kingdom ? 'Final Trial Reward' : 'Boss Reward', amount: summary.sources.bossRewardGold },
  ];
  const temperRows = [
    ...(summary.treasury ? [
      { label: 'Treasury reward', amount: summary.treasury.guaranteedTemper },
      { label: 'Foundry bonus Temper', amount: summary.treasury.bonusTemper },
    ] : []),
    { label: 'Overkill', amount: summary.temper.overkill },
    { label: 'Board Refresh', amount: summary.temper.boardRefresh },
    { label: 'Mini-Boss', amount: summary.temper.miniBoss },
    { label: kingdom ? 'Final Trial' : 'Boss', amount: summary.temper.boss },
    { label: (summary.temper.hotIron ?? 0) > 25 ? `Hot Iron ×${(summary.temper.hotIron ?? 0) / 25}` : 'Hot Iron', amount: summary.temper.hotIron ?? 0 },
  ];
  return <Paper className="round-summary-screen" p={{ base: 'md', sm: 'xl' }} data-testid="round-summary">
    <Stack gap="md">
      <div className="round-summary-heading">
      {(board.runMode === 'scenario' || board.round > 6) && <Text className="summary-chapter" fw={900}>{displayLabels.chapter}</Text>}
        <Text className="summary-kicker" fw={900}>{displayLabels.round}</Text>
        <Title order={2}>{summary.treasury ? 'TREASURY CLEARED' : kingdom ? 'KINGDOM CONQUERED' : summary.encounterType === 'boss' ? `${miniBoss ? 'MINI-BOSS' : 'BOSS'} DEFEATED` : `${displayLabels.round} CLEARED`}</Title>
        {summary.encounterType !== 'normal' && <Text fw={850}>{kingdom ? kingdom.name : encounter?.name}</Text>}
        <Text fw={800} size="lg" data-testid="summary-score">{formatScoreProgress(summary.score, summary.target)}</Text>
      </div>
      {!!summary.treasury?.trial.credited && <Text size="sm">Already earned · {summary.treasury.trial.credited} {summary.treasury.trial.id === 'foundry' ? 'Temper' : 'Gold'} from the Treasury</Text>}
      <Paper className="summary-gold-card" p="md" data-tutorial="payout">
        <Group justify="space-between" align="baseline" data-zero={summary.totalGoldEarned === 0 || undefined}>
          <Text fw={900}><RichDescription copy={[term('gold', 'GOLD')]} /> EARNED</Text>
          <Text data-zero={summary.totalGoldEarned === 0 || undefined} className="summary-total" fw={950} size="xl" data-testid="summary-gold-earned"><CurrencyAmount currency="gold" value={summary.totalGoldEarned} sign={summary.totalGoldEarned ? '+' : ''} /></Text>
        </Group>
        <div className="summary-gold-rows" data-testid="summary-gold-breakdown">
          {rows.filter((row, index) => row.amount > 0 || index < 3 || !!summary.treasury && labelIsTreasury(row.label) && !summary.treasury.trial.credited).map(({ label, amount }) => <div className="summary-gold-row" key={label} data-zero={amount === 0 || undefined}
            data-tutorial={label === 'Unused Rerolls' ? 'payout-rerolls' : label === 'Interest' ? 'payout-interest' : undefined}>
            <Text size="sm">{label}</Text><Text size="sm" fw={850}><CurrencyAmount currency="gold" value={amount} sign={amount ? '+' : ''} /></Text>
          </div>)}
        </div>
        <Group justify="space-between" mt="md" className="summary-gold-before-after" data-testid="summary-gold-before-after">
          <Text c="dimmed">Gold</Text><Text fw={900}><CurrencyAmount currency="gold" value={summary.goldBefore} /> → <CurrencyAmount currency="gold" value={summary.goldAfter} /></Text>
        </Group>
      </Paper>
      {((showTemper(board)&&(discoveredTemper || board.temper > 0)) || summary.temper.total > 0) && <Paper className="summary-gold-card summary-temper-card" p="md" data-testid="summary-temper">
        {!showTemper(board)&&<Text size="xs">Saved for later use.</Text>}
        <Group justify="space-between" align="baseline" data-zero={summary.temper.total === 0 || undefined}><Text fw={900}><RichDescription copy={[term('temper', 'TEMPER')]} /> EARNED</Text>
          <Text data-zero={summary.temper.total === 0 || undefined} c={summary.temper.total ? 'orange' : undefined} fw={950} size="xl" data-testid="summary-temper-earned"><CurrencyAmount currency="temper" value={summary.temper.total} sign={summary.temper.total ? '+' : ''} /></Text></Group>
        <div className="summary-gold-rows">{temperRows.filter(row => row.amount > 0).map(row => <div className="summary-gold-row" key={row.label}>
          <Text size="sm">{row.label}</Text><Text size="sm" fw={850} c="orange"><CurrencyAmount currency="temper" value={row.amount} sign="+" /></Text></div>)}</div>
      </Paper>}
      <RunActionPortal><div className="run-action-primary"><Button size="md" disabled={busy}
        onClick={() => submit({ type: 'CONTINUE_ROUND_SUMMARY' })}>CONTINUE →</Button></div></RunActionPortal>
    </Stack>
  </Paper>;
}
