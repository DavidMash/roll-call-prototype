import { Badge, Button, Group, Modal, Paper, Stack, Text, Title } from '@mantine/core';
import { useEffect, useState, type CSSProperties } from 'react';
import { chapterPosition } from '../game/chapters';
import { formatExactScore, formatPlayerNumber } from '../game/copy';
import type { PlayerRecords } from '../game/playerRecords';
import type { GameState } from '../game/types';
import type { OnboardingMetadata, TutorialSession } from '../tutorial/types';
import type { DailyRunController } from '../cloud/useDailyRun';

const infernoLetters = [...'INFERNO'];

const lifeDisplay = (lives: number) => '♥'.repeat(Math.max(0, lives));

export function LandingScreen({ resumableRun, resumableTutorial, onboarding, records, daily, signedIn, admin,
  onDaily, onContinue, onTutorial, onNewRun, onScenarios, onDiceAnimationTester }: {
  resumableRun: GameState | null;
  resumableTutorial: TutorialSession | null;
  onboarding: OnboardingMetadata;
  records: PlayerRecords;
  daily: DailyRunController;
  signedIn: boolean;
  admin: boolean;
  onDaily: () => void;
  onContinue: () => void;
  onTutorial: () => void;
  onNewRun: () => void;
  onScenarios: () => void;
  onDiceAnimationTester: () => void;
}) {
  const [confirmingNewRun, setConfirmingNewRun] = useState(false);
  const [dailyDetailsOpen, setDailyDetailsOpen] = useState(false);
  const [dailyRefreshing, setDailyRefreshing] = useState(false);
  const position = resumableRun ? chapterPosition(resumableRun.round) : null;
  const summary = resumableRun && position
    ? `C${position.chapterNumber} R${position.chapterRound} · ${formatPlayerNumber(resumableRun.gold)}G · ${lifeDisplay(resumableRun.lives)}` : '';
  const continueLabel = resumableRun && position
    ? `Continue Free Play, Chapter ${position.chapterNumber} Round ${position.chapterRound}, ${formatPlayerNumber(resumableRun.gold)} Gold, ${formatPlayerNumber(resumableRun.lives)} ${resumableRun.lives === 1 ? 'life' : 'lives'}` : '';
  const tutorialProminent = !onboarding.tutorialCompleted && !onboarding.normalRunFinishedOnce;
  const tutorialLabel = resumableTutorial ? 'CONTINUE TUTORIAL' : onboarding.tutorialCompleted ? 'REPLAY TUTORIAL' : 'PLAY TUTORIAL';
  const showHighestScore = records.highestScore !== null && BigInt(records.highestScore) > 0n;
  const showFurthestRound = records.furthestRoundReached !== null && records.furthestRoundReached > 1;
  const hasSecondaryFreePlay = tutorialProminent || resumableRun !== null;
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
          </Paper> : tutorialProminent ? <Paper component="button" type="button" withBorder className="tutorial-card"
            aria-label={tutorialLabel} onClick={onTutorial}>
            <Text className="tutorial-card-title">{tutorialLabel}</Text>
            <Text className="tutorial-card-copy">Learn the basics in a guided run.</Text>
          </Paper> : <Paper component="button" type="button" withBorder className="free-play-card"
            onClick={requestNewRun} aria-label="Free Play">
            <Text className="free-play-card-title">FREE PLAY</Text>
            <Text className="free-play-card-copy">Start a new run.</Text>
          </Paper>}
        </div>
        <div className={`landing-mode-grid${hasSecondaryFreePlay ? ' has-free-play-secondary' : ''}`}>
          {hasSecondaryFreePlay && <button type="button" className="landing-mode-card free-play-mode-card"
            onClick={requestNewRun} aria-label={resumableRun ? 'NEW FREE PLAY' : 'FREE PLAY'}>
            <strong>{resumableRun ? 'NEW FREE PLAY' : 'FREE PLAY'}</strong>
            <span>{resumableRun ? 'Replace current run' : 'Skip the tutorial'}</span>
          </button>}
          <button type="button" className="landing-mode-card daily-mode-card" data-testid="daily-run-card"
            onClick={openDaily} aria-label={`Daily Run, ${dailyActionLabel}`}>
            <strong>DAILY RUN</strong><span data-testid="daily-run-status">{dailyActionLabel}</span>
          </button>
          <button type="button" className="landing-mode-card scenarios-mode-card" onClick={onScenarios}
            aria-label="PLAY SCENARIOS">
            <strong>PLAY SCENARIOS</strong><span>Challenge runs</span>
          </button>
        </div>
        {(!tutorialProminent || resumableRun || admin) && <div className="landing-footer-actions">
          {(!tutorialProminent || resumableRun) && <Button variant="subtle" color="gray" size="compact-sm"
            className="secondary-tutorial-action" onClick={onTutorial}>{tutorialLabel}</Button>}
          {admin && <Button variant="subtle" color="cyan" size="compact-sm" className="dice-animation-tester-action"
            onClick={onDiceAnimationTester}>DICE ANIMATION TESTER</Button>}
        </div>}
      </Stack>
    </main>
    <Modal opened={dailyDetailsOpen} onClose={() => setDailyDetailsOpen(false)}
      title="Daily Run" centered size="md" classNames={{ body: 'daily-run-modal-body' }}>
      <Stack gap="sm">
        <Text size="sm" c="dimmed">One ranked attempt · resets at 2:00 a.m. Eastern</Text>
        <Text size="xs" c="dimmed">In-progress positions are provisional. Only finished runs rank at cutoff.</Text>
        {daily.message && <Text size="sm" c={daily.phase === 'error' ? 'orange' : 'dimmed'}>{daily.message}</Text>}
        {daily.status && <div className="daily-leaderboard" data-testid="daily-leaderboard">
          <Group justify="space-between" mb={6} wrap="nowrap"><div>
            <Text size="sm" fw={800}>LIVE STANDINGS</Text>
            <Text size="xs" c="dimmed">{daily.status.challenge.date}</Text></div>
            <Button variant="subtle" color="gray" size="compact-xs" loading={dailyRefreshing}
              onClick={() => void refreshDaily()} data-testid="daily-leaderboard-refresh">REFRESH</Button>
          </Group>
          {daily.status.leaderboard.length === 0 ? <Text size="sm" c="dimmed">No scores yet.</Text>
            : daily.status.leaderboard.slice(0, 10).map(entry => <Group key={entry.attemptId}
              justify="space-between" gap="xs" wrap="nowrap"
              data-testid={entry.isPlayer ? 'daily-player-placement' : undefined}>
              <Group gap={6} wrap="nowrap">
                <Text size="sm" fw={entry.isPlayer ? 800 : 400}>#{entry.rank} {entry.displayName}</Text>
                <Badge size="xs" variant="light" color={entry.status === 'completed' ? 'green' : 'orange'}
                  data-testid={`daily-entry-status-${entry.attemptId}`}>
                  {entry.status === 'completed' ? 'FINISHED' : 'IN PROGRESS'}
                </Badge>
              </Group>
              <Text size="sm">{formatExactScore(entry.score)} · Round {formatPlayerNumber(entry.furthestRoundReached)}</Text>
            </Group>)}
          {daily.status.placement && !daily.status.leaderboard.slice(0, 10)
            .some(entry => entry.attemptId === daily.status!.placement!.attemptId)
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
