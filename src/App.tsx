import { Alert, Button, Container, Group, Paper, Stack, Text, Title } from '@mantine/core';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { RunInfoModal } from './components/DebugPanel';
import { DiceDock } from './components/DiceDock';
import { BustScreen } from './components/BustScreen';
import { FlameSelectionScreen } from './components/FlameSelectionScreen';
import { HelpModal } from './components/HelpModal';
import { RoundScreen } from './components/RoundScreen';
import { RestoreLivesModal } from './components/RestoreLivesModal';
import { ShopScreen } from './components/ShopScreen';
import { TopHud } from './components/TopHud';
import { RunMapTransition } from './components/RunMapTransition';
import { ChapterSplash } from './components/ChapterSplash';
import { RoundSummaryScreen } from './components/RoundSummaryScreen';
import { SpecialOfferScreen } from './components/SpecialOfferScreen';
import { screenTheme } from './game/screenThemes';
import { emptySelection } from './game/selection';
import type { Action } from './game/types';
import { useGame } from './useGame';
import type { PlaybackSpeed } from './useGame';
import { loadDiceDisplay, loadDiceRenderer, saveDiceDisplay, saveDiceRenderer } from './uiSettings';
import { formatExactScore, formatScoreProgress } from './game/copy';
import { chapterLabel, chapterNumberForRound } from './game/chapters';
import { FaceDetailsModal } from './components/FaceDetailsModal';
import type { FaceDetailsTarget } from './components/FaceDetailsModal';
import { FlameDetailsModal } from './components/FlameDetailsModal';
import type { FlameDetailsTarget } from './components/FlameDetailsModal';
import { LandingScreen } from './components/LandingScreen';
import { isResumableRun } from './game/persistence';
import { useTutorialGame } from './tutorial/useTutorialGame';
import { TutorialDirector } from './tutorial/TutorialDirector';
import { activeTutorialBeat } from './tutorial/tutorialSteps';
import { defaultOnboardingMetadata, isResumableTutorial, loadOnboardingMetadata, saveOnboardingMetadata } from './tutorial/tutorialPersistence';
import type { OnboardingMetadata, TutorialBeat } from './tutorial/types';
import { isChapterMapTransition } from './game/playback';
import { RunActionRow, RunActionRowContext } from './components/RunActionRow';
import { InfernoEvaluationScreen } from './components/InfernoEvaluationScreen';
import { InfernoMeterScreen } from './components/InfernoMeterScreen';
import { InfernoRewardScreen } from './components/InfernoRewardScreen';
import type { FlamePresentation } from './game/flamePresentation';
import { ScenarioBrowser } from './components/ScenarioBrowser';
import { ScenarioDetails } from './components/ScenarioDetails';
import { ScenarioCompleteScreen } from './components/ScenarioCompleteScreen';
import { HexerEncounterScreen } from './components/HexerEncounterScreen';
import { BossEncounterScreen } from './components/BossEncounterScreen';
import { SCENARIOS, scenarioById, type ScenarioDefinition } from './game/scenarios';
import { newRun } from './game/engine';
import { DecisionTimer } from './game/decisionTimer';
import { CurrencyTransferController, CurrencyTransferLayer, CurrencyTransferProvider } from './components/CurrencyTransfers';
import { inspectRiveDiceContract, RiveDiceProvider, useSharedRiveDiceFile } from './RiveDice';
import { riveActivePoses } from './game/riveDicePresentation';
import { useCloudAccount } from './cloud/useCloudAccount';
import { CloudAccountControl } from './components/CloudAccountControl';
import { PlaytestNoteDialog, type PlaytestNoteContext } from './components/PlaytestNoteDialog';
import { RunExplorer } from './components/RunExplorer';
import { EndRunFeedback } from './components/EndRunFeedback';
import { useScenarioProgressSync } from './cloud/scenarioProgressSync';
import { usePlayerRecordSync } from './cloud/playerRecordSync';
import { useDailyRun } from './cloud/useDailyRun';
import { useRunArchiveSync } from './cloud/useRunArchiveSync';
import type { RunSlot } from './game/runRepository';
import { DailyRunConflictDialog } from './components/DailyRunConflictDialog';

const freshSeed = () => `roll-${Array.from(crypto.getRandomValues(new Uint32Array(2)), n => n.toString(36)).join('-')}`;
const query = new URLSearchParams(window.location.search);
const requestedSeed = query.get('seed')?.trim() || null;
const initialSeed = requestedSeed ?? freshSeed();
const initialSpeed = ['normal', 'fast', 'instant'].includes(query.get('speed') ?? '') ? query.get('speed') as PlaybackSpeed : 'normal';
const initialDebugTraceMode = query.get('debugTrace') === 'full' ? 'full' as const : 'bounded' as const;

export default function App() {
  const [runMode, setRunMode] = useState<'normal' | 'tutorial' | 'scenario' | 'daily' | null>(null);
  const [scenarioView, setScenarioView] = useState<'browser' | 'details' | 'playing'>('browser');
  const [selectedScenario, setSelectedScenario] = useState<ScenarioDefinition>(SCENARIOS[0]);
  const atLanding = runMode === null;
  const [seedInput, setSeedInput] = useState(initialSeed);
  const [speed, setSpeed] = useState<PlaybackSpeed>(initialSpeed);
  const [diceDisplay, setDiceDisplay] = useState(loadDiceDisplay);
  const [diceRenderer, setDiceRenderer] = useState(loadDiceRenderer);
  const riveFile = useSharedRiveDiceFile();
  const riveContract = useMemo(() => riveFile.status === 'success' && riveFile.riveFile
    ? inspectRiveDiceContract(riveFile.riveFile) : null, [riveFile.riveFile, riveFile.status]);
  const riveContractReady = !!riveContract?.viewModelName && riveContract.missing.length === 0
    && riveContract.mismatched.length === 0;
  const animatedDiceRequested = diceRenderer === 'animated';
  const riveEnabled = diceRenderer === 'animated' && riveFile.status === 'success' && riveContractReady;
  const riveUnavailable = diceRenderer === 'animated' && (riveFile.status === 'failed'
    || (riveFile.status === 'success' && !riveContractReady));
  const [selection, setSelection] = useState(emptySelection);
  const [selectedOffer, setSelectedOffer] = useState<number | null>(null);
  const [selectedFlameOffer, setSelectedFlameOffer] = useState<number | null>(null);
  const [runInfoOpen, setRunInfoOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [restoreLivesOpen, setRestoreLivesOpen] = useState(false);
  const [gameMenuOpen, setGameMenuOpen] = useState(false);
  const [playtestNoteContext, setPlaytestNoteContext] = useState<PlaytestNoteContext | null>(null);
  const [tutorialEndFeedback, setTutorialEndFeedback] = useState(false);
  const [dailySignInPromptOpen, setDailySignInPromptOpen] = useState(false);
  const [itemInventoryOpen, setItemInventoryOpen] = useState(false);
  const [faceDetails, setFaceDetails] = useState<FaceDetailsTarget | null>(null);
  const [flameDetails, setFlameDetails] = useState<FlameDetailsTarget | null>(null);
  const [actionRowTarget, setActionRowTarget] = useState<HTMLDivElement | null>(null);
  const [flamePresentation, setFlamePresentation] = useState<FlamePresentation[]>([]);
  const decisionTimer = useRef(new DecisionTimer()).current;
  const updateFlamePresentation = useCallback((next: FlamePresentation[]) => {
    setFlamePresentation(current => JSON.stringify(current) === JSON.stringify(next) ? current : next);
  }, []);
  const cloudCommitObserver = useRef<() => void>(() => undefined);
  const notifyCloudCommit = useCallback(() => cloudCommitObserver.current(), []);
  const dailyCommitObserver = useRef<() => void>(() => undefined);
  const notifyDailyCommit = useCallback(() => dailyCommitObserver.current(), []);
  const archiveCommitObserver = useRef<(slot: RunSlot) => void>(() => undefined);
  const notifyArchiveCommit = useCallback((slot: RunSlot) => archiveCommitObserver.current(slot), []);
  const notifyTutorialArchive = useCallback(() => notifyArchiveCommit('tutorial'), [notifyArchiveCommit]);
  const notifyScenarioArchive = useCallback(() => notifyArchiveCommit('scenario'), [notifyArchiveCommit]);
  const normalGame = useGame(requestedSeed, initialSeed, speed, runMode === 'normal', initialDebugTraceMode,
    undefined, 'normal', riveEnabled, notifyCloudCommit);
  const tutorialGame = useTutorialGame(speed, runMode === 'tutorial', undefined, riveEnabled, notifyTutorialArchive);
  const scenarioGame = useGame(null, `scenario-${initialSeed}`, speed,
    runMode === 'scenario' && scenarioView === 'playing', initialDebugTraceMode, undefined, 'scenario', riveEnabled,
    notifyScenarioArchive);
  const dailyGame = useGame(null, 'daily-not-started', speed, runMode === 'daily', initialDebugTraceMode,
    undefined, 'daily', riveEnabled, notifyDailyCommit);
  const cloudAccount = useCloudAccount(normalGame.repository,
    normalGame.persistenceStatus.kind !== 'loading', normalGame.reloadStored);
  const runArchiveSync = useRunArchiveSync(normalGame.repository, cloudAccount.user?.id ?? null);
  const dailyRun = useDailyRun(dailyGame.repository, dailyGame.persistenceStatus.kind !== 'loading',
    cloudAccount.user?.id ?? null, dailyGame.reloadStored);
  const scenarioProgressSync = useScenarioProgressSync(cloudAccount.user?.id ?? null);
  const playerRecordSync = usePlayerRecordSync(normalGame.repository, cloudAccount.user?.id ?? null,
    normalGame.persistenceStatus.kind !== 'loading' && cloudAccount.configured !== null);
  const scenarioProgress = scenarioProgressSync.progress;
  cloudCommitObserver.current = () => { cloudAccount.notifyCommitted(); playerRecordSync.notifyCommitted(); };
  dailyCommitObserver.current = dailyRun.notifyCommitted;
  archiveCommitObserver.current = runArchiveSync.notifyCommitted;
  const game = runMode === 'tutorial' ? tutorialGame : runMode === 'scenario' ? scenarioGame
    : runMode === 'daily' ? dailyGame : normalGame;
  const [currencyTransfers] = useState(() => new CurrencyTransferController(game.state.gold, game.state.temper));
  const [onboarding, setOnboarding] = useState<OnboardingMetadata>(() => {
    try { return loadOnboardingMetadata(window.localStorage); }
    catch { return defaultOnboardingMetadata(); }
  });
  const { board, state, busy, event, progress } = game;
  const resumableRun = normalGame.hasStoredRun && isResumableRun(normalGame.state) ? normalGame.state : null;
  const resumableTutorial = tutorialGame.hasStoredRun && isResumableTutorial(tutorialGame.session) ? tutorialGame.session : null;
  // The gate belongs to committed Shop state, never a historical playback snapshot.
  const showingBossIntro = event === null && state.phase === 'shop' && !state.bust && !!state.shop?.encounterIntro
    && !state.shop.encounterIntro.acknowledged;
  const theme = screenTheme(showingBossIntro ? state : board);
  const diceBoard = board.bustPresentationDice ? { ...board, dice: board.bustPresentationDice } : board;
  const activeRivePoses = useMemo(() => riveActivePoses(diceBoard, selection), [diceBoard, selection]);
  const showingChapterSplash = event?.type === 'CHAPTER_STARTED';
  const showingMap = isChapterMapTransition(event);
  const playtestNoteOpen = playtestNoteContext !== null;
  const dockActionsEnabled = !busy && !showingChapterSplash && !showingMap && !gameMenuOpen && !runInfoOpen && !helpOpen
    && !restoreLivesOpen && !itemInventoryOpen && !playtestNoteOpen && faceDetails === null && flameDetails === null;
  const tutorialUiState = { selection, selectedOffer, selectedFlameOffer, flameDetailsOpen: flameDetails !== null };
  const tutorialPaused = busy || showingChapterSplash || showingMap || showingBossIntro || gameMenuOpen || itemInventoryOpen || runInfoOpen || helpOpen || restoreLivesOpen || playtestNoteOpen || tutorialEndFeedback || faceDetails !== null
    || (flameDetails !== null && !(tutorialGame.session.scenario.completedBeatIds.includes('flame-details')
      && tutorialGame.session.game.stats.flameStokes.length === 0));
  const currentTutorialBeat = runMode === 'tutorial' && !tutorialPaused
    ? activeTutorialBeat(tutorialGame.session, tutorialUiState) : null;
  const tutorialProgressNudgeEligible = runMode === 'tutorial' && board.phase === 'shop' && !!board.shop && !board.bust
    && chapterNumberForRound(board.round) <= 2 && !tutorialPaused && currentTutorialBeat === null
    && selectedOffer === null && selectedFlameOffer === null;
  const contextualFlameCue: TutorialBeat | null = (runMode === 'normal' || runMode === 'daily') && board.phase === 'shop' && board.shop?.stage === 'flames'
    && board.flameTutorial.pendingFlameInstanceId !== null && !board.flameTutorial.completed ? {
      id: 'first-flame-ember', title: 'NEW EMBER',
      body: ['Stoke Flames in the Shop. At 100 Gold, they become Bonfires.'],
      target: `[data-testid="fire-keeping-flame-${board.flameTutorial.pendingFlameInstanceId}"]`,
      highlightTargets: [`[data-testid="fire-keeping-flame-${board.flameTutorial.pendingFlameInstanceId}"]`],
      interactiveTargets: [`[data-testid="fire-keeping-flame-${board.flameTutorial.pendingFlameInstanceId}"]`],
      blocking: false, gateInteractions: false, actionLabel: 'GOT IT',
      completion: { kind: 'acknowledge' },
    } : null;
  const visibleCurrencyScene = `${runMode ?? 'landing'}:${scenarioView}:${board.phase}:${board.shop?.stage ?? ''}`;
  const previousCurrencyScene = useRef(visibleCurrencyScene);
  useEffect(() => {
    const pointer = (event: PointerEvent) => currencyTransfers.capturePointer(event);
    const click = (event: MouseEvent) => currencyTransfers.captureClick(event);
    document.addEventListener('pointerdown', pointer, true);
    document.addEventListener('click', click, true);
    return () => {
      document.removeEventListener('pointerdown', pointer, true);
      document.removeEventListener('click', click, true);
    };
  }, [currencyTransfers]);
  useLayoutEffect(() => { currencyTransfers.syncCommitted(state.gold, state.temper); }, [currencyTransfers, state.gold, state.temper]);
  useLayoutEffect(() => {
    if (previousCurrencyScene.current === visibleCurrencyScene) return;
    previousCurrencyScene.current = visibleCurrencyScene;
    if (board.phase === 'roundSummary' && board.roundSummary) currencyTransfers.playPendingSummary(board.roundSummary);
    else currencyTransfers.handleSceneChange(board.gold, board.temper);
  }, [board.gold, board.phase, board.roundSummary, board.shop?.stage, board.temper, currencyTransfers, visibleCurrencyScene]);
  useLayoutEffect(() => setSeedInput(state.seed), [state.seed]);
  useEffect(() => saveDiceDisplay(diceDisplay), [diceDisplay]);
  useEffect(() => saveDiceRenderer(diceRenderer), [diceRenderer]);
  useEffect(() => { saveOnboardingMetadata(window.localStorage, onboarding); }, [onboarding]);
  useEffect(() => {
    if (normalGame.hasStoredRun && normalGame.state.phase === 'lost' && !onboarding.normalRunFinishedOnce) {
      const next = { ...onboarding, normalRunFinishedOnce: true };
      saveOnboardingMetadata(window.localStorage, next);
      setOnboarding(next);
    }
  }, [normalGame.hasStoredRun, normalGame.state.phase, onboarding]);
  useEffect(() => {
    const scenario = scenarioGame.state.scenario;
    if (!scenario || (!scenario.completionPending && !scenario.completionAcknowledged)) return;
    try { scenarioProgressSync.recordCompletion(scenario.id, scenario.version, scenarioGame.runSession.ledger.runId); }
    catch { /* Scenario completion remains in the durable run even if local progress storage is unavailable. */ }
  }, [scenarioGame.state.scenario, scenarioGame.runSession.ledger.runId, scenarioProgressSync.recordCompletion]);
  const dailyAccount = useRef(cloudAccount.user?.id ?? null);
  useEffect(() => {
    const next = cloudAccount.user?.id ?? null;
    if (dailyAccount.current !== next && runMode === 'daily') setRunMode(null);
    dailyAccount.current = next;
  }, [cloudAccount.user?.id, runMode]);
  useEffect(() => {
    if (runMode !== 'daily' || dailyGame.state.phase !== 'lost' || dailyGame.busy
      || dailyGame.persistenceStatus.kind !== 'saved') return;
    void dailyRun.finish();
  }, [dailyGame.busy, dailyGame.persistenceStatus.kind, dailyGame.state.phase, dailyRun.finish, runMode]);
  function submit(action: Action): boolean {
    if (busy) return false;
    const before = state;
    const activation = currencyTransfers.consumeActivation();
    if (!game.submit(action, resolution => currencyTransfers.prepareResolution(before, resolution.state, action,
      resolution.events, activation))) return false;
    if (!['BUY_DIE', 'MOVE_DIE', 'SELL_DIE', 'STOKE_FLAME', 'RESTORE_LIFE', 'DISMISS_FLAME_TUTORIAL', 'UNLOCK_SHOP_EXIT'].includes(action.type)) setSelectedOffer(null);
    setSelectedFlameOffer(null);
    if (!['TOGGLE_CHARGE', 'TOGGLE_ALL_IN', 'ACTIVATE_BRIBERY', 'ACTIVATE_BURN_IT_DOWN',
      'ACTIVATE_GREASE_THE_ENGINE'].includes(action.type)) setSelection(emptySelection());
    return true;
  }
  function restart(seed: string) {
    if (runMode === 'tutorial') {
      tutorialGame.restart();
      setSelection(emptySelection());
      setSelectedOffer(null);
      setSelectedFlameOffer(null);
      return;
    }
    if (runMode === 'scenario') {
      const definition = scenarioById(state.scenario?.id) ?? selectedScenario;
      const resolution = newRun(seed, undefined, { debugTraceMode: initialDebugTraceMode, scenario: definition });
      if (scenarioGame.restartResolution(resolution)) {
        setSelectedScenario(definition); setScenarioView('playing'); setSeedInput(seed);
        setSelection(emptySelection()); setSelectedOffer(null); setSelectedFlameOffer(null);
      }
      return;
    }
    if (runMode === 'daily') return;
    const url = new URL(window.location.href);
    url.searchParams.set('seed', seed);
    window.history.replaceState(window.history.state, '', url);
    setSeedInput(seed);
    setSelection(emptySelection());
    setSelectedOffer(null);
    setSelectedFlameOffer(null);
    setRunInfoOpen(false);
    setRestoreLivesOpen(false);
    setFaceDetails(null);
    setFlameDetails(null);
    normalGame.restart(seed);
  }
  function startNewRunFromLanding() {
    restart(requestedSeed ?? (game.hasStoredRun ? freshSeed() : initialSeed));
    setRunMode('normal');
  }
  function startTutorialFromLanding() {
    if (!resumableTutorial || onboarding.tutorialCompleted) tutorialGame.restart();
    setSelection(emptySelection());
    setSelectedOffer(null);
    setSelectedFlameOffer(null);
    setRunMode('tutorial');
  }
  function openScenarios() {
    setScenarioView('browser');
    setRunMode('scenario');
  }
  function startScenario(definition: ScenarioDefinition) {
    const seed = `scenario-${definition.id}-${freshSeed()}`;
    const resolution = newRun(seed, undefined, { debugTraceMode: initialDebugTraceMode, scenario: definition });
    if (!scenarioGame.restartResolution(resolution)) return;
    setSelectedScenario(definition); setSeedInput(seed); setScenarioView('playing');
    setSelection(emptySelection()); setSelectedOffer(null); setSelectedFlameOffer(null);
    setRunInfoOpen(false); setRestoreLivesOpen(false); setFaceDetails(null); setFlameDetails(null);
  }
  function continueScenarioCompletion(destination: 'scenarios' | 'home') {
    submit({ type: 'CONTINUE_SCENARIO_RUN' });
    if (destination === 'scenarios') setScenarioView('browser');
    if (destination === 'home') setRunMode(null);
  }
  function returnToTitle() {
    setGameMenuOpen(false);
    setRunMode(null);
  }
  async function startDailyFromLanding() {
    if (!cloudAccount.user) {
      setDailySignInPromptOpen(true);
      return;
    }
    try {
      const start = await dailyRun.startOrResume();
      if (!start.resumed && !dailyGame.restartResolution(newRun(start.seed,
        undefined, { debugTraceMode: initialDebugTraceMode }))) return;
      setSelection(emptySelection()); setSelectedOffer(null); setSelectedFlameOffer(null);
      setRunInfoOpen(false); setRestoreLivesOpen(false); setFaceDetails(null); setFlameDetails(null);
      setRunMode('daily');
    } catch { /* The Daily card displays the account/API error. */ }
  }
  function noteScreen(): string {
    return state.phase === 'shop' && state.shop?.stage ? `shop:${state.shop.stage}` : state.phase;
  }
  function openMidRunNote() {
    setPlaytestNoteContext({ id: crypto.randomUUID(), runId: game.runSession.ledger.runId,
      scope: 'mid_run', round: state.round, screen: noteScreen(),
      latestActionId: game.runSession.ledger.committedActionId });
  }
  function finishTutorial() {
    tutorialGame.acknowledge('tutorial-run-over');
    setTutorialEndFeedback(true);
  }
  function leaveFinishedTutorial() {
    const next = { ...onboarding, tutorialCompleted: true };
    saveOnboardingMetadata(window.localStorage, next);
    setOnboarding(next);
    tutorialGame.clearStored();
    setTutorialEndFeedback(false);
    setRunMode(null);
  }
  const ensureCurrentRunArchived = () => runMode
    ? runArchiveSync.ensureArchived(runMode)
    : Promise.reject(new Error('No run is active.'));
  const overallFeedback = cloudAccount.user && runMode ? <EndRunFeedback accountId={cloudAccount.user.id}
    runId={game.runSession.ledger.runId} ensureArchived={ensureCurrentRunArchived} /> : null;
  if (window.location.pathname.startsWith('/admin/runs')) return <RunExplorer account={cloudAccount} />;
  if (runMode === 'scenario' && scenarioView === 'browser') return <RiveDiceProvider
    riveFile={riveEnabled ? riveFile.riveFile : null} status={riveUnavailable ? 'failed' : riveFile.status}
    showNumbers={diceDisplay === 'numerals'}>
    <Container size={1180} px={{ base: 8, sm: 'sm' }} py="md" className="scenario-page-container">
    <ScenarioBrowser progress={scenarioProgress} animatedDice={animatedDiceRequested}
      onOpen={scenario => { setSelectedScenario(scenario); setScenarioView('details'); }}
      activeScenario={scenarioGame.hasStoredRun && isResumableRun(scenarioGame.state) && scenarioGame.state.scenario
        ? { name: scenarioGame.state.scenario.name, round: scenarioGame.state.round } : null}
      onResume={() => { const definition = scenarioById(scenarioGame.state.scenario?.id); if (definition) setSelectedScenario(definition); setScenarioView('playing'); }}
      onBack={() => setRunMode(null)} />
  </Container></RiveDiceProvider>;
  if (runMode === 'scenario' && scenarioView === 'details') return <RiveDiceProvider
    riveFile={riveEnabled ? riveFile.riveFile : null} status={riveUnavailable ? 'failed' : riveFile.status}
    showNumbers={diceDisplay === 'numerals'}>
    <Container size={1050} px={{ base: 8, sm: 'sm' }} py="md" className="scenario-page-container">
    <ScenarioDetails scenario={selectedScenario} completed={scenarioProgress.completions[selectedScenario.id]?.completed === true}
      animatedDice={animatedDiceRequested}
      onBack={() => setScenarioView('browser')} onStart={() => startScenario(selectedScenario)} />
  </Container></RiveDiceProvider>;
  function openFlameDetails(target: FlameDetailsTarget) {
    if ((target.kind === 'ember' || target.kind === 'info') && target.flameInstanceId === state.flameTutorial.pendingFlameInstanceId && !state.flameTutorial.completed) {
      submit({ type: 'DISMISS_FLAME_TUTORIAL' });
    } else if (runMode === 'tutorial' && (target.kind === 'ember' || target.kind === 'info')
      && target.flameInstanceId === tutorialGame.session.scenario.firstFlameInstanceId
      && !tutorialGame.session.scenario.completedBeatIds.includes('flame-details')) {
      tutorialGame.completeBeat('flame-details');
    }
    setFlameDetails(target);
  }
  function closeFlameDetails() {
    const closing = flameDetails;
    setFlameDetails(null);
    window.setTimeout(() => {
      if (!closing) return;
      const selector = closing.kind === 'offer'
        ? `[data-testid="flame-offer-${closing.flame}"] .flame-offer-info`
        : closing.flameInstanceId !== undefined
          ? closing.kind === 'info'
            ? `[data-testid="fire-keeping-flame-${closing.flameInstanceId}"] .fire-keeping-info`
            : `[data-testid="active-flame-${closing.flameInstanceId}"]`
          : null;
      if (selector) document.querySelector<HTMLElement>(selector)?.focus();
    }, 0);
  }
  if (atLanding) return <><CloudAccountControl account={cloudAccount}
    signInPrompt={dailySignInPromptOpen ? 'Sign in to play the Daily Run and to save your progress.' : null}
    onSignInPromptClose={() => setDailySignInPromptOpen(false)} />
    <DailyRunConflictDialog daily={dailyRun} />
    <Container size={1180} px={{ base: 6, sm: 'sm' }} py={8} className="landing-container">
      <LandingScreen resumableRun={resumableRun} resumableTutorial={resumableTutorial} onboarding={onboarding}
      records={playerRecordSync.records} daily={dailyRun} signedIn={!!cloudAccount.user}
      admin={cloudAccount.admin}
      onDaily={() => { void startDailyFromLanding(); }}
      onContinue={() => setRunMode('normal')} onTutorial={startTutorialFromLanding} onNewRun={startNewRunFromLanding}
      onScenarios={openScenarios} onDiceAnimationTester={() => window.location.assign('/dice-animation-tester')} />
    </Container></>;
  return <><DailyRunConflictDialog daily={dailyRun} /><RiveDiceProvider riveFile={riveEnabled ? riveFile.riveFile : null}
    status={riveUnavailable ? 'failed' : riveFile.status} activePoses={activeRivePoses}
    expandedTray={board.phase === 'round' || board.phase === 'flameSelection'}
    showNumbers={diceDisplay === 'numerals'}>
    <CurrencyTransferProvider controller={currencyTransfers}><RunActionRowContext.Provider value={actionRowTarget}><Container size={1180} px={{ base: 6, sm: 'sm' }} py={8}
    className={`app-container screen-theme ${board.phase === 'round' ? 'active-gameplay' : ''}${riveEnabled ? ' rive-dice-game' : ''}`}
    data-screen-theme={theme.id} data-playback-speed={speed}
    style={{ '--screen-primary': theme.accent, '--screen-secondary': theme.accentStrong } as React.CSSProperties}>
    {!showingChapterSplash && !showingBossIntro && <TopHud board={board} state={state} event={event} flamePresentation={board.phase === 'round' ? flamePresentation : []} decisionTimer={decisionTimer} speed={speed} setSpeed={setSpeed} diceDisplay={diceDisplay} setDiceDisplay={setDiceDisplay}
      diceRenderer={diceRenderer} setDiceRenderer={setDiceRenderer} rendererSwitchDisabled={busy}
      animatedDiceUnavailable={riveUnavailable}
      accountControl={<CloudAccountControl account={cloudAccount} embedded />}
      openRunInfo={() => setRunInfoOpen(true)} openHelp={() => setHelpOpen(true)}
      openPlaytestNote={cloudAccount.user ? openMidRunNote : undefined}
      openRestoreLives={() => setRestoreLivesOpen(true)} openFlameDetails={openFlameDetails} onMenuOpenChange={setGameMenuOpen}
      onItemInventoryOpenChange={setItemInventoryOpen} busy={busy} submit={submit} returnToTitle={returnToTitle} />}
    {game.error && <Alert color="orange" withCloseButton onClose={game.clearError} my="xs" py={5} title="Action unavailable">{game.error}</Alert>}
    {game.persistenceStatus.kind === 'unsaved' && <Alert color="red" my="xs" py={5} title="Run is not saved">
      <Group justify="space-between" align="center" wrap="wrap" gap="xs">
        <Text size="sm">{game.persistenceStatus.message}{game.persistenceStatus.partialHistory
          ? ' Oldest diagnostic history was discarded after the unsaved queue exceeded 16 MiB; exports are partial.' : ' Gameplay can continue while saving retries automatically.'}</Text>
        <Button size="compact-xs" color="red" variant="light" onClick={game.retryPersistence}>RETRY</Button>
      </Group>
    </Alert>}
    {game.persistenceStatus.kind === 'saved' && !state.historyV2Coverage.complete
      && <Alert color="orange" my="xs" py={5} title="Run history is partial">
        <Text size="sm">Saving has recovered, but the oldest diagnostic history was discarded while storage was unavailable. Gameplay remains saved and exports identify the missing interval.</Text>
      </Alert>}
    <main className="main-content">
      {busy && !showingMap && event?.type !== 'ROUND_BUST' && event?.type !== 'CHAPTER_STARTED'
        && <span className="visually-hidden">EVENT {progress.current} / {progress.total}</span>}
      {event?.type === 'CHAPTER_STARTED' ? <ChapterSplash key={event.id} event={event} onComplete={game.continuePlayback} />
        : showingMap ? <RunMapTransition key={event!.id} seed={state.seed} event={event!} onContinue={game.continuePlayback} />
        : showingBossIntro ? <BossEncounterScreen board={state} busy={busy} submit={submit} />
        : board.phase === 'roundSummary' && board.roundSummary ? <RoundSummaryScreen board={board} busy={busy} submit={submit} />
        : board.phase === 'infernoMeter' && board.infernoMeter.current ? <InfernoMeterScreen board={board} submit={submit} />
        : board.phase === 'inferno' && board.infernoEvaluation ? <InfernoEvaluationScreen board={board} inventory={state.diceInventory} submit={submit} />
        : board.phase === 'infernoReward' && board.infernoRewards.pending ? <InfernoRewardScreen board={board}
          inventory={state.diceInventory} busy={busy} animatedDice={animatedDiceRequested} submit={submit} />
        : board.phase === 'hexer' && state.hexer.pendingEncounter ? <HexerEncounterScreen state={state}
          animatedDice={animatedDiceRequested} submit={submit} />
        : board.phase === 'scenarioComplete' && board.scenario ? <ScenarioCompleteScreen board={board}
          onScenarios={() => continueScenarioCompletion('scenarios')}
          onHome={() => continueScenarioCompletion('home')} endRunFeedback={overallFeedback} />
        : board.phase === 'flameSelection' && board.flameSelection ? <FlameSelectionScreen board={board} event={event} busy={busy}
        selectedOffer={selectedFlameOffer} setSelectedOffer={setSelectedFlameOffer} submit={submit} skip={game.skip} openFlameDetails={openFlameDetails} />
        : board.phase === 'specialOffer' && board.specialOffer ? <SpecialOfferScreen board={board} busy={busy} submit={submit} />
        : board.phase === 'shop' && board.shop ? <ShopScreen board={board} inventory={state.diceInventory} event={event} busy={busy}
        animatedDice={animatedDiceRequested}
        submit={submit} openFlameDetails={openFlameDetails}
        tutorialProgressNudgeEligible={tutorialProgressNudgeEligible} />
      : (board.phase === 'bust' || (board.phase === 'lost' && board.bust)) ? <BustScreen board={board}
          onContinue={event?.type === 'ROUND_BUST' && (board.bust?.livesAfter ?? 0) > 0 ? game.continuePlayback : undefined}
          restartSame={runMode === 'daily' || runMode === 'tutorial' ? undefined
            : () => restart(runMode === 'scenario' ? `scenario-${state.scenario?.id}-${freshSeed()}` : state.seed)}
          newRun={runMode === 'daily' || runMode === 'tutorial' ? undefined : () => restart(freshSeed())} scenarioFailure={runMode === 'scenario'}
          endRunFeedback={runMode === 'daily' && (board.bust?.livesAfter ?? 1) === 0
            ? <Stack align="center" mt="lg" gap="xs" data-testid="daily-result-status">
                <Text fw={800}>{dailyRun.phase === 'completed' ? 'DAILY RESULT SUBMITTED'
                  : dailyRun.message ?? 'Submitting Daily Run…'}</Text>
                {dailyRun.status?.placement && <Text>Your rank: #{dailyRun.status.placement.rank} · {formatExactScore(
                  dailyRun.status.placement.score)} · Round {dailyRun.status.placement.furthestRoundReached}</Text>}
                {overallFeedback}
                <Button variant="default" onClick={returnToTitle}>BACK TO HOME</Button>
              </Stack>
            : runMode === 'tutorial' && (board.bust?.livesAfter ?? 1) === 0 && tutorialEndFeedback
              ? <Stack align="center" mt="lg" gap="xs">{overallFeedback}
                  <Button variant="default" onClick={leaveFinishedTutorial}>BACK TO TITLE</Button></Stack>
              : (runMode === 'normal' || runMode === 'scenario') && (board.bust?.livesAfter ?? 1) === 0
                ? overallFeedback : undefined}
          backToScenarios={runMode === 'scenario' ? () => setScenarioView('browser') : undefined} />
        : board.phase === 'lost' || board.phase === 'error' ? <Stack gap="sm">
          <Paper p="xl" ta="center" className="end-state">
            <Title order={2}>{board.phase === 'lost' ? 'Run Over' : 'Resolution stopped'}</Title>
            <Text mt="sm">{board.phase === 'lost' && board.bust ? `Bust on ${chapterLabel(board.bust.round)}: ${formatScoreProgress(board.bust.score, board.bust.target)}. No lives remain.` : state.stats.resolutionError}</Text>
            <Text size="sm" c="dimmed" mt="sm">Run details and event history are available in Run Info.</Text>
            {runMode === 'scenario' ? <><Group justify="center" mt="lg"><Button onClick={() => restart(`scenario-${state.scenario?.id}-${freshSeed()}`)}>TRY AGAIN</Button>
              <Button variant="default" onClick={() => setScenarioView('browser')}>BACK TO SCENARIOS</Button></Group>
              {board.phase === 'lost' && overallFeedback}</>
              : runMode === 'daily' ? <Stack align="center" mt="lg" data-testid="daily-result-status"><Text fw={800}>{dailyRun.phase === 'completed'
                ? 'DAILY RESULT SUBMITTED' : dailyRun.message ?? 'Submitting Daily Run…'}</Text>
                {overallFeedback}
                <Button variant="default" onClick={returnToTitle}>BACK TO HOME</Button></Stack>
              : <><Group justify="center" mt="lg"><Button onClick={() => restart(state.seed)}>Restart same seed</Button><Button variant="default" onClick={() => restart(freshSeed())}>Start Free Play</Button></Group>
                {board.phase === 'lost' && overallFeedback}</>}
          </Paper>
        </Stack>
        : <RoundScreen board={board} event={event} busy={busy} openingRollPending={game.roundOpeningRollPending}
          inputBlocked={busy || gameMenuOpen || itemInventoryOpen || runInfoOpen || helpOpen || restoreLivesOpen || playtestNoteOpen || faceDetails !== null || flameDetails !== null}
          selection={selection} setSelection={setSelection} submit={submit} skip={game.skip} diceDisplay={diceDisplay} decisionTimer={decisionTimer}
          animatedDice={animatedDiceRequested}
          onFlamePresentationChange={updateFlamePresentation} />}
    </main>
    {(board.phase === 'round' || board.phase === 'flameSelection') && <DiceDock board={diceBoard} event={event} busy={busy} actionsEnabled={dockActionsEnabled} cinematic={showingChapterSplash}
      animated={riveEnabled}
      openingThrow={game.openingThrow} beginOpeningThrow={game.beginOpeningThrow}
      completeOpeningThrow={game.completeOpeningThrow} cancelOpeningThrow={game.cancelOpeningThrow}
      openingThrowPending={game.openingThrowPending}
      display={diceDisplay} selection={selection} setSelection={setSelection}
      selectedFlameOffer={selectedFlameOffer}
      submit={submit} openFaceDetails={setFaceDetails} openFlameDetails={openFlameDetails} />}
    {board.phase !== 'inferno' && board.phase !== 'infernoReward' && <RunActionRow setTarget={setActionRowTarget} />}
    {runInfoOpen && <RunInfoModal state={state} repository={game.repository} runId={game.runSession.ledger.runId}
      busy={busy} opened onClose={() => setRunInfoOpen(false)}
      seedInput={seedInput} setSeedInput={setSeedInput} startSeed={() => restart(seedInput.trim())}
      restartSeed={() => restart(state.seed)} newSeed={() => restart(freshSeed())}
      hideRunControls={runMode === 'daily'} />}
    <HelpModal opened={helpOpen} onClose={() => setHelpOpen(false)} />
    <RestoreLivesModal board={board} opened={restoreLivesOpen && board.phase === 'shop'} busy={busy}
      onClose={() => setRestoreLivesOpen(false)} submit={submit} />
    <FaceDetailsModal board={board} target={faceDetails} diceDisplay={diceDisplay} animatedDice={animatedDiceRequested}
      busy={busy} actionsEnabled={!busy && !showingChapterSplash && !showingMap}
      onClose={() => setFaceDetails(null)} submit={submit} />
    <FlameDetailsModal board={board} inventory={state.diceInventory} target={flameDetails} busy={busy} actionsEnabled={!busy && !showingChapterSplash && !showingMap}
      onClose={closeFlameDetails} submit={submit} />
    {cloudAccount.user && <PlaytestNoteDialog opened={playtestNoteOpen} accountId={cloudAccount.user.id}
      context={playtestNoteContext} ensureArchived={ensureCurrentRunArchived}
      onClose={() => setPlaytestNoteContext(null)} />}
    {runMode === 'tutorial' && <TutorialDirector session={tutorialGame.session}
      uiState={tutorialUiState}
      paused={tutorialPaused}
      onAcknowledge={tutorialGame.acknowledge} onRecover={tutorialGame.completeBeat} onFinish={finishTutorial} />}
    {contextualFlameCue && <TutorialDirector session={tutorialGame.session} uiState={tutorialUiState}
      beatOverride={contextualFlameCue}
      paused={busy || showingChapterSplash || showingMap || gameMenuOpen || itemInventoryOpen || runInfoOpen || helpOpen || restoreLivesOpen || playtestNoteOpen
        || faceDetails !== null || flameDetails !== null}
      onAcknowledge={() => submit({ type: 'DISMISS_FLAME_TUTORIAL' })}
      onRecover={() => submit({ type: 'DISMISS_FLAME_TUTORIAL' })} onFinish={() => undefined} />}
    <CurrencyTransferLayer />
  </Container></RunActionRowContext.Provider></CurrencyTransferProvider></RiveDiceProvider></>;
}
