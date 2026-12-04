import { Button, Group, Modal, Paper, Stack, Text, Title } from '@mantine/core';
import { useRef, useState, type CSSProperties } from 'react';
import { chapterPosition } from '../game/chapters';
import { formatExactScore, formatPlayerNumber } from '../game/copy';
import type { PlayerRecords } from '../game/playerRecords';
import type { GameState } from '../game/types';
import type { OnboardingMetadata, TutorialSession } from '../tutorial/types';
import type { DailyRunView } from '../cloud/useDailyRun';

const infernoLetters = [...'INFERNO'];

const lifeDisplay = (lives: number) => '♥'.repeat(Math.max(0, lives));

export function LandingScreen({ resumableRun, resumableTutorial, onboarding, records, daily, signedIn, admin,
  onDaily, onContinue, onTutorial, onNewRun, onScenarios, onDiceAnimationTester }: {
  resumableRun: GameState | null;
  resumableTutorial: TutorialSession | null;
  onboarding: OnboardingMetadata;
  records: PlayerRecords;
  daily: DailyRunView;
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
  const newRunButton = useRef<HTMLButtonElement>(null);
  const position = resumableRun ? chapterPosition(resumableRun.round) : null;
  const summary = resumableRun && position
    ? `C${position.chapterNumber} R${position.chapterRound} · ${formatPlayerNumber(resumableRun.gold)}G · ${lifeDisplay(resumableRun.lives)}` : '';
  const continueLabel = resumableRun && position
    ? `Continue Free Play, Chapter ${position.chapterNumber} Round ${position.chapterRound}, ${formatPlayerNumber(resumableRun.gold)} Gold, ${formatPlayerNumber(resumableRun.lives)} ${resumableRun.lives === 1 ? 'life' : 'lives'}` : '';
  const tutorialProminent = !onboarding.tutorialCompleted && !onboarding.normalRunFinishedOnce;
  const tutorialLabel = resumableTutorial ? 'CONTINUE TUTORIAL' : onboarding.tutorialCompleted ? 'REPLAY TUTORIAL' : 'PLAY TUTORIAL';
  const showHighestScore = records.highestScore !== null && BigInt(records.highestScore) > 0n;
  const showFurthestRound = records.furthestRoundReached !== null && records.furthestRoundReached > 1;
  function requestNewRun() {
    if (resumableRun) setConfirmingNewRun(true);
    else onNewRun();
  }
  function confirmNewRun() {
    setConfirmingNewRun(false);
    onNewRun();
  }

  return <>
    <main className="landing-screen" aria-labelledby="landing-title">
      <Stack className="landing-content" gap="lg" align="stretch">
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
        <Paper withBorder p="md" className="daily-run-card" data-testid="daily-run-card">
          <Group className={`daily-run-header${signedIn ? '' : ' is-signed-out'}`}
            justify="space-between" align="flex-start" wrap="nowrap">
            <div><Text fw={900}>DAILY RUN</Text>
              <Text size="sm" c="dimmed">One ranked attempt · resets at 2:00 a.m. Eastern</Text></div>
            {signedIn ? <Button color="violet" loading={daily.phase === 'loading'}
              disabled={daily.phase === 'syncing' || daily.phase === 'completed'} onClick={onDaily}
              data-testid="daily-run-action">
              {daily.phase === 'completed' ? 'COMPLETED' : daily.status?.attempt?.save ? 'RESUME' : 'START'}
            </Button> : <Button className="daily-sign-in-action" color="violet" variant="light"
              onClick={onDaily} data-testid="daily-run-action">
              SIGN IN TO PLAY
            </Button>}
          </Group>
          {daily.message && <Text size="xs" c={daily.phase === 'error' ? 'orange' : 'dimmed'} mt="xs">
            {daily.message}</Text>}
          {signedIn && daily.status && <div className="daily-leaderboard" data-testid="daily-leaderboard">
            <Group justify="space-between" mt="md" mb={4}><Text size="sm" fw={800}>TODAY'S LEADERBOARD</Text>
              <Text size="xs" c="dimmed">{daily.status.challenge.id}</Text></Group>
            {daily.status.leaderboard.length === 0 ? <Text size="sm" c="dimmed">No finished runs yet.</Text>
              : daily.status.leaderboard.slice(0, 10).map(entry => <Group key={entry.attemptId}
                justify="space-between" gap="xs" data-testid={entry.isPlayer ? 'daily-player-placement' : undefined}>
                <Text size="sm" fw={entry.isPlayer ? 800 : 400}>#{entry.rank} {entry.displayName}</Text>
                <Text size="sm">{formatExactScore(entry.score)} · Round {formatPlayerNumber(entry.furthestRoundReached)}</Text>
              </Group>)}
            {daily.status.placement && !daily.status.leaderboard.slice(0, 10)
              .some(entry => entry.attemptId === daily.status!.placement!.attemptId)
              && <Text size="sm" fw={800} mt="xs" data-testid="daily-player-placement">
                Your placement: #{daily.status.placement.rank} · {formatExactScore(daily.status.placement.score)}
                {' · '}Round {formatPlayerNumber(daily.status.placement.furthestRoundReached)}</Text>}
          </div>}
        </Paper>
        {tutorialProminent && <Paper component="button" type="button" withBorder className="tutorial-card"
          aria-label={tutorialLabel} onClick={onTutorial}>
          <Text className="tutorial-card-title">{tutorialLabel}</Text>
          <Text className="tutorial-card-copy">Learn the basics in a guided run.</Text>
        </Paper>}
        {resumableRun && <Paper component="button" type="button" withBorder className="continue-card"
          aria-label={continueLabel} onClick={onContinue}>
          <Text className="continue-card-title">CONTINUE FREE PLAY</Text>
          <Text className="continue-card-summary" aria-hidden="true">{summary}</Text>
        </Paper>}
        {!tutorialProminent && <Button ref={newRunButton} size="lg" variant={resumableRun ? 'default' : 'filled'}
          className="new-run-action" onClick={requestNewRun}>FREE PLAY</Button>}
        <div className="landing-future-actions">
          {tutorialProminent ? <Button ref={newRunButton} variant="subtle" color="gray" size="sm"
            className="skip-tutorial-action" onClick={requestNewRun}>SKIP TO FREE PLAY</Button>
            : <Button variant="subtle" color="gray" size="sm" className="secondary-tutorial-action"
              onClick={onTutorial}>{tutorialLabel}</Button>}
        </div>
        <Button variant="light" color="orange" size="md" className="scenarios-action" onClick={onScenarios}>PLAY SCENARIOS</Button>
        {admin && <Button variant="subtle" color="cyan" size="sm" className="dice-animation-tester-action"
          onClick={onDiceAnimationTester}>DICE ANIMATION TESTER</Button>}
      </Stack>
    </main>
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
