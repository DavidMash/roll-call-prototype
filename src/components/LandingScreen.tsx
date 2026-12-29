import {useHybrid,words} from './pixel/ink';
import {fireIdentity} from './infernoPalette';
import './livingMark.css';
import { Alert, Button, Group, Modal, Paper, Stack, Tabs, Text, Title, UnstyledButton } from '@mantine/core';
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { chapterPosition } from '../game/chapters';
import { formatExactScore, formatPlayerNumber } from '../game/copy';
import type { PlayerRecords } from '../game/playerRecords';
import type { GameState } from '../game/types';
import type { DailyRunController } from '../cloud/useDailyRun';
import { DailyCountdown } from './DailyCountdown';
import { DailyStandings } from './DailyStandings';
import { DailyHistory } from './DailyHistory';

const infernoLetters = [...'INFERNO'];

const lifeDisplay = (lives: number) => '♥'.repeat(Math.max(0, lives));

export function LandingMark() {
  const native=useHybrid();
  return <>
    <span className="landing-title-main" aria-hidden="true" data-testid="landing-roll-call-title">
      <span className="landing-title-word landing-title-roll">ROLL</span>
      <span className="landing-title-word landing-title-call">CALL</span>
    </span>
    <span className="landing-inferno" aria-hidden="true" data-testid="landing-inferno-title">
      {infernoLetters.map((letter, index) => <span key={`${letter}-${index}`} style={{
        '--inferno-delay': `${.88 + index * .06}s`,
        '--inferno-flicker-duration': `${1.55 + index * .08}s`,
      } as CSSProperties}>{letter}{native&&<svg aria-hidden="true" viewBox="0 0 7 10" preserveAspectRatio="none"><path d={words[letter]} fill="currentColor"/></svg>}</span>)}
    </span>
  </>;
}

export function LandingScreen({ identityLevel, quiet, unavailable, failedLoads, resumableRun, records, daily, accountId, admin, gate, freePlayChoice, scenarioChoice,
  onDaily, onContinue, onNewRun, onScenarios, onDiceAnimationTester, onOpenPlayer }: {
  identityLevel?: number;
  quiet?: boolean;
  unavailable?: { normal: boolean; daily: boolean; scenario: boolean };
  failedLoads?: string[];
  resumableRun: GameState | null;
  records: PlayerRecords;
  daily: DailyRunController;
  accountId: string | null;
  admin: boolean;
  gate?: ReactNode;
  freePlayChoice: boolean;
  scenarioChoice: boolean;
  onDaily: () => void;
  onContinue: () => void;
  onNewRun: () => void;
  onScenarios: () => void;
  onDiceAnimationTester: () => void;
  onOpenPlayer: (playerId: string) => void;
}) {
  const [hidden,setHidden] = useState(()=>typeof document!=='undefined' && document.hidden);
  useEffect(()=>{
    const update=()=>setHidden(document.hidden);
    document.addEventListener('visibilitychange',update);
    return ()=>document.removeEventListener('visibilitychange',update);
  },[]);
  const [confirmingNewRun, setConfirmingNewRun] = useState(false);
  const [dailyDetailsOpen, setDailyDetailsOpen] = useState(false);
  const [dailyTab, setDailyTab] = useState<string | null>('today');
  const [dailyRefreshing, setDailyRefreshing] = useState(false);
  const position = resumableRun ? chapterPosition(resumableRun.round +
    ((resumableRun.rulesRevision ?? 1) >= 26 && chapterPosition(resumableRun.round).chapterRound === 6 && (resumableRun.infernoVisit ||
      (resumableRun.shop?.kind === 'post_boss' && !resumableRun.bust)) ? 1 : 0)) : null;
  const summary = resumableRun && position
    ? `${position.chapterNumber>1?`C${position.chapterNumber} `:""}R${position.chapterRound} · ${formatPlayerNumber(resumableRun.gold)}G · ${lifeDisplay(resumableRun.lives)}` : '';
  const continueLabel = resumableRun && position
    ? `Continue Free Play, ${position.chapterNumber>1?`Chapter ${position.chapterNumber} `:""}Round ${position.chapterRound}, ${formatPlayerNumber(resumableRun.gold)} Gold, ${formatPlayerNumber(resumableRun.lives)} ${resumableRun.lives === 1 ? 'life' : 'lives'}` : '';
  const showHighestScore = records.highestScore !== null && BigInt(records.highestScore) > 0n;
  const showFurthestRound = records.furthestRoundReached !== null && records.furthestRoundReached > 1;
  const hasSecondaryFreePlay = resumableRun !== null && !freePlayChoice;
  const dailyActionLabel = daily.conflict ? 'Choose a save' : !accountId ? 'SIGN IN' : daily.phase === 'completed' ? 'COMPLETED'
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
    if (!accountId || daily.conflict) onDaily();
    else { setDailyTab('today'); setDailyDetailsOpen(true); }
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
    if (!dailyDetailsOpen || !accountId || dailyTab !== 'today') return;
    const update = () => { void daily.refresh().catch(() => undefined); };
    update();
    const interval = window.setInterval(update, 15_000);
    return () => window.clearInterval(interval);
  }, [daily.refresh, dailyDetailsOpen, accountId, dailyTab]);

  return <>
    <main className="landing-screen" aria-labelledby="landing-title">
      <header className="landing-title-block" data-logo={identityLevel===undefined?undefined:'B'}
        data-quiet={hidden||quiet} {...(identityLevel===undefined?{}:fireIdentity(identityLevel))}>
        <Text className="landing-kicker" aria-hidden="true">HOW FAR WILL YOU GO?</Text>
        <Title id="landing-title" order={1} aria-label="Roll Call Inferno">
          <LandingMark />
        </Title>
      </header>
      <Stack className="landing-content" gap="sm" align="stretch">
        {gate ?? <>{(showHighestScore || showFurthestRound) && <Paper withBorder
          className={`landing-records${showHighestScore !== showFurthestRound ? ' single-record' : ''}`}
          aria-label="Player records">
          {showHighestScore && <div><Text component="span">Highest Score</Text>
            <strong data-testid="highest-score-record">{formatExactScore(records.highestScore!)}</strong></div>}
          {showFurthestRound && <div><Text component="span">Furthest Round Reached</Text>
            <strong data-testid="furthest-round-record">{formatPlayerNumber(records.furthestRoundReached!)}</strong></div>}
        </Paper>}
        {!!failedLoads?.length && <Alert color="orange" title="Could not open a saved run">
          {failedLoads.join(', ')} is unavailable. Your saved data has been left in place.
          <Button size="compact-sm" onClick={() => window.location.reload()}>Reload and retry</Button>
        </Alert>}
        <div className="landing-primary-action">
          {resumableRun || freePlayChoice ? <Paper component="button" type="button" withBorder className="continue-card"
            aria-label={freePlayChoice ? 'Free Play, choose a save' : continueLabel} disabled={unavailable?.normal} onClick={onContinue}>
            <Text className="continue-card-title">CONTINUE FREE PLAY</Text>
            <Text className="continue-card-summary" aria-hidden="true">{freePlayChoice ? 'Choose a save' : summary}</Text>
          </Paper> : <Paper component="button" type="button" withBorder className="free-play-card"
            disabled={unavailable?.normal} onClick={requestNewRun} aria-label="FREE PLAY">
            <Text className="free-play-card-title">FREE PLAY</Text>
            <Text className="free-play-card-copy">Start a new run.</Text>
          </Paper>}
        </div>
        <div className={`landing-mode-grid${hasSecondaryFreePlay ? ' has-free-play-secondary' : ''}`}>
          {hasSecondaryFreePlay && <UnstyledButton className="landing-mode-card free-play-mode-card"
            disabled={unavailable?.normal} onClick={requestNewRun} aria-label={resumableRun ? 'NEW FREE PLAY' : 'FREE PLAY'}>
            <strong>{resumableRun ? 'NEW FREE PLAY' : 'FREE PLAY'}</strong>
            <span>{resumableRun ? 'Replace current run' : 'Start a new run'}</span>
          </UnstyledButton>}
          <UnstyledButton className="landing-mode-card daily-mode-card" data-testid="daily-run-card"
            disabled={unavailable?.daily} onClick={openDaily} aria-label={`Daily Run, ${dailyActionLabel}`}>
            <strong>DAILY RUN</strong><span data-testid="daily-run-status">{dailyActionLabel}</span>
          </UnstyledButton>
          <UnstyledButton className="landing-mode-card scenarios-mode-card" disabled={unavailable?.scenario} onClick={onScenarios}
            aria-label={scenarioChoice ? 'Play Scenarios, choose a save' : 'PLAY SCENARIOS'}>
            <strong>PLAY SCENARIOS</strong><span>{scenarioChoice ? 'Choose a save' : 'Challenge runs'}</span>
          </UnstyledButton>
        </div>
        {admin && <div className="landing-footer-actions"><Button variant="subtle" color="cyan" size="compact-sm" className="dice-animation-tester-action"
          onClick={onDiceAnimationTester}>DICE ANIMATION TESTER</Button></div>}
        </>}
      </Stack>
    </main>
    <Modal.Root opened={dailyDetailsOpen && !!accountId && !gate} onClose={() => setDailyDetailsOpen(false)} centered size="lg" xOffset="0.75rem" yOffset="0.75rem">
      <Modal.Overlay />
      <Modal.Content className="daily-modal">
        <Modal.Header className="daily-modal-header">
          <Modal.Title>Daily Run</Modal.Title>
          {dailyTab === 'today' && daily.status && Number.isFinite(daily.status.challenge.cutoffAt) && <DailyCountdown cutoffAt={daily.status.challenge.cutoffAt} />}
          <Modal.CloseButton aria-label="Close Daily Run" />
        </Modal.Header>
        <Modal.Body className="daily-modal-body">
          <Tabs value={dailyTab} onChange={setDailyTab} keepMounted={false} className="daily-modal-tabs">
            <Tabs.List aria-label="Daily leaderboards">
              <Tabs.Tab value="today">Today</Tabs.Tab>
              <Tabs.Tab value="history">Past days</Tabs.Tab>
            </Tabs.List>
            <Tabs.Panel value="today" className="daily-modal-scroll">
              <Stack gap="sm">
                <Text size="sm" c="dimmed">One ranked attempt · resets at 2:00 a.m. Eastern</Text>
                <Text size="xs" c="dimmed">Standings are provisional. Your best progress saved before the reset counts.</Text>
                {daily.message && <Alert color={daily.phase === 'error' ? 'orange' : 'blue'} variant="light"
                  role={daily.phase === 'error' ? 'alert' : 'status'}>{daily.message}</Alert>}
                {daily.status && <div className="daily-leaderboard" data-testid="daily-leaderboard">
                  <Group justify="space-between" mb={6} wrap="nowrap"><div>
                    <Text size="sm" fw={800}>LIVE STANDINGS</Text>
                    <Text size="xs" c="dimmed">{daily.status.challenge.date}</Text></div>
                    <Button variant="subtle" color="gray" size="compact-xs" loading={dailyRefreshing}
                      onClick={() => void refreshDaily()} data-testid="daily-leaderboard-refresh">REFRESH</Button>
                  </Group>
                  <DailyStandings entries={daily.status.leaderboard} onOpenPlayer={onOpenPlayer} />
                </div>}
              </Stack>
            </Tabs.Panel>
            <Tabs.Panel value="history" className="daily-modal-scroll">
              {accountId && <DailyHistory key={accountId} accountId={accountId} onOpenPlayer={onOpenPlayer} />}
            </Tabs.Panel>
          </Tabs>
          {dailyTab === 'today' && <Button className="daily-modal-action" fullWidth color="violet" loading={daily.phase === 'loading' || daily.phase === 'syncing'}
            disabled={daily.phase === 'completed'} onClick={startDaily} data-testid="daily-run-action">
            {daily.phase === 'completed' ? 'COMPLETED' : daily.status?.attempt?.save ? 'RESUME' : 'START'}
          </Button>}
        </Modal.Body>
      </Modal.Content>
    </Modal.Root>
    <Modal opened={confirmingNewRun && !gate} onClose={() => setConfirmingNewRun(false)}
      title="Start a new Free Play run?" centered returnFocus transitionProps={{ duration: 0 }}>
      <Text>Your current Free Play run will be replaced.</Text>
      <Group justify="flex-end" mt="lg">
        <Button variant="default" onClick={() => setConfirmingNewRun(false)}>CANCEL</Button>
        <Button color="red" onClick={confirmNewRun}>START FREE PLAY</Button>
      </Group>
    </Modal>
  </>;
}
