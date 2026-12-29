import { Button, Group, Paper, Stack, Text, Title } from '@mantine/core';
import type { ReactNode } from 'react';
import type { Board } from '../game/types';
import { formatExactScore, formatScoreProgress, recoveryCopy } from '../game/copy';
import { fullChapterLabels } from '../game/chapters';
import { RunActionPortal } from './RunActionRow';
import { CurrencyAmount } from './CurrencyAmount';

export const hearts = (lives: number, maximum: number) => Array.from({ length: maximum }, (_, index) => index < lives ? '♥' : '♡').join(' ');

export function BustScreen({ board, onContinue, restartSame, newRun, scenarioFailure = false, backToScenarios,
  endRunFeedback }: {
  board: Board; onContinue?: () => void; restartSame?: () => void; newRun?: () => void;
  scenarioFailure?: boolean; backToScenarios?: () => void; endRunFeedback?: ReactNode;
}) {
  const bust = board.bust!;
  const maximum = board.infernoRewards.upgrades.maxLives;
  const labels = fullChapterLabels(board.round);
  const displayLabels = board.runMode === 'scenario' ? { chapter: 'SCENARIO', round: `ROUND ${board.round}` } : labels;
  return <Stack gap="sm">
    <Paper p="xl" ta="center" className="end-state bust-state">
      {(board.runMode === 'scenario' || board.round > 6) && <Text fw={900} className="summary-chapter">{displayLabels.chapter}</Text>}
      <Title order={2}>{displayLabels.round} {recoveryCopy(bust).title}</Title>
      <Text fw={800} mt="sm">{formatScoreProgress(bust.score, bust.target)}</Text>
      <Text c="red" fw={800}>{formatExactScore(bust.shortfall)} SHORT</Text>
      <Group justify="center" gap="xs" mt="md"><Text size="xl" c="red">{hearts(bust.livesBefore, maximum)}</Text><Text>→</Text><Text size="xl" c="red">{hearts(bust.livesAfter, maximum)}</Text></Group>
      {(bust.lifeInsuranceTriggered ?? (bust.lifeInsuranceGold ?? 0) > 0) && <Paper p="sm" mt="md" className="bust-life-insurance" data-testid="bust-life-insurance">
        <Group justify="space-between"><Text fw={850}>Life Insurance</Text>
          <Text fw={900}><CurrencyAmount currency="gold" value={bust.lifeInsuranceGold ?? 0} sign="+" /></Text></Group>
        <Text size="sm" c="dimmed">{bust.lifeInsuranceHandPlays ?? 0} committed Hand{bust.lifeInsuranceHandPlays === 1 ? '' : 's'} before the Bust</Text>
      </Paper>}
      {bust.livesAfter > 0 ? <>
        <Text fw={800} mt="xs">{recoveryCopy(bust).result}</Text>
        {onContinue && <RunActionPortal><div className="run-action-primary"><Button aria-label="Continue" onClick={onContinue}>CONTINUE</Button></div></RunActionPortal>}
      </> : <><Text fw={800} mt="xs">NO LIVES REMAIN</Text><Title order={3} mt="md">Run Over</Title>
        {scenarioFailure && restartSame && backToScenarios
          ? <Group justify="center" mt="lg"><Button onClick={restartSame}>TRY AGAIN</Button><Button variant="default" onClick={backToScenarios}>BACK TO SCENARIOS</Button></Group>
          : restartSame && newRun && <Group justify="center" mt="lg"><Button onClick={restartSame}>Restart same seed</Button><Button variant="default" onClick={newRun}>Start Free Play</Button></Group>}
        {endRunFeedback}
      </>}
    </Paper>
  </Stack>;
}
