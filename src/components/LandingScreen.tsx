import { Alert, Badge, Button, Group, Modal, Paper, ScrollArea, Stack, Table, Text, Title, UnstyledButton } from '@mantine/core';
import { useEffect, useState, type CSSProperties } from 'react';
import { chapterPosition } from '../game/chapters';
import { formatExactScore, formatPlayerNumber } from '../game/copy';
import type { PlayerRecords } from '../game/playerRecords';
import type { GameState } from '../game/types';
import type { DailyRunController } from '../cloud/useDailyRun';
import { ProfileAvatar } from './ProfileAvatar';

const infernoLetters = [...'INFERNO'];

const lifeDisplay = (lives: number) => '♥'.repeat(Math.max(0, lives));

export function LandingScreen({ resumableRun, records, daily, signedIn, admin,
  onDaily, onContinue, onNewRun, onScenarios, onDiceAnimationTester, onOpenPlayer }: {
  resumableRun: GameState | null;
  records: PlayerRecords;
  daily: DailyRunController;
  signedIn: boolean;
  admin: boolean;
  onDaily: () => void;
  onContinue: () => void;
  onNewRun: () => void;
  onScenarios: () => void;
  onDiceAnimationTester: () => void;
  onOpenPlayer: (playerId: string) => void;
}) {
  const [confirmingNewRun, setConfirmingNewRun] = useState(false);
  const [dailyDetailsOpen, setDailyDetailsOpen] = useState(false);
  const [dailyRefreshing, setDailyRefreshing] = useState(false);
  const position = resumableRun ? chapterPosition(resumableRun.round) : null;
  const summary = resumableRun && position
    ? `C${position.chapterNumber} R${position.chapterRound} · ${formatPlayerNumber(resumableRun.gold)}G · ${lifeDisplay(resumableRun.lives)}` : '';
  const continueLabel = resumableRun && position
    ? `Continue Free Play, Chapter ${position.chapterNumber} Round ${position.chapterRound}, ${formatPlayerNumber(resumableRun.gold)} Gold, ${formatPlayerNumber(resumableRun.lives)} ${resumableRun.lives === 1 ? 'life' : 'lives'}` : '';
  const showHighestScore = records.highestScore !== null && BigInt(records.highestScore) > 0n;
  const showFurthestRound = records.furthestRoundReached !== null && records.furthestRoundReached > 1;
  const hasSecondaryFreePlay = resumableRun !== null;
  const dailyActionLabel = !signedIn ? 'SIGN IN' : daily.phase === 'completed' ? 'COMPLETED'
    : daily.phase === 'loading' || daily.phase === 'syncing' ? 'LOADING'
      : daily.status?.attempt?.save ? 'RESUME' : 'START';
  function requestNewRun() {
    if (resumableRun) setConfirmingNewRun(true);
    else onNewRun();
  }
  function confirmNewRun() {
    setConfirmingNewRun(false);
    onNewRun();
  }
  function openDaily() {
    if (!signedIn) onDaily();
    else setDailyDetailsOpen(true);
  }
  function startDaily() {
    setDailyDetailsOpen(false);
    onDaily();
  }
  async function refreshDaily() {
    if (dailyRefreshing) return;
    setDailyRefreshing(true);
    try { await daily.refresh(); }
    catch { /* Keep showing the last committed standings when a refresh is temporarily unavailable. */ }
    finally { setDailyRefreshing(false); }
  }
  useEffect(() => {
    if (!dailyDetailsOpen || !signedIn) return;
    const update = () => { void daily.refresh().catch(() => undefined); };
    update();
    const interval = window.setInterval(update, 15_000);
    return () => window.clearInterval(interval);
  }, [daily.refresh, dailyDetailsOpen, signedIn]);

  return <>
    <main className="landing-screen" aria-labelledby="landing-title">
      <Stack className="landing-content" gap="sm" align="stretch">
        <div className="landing-title-block">
          <Text className="landing-kicker" aria-hidden="true">HOW FAR WILL YOU GO?</Text>
          <Title id="landing-title" order={1} aria-label="Roll Call Inferno">
            <span className="landing-title-main" aria-hidden="true" data-testid="landing-roll-call-title">
              <span className="landing-title-word landing-title-roll">ROLL</span>
              <span className="landing-title-word landing-title-call">CALL</span>
            </span>
            <span className="landing-inferno" aria-hidden="true" data-testid="landing-inferno-title">
              {infernoLetters.map((letter, index) => <span key={`${letter}-${index}`} style={{
                '--inferno-delay': `${.88 + index * .06}s`,
                '--inferno-flicker-duration': `${1.55 + index * .08}s`,
              } as CSSProperties}>{letter}</span>)}
            </span>
          </Title>
        </div>
        {(showHighestScore || showFurthestRound) && <Paper withBorder
          className={`landing-records${showHighestScore !== showFurthestRound ? ' single-record' : ''}`}
          aria-label="Player records">
          {showHighestScore && <div><Text component="span">Highest Score</Text>
            <strong data-testid="highest-score-record">{formatExactScore(records.highestScore!)}</strong></div>}
          {showFurthestRound && <div><Text component="span">Furthest Round Reached</Text>
            <strong data-testid="furthest-round-record">{formatPlayerNumber(records.furthestRoundReached!)}</strong></div>}
        </Paper>}
        <div className="landing-primary-action">
          {resumableRun ? <Paper component="button" type="button" withBorder className="continue-card"
            aria-label={continueLabel} onClick={onContinue}>
            <Text className="continue-card-title">CONTINUE FREE PLAY</Text>
            <Text className="continue-card-summary" aria-hidden="true">{summary}</Text>
          </Paper> : <Paper component="button" type="button" withBorder className="free-play-card"
            onClick={requestNewRun} aria-label="FREE PLAY">
            <Text className="free-play-card-title">FREE PLAY</Text>
            <Text className="free-play-card-copy">Start a new run.</Text>
          </Paper>}
        </div>
        <div className={`landing-mode-grid${hasSecondaryFreePlay ? ' has-free-play-secondary' : ''}`}>
          {hasSecondaryFreePlay && <UnstyledButton className="landing-mode-card free-play-mode-card"
            onClick={requestNewRun} aria-label={resumableRun ? 'NEW FREE PLAY' : 'FREE PLAY'}>
            <strong>{resumableRun ? 'NEW FREE PLAY' : 'FREE PLAY'}</strong>
            <span>{resumableRun ? 'Replace current run' : 'Start a new run'}</span>
          </UnstyledButton>}
          <UnstyledButton className="landing-mode-card daily-mode-card" data-testid="daily-run-card"
            onClick={openDaily} aria-label={`Daily Run, ${dailyActionLabel}`}>
            <strong>DAILY RUN</strong><span data-testid="daily-run-status">{dailyActionLabel}</span>
          </UnstyledButton>
          <UnstyledButton className="landing-mode-card scenarios-mode-card" onClick={onScenarios}
            aria-label="PLAY SCENARIOS">
            <strong>PLAY SCENARIOS</strong><span>Challenge runs</span>
          </UnstyledButton>
        </div>
        {admin && <div className="landing-footer-actions"><Button variant="subtle" color="cyan" size="compact-sm" className="dice-animation-tester-action"
          onClick={onDiceAnimationTester}>DICE ANIMATION TESTER</Button></div>}
      </Stack>
    </main>
    <Modal opened={dailyDetailsOpen} onClose={() => setDailyDetailsOpen(false)}
      title="Daily Run" centered size="lg" scrollAreaComponent={ScrollArea.Autosize}>
      <Stack gap="sm">
        <Text size="sm" c="dimmed">One ranked attempt · resets at 2:00 a.m. Eastern</Text>
        <Text size="xs" c="dimmed">In-progress positions are provisional. Best progress saved before cutoff ranks.</Text>
        {daily.message && <Alert color={daily.phase === 'error' ? 'orange' : 'blue'} variant="light"
          role={daily.phase === 'error' ? 'alert' : 'status'}>{daily.message}</Alert>}
        {daily.status && <div className="daily-leaderboard" data-testid="daily-leaderboard">
          <Group justify="space-between" mb={6} wrap="nowrap"><div>
            <Text size="sm" fw={800}>LIVE STANDINGS</Text>
            <Text size="xs" c="dimmed">{daily.status.challenge.date}</Text></div>
            <Button variant="subtle" color="gray" size="compact-xs" loading={dailyRefreshing}
              onClick={() => void refreshDaily()} data-testid="daily-leaderboard-refresh">REFRESH</Button>
          </Group>
          {daily.status.leaderboard.length === 0 ? <Text size="sm" c="dimmed">No scores yet.</Text>
            : <Table.ScrollContainer minWidth={560}>
              <Table verticalSpacing="xs" horizontalSpacing="xs" highlightOnHover>
                <Table.Thead><Table.Tr><Table.Th>Rank</Table.Th><Table.Th>Player</Table.Th>
                  <Table.Th>Status</Table.Th><Table.Th>Result</Table.Th></Table.Tr></Table.Thead>
                <Table.Tbody>{daily.status.leaderboard.slice(0, 10).map(entry => <Table.Tr key={entry.playerId}
                  data-testid={entry.isPlayer ? 'daily-player-placement' : undefined}>
                  <Table.Td><Text size="sm" fw={entry.isPlayer ? 800 : 500}>#{entry.rank}</Text></Table.Td>
                  <Table.Td><Group gap={6} wrap="nowrap">
                    <UnstyledButton className="leaderboard-avatar-button"
                      aria-label={`Open ${entry.displayName} player profile`} onClick={() => onOpenPlayer(entry.playerId)}>
                      <ProfileAvatar avatarKey={entry.avatarKey} name={entry.displayName} size={28} />
                    </UnstyledButton>
                    <Text size="sm" fw={entry.isPlayer ? 800 : 400}>{entry.displayName}</Text>
                  </Group></Table.Td>
                  <Table.Td><Badge size="xs" variant="light" color={entry.status === 'completed' ? 'green' : 'orange'}
                    data-testid={`daily-entry-status-${entry.playerId}`}>
                    {entry.status === 'completed' ? 'FINISHED' : 'IN PROGRESS'}
                  </Badge></Table.Td>
                  <Table.Td><Text size="sm" style={{ whiteSpace: 'nowrap' }}>{formatExactScore(entry.score)} · Round {formatPlayerNumber(entry.furthestRoundReached)}</Text></Table.Td>
                </Table.Tr>)}</Table.Tbody>
              </Table>
            </Table.ScrollContainer>}
          {daily.status.placement && !daily.status.leaderboard.slice(0, 10)
            .some(entry => entry.playerId === daily.status!.placement!.playerId)
            && <Text size="sm" fw={800} mt="xs" data-testid="daily-player-placement">
              Your placement: #{daily.status.placement.rank} · {formatExactScore(daily.status.placement.score)}
              {' · '}Round {formatPlayerNumber(daily.status.placement.furthestRoundReached)}
              {' · '}{daily.status.placement.status === 'completed' ? 'FINISHED' : 'IN PROGRESS'}</Text>}
        </div>}
        <Button color="violet" loading={daily.phase === 'loading' || daily.phase === 'syncing'}
          disabled={daily.phase === 'completed'} onClick={startDaily} data-testid="daily-run-action">
          {daily.phase === 'completed' ? 'COMPLETED' : daily.status?.attempt?.save ? 'RESUME' : 'START'}
        </Button>
      </Stack>
    </Modal>
    <Modal opened={confirmingNewRun} onClose={() => setConfirmingNewRun(false)}
      title="Start a new Free Play run?" centered returnFocus transitionProps={{ duration: 0 }}>
      <Text>Your current Free Play run will be replaced.</Text>
      <Group justify="flex-end" mt="lg">
        <Button variant="default" onClick={() => setConfirmingNewRun(false)}>CANCEL</Button>
        <Button color="red" onClick={confirmNewRun}>START FREE PLAY</Button>
      </Group>
    </Modal>
  </>;
}
