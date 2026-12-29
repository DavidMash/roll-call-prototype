import {Prologue} from './components/Prologue'
import { business, Departure, EnterCamp, type Farewell } from './components/CampBusiness';
import {CampArrival} from './components/CampArrival';
import {firstGift} from './game/campProgress';
import { EncounterArrival } from './components/EncounterArrival';
import { treasuryAt } from './game/treasuries';
import type { Launch } from './game/battlePersistence';
import { EncounterIntro } from './components/characters/EncounterIntro';
import { CharacterEyes } from './components/characters/CharacterEyes';
import { characters } from './game/characters';
import { ChapterInferno } from './components/ChapterInferno';
import { caravanLine } from './game/caravan';
import { collectorReply } from './game/collector';
import { MerchantIntro, MerchantScreen } from './components/merchant/MerchantScreen';
import { interestStart } from './game/config';
import { InterestStartContext, RulesRevisionContext } from './components/RulesRevisionContext';
import { Alert, Button, Container, Group, Paper, Stack, Text, Title } from '@mantine/core';
import {Hybrid} from './components/pixel/ink';
import {CampaignArt, campaignArt, useArtScope} from './components/pixel/CampaignArt';
import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { RunInfoModal } from './components/DebugPanel';
import { DiceDock } from './components/DiceDock';
import { RoundScoreTransfer } from './components/RoundScoreTransfer';
import { BustScreen } from './components/BustScreen';
import { FlameSelectionScreen } from './components/FlameSelectionScreen';
import { HelpModal } from './components/HelpModal';
import { RoundScreen } from './components/RoundScreen';
import { RestoreLivesModal } from './components/RestoreLivesModal';
import {Police,Risk} from './components/characters/Cartel';
import { ShopScreen } from './components/ShopScreen';
import { CampaignMenu, TopHud } from './components/TopHud';
import { PeltDecision } from './components/characters/Hunt';
import { QuestEncounter } from './components/characters/QuestEncounter';
import { currentQuest, questCommand } from './game/quests';
import { roadside } from './game/roadside';
import { RoadApproach } from './components/RoadApproach';
import { RunMapTransition } from './components/RunMapTransition';
import { ChapterSplash } from './components/ChapterSplash';
import { Resolution as BoardResolution } from './components/Resolution';
import { collection } from './components/resolutionLedger';
import { RoundSummaryScreen } from './components/RoundSummaryScreen';
import { ItemRewardScreen } from './components/ItemRewardScreen';
import { screenTheme } from './game/screenThemes';
import { consumesSelection, emptySelection, normalizeBoardSelection, toggleBoardDie } from './game/selection';
import type { Action } from './game/types';
import { useGame } from './useGame';
import type { PlaybackSpeed } from './useGame';
import { devicePreferences, parseGameSpeed } from './uiSettings';
import { useGamePreferenceSync } from './cloud/useGamePreferenceSync';
import { formatExactScore, formatScoreProgress } from './game/copy';
import { chapterLabel, ROUNDS_PER_CHAPTER } from './game/chapters';
import { FaceDetailsModal } from './components/FaceDetailsModal';
import type { FaceDetailsTarget } from './components/FaceDetailsModal';
import { FlameDetailsModal } from './components/FlameDetailsModal';
import type { FlameDetailsTarget } from './components/FlameDetailsModal';
import { LandingScreen } from './components/LandingScreen';
import { PlaytestWelcome } from './components/PlaytestWelcome';
import { usePlaytestWelcome } from './cloud/usePlaytestWelcome';
import { isResumableRun } from './game/persistence';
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
import { trialAt } from './game/kingdoms';
import { newRun, validateAction } from './game/engine';
import { DecisionTimer } from './game/decisionTimer';
import { CurrencyTransferController, CurrencyTransferLayer, CurrencyTransferProvider } from './components/CurrencyTransfers';
import { inspectRiveDiceContract, RiveDiceProvider, useSharedRiveDiceFile } from './RiveDice';
import { riveActivePoses } from './game/riveDicePresentation';
import { useActiveSave, useCloudAccount } from './cloud/useCloudAccount';
import { CloudAccountControl } from './components/CloudAccountControl';
import { feedbackSnapshot } from './reliability';
import { PlaytestNoteDialog, type PlaytestNoteContext } from './components/PlaytestNoteDialog';
import { RunExplorer } from './components/RunExplorer';
import { EndRunFeedback } from './components/EndRunFeedback';
import { useScenarioProgressSync } from './cloud/scenarioProgressSync';
import { usePlayerRecordSync } from './cloud/playerRecordSync';
import { useDailyRun } from './cloud/useDailyRun';
import { useRunArchiveSync } from './cloud/useRunArchiveSync';
import type { RunSlot } from './game/runRepository';
import { SaveConflictDialog } from './components/SaveConflictDialog';
import { FirstItem, type FirstReceipt } from './components/FirstItem';
import { inventoryVisible } from './game/items';
import { TipCard } from './tips/TipCard';
import { useAnyDialogOpen, useTips } from './tips/useTips';
import { conquered } from './game/conquest';
import { usePlayerProfiles } from './cloud/usePlayerProfiles';
import { AchievementNotification, PlayerProfileModal } from './components/PlayerProfileModal';
import { useTipProgressSync } from './cloud/tipProgressSync';

const freshSeed = () => `roll-${Array.from(crypto.getRandomValues(new Uint32Array(2)), n => n.toString(36)).join('-')}`;
const query = new URLSearchParams(window.location.search);
const guest = query.get('guest') === '1';
const requestedSeed = query.get('seed')?.trim() || null;
const initialSeed = requestedSeed ?? freshSeed();
const requestedSpeed = query.get('speed');
const initialDebugTraceMode = import.meta.env.DEV && query.get('debugTrace') === 'full' ? 'full' as const : 'bounded' as const;

const KingTrial = lazy(() => import('./dev/KingTrial'));

export default function App(props:{reviewRepository?:import('./game/runRepository').RunRepository}={}) {
  return <><CampaignArt/><Session {...props}/></>
}
function Session({reviewRepository}: {reviewRepository?:import('./game/runRepository').RunRepository} = {}) {
  const isolated = import.meta.env.DEV ? reviewRepository : undefined;
  const [enterKing, setEnterKing] = useState<Launch|boolean>(false);
  const [review,setReview]=useState(()=>{
    try { return sessionStorage.getItem('roll-call:arrival'); } catch { return null; }
  });
  const [travel,setTravel]=useState(false);
  function markArrival(key:string|null){
    setReview(key);
    setTravel(!!key);
    try {
      if(key) sessionStorage.setItem('roll-call:arrival',key);
      else sessionStorage.removeItem('roll-call:arrival');
    } catch { /* A storage-restricted reload returns safely to Camp. */ }
  }
  const [approach,setApproach]=useState<'police'|'merchant'|'quest'>();
  const [returnLeg,setReturnLeg]=useState<number>();
  const [arrival, setArrival] = useState<'merchant' | 'police' | 'receipt'>();
  const [runMode, setRunMode] = useState<'normal' | 'scenario' | 'daily' | null>(null);
  const [scenarioView, setScenarioView] = useState<'browser' | 'details' | 'playing'>('browser');
  const [selectedScenario, setSelectedScenario] = useState<ScenarioDefinition>(SCENARIOS[0]);
  useEffect(()=>{if(!runMode) setTravel(false);},[runMode]);
  const atLanding = runMode === null;
  const [requestedMode, setRequestedMode] = useState<typeof runMode>(null);
  const entryRequest = useRef(0);
  const [seedInput, setSeedInput] = useState(initialSeed);
  const [preferences, setPreferences] = useState(devicePreferences);
  const [speedOverride, setSpeedOverride] = useState<PlaybackSpeed | null>(parseGameSpeed(requestedSpeed));
  const speed = speedOverride ?? preferences.speed;
  const { diceDisplay, diceRenderer } = preferences;
  const [freshRunEntry, setFreshRunEntry] = useState(false);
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
  const [selectedFlameOffer, setSelectedFlameOffer] = useState<number | null>(null);
  const [runInfoOpen, setRunInfoOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [restoreLivesOpen, setRestoreLivesOpen] = useState(false);
  const [gameMenuOpen, setGameMenuOpen] = useState(false);
  const [playtestNoteContext, setPlaytestNoteContext] = useState<PlaytestNoteContext | null>(null);
  const [dailySignInPromptOpen, setDailySignInPromptOpen] = useState(false);
  const [questOpen, setQuestOpen] = useState(false);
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
  const scenarioCommitObserver = useRef<() => void>(() => undefined);
  const notifyScenarioCommit = useCallback(() => { notifyArchiveCommit('scenario'); scenarioCommitObserver.current(); }, [notifyArchiveCommit]);
  const normalGame = useGame(requestedSeed, initialSeed, speed, runMode === 'normal', initialDebugTraceMode,
    isolated, 'normal', riveEnabled, notifyCloudCommit);
  const scenarioGame = useGame(null, `scenario-${initialSeed}`, speed,
    runMode === 'scenario' && scenarioView === 'playing', initialDebugTraceMode, isolated, 'scenario', riveEnabled,
    notifyScenarioCommit);
  const dailyGame = useGame(null, 'daily-not-started', speed, runMode === 'daily', initialDebugTraceMode,
    isolated, 'daily', riveEnabled, notifyDailyCommit);
  const cloudAccount = useCloudAccount(normalGame.repository,
    normalGame.storageReady, normalGame.reloadStored, !!isolated);
  const localGuest = import.meta.env.DEV && import.meta.env.VITE_LOCAL_GUEST_PLAY === 'true'
    && cloudAccount.configured === false && !cloudAccount.sessionFailed;
  const canPlay = !!isolated || !!cloudAccount.user || localGuest || guest;
  const welcome = usePlaytestWelcome(cloudAccount.user?.id ?? null, cloudAccount.welcomeDismissed);
  const changePreference = useGamePreferenceSync(cloudAccount.user?.id ?? null, setPreferences);
  const tipProgress = useTipProgressSync(cloudAccount.user?.id ?? null, cloudAccount.configured !== null);
  const tipsEnabled = tipProgress.enabled;
  const playerProfiles = usePlayerProfiles(cloudAccount.user?.id ?? null);
  const runArchiveSync = useRunArchiveSync(normalGame.repository, cloudAccount.user?.id ?? null);
  const dailyRun = useDailyRun(dailyGame.repository, dailyGame.storageReady,
    cloudAccount.user?.id ?? null, dailyGame.reloadStored, runMode === 'daily');
  const scenarioSave = useActiveSave('scenario', scenarioGame.repository, scenarioGame.storageReady
    && cloudAccount.configured !== null, cloudAccount.user?.id ?? null, scenarioGame.reloadStored);
  scenarioCommitObserver.current = scenarioSave.notifyCommitted;
  const scenarioProgressSync = useScenarioProgressSync(cloudAccount.user?.id ?? null);
  const playerRecordSync = usePlayerRecordSync(normalGame.repository, cloudAccount.user?.id ?? null,
    normalGame.storageReady && cloudAccount.configured !== null);
  const scenarioProgress = scenarioProgressSync.progress;
  cloudCommitObserver.current = () => { cloudAccount.notifyCommitted(); playerRecordSync.notifyCommitted();
    void playerProfiles.refresh().catch(() => undefined); };
  dailyCommitObserver.current = () => { dailyRun.notifyCommitted(); void playerProfiles.refresh().catch(() => undefined); };
  archiveCommitObserver.current = runArchiveSync.notifyCommitted;
  const game = runMode === 'scenario' ? scenarioGame
    : runMode === 'daily' ? dailyGame : normalGame;
  const [currencyTransfers] = useState(() => new CurrencyTransferController(game.state.gold, game.state.temper));
  const { board, state, busy, event, events, progress } = game;
  const campaignPresentation = runMode === 'normal' || (runMode === 'daily' && (state.rulesRevision ?? 1) >= 34);
  const hybrid = useArtScope(atLanding || (campaignPresentation && campaignArt(state.rulesRevision)));
  const [readingPayout,reading]=useState(false);
  const ledger=useMemo(()=>board.phase==='roundSummary'?collection(state):null,[state,board.phase]);
  const failure=campaignPresentation && (board.rulesRevision??1)>=30 && (board.phase==='bust'||board.phase==='lost') && board.bust?.reason!=='retreat' ? board.bust : null;
  const closing=!!(ledger||failure);
  const frozen=useMemo(()=>{
    if(!closing)return board;
    const shot=failure?events.find(e=>e.failedRoundBoard)?.failedRoundBoard:
      events.find(e=>e.type==='ROUND_SUMMARY_SHOWN')?.board;
    return {...(shot??board),phase:'round' as const,score:failure?.score??board.score,
      target:failure?.target??board.target,dice:shot?.dice??board.bustPresentationDice??board.dice};
  },[board,closing,failure,events]);
  // A shared local slot alone cannot identify the owner during an account change.
  const signedInRun = useRef<string | null>(null);
  const normalId = normalGame.session.ledger.runId;
  useLayoutEffect(() => {
    if (cloudAccount.user && normalGame.hasStoredRun) signedInRun.current = normalId;
  }, [cloudAccount.user, normalGame.hasStoredRun, normalId]);
  const resumableRun = normalGame.hasStoredRun && isResumableRun(normalGame.state) ? normalGame.state : null;
  // The gate belongs to committed Shop state, never a historical playback snapshot.
  const showingBossIntro = !state.shop?.arrival && event === null && state.phase === 'shop' && !state.bust && !!state.shop?.encounterIntro
    && !state.shop.encounterIntro.acknowledged;
  const prepareAtCamp = showingBossIntro && (state.rulesRevision ?? 1) >= 13;
  // Preserve the journal command, including for a save suspended at the old gate.
  useEffect(() => {
    if (runMode && prepareAtCamp && !busy) submit({ type: 'CONTINUE_BOSS_INTRO' });
  }, [runMode, prepareAtCamp, busy, state]);
  const theme = screenTheme(showingBossIntro ? state : board);
  const diceBoard = closing?frozen:board.bustPresentationDice ? { ...board, dice: board.bustPresentationDice } : board;
  const activeRivePoses = useMemo(() => riveActivePoses(diceBoard, selection), [diceBoard, selection]);
  const quest = currentQuest(state);
  const showingChapterSplash = event?.type === 'CHAPTER_STARTED';
  const reviewKey=JSON.stringify([game.session.ledger.runId,state.seed,state.nextActionId,state.round,state.chapterOpening?.rewinds]);
  const upcomingRound=state.round+Number(!state.bust);
  const reviewing=review===reviewKey && !busy && state.phase==='shop' && !state.battleJournal?.pending &&
    !!(treasuryAt(state,upcomingRound) || (state.rulesRevision??1)>=19 && trialAt(state,upcomingRound)) &&
    !validateAction({...state,battleJournal:undefined},{type:state.bust?'RETRY_ROUND':'NEXT_ROUND'});
  const showingMap = isChapterMapTransition(event);
  const playtestNoteOpen = playtestNoteContext !== null;
  const dockActionsEnabled = !busy && !showingChapterSplash && !showingMap && !gameMenuOpen && !runInfoOpen && !helpOpen
    && !restoreLivesOpen && !itemInventoryOpen && !questOpen && !playtestNoteOpen && faceDetails === null && flameDetails === null;
  const anyDialogOpen = useAnyDialogOpen();
  const [first, setFirst] = useState<FirstReceipt | null>(null);
  const finishItem = useCallback(() => setFirst(null), []);
  const currentRun = game.runSession.ledger.runId;
  const [identified,identify]=useState('');
  const [payment,pay]=useState<Farewell>();
  const paid=useCallback(()=>pay(undefined),[]);
  useEffect(()=>{if(!runMode) {identify(''); paid()}},[runMode,paid]);
  const leaving=campaignPresentation && payment?.run===currentRun ? payment : undefined;
  const visitor=campaignPresentation && state.phase==='quest' && quest?.stage==='settlement' && !quest.lesson?.pending
    ? business(state,quest) : undefined;
  const visitKey=JSON.stringify([currentRun,quest?.id,state.historyV2TimelineId]);
  // Instant playback can unmount the panel between the two journal commands.
  // Only a live, accepted empty review authorizes the second command.
  const reportedLoss=useRef<string | null>(null);
  useEffect(()=>{
    if(!reportedLoss.current || busy)return;
    const report=reportedLoss.current;
    reportedLoss.current=null;
    const review=quest?.cartel?.review;
    if(visitor && quest && report===visitKey && review?.decision==='handover' && !review.dice.length)
      submit(questCommand(quest,'SETTLE_QUEST'));
  });
  const lastLesson=campaignPresentation && (state.rulesRevision ?? 1) >= 29 && state.phase==='quest' &&
    quest?.lesson?.pending && quest.arrival && state.round===quest.chapter*ROUNDS_PER_CHAPTER-1;
  const reviewingGoods=quest?.delivery?.decision || quest?.collection?.review?.decision || quest?.cartel?.review?.decision;
  const finished=state.quests?.contracts.at(-1);
  const seenCamp=campaignPresentation && finished?.settlement && business(state,finished);
  const cancelItem = !runMode || game.skipping || speed === 'instant' || first?.run !== currentRun
    || (!busy && !state.itemInventory.slots.some(item => item && item.id === first?.item.id));
  useLayoutEffect(() => {
    if (first && cancelItem) finishItem();
  }, [first, cancelItem, finishItem]);
  const tips = useTips({
    active: runMode !== null && !(runMode === 'scenario' && scenarioView !== 'playing'),
    enabled: tipsEnabled,
    setEnabled: tipProgress.setEnabled,
    ready: tipProgress.ready,
    seen: tipProgress.seen,
    markSeen: tipProgress.markSeen,
    freshRun: freshRunEntry,
    runId: `${cloudAccount.user?.id ?? 'guest'}/${game.runSession.ledger.runId}`,
    state,
    event,
    events,
    suspended: (closing&&!readingPayout) || !!visitor || !!leaving || !!first || reviewing || !!state.shop?.arrival || firstGift(state) || !!arrival || (busy && !game.unlockingShopExit && !readingPayout) || showingChapterSplash || showingMap || showingBossIntro || anyDialogOpen,
  });
  const guidance = <TipCard tip={tips.tip} enabled={tipsEnabled} onEnabledChange={tips.toggle} onAcknowledge={tips.acknowledge} />;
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
    const awards = event?.dieGoldAward ? [{ ...event.dieGoldAward, dieId: event.dieIds?.[0] }] : event?.breakdownGold;
    if (event?.treasuryCredit && busy && !((state.rulesRevision??1)>=30&&event.board.treasury?.pot)) {
      currencyTransfers.presentTreasury(event, game.reducedMotion ? 0 : game.playbackSpeed === 'accelerated' ? 0.42 : 1);
      return;
    }
    if (awards?.length) {
      // The dock can reposition when the scoring cue appears. Measure its on-screen die after layout.
      const frame = requestAnimationFrame(() => {
        for (const award of awards) currencyTransfers.presentDieGold(award, award.dieId);
      });
      return () => cancelAnimationFrame(frame);
    }
    if (!busy) currencyTransfers.settleSkippedDieGold();
  }, [currencyTransfers, event, busy]);
  useLayoutEffect(() => {
    if (previousCurrencyScene.current === visibleCurrencyScene) return;
    previousCurrencyScene.current = visibleCurrencyScene;
    if (board.phase === 'roundSummary' && board.roundSummary) {
      currencyTransfers.playPendingSummary(board.roundSummary);
      if(ledger)currencyTransfers.displayCollection(state.gold-ledger.total.gold,state.temper-ledger.total.temper);
    }
    else currencyTransfers.handleSceneChange(board.gold, board.temper);
  }, [board.gold, board.phase, board.roundSummary, board.shop?.stage, board.temper, currencyTransfers, visibleCurrencyScene]);
  // Measure after the new source and wallet mount, before the first paint.
  useLayoutEffect(()=>{
    if(leaving?.gold && !game.reducedMotion)currencyTransfers.presentSettlement(leaving.gold,speed==='accelerated'?.42:1);
    return ()=>{if(leaving)currencyTransfers.cancelAndSnapCommitted()};
  },[leaving,currencyTransfers,game.reducedMotion,speed]);
  useLayoutEffect(() => setSeedInput(state.seed), [state.seed]);
  useEffect(() => {
    const scenario = scenarioGame.state.scenario;
    if (!scenario || (!scenario.completionPending && !scenario.completionAcknowledged)) return;
    try { scenarioProgressSync.recordCompletion(scenario.id, scenario.version, scenarioGame.runSession.ledger.runId); }
    catch { /* Scenario completion remains in the durable run even if local progress storage is unavailable. */ }
  }, [scenarioGame.state.scenario, scenarioGame.runSession.ledger.runId, scenarioProgressSync.recordCompletion]);
  const previousAccount = useRef(cloudAccount.user?.id ?? null);
  useEffect(() => {
    const next = cloudAccount.user?.id ?? null;
    if (previousAccount.current !== null && previousAccount.current !== next) {
      setRunMode(null);
      setGameMenuOpen(false);
      setPlaytestNoteContext(null);
    }
    previousAccount.current = next;
  }, [cloudAccount.user?.id]);
  useEffect(() => {
    if (runMode !== 'daily' || dailyGame.state.phase !== 'lost' || dailyGame.busy
      || dailyGame.persistenceStatus.kind !== 'saved') return;
    void dailyRun.finish();
  }, [dailyGame.busy, dailyGame.persistenceStatus.kind, dailyGame.state.phase, dailyRun.finish, runMode]);
  function submit(action: Action, confirmed=false): boolean {
    if (leaving || busy || (reviewing && !confirmed)) return false;
    if ((runMode === 'normal' || runMode === 'daily') && (state.rulesRevision ?? 1) >= 18 &&
        (action.type === 'NEXT_ROUND' || action.type === 'RETRY_ROUND')) {
      const round = state.round + Number(!state.bust);
      if (!roadside(state) && !confirmed && (((state.rulesRevision??1)>=19 && trialAt(state,round)) || treasuryAt(state,round))) {
        if(validateAction({...state,battleJournal:undefined},action)) return false;
        markArrival(reviewKey);
        return true;
      }
      if (!roadside(state) && trialAt(state, round) && ((state.rulesRevision ?? 1) >= 19 || (import.meta.env.DEV && new URLSearchParams(location.search).has('legacyClockwork') && trialAt(state,round,'pendulum')) || state.battleJournal?.retry?.offer.source==='king:clockwork')) {
        // Retry validation is owned by enterRunBattle once a mandatory attempt exists.
        if (validateAction({ ...state, battleJournal: undefined }, action)) return false;
        setSelection(emptySelection());
        setEnterKing(true);
        return true;
      }
    }
    const before = state;
    if (state.infernoVisit) action = { ...action, infernoActionId: state.nextActionId };
    const activation = currencyTransfers.consumeActivation();
    if (!game.submit(action, resolution => {
      // The journey already played during preparation. Keep the ledger intact.
      if(confirmed) resolution.events=resolution.events.filter(e=>!isChapterMapTransition(e));
      const next = resolution.state;
      if(visitor && action.type==='REVIEW_HANDOVER' && quest?.cartel?.review?.dice.length===0)
        reportedLoss.current=visitKey;
      if ((next.rulesRevision??1)>=27 && campaignPresentation) {
        const departure=action.type==='NEXT_ROUND'||action.type==='NEXT_CHAPTER';
        if (departure && speed!=='instant') {
          if(next.phase==='quest'||next.phase==='hexer')setApproach('quest');
          else if(!before.shop?.road && next.shop?.road)setApproach(next.shop.road==='merchant'?'merchant':'police');
        }
        setReturnLeg((before.phase==='quest'||before.phase==='hexer'||before.shop?.road)&&next.phase==='round'?next.nextActionId:undefined);
      }
      {
        if (next.phase === 'merchant' && before.phase !== 'merchant') setArrival('merchant');
        const gate = next.routing?.gate;
        if ((gate?.stop.at==='patrol'||(next.shop?.road==='police' && gate?.stop.source==='police')) && !gate.stop.initiative && gate.token !== before.routing?.gate?.token)
          setArrival('police');
      }
      if(speed !== 'instant'){
        const last = next.quests?.contracts.at(-1);
        if(visitor && last?.settlement && (action.type==='SETTLE_QUEST'||action.type==='REFUSE_QUEST'))
          pay({...visitor,run:currentRun,gold:last.settlement.gold,
            revenge: !!last.curse && next.routing?.stops.some(o=>o.source==='hexer-revenge'&&o.round===next.round+1),
            debt: !!last.cartel && !last.cartel.surrendered && last.settlement.outcome!=='completed' &&
              next.routing?.stops.some(stop=>stop.at==='map'&&stop.source==='cartel-debt'&&stop.round===next.round+1)});
        else if (last?.settlement && last.stage !== 'rewards' && (action.type === 'SETTLE_QUEST' || action.type === 'REFUSE_QUEST')
          && next.routing?.gate?.stop.source !== 'cartel-debt') setArrival('receipt');
      }
      if (speed !== 'instant') {
        // Hunt receipts require a new installed identity. A sale or rewind is not a capture.
        const reveal = !inventoryVisible(before) && next.itemInventory.discovered;
        const item = next.itemInventory.slots.find(i => i && (reveal || (i.type === 'pelt'
          && !before.itemInventory.slots.some(old => old?.id === i.id)
          && (action.type === 'RESOLVE_PELT' || resolution.events.some(e =>
            e.itemDetails?.source === 'hunt' && e.itemId === i.id)))));
        if (item) {
          const row = item.type === 'pelt' && before.prey
            ? document.querySelector('[data-testid="scorecard-row-' + before.prey.hand + '"]')?.getBoundingClientRect() : null;
          const origin = row?.width && row.top >= 0 && row.bottom <= innerHeight
            ? { x: row.left + row.width / 2, y: row.top + row.height / 2 } : activation;
          setFirst({run: currentRun, item, origin, reveal});
        }
      }
      tips.advance(action);
      if(visitor && (action.type==='SETTLE_QUEST'||action.type==='REFUSE_QUEST'))
        currencyTransfers.cancelAndSnap(next.gold,next.temper);
      else currencyTransfers.prepareResolution(before, resolution.state, action, resolution.events, activation, speed === 'instant');
      if (action.type === 'UNLOCK_WARDEN_DIE') {
        setSelection(toggleBoardDie(resolution.state, emptySelection(), action.dieId));
      } else if (!consumesSelection(action.type) && before.phase === 'round' && next.phase === 'round'
          && before.round === next.round && before.roundAttemptNumber === next.roundAttemptNumber
          && before.historyV2TimelineId === next.historyV2TimelineId) {
        setSelection(current => normalizeBoardSelection(next, current));
      } else setSelection(emptySelection());
    })) return false;
    setSelectedFlameOffer(null);
    return true;
  }
  function restart(seed: string) {
    setArrival(undefined);
    setEnterKing(false);
    setFreshRunEntry(true);
    if (runMode === 'scenario') {
      const definition = scenarioById(state.scenario?.id) ?? selectedScenario;
      const resolution = newRun(seed, undefined, { debugTraceMode: initialDebugTraceMode, scenario: definition });
      if (scenarioGame.restartResolution(resolution)) {
        setSelectedScenario(definition); setScenarioView('playing'); setSeedInput(seed);
        setSelection(emptySelection()); setSelectedFlameOffer(null);
      }
      return;
    }
    if (runMode === 'daily') return;
    const url = new URL(window.location.href);
    url.searchParams.set('seed', seed);
    window.history.replaceState(window.history.state, '', url);
    setSeedInput(seed);
    setSelection(emptySelection());
    setSelectedFlameOffer(null);
    setRunInfoOpen(false);
    setRestoreLivesOpen(false);
    setFaceDetails(null);
    setFlameDetails(null);
    normalGame.restart(seed);
  }
  function startNewRunFromLanding() {
    setFreshRunEntry(true);
    restart(requestedSeed ?? (game.hasStoredRun ? freshSeed() : initialSeed));
    setRunMode('normal');
  }
  function openScenarios() {
    setFreshRunEntry(false);
    setScenarioView('browser');
    setRunMode('scenario');
  }
  function startScenario(definition: ScenarioDefinition) {
    setFreshRunEntry(true);
    const seed = `scenario-${definition.id}-${freshSeed()}`;
    const resolution = newRun(seed, undefined, { debugTraceMode: initialDebugTraceMode, scenario: definition });
    if (!scenarioGame.restartResolution(resolution)) return;
    setSelectedScenario(definition); setSeedInput(seed); setScenarioView('playing');
    setSelection(emptySelection()); setSelectedFlameOffer(null);
    setRunInfoOpen(false); setRestoreLivesOpen(false); setFaceDetails(null); setFlameDetails(null);
  }
  function continueScenarioCompletion(destination: 'scenarios' | 'home') {
    submit({ type: 'CONTINUE_SCENARIO_RUN' });
    if (destination === 'scenarios') setScenarioView('browser');
    if (destination === 'home') { setFreshRunEntry(false); setRunMode(null); }
  }
  function returnToTitle() {
    setEnterKing(false);
    entryRequest.current++;
    setRequestedMode(null);
    setGameMenuOpen(false);
    setFreshRunEntry(false);
    setRunMode(null);
  }
  async function enterSavedMode(mode: 'normal' | 'scenario', enter: () => void) {
    const token = ++entryRequest.current;
    const save = mode === 'scenario' ? scenarioSave : cloudAccount;
    const sync = cloudAccount.user ? await save.check() : null;
    if (token !== entryRequest.current) return;
    if (sync?.conflict) { setRequestedMode(mode); return; }
    setRequestedMode(null);
    enter();
  }
  async function startDailyFromLanding() {
    if (!cloudAccount.user) {
      setDailySignInPromptOpen(true);
      return;
    }
    const token = ++entryRequest.current;
    if (dailyRun.hasConflict()) { setRequestedMode('daily'); return; }
    try {
      const start = await dailyRun.startOrResume();
      if (token !== entryRequest.current) return;
      setRequestedMode(null);
      setFreshRunEntry(!start.resumed);
      if (!start.resumed && !dailyGame.restartResolution(newRun(start.seed,
        undefined, { rulesRevision: start.rulesRevision, debugTraceMode: initialDebugTraceMode }))) return;
      setSelection(emptySelection()); setSelectedFlameOffer(null);
      setRunInfoOpen(false); setRestoreLivesOpen(false); setFaceDetails(null); setFlameDetails(null);
      setRunMode('daily');
    } catch {
      if (token === entryRequest.current) setRequestedMode(dailyRun.hasConflict() ? 'daily' : null);
    }
  }
  function noteScreen(): string {
    return state.phase === 'shop' && state.shop?.stage ? `shop:${state.shop.stage}` : state.phase;
  }
  function noteDiagnostics() {
    return feedbackSnapshot(()=>{
      const local=game.durability();
      const id=game.runSession.ledger.runId;
      const sync=runMode==='daily'?dailyRun.diagnostics(id,local.durable):
        (runMode==='scenario'?scenarioSave:cloudAccount).diagnostics(id);
      return {...local,...sync,mode:runMode,revision:state.rulesRevision,speed,accepted:state.nextActionId};
    });
  }
  function openMidRunNote() {
    setPlaytestNoteContext({ id: crypto.randomUUID(), runId: game.runSession.ledger.runId,
      scope: 'mid_run', diagnostics:noteDiagnostics(), round: state.round, screen: noteScreen(),
      latestActionId: game.runSession.ledger.committedActionId });
  }
  const ensureCurrentRunArchived = () => runMode
    ? runArchiveSync.ensureArchived(runMode)
    : Promise.reject(new Error('No run is active.'));
  const overallFeedback = cloudAccount.user && runMode ? <EndRunFeedback diagnostics={noteDiagnostics} accountId={cloudAccount.user.id}
    runId={game.runSession.ledger.runId} ensureArchived={ensureCurrentRunArchived} /> : null;
  return <Hybrid.Provider value={hybrid}>{renderSession()}</Hybrid.Provider>;
  function renderSession(){
  if (window.location.pathname.startsWith('/admin/runs')) return <RunExplorer account={cloudAccount} />;
  const choiceMode = runMode ?? requestedMode;
  const activeSave = choiceMode === 'scenario' ? scenarioSave : cloudAccount;
  const modeAccount = runMode === 'scenario' ? { ...cloudAccount, ...scenarioSave } : cloudAccount;
  const choice = choiceMode === 'daily' ? dailyRun : { ...activeSave.sync, chooseCloud: activeSave.chooseCloud,
    chooseLocal: activeSave.chooseLocal };
  if (canPlay && choiceMode && choice.conflict) {
    const choose = async (source: 'local' | 'cloud') => {
      const resolved = await (source === 'local' ? choice.chooseLocal() : choice.chooseCloud());
      if (!resolved || runMode) return;
      if (choiceMode === 'daily') { await startDailyFromLanding(); return; }
      setRequestedMode(null);
      if (choiceMode === 'scenario') openScenarios();
      else { setFreshRunEntry(false); setRunMode('normal'); }
    };
    return <SaveConflictDialog conflict={choice.conflict} date={choiceMode === 'daily' ? dailyRun.status?.challenge.date : undefined}
      message={choice.message} chooseCloud={() => void choose('cloud')} chooseLocal={() => void choose('local')}
      back={returnToTitle} />;
  }
  if (canPlay && runMode === 'scenario' && scenarioView === 'browser') return <RiveDiceProvider
    riveFile={riveEnabled ? riveFile.riveFile : null} status={riveUnavailable ? 'failed' : riveFile.status}
    showNumbers={diceDisplay === 'numerals'}>
    <Container size={1180} px={{ base: 8, sm: 'sm' }} py="md" className="scenario-page-container">
    <ScenarioBrowser progress={scenarioProgress} animatedDice={animatedDiceRequested}
      onOpen={scenario => { setSelectedScenario(scenario); setScenarioView('details'); }}
      activeScenario={scenarioGame.hasStoredRun && isResumableRun(scenarioGame.state) && scenarioGame.state.scenario
        ? { name: scenarioGame.state.scenario.name, round: scenarioGame.state.round } : null}
      onResume={() => void enterSavedMode('scenario', () => setScenarioView('playing'))}
      onBack={() => setRunMode(null)} />
  </Container></RiveDiceProvider>;
  if (canPlay && runMode === 'scenario' && scenarioView === 'details') return <RiveDiceProvider
    riveFile={riveEnabled ? riveFile.riveFile : null} status={riveUnavailable ? 'failed' : riveFile.status}
    showNumbers={diceDisplay === 'numerals'}>
    <Container size={1050} px={{ base: 8, sm: 'sm' }} py="md" className="scenario-page-container">
    <ScenarioDetails scenario={selectedScenario} completed={scenarioProgress.completions[selectedScenario.id]?.completed === true}
      animatedDice={animatedDiceRequested}
      onBack={() => setScenarioView('browser')} onStart={() => void enterSavedMode('scenario', () => startScenario(selectedScenario))} />
  </Container></RiveDiceProvider>;
  function openFlameDetails(target: FlameDetailsTarget) {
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
  const account = cloudAccount.user?.id;
  const resolvedOwner = cloudAccount.configured !== null && !cloudAccount.sessionFailed && !cloudAccount.signingIn &&
    !cloudAccount.sync.conflict && normalGame.storageReady && canPlay &&
    (account ? cloudAccount.sync.accountId===account && cloudAccount.sync.status!=='checking' &&
      cloudAccount.diagnostics(normalId).acknowledged!==null :
      !cloudAccount.sync.accountId && signedInRun.current!==normalId);
  const welcomeReady = cloudAccount.sync.accountId === cloudAccount.user?.id
    && cloudAccount.sync.status !== 'checking';
  const gate = !canPlay ? <Stack gap="sm" align="stretch" ta="center">
    {cloudAccount.configured === null ? <Text role="status" c="dimmed">Checking sign-in…</Text>
      : cloudAccount.configured ? <>
        <Text>Sign in to join the Roll Call playtest, save your runs, and leave feedback.</Text>
        <Button loading={cloudAccount.signingIn} onClick={cloudAccount.signIn}>Continue with Google</Button>
      </> : <>
        <Text role="status">Sign-in is currently unavailable.</Text>
        <Button onClick={cloudAccount.retrySession}>Try again</Button>
      </>}
    {cloudAccount.configured && <Button component="a" variant="subtle"
      href={`/?${new URLSearchParams({ ...Object.fromEntries(query), guest: '1' })}`}>
      Play as Guest on this device
    </Button>}
    {cloudAccount.accountError && <Alert color="red" role="alert">{cloudAccount.accountError}</Alert>}
  </Stack> : undefined;
  const landing = (opening=false) => <>{canPlay && <CloudAccountControl account={cloudAccount} profile={playerProfiles.ownerProfile}
    disabled={welcome.needed}
    onOpenProfile={() => void playerProfiles.openOwner()}
    signInPrompt={dailySignInPromptOpen ? 'Sign in to play the Daily Run and to save your progress.' : null}
    onSignInPromptClose={() => setDailySignInPromptOpen(false)} />}
    <Container size={1180} px={{ base: 6, sm: 'sm' }} py={8} className="landing-container" inert={welcome.needed}>
      <LandingScreen identityLevel={!opening && resolvedOwner ? resumableRun?.engulfmentLevel ?? 0 : 0} quiet={game.reducedMotion} unavailable={{
        normal: !normalGame.storageReady, daily: !dailyGame.storageReady, scenario: !scenarioGame.storageReady,
      }} failedLoads={[normalGame, dailyGame, scenarioGame].flatMap((mode, i) =>
        mode.persistenceStatus.kind === 'loadFailed' ? [['Free Play','Daily Run','Scenarios'][i]] : [])}
      freePlayChoice={!!cloudAccount.sync.conflict} scenarioChoice={!!scenarioSave.sync.conflict} resumableRun={opening?null:resumableRun} gate={gate}
      records={playerRecordSync.records} daily={dailyRun} accountId={cloudAccount.user?.id ?? null}
      admin={cloudAccount.admin}
      onDaily={() => { void startDailyFromLanding(); }}
      onContinue={() => void enterSavedMode('normal', () => { setFreshRunEntry(false); setRunMode('normal'); })}
      onNewRun={() => void enterSavedMode('normal', async () => {
        if (!resumableRun && cloudAccount.user) {
          const stored = await normalGame.repository.load('normal');
          if (stored && isResumableRun(stored.session.state)) {
            setFreshRunEntry(false); setRunMode('normal'); return;
          }
        }
        startNewRunFromLanding();
      })}
      onScenarios={() => void enterSavedMode('scenario', openScenarios)} onDiceAnimationTester={() => window.location.assign('/dice-animation-tester')}
      onOpenPlayer={playerId => void playerProfiles.openPublic(playerId)} />
    </Container>{canPlay && <PlayerProfileModal controller={playerProfiles} account={cloudAccount} />}
    {welcome.needed && welcomeReady && <PlaytestWelcome key={cloudAccount.user?.id} onDismiss={welcome.dismiss} />}
    {canPlay && !welcome.needed && <AchievementNotification controller={playerProfiles} />}</>;
  if (atLanding || !canPlay) return landing();
  const stop = state.routing?.gate?.stop;
  const street = (state.rulesRevision??1)>=21 && (stop?.at==='patrol'||(state.shop?.road==='police'&&stop?.source==='police')||stop?.source==='cartel-debt'||stop?.source==='hexer-revenge');
  const runDialogs = <>
    {runInfoOpen && <RunInfoModal state={state} repository={game.repository} runId={game.runSession.ledger.runId}
      busy={busy} opened onClose={() => setRunInfoOpen(false)}
      seedInput={seedInput} setSeedInput={setSeedInput} startSeed={() => restart(seedInput.trim())}
      restartSeed={() => restart(state.seed)} newSeed={() => restart(freshSeed())}
      hideRunControls={runMode === 'daily'} />}
    <HelpModal board={board} opened={helpOpen} onClose={() => setHelpOpen(false)} />
    {cloudAccount.user && <PlaytestNoteDialog opened={playtestNoteOpen} accountId={cloudAccount.user.id}
      context={playtestNoteContext} ensureArchived={ensureCurrentRunArchived}
      onClose={() => setPlaytestNoteContext(null)} />}
  </>;
  if (event?.type==='CHAPTER_STARTED' && (state.rulesRevision??1)>=23 && runMode!=='scenario' && (event.kingdom || event.chapterNumber===1))
    return <Prologue key={event.id} chapter={event.chapterNumber??1} backdrop={event.chapterNumber===1?landing(true):undefined} id={event.kingdom??'clockwork'} speed={state.chapterOpening?.rewinds || (event.chapterNumber===1&&!freshRunEntry)?'instant':speed} still={game.reducedMotion} done={game.continuePlayback} run={campaignPresentation&&(state.rulesRevision??1)>=26?state:undefined}/>
  // A lesson completed on the last play has a journal acknowledgment but no decision.
  // Its guarantee is presented by the same identified visitor as an earlier lesson.
  if(!busy && lastLesson && quest)
    return <EnterCamp key={quest.id} gate={{lesson:quest}} submit={submit}/>;
  if(!busy && visitor && !reviewingGoods && speed!=='instant' && identified!==visitKey)
    return <CampArrival key={visitKey} run={state} submit={submit} speed={speed} still={game.reducedMotion}
      visitor={{...visitor,done:()=>identify(visitKey)}}/>;
  if(!busy && !leaving && seenCamp && state.phase==='shop' && state.shop?.arrival==='Visit' && !state.bust)
    return <EnterCamp key={state.shop.visitId} gate={{visitId:state.shop.visitId!}} submit={submit}/>;
  if(!leaving&&!busy&&!state.battleJournal?.pending&&!state.battleJournal?.awaiting&&
    ((state.phase==='shop'&&state.shop?.arrival)||(state.phase==='infernoVisit'&&firstGift(state)&&state.infernoVisit?.stage==='intro')))
    return <CampArrival key={state.nextActionId} run={state} submit={submit} speed={speed} still={game.reducedMotion}/>;
  // The existing persisted battle acknowledgment authorizes the ordinary summary continuation.
  // A reload between these commands resumes here, without replaying settlement.
  const lastAction=state.actionJournal.at(-1);
  if(campaignPresentation && !state.routing?.gate && lastAction?.type==='BATTLE' && lastAction.op==='ack' &&
     conquered(state)?.result.id===lastAction.id && !state.battleJournal?.awaiting)
    return busy ? null : <ResumeRoad key={reviewKey} resume={()=>submit({type:'CONTINUE_ROUND_SUMMARY'})}/>;
  const receiptSource=state.battleJournal?.awaiting && state.battleJournal.receipts.at(-1)?.source;
  const dismiss = () => setArrival(undefined);
  if(approach && (state.rulesRevision??1)>=27 && busy && !event) return null;
  if(approach && (state.rulesRevision??1)>=27 && !busy) return <RoadApproach run={state} sign={approach} speed={speed}
    still={game.reducedMotion} done={()=>setApproach(undefined)}/>;
  if(!busy && (state.rulesRevision??1)>=27 && state.phase==='shop' && state.shop?.road && !stop &&
     !state.battleJournal?.pending && !state.battleJournal?.awaiting && !enterKing && !reviewing)
    return <ResumeRoad key={reviewKey} resume={()=>submit({type:state.shop?.kind==='post_boss'?'NEXT_CHAPTER':'NEXT_ROUND'})}/>;
  if ((!busy || (state.rulesRevision??1)<27) && arrival === 'merchant' && state.phase === 'merchant' && state.merchant) {
    return <MerchantIntro instant={speed==='instant'} accelerated={(state.rulesRevision??1)>=27?speed==='accelerated':undefined} state={state} done={dismiss}/>;
  }
  if (!busy && street && arrival === 'police' && !stop?.initiative)
    return <EncounterIntro instant={speed==='instant'} accelerated={(state.rulesRevision??1)>=27?speed==='accelerated':undefined} accent={characters.police[2]} name="The Police" artwork={<CharacterEyes character="police"/>}
      line="Mind showing us what you’re carrying?" done={dismiss}/>;
  const lastQuest = state.quests?.contracts.at(-1);
  if (!busy && arrival === 'receipt' && lastQuest?.settlement) {
    const { outcome, gold } = lastQuest.settlement;
    const [name,,accent] = characters[lastQuest.character];
    const success = outcome === 'completed';
    const refused = outcome === 'refused';
    const line = lastQuest.delivery ? caravanLine(refused ? 'keep' : success ? 'success' : 'partial',lastQuest.delivery.dialogueIndex)
      : lastQuest.collection ? collectorReply(lastQuest,refused ? 'keep' : gold ? 'partial' : 'empty')
      : lastQuest.hunt ? lastQuest.terms.settlementDialogue?.[0] : undefined;
    return <EncounterIntro accent={accent} name={name} done={dismiss}
      artwork={<CharacterEyes character={lastQuest.character} pose={success ? 'pleased' : 'displeased'}/>}
      line={line ?? (success ? 'You kept your word.' : refused ? 'So that’s your answer.' : 'That isn’t what we agreed.')}
      subtitle={(success ? 'Quest complete' : refused ? 'Delivery refused' : 'Quest incomplete') + ' · +' + gold + ' Gold · No Items'}/>;
  }
  if (street && !busy && !stop?.initiative) return <Police state={state} submit={submit}/>;
  if ((runMode === 'normal' || runMode === 'daily') && (enterKing || (street && stop?.initiative && (!busy || state.battleJournal?.pending)) || receiptSource==='police'||receiptSource==='cartel-debt'||receiptSource==='hexer-revenge'|| state.battleJournal?.pending?.source.startsWith('king:')
      || (state.battleJournal?.awaiting && state.battleJournal.receipts.at(-1)?.source.startsWith('king:')))) {
    return <Suspense fallback={street ? null : <p>Entering the Final Trial…</p>}>
      <CampaignMenu.Provider value={{
        speed, diceDisplay, diceRenderer, tipsEnabled, setTipsEnabled: tips.toggle,
        run: state, overlay: runInfoOpen || helpOpen || playtestNoteOpen,
        setSpeed: value => { setSpeedOverride(null); changePreference({ speed: value }); },
        setDiceDisplay: value => changePreference({ diceDisplay: value }),
        setDiceRenderer: value => changePreference({ diceRenderer: value }),
        animatedDiceUnavailable: riveUnavailable, openRunInfo: () => setRunInfoOpen(true),
        openHelp: () => setHelpOpen(true), openPlaytestNote: cloudAccount.user ? openMidRunNote : undefined,
        returnToTitle,
      }}>
      {runDialogs}
      <KingTrial profiles={runMode==='normal'?playerProfiles:undefined} still={game.reducedMotion} accelerated={(state.rulesRevision??1)>=27?speed==='accelerated':undefined} prepared={typeof enterKing==='object'?enterKing:undefined} run={state} saving={game.busy} instant={speed === 'instant'} commit={next => {
        if (!game.commitBattle?.(next)) return;
        // Entry persists before its pending journal is published. Keep the same
        // battle mounted through that save so its introduction is not discarded.
        if (street && next.state.battleJournal?.pending) setEnterKing(true);
        else if (!next.state.battleJournal?.awaiting && !next.state.battleJournal?.pending) setEnterKing(false);
      }}/>
      </CampaignMenu.Provider>
    </Suspense>;
  }
  // A roadside encounter owns its parent shop until the continuation publishes.
  // It must never expose that shop while a choice or the next leg is saving.
  if ((state.rulesRevision??1)>=27 && busy && board.phase === 'shop' && state.shop?.road && !showingMap)
    return null;
  return <RulesRevisionContext.Provider value={board.rulesRevision ?? 1}><InterestStartContext.Provider value={interestStart(board)}><PlayerProfileModal controller={playerProfiles} account={modeAccount} />
    <AchievementNotification controller={playerProfiles} /><RiveDiceProvider riveFile={riveEnabled ? riveFile.riveFile : null}
    status={riveUnavailable ? 'failed' : riveFile.status} activePoses={activeRivePoses}
    expandedTray={closing || board.phase === 'round' || (board.phase === 'flameSelection' && !board.infernoVisit)}
    showNumbers={diceDisplay === 'numerals'}>
    <CurrencyTransferProvider controller={currencyTransfers}><RunActionRowContext.Provider value={actionRowTarget}><Container size={1180} px={{ base: 6, sm: 'sm' }} py={8}
    className={`app-container screen-theme ${closing || board.phase === 'round' ? 'active-gameplay' : ''}${riveEnabled ? ' rive-dice-game' : ''}`}
    data-screen-theme={theme.id} data-playback-speed={game.playbackSpeed} data-score-snap={game.skipping || undefined}
    style={{ '--screen-primary': theme.accent, '--screen-secondary': theme.accentStrong } as React.CSSProperties}>
    <RoundScoreTransfer board={frozen} event={event} speed={game.playbackSpeed} animatedDice={riveEnabled} reducedMotion={game.reducedMotion}
      skipping={game.skipping} finishOutcome={game.finishOutcome}>
    {!showingChapterSplash && (!showingBossIntro || prepareAtCamp) && <TopHud board={reviewing?{...board,round:state.round+Number(!state.bust)}:board} state={state} event={event} flamePresentation={board.phase === 'round' ? flamePresentation : []} decisionTimer={decisionTimer} speed={speed}
      setSpeed={value => { setSpeedOverride(null); changePreference({ speed: value }); }}
      diceDisplay={diceDisplay} setDiceDisplay={value => changePreference({ diceDisplay: value })}
      diceRenderer={diceRenderer} setDiceRenderer={value => changePreference({ diceRenderer: value })} rendererSwitchDisabled={busy}
      animatedDiceUnavailable={riveUnavailable}
      accountControl={<CloudAccountControl account={modeAccount} profile={playerProfiles.ownerProfile}
        onOpenProfile={() => void playerProfiles.openOwner()} embedded />}
      openRunInfo={() => setRunInfoOpen(true)} openHelp={() => setHelpOpen(true)}
      openPlaytestNote={cloudAccount.user ? openMidRunNote : undefined}
      openRestoreLives={reviewing?undefined:()=>setRestoreLivesOpen(true)} openFlameDetails={openFlameDetails} onMenuOpenChange={setGameMenuOpen}
      quest={!showingMap && (board.phase === 'round' || board.phase === 'shop' || ((state.rulesRevision ?? 1) >= 29 && board.phase === 'merchant')) && quest && ['active', 'failed'].includes(quest.stage) ? quest : undefined}
      onQuestOpenChange={setQuestOpen} onItemInventoryOpenChange={setItemInventoryOpen} busy={closing || busy || reviewing || !!leaving} submit={submit} returnToTitle={returnToTitle}
      tipsEnabled={tipsEnabled} setTipsEnabled={tips.toggle} />}
    {first && !cancelItem && inventoryVisible(board) && <FirstItem busy={busy} receipt={first} still={game.reducedMotion}
      fast={speed === 'accelerated'} finish={finishItem}/>}
    {!busy && !showingMap && quest?.hunt?.pendingRound !== undefined && <PeltDecision state={state} quest={quest} submit={submit}/>}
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
      {!closing && board.phase !== 'shop' && board.phase !== 'round' && guidance}
      {busy && !showingMap && event?.type !== 'ROUND_BUST' && event?.type !== 'CHAPTER_STARTED'
        && <span className="visually-hidden">EVENT {progress.current} / {progress.total}</span>}
      {leaving ? <Departure payment={leaving} controller={currencyTransfers} done={paid} fast={speed==='accelerated'}/> :
        reviewing ? <EncounterArrival speed={speed} still={game.reducedMotion} run={state} instant={speed==='instant'} resumed={!travel} begin={launch=>{
        if(launch) { setSelection(emptySelection()); setEnterKing(launch); }
        else if(!submit({type:state.bust?'RETRY_ROUND':'NEXT_ROUND'},true)) return;
        markArrival(null);
      }}/> : event?.type === 'CHAPTER_STARTED' ? <ChapterSplash key={event.id} event={event} onComplete={game.continuePlayback} />
        : showingMap ? <RunMapTransition split={returnLeg===state.nextActionId?'resume':undefined} run={state} speed={speed} still={game.reducedMotion} instant={speed==='instant'} key={event!.id} seed={state.seed} event={event!} onContinue={game.continuePlayback} />
        : board.phase==='quest' && (lastLesson || (busy && visitor && identified!==visitKey)) ? null
        : board.phase === 'quest' && quest ? <QuestEncounter line={visitor?.line} state={state} accelerated={(state.rulesRevision??1)>=27?speed==='accelerated':undefined} key={quest.id} quest={quest} round={state.round} submit={submit} busy={busy} instant={speed === 'instant'}/>
        : showingBossIntro && !prepareAtCamp ? <BossEncounterScreen board={state} busy={busy} submit={submit} />
        : !closing && board.phase === 'roundSummary' && board.roundSummary ? <RoundSummaryScreen discoveredTemper={state.stats.temperEarned > 0 || tipProgress.seen.has('first-temper@1')} board={board} busy={busy} submit={submit} />
        : board.phase === 'infernoVisit' && state.infernoVisit ? <ChapterInferno key={state.infernoVisit.chapter} board={state} instant={speed==='instant'} openFlameDetails={openFlameDetails} busy={busy} submit={submit}/>
        : board.phase === 'infernoMeter' && board.infernoMeter.current ? <InfernoMeterScreen board={board} run={state}
          submit={submit} autoContinue={!anyDialogOpen && tips.applicableTopic !== 'inferno'} />
        : board.phase === 'inferno' && board.infernoEvaluation ? <InfernoEvaluationScreen busy={busy} live={game.events.some(e=>e.type==='INFERNO_EVALUATED' ) && !!state.infernoEvaluation?.engulfed}
          speed={speed} still={game.reducedMotion} board={board} inventory={state.diceInventory} submit={submit} />
        : board.phase === 'infernoReward' && board.infernoRewards.pending ? <InfernoRewardScreen board={board}
          inventory={state.diceInventory} busy={busy} animatedDice={animatedDiceRequested} submit={submit} />
        : board.phase === 'hexer' && state.hexer.pendingEncounter ? <HexerEncounterScreen accelerated={speed==='accelerated'} instant={speed === 'instant'} state={state}
          animatedDice={animatedDiceRequested} submit={submit} />
        : board.phase === 'scenarioComplete' && board.scenario ? <ScenarioCompleteScreen board={board}
          onScenarios={() => continueScenarioCompletion('scenarios')}
          onHome={() => continueScenarioCompletion('home')} endRunFeedback={overallFeedback} />
        : board.phase === 'flameSelection' && board.flameSelection ? <FlameSelectionScreen board={board} event={event} busy={busy}
        selectedOffer={selectedFlameOffer} setSelectedOffer={setSelectedFlameOffer} submit={submit} skip={game.skip} openFlameDetails={openFlameDetails} />
        : board.phase === 'specialOffer' && board.specialOffer ? <ItemRewardScreen state={state} board={board} busy={busy} submit={submit} />
        : board.phase === 'merchant' && state.merchant ? <MerchantScreen key={state.merchant.chapter} campaign state={state} busy={busy} submit={submit}/>
        : board.phase === 'shop' && board.shop ? <ShopScreen risk={!reviewing && <Risk state={state}/>} quest={quest} guidance={guidance} board={board} inventory={state.diceInventory} event={event} busy={busy}
        animatedDice={animatedDiceRequested}
        submit={submit} openFlameDetails={openFlameDetails} />
      : !closing && (board.phase === 'bust' || (board.phase === 'lost' && board.bust)) ? <BustScreen board={board}
          onContinue={event?.type === 'ROUND_BUST' && (board.bust?.livesAfter ?? 0) > 0 ? game.continuePlayback : undefined}
          restartSame={runMode === 'daily' ? undefined
            : () => restart(runMode === 'scenario' ? `scenario-${state.scenario?.id}-${freshSeed()}` : state.seed)}
          newRun={runMode === 'daily' ? undefined : () => restart(freshSeed())} scenarioFailure={runMode === 'scenario'}
          endRunFeedback={runMode === 'daily' && (board.bust?.livesAfter ?? 1) === 0
            ? <Stack align="center" mt="lg" gap="xs" data-testid="daily-result-status">
                <Text fw={800}>{dailyRun.phase === 'completed' ? 'DAILY RESULT SUBMITTED'
                  : dailyRun.message ?? 'Submitting Daily Run…'}</Text>
                {dailyRun.status?.placement && <Text>Your rank: #{dailyRun.status.placement.rank} · {formatExactScore(
                  dailyRun.status.placement.score)} · Round {dailyRun.status.placement.furthestRoundReached}</Text>}
                {overallFeedback}
                <Button variant="default" onClick={returnToTitle}>BACK TO HOME</Button>
              </Stack>
            : (runMode === 'normal' || runMode === 'scenario') && (board.bust?.livesAfter ?? 1) === 0
                ? overallFeedback : undefined}
          backToScenarios={runMode === 'scenario' ? () => setScenarioView('browser') : undefined} />
        : (!closing && board.phase === 'lost') || board.phase === 'error' ? <Stack gap="sm">
          <Paper p="xl" ta="center" className="end-state">
            <Title order={2}>{board.phase === 'lost' ? 'Run Over' : 'Resolution stopped'}</Title>
            <Text mt="sm">{board.phase === 'lost' && board.bust ? `Bust on ${board.runMode!=='scenario'&&board.bust.round<=6?`Round ${board.bust.round}`:chapterLabel(board.bust.round)}: ${formatScoreProgress(board.bust.score, board.bust.target)}. No lives remain.` : state.stats.resolutionError}</Text>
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
        : <RoundScreen potMotion={!game.reducedMotion && !game.skipping} guidance={closing?undefined:guidance} board={frozen} event={closing?null:event} busy={busy||closing} openingRollPending={game.roundOpeningRollPending}
          inputBlocked={closing || busy || gameMenuOpen || itemInventoryOpen || questOpen || runInfoOpen || helpOpen || restoreLivesOpen || playtestNoteOpen || faceDetails !== null || flameDetails !== null}
          selection={selection} setSelection={setSelection} submit={submit} skip={game.skip} diceDisplay={diceDisplay} decisionTimer={decisionTimer}
          animatedDice={animatedDiceRequested}
          onFlamePresentationChange={updateFlamePresentation} />}
    </main>
    {closing && <BoardResolution key={game.session.ledger.runId+'-'+state.nextActionId} run={state} ledger={ledger}
      failure={failure??undefined} speed={speed} still={game.reducedMotion} guidance={guidance} onReady={reading}
      disabled={!failure&&busy} done={()=>failure?game.continuePlayback():submit({type:'CONTINUE_ROUND_SUMMARY'})}
      terminal={failure?.livesAfter===0?<Stack gap="xs">
        <Group justify="center"><Button onClick={()=>restart(state.seed)}>Restart same seed</Button>
        <Button onClick={()=>restart(freshSeed())}>Start Free Play</Button></Group>{overallFeedback}</Stack>:undefined}/>}
    {(closing || board.phase === 'round' || (board.phase === 'flameSelection' && !board.infernoVisit)) && <DiceDock board={diceBoard} event={closing?null:event?.scoreAward?.roll ?? event} busy={busy||closing} actionsEnabled={!closing&&dockActionsEnabled} cinematic={showingChapterSplash}
      animated={riveEnabled} animateCharge={game.playbackSpeed !== 'instant' && !game.reducedMotion && !game.skipping}
      openingThrow={game.openingThrow} beginOpeningThrow={game.beginOpeningThrow}
      completeOpeningThrow={game.completeOpeningThrow} cancelOpeningThrow={game.cancelOpeningThrow}
      openingThrowPending={game.openingThrowPending} roundOpeningRollPending={game.roundOpeningRollPending}
      display={diceDisplay} selection={selection} setSelection={setSelection}
      selectedFlameOffer={selectedFlameOffer}
      submit={submit} openFaceDetails={setFaceDetails} openFlameDetails={openFlameDetails} />}
    {board.phase !== 'inferno' && board.phase !== 'infernoReward' && <RunActionRow setTarget={setActionRowTarget} />}
    {runDialogs}
    <RestoreLivesModal board={board} opened={restoreLivesOpen && board.phase === 'shop'} busy={busy}
      onClose={() => setRestoreLivesOpen(false)} submit={submit} />
    <FaceDetailsModal board={board} target={faceDetails} diceDisplay={diceDisplay} animatedDice={animatedDiceRequested}
      busy={busy} actionsEnabled={!busy && !showingChapterSplash && !showingMap}
      onClose={() => setFaceDetails(null)} submit={submit} />
    <FlameDetailsModal board={board} inventory={state.diceInventory} target={flameDetails} busy={busy} actionsEnabled={!busy && !showingChapterSplash && !showingMap}
      onClose={closeFlameDetails} submit={submit} />
        <CurrencyTransferLayer />
    </RoundScoreTransfer>
  </Container></RunActionRowContext.Provider></CurrencyTransferProvider></RiveDiceProvider></InterestStartContext.Provider></RulesRevisionContext.Provider>;
  }
}

function ResumeRoad({resume}:{resume:()=>boolean}){
  const once=useRef(false);
  useEffect(()=>{if(!once.current)once.current=resume()},[resume]);
  return null;
}
