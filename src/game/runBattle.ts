import { adjustedFavor } from './relationships';
import { isCollectibleCursed } from './specialDice';
import { trialAt } from './kingdoms';
import { infernoBattleUpgrades } from './infernoRewards';
import {teacher} from './teaching';
import {confiscate} from './patrol';
import {changeFavor} from './cartel';
import {currentQuest} from './quests';
import { roadside } from './roadside';
import type {TeamBattle} from './teamBattle';
import { finishRoute, kindOf, type Stop } from './encounterRoutes';
import { validateAction } from './engine';
import { activeFace } from './dice';
import { CompetitiveBattle, type BattleConfig, type BattleResult } from './battle';
import { chapterNumberForRound, chapterRoundForRound } from './chapters';
import { Resolver } from './effects';
import { availableHandIds } from './hands';
import { battleTerms, type BattleTerms, type Initiative } from './battleTerms';
import { attachLedger, cloneLedger, ledgerForState } from './ledger';
import { syncActiveDiceProjection, rosterDice } from './inventory';
import { resetDieRoundState } from './specialDice';
import type { GameState } from './types';

export type BattleKind = 'finalTrial' | 'interception' | 'additional';
export interface RunBattleOffer {
  /** Opt in only when the encounter replaces this scheduled human Final Trial. */
  humanTrial?: import('./kingdoms').GuardianTrial;
  intervention?: import('./intervention').Intervention;
  npcLevel?: number;
  kind: BattleKind;
  source: string;
  opponentName: string;
  opponent: BattleConfig['opponent'];
  initiative?: Initiative;
  first?: BattleConfig['first'];
  endZone?: bigint;
  baseAP?: BattleConfig['baseAP'];
}
interface Attempt {
  terms?: BattleTerms;
  npcLevel?: number;
  opportunity: string;
  id: string;
  runId: string;
  round: number;
  chapter: number;
  attempt: number;
  kind: BattleKind;
  source: string;
  opponentName: string;
  camp: number;
  origin?: Stop['at'];
}
export interface BattleReceipt extends Attempt {
  power?: { opponent: string; ally?: string };
  hexerGold?: Omit<import('./participantScope').HexerAccount,'available'>;
  intervention?: import('./intervention').Intervention;
  result: BattleResult;
  destination: GameState['phase'];
  payout: GameState['lastRoundPayout'];
  goldChange: number;
  temperChange: number;
}
export interface BattleJournal {
  pending?: Attempt;
  flight?: import('./battlePersistence').Flight;
  awaiting?: string;
  retry?: { team?:import('./battlePersistence').TeamSetup; terms?: BattleTerms; round: number; offer: RunBattleOffer; controller?: import('./npcController').ControllerConfig };
  receipts: BattleReceipt[];
}

export function encounterIdentity(run: GameState, {kind,source}: RunBattleOffer) {
  const stop = run.routing?.gate?.stop;
  const additional = kind === 'additional';
  const round = run.round + Number(stop?.at!=='patrol' && (!additional || stop?.at === 'map') && !run.bust);
  const chapter = chapterNumberForRound(round);
  const opportunity = JSON.stringify([
    run.seed,
    chapter,
    additional && !run.shop?.road ? null : round,
    kind,
    additional ? source : null,
  ]);
  return {round, chapter, opportunity};
}

const classifications = {
  finalTrial: 'mandatoryTrial',
  interception: 'roundReplacement',
  additional: 'chapterSettlement',
} as const;

// The suspended parent cannot accept gameplay commands while its
// participant owns the working inventory. The command log reconstructs that copy.
export function enterRunBattle(run: GameState, request: RunBattleOffer, restored?: BattleTerms) {
  if (request.intervention?.selected || (request.kind === 'finalTrial' && run.battleJournal?.retry?.team))
    throw Error('This encounter requires the established team.');
  return constructBattle(run,request,c=>new CompetitiveBattle(c),restored);
}
export function constructBattle<T>(run: GameState, request: RunBattleOffer, create:(c:BattleConfig,attempt:number)=>T,restored?: BattleTerms) {
  const gate = run.routing?.gate;
  const stop = gate?.stop;
  if (
    run.routing &&
    (!stop ||
      gate.stage !== 'ready' ||
      stop.source !== request.source ||
      kindOf(stop) !== request.kind ||
      gate.parent !== run.phase)
  )
    throw Error('Unauthorized encounter route.');
  if (
    (!gate && (run.phase !== 'shop' || !run.shop?.visitId || run.shop.arrival)) ||
    run.lives <= 0 ||
    run.battleJournal?.pending ||
    run.battleJournal?.awaiting ||
    run.participant ||
    (run.merchant && !run.merchant.complete) ||
    run.infernoVisit
  )
    throw Error('Battle entry requires an available encounter or prepared Camp.');
  const journal = run.battleJournal ?? { receipts: [] };
  const retry =
    request.kind === 'finalTrial' && journal.retry?.round === run.round + Number(!run.bust)
      ? journal.retry
      : undefined;
  const offer = retry?.offer ?? request;
  const { kind, source, opponentName, humanTrial } = offer;
  const additional = kind === 'additional';
  if (source==='hexer-revenge' && (!additional || (run.rulesRevision ?? 1) < 30 || run.shop?.road!=='hexer' ||
      stop?.source!==source || stop.at!=='map')) throw Error('Missing retaliation stop.');
  if(kind==='finalTrial' && roadside(run)) throw Error('Resolve the roadside encounter first.');
  if((stop?.at==='patrol'||(run.shop?.road==='police' && stop?.source==='police'))&&!stop.initiative)throw Error('Police decision pending');
  if (!(run.shop?.road && stop?.at==='map') && stop?.at!=='patrol' && (!additional || stop?.at === 'map')) {
    const error = validateAction(
      { ...run, battleJournal: undefined, routing: undefined },
      { type: run.bust ? 'RETRY_ROUND' : 'NEXT_ROUND' },
    );
    if (error) throw Error(error);
  }
  const {round,chapter,opportunity} = encounterIdentity(run,offer);
  if (stop && stop.round !== round) throw Error('Stale encounter route.');
  if (humanTrial && ((run.rulesRevision ?? 1) < 19 &&
      !(import.meta.env?.DEV && source === 'king:clockwork' && humanTrial === 'pendulum')))
    throw Error('Guardian configuration unavailable for this run.');
  if (humanTrial && (kind !== 'finalTrial' || run.bossSchedule[round] !== humanTrial || !trialAt(run, round, humanTrial)))
    throw Error('Battle does not match the scheduled Final Trial.');
  const local = chapterRoundForRound(round);
  if (
    !source ||
    !opponentName ||
    !Object.hasOwn(classifications, kind) ||
    (!additional && (kind === 'finalTrial' ? local !== 6 : stop?.at!=='patrol' && ![2, 4, 5].includes(local)))
  )
    throw Error('Wrong underlying Round for battle.');
  const previous = journal.receipts.filter((r) => r.opportunity === opportunity);
  if (previous.length && !retry) throw Error('Battle opportunity already consumed.');
  const attempt = previous.length + 1;
  const epoch = run.chapterOpening?.rewinds;
  const id = (epoch ? 'rewind-' + epoch + ':' : '') + opportunity + '/' + attempt;
  const terms = restored ?? retry?.terms ?? battleTerms(run, round, offer, stop);
  const pending: Attempt = {
    terms: {...terms},
    ...(offer.npcLevel !== undefined && {npcLevel:offer.npcLevel}),
    id,
    opportunity,
    runId: ledgerForState(run).runId,
    chapter,
    round,
    kind,
    attempt,
    source,
    opponentName,
    camp: run.shop?.visitId ?? 0,
    ...(stop && { origin: stop.at }),
  };
  const state: GameState = { ...structuredClone(run), history: [], historyV2: [], actionJournal: [] };
  const choice = offer.intervention;
  if (choice?.source === 'voluntary' && choice.selected) {
    const used = run.npcProgression.volunteered;
    if (run.npcProgression.chapter !== chapter || (used?.[choice.selected] && used[choice.selected] !== opportunity))
      throw Error('Invalid Chapter assistance opportunity.');
    state.npcProgression.volunteered = { ...used, [choice.selected]: opportunity };
  }
  delete state.battleJournal;
  delete state.routing;
  state.nextActionId++;
  if (!run.bust) state.roundAttemptNumber = 1;
  const battle = create({
    id,
    seed: run.seed,
    round,
    referenceGoal: terms.referenceGoal,
    endZone: terms.endZone,
    first: terms.first,
    baseAP: offer.baseAP,
    encounter: classifications[kind],
    names: { human: 'You', opponent: opponentName },
    opponent: offer.opponent,
    human: {
      inventory: state.diceInventory,
      hands: availableHandIds(state),
      gold: state.gold,
      temper: state.temper,
      rerolls: state.infernoRewards.upgrades.manualRerolls,
      upgrades: state.battleUpgrades ?? infernoBattleUpgrades(state.infernoRewards),
      origin: { state, additional, ...(stop?.at==='patrol' && {campClosed:true}), runId: pending.runId, ...(humanTrial && { trial: humanTrial }) },
    },
  },attempt);
  if (choice?.source === 'voluntary')
    run.npcProgression.volunteered = { ...state.npcProgression.volunteered };
  run.battleJournal = { ...journal, pending };
  return battle;
}

// One-time encounters keep genuine transactions. Project permanent changes back
// onto the original Camp rather than treating a whole combat board as a Camp.
function resumeParentState(run: GameState, work: GameState) {
  const camp = structuredClone(run);
  const {
    gold,
    temper,
    lives,
    forgeUnlocked,
    diceInventory,
    handLevels,
    handPlayCounts,
    itemInventory,
    itemDiscovery,
    quests,
    flameSlots,
    stats,
    nextHistorySeq,
    nextPlaybackEventId,
    nextActionId,
    historyV2,
  } = work;
  Object.assign(camp, {
    gold,
    temper,
    lives,
    forgeUnlocked,
    diceInventory,
    handLevels,
    handPlayCounts,
    itemInventory,
    itemDiscovery,
    quests,
    flameSlots,
    stats,
    nextHistorySeq,
    nextPlaybackEventId,
    nextActionId,
    historyV2,
    history: [],
    actionJournal: [],
  });
  syncActiveDiceProjection(camp);
  camp.dieRoundState = resetDieRoundState(rosterDice(camp));
  return camp;
}

/** Atomic publication. A stale token cannot release the current attempt or pay twice. */
export function settleRunBattle(run: GameState, battle: CompetitiveBattle|TeamBattle, expected: string): BattleReceipt {
  const journal = run.battleJournal;
  const pending = journal?.pending;
  const result = battle.result;
  const config = battle.configuration;
  if (
    !journal ||
    !pending ||
    !result ||
    expected !== result.id ||
    result.id !== pending.id + '/settlement' ||
    config.human.origin?.runId !== pending.runId ||
    pending.runId !== ledgerForState(run).runId ||
    (run.shop?.visitId ?? 0) !== pending.camp
  )
    throw Error('Stale or unfinished battle.');
  const work = battle.completedHumanRun();
  // close() retains a detached presentation tray, including borrowed faces.
  // Only the owned inventory and its current physical faces can enter settlement.
  syncActiveDiceProjection(work);
  const { kind } = pending;
  const clear = kind !== 'additional' && result.outcome === 'victory';
  const road = (run.rulesRevision??1)>=27 && pending.origin==='map' && !!run.shop?.road;
  const patrol = pending.origin==='patrol' || (road && pending.source==='police');
  const debt = pending.source==='cartel-debt' && (pending.origin==='conquest'||road);
  const mandatory = kind === 'finalTrial';
  // Escape spends the Rope through the ordinary retreat checkpoint, without reserving a repeat battle.
  const retreatToCamp = patrol && !road && result.outcome==='escape';
  const attemptStats = work.stats.rounds.at(-1)!;
  const ledger = cloneLedger(ledgerForState(run));
  // Retain participant history, but keep failed and extra Hands out of the
  // evidence window even if a normal clear shares the same attempt number.
  if (!clear) for (const event of work.historyV2) event.nonQualifyingBattle = true;
  ledger.events.push(...work.historyV2);
  attachLedger(work, ledger);
  if (journal.flight) work.nextActionId = run.nextActionId;
  work.nextActionId++;
  const resolver = new Resolver(work,undefined,currentQuest(work)?.lesson?{questRegistry:{pilgrim:teacher}}:{});
  if (kind === 'additional') {
    resolver.commitEncounterTemper();
    work.stats.rounds.pop();
  } else {
    // Participant close previews a Life loss. The retry helper owns its application.
    if (mandatory && !clear) work.lives = result.livesBefore;
    resolver.settleCompetitiveRound(result.outcome, mandatory || retreatToCamp);
  }
  let next = work;
  if (!clear && !mandatory && !retreatToCamp) {
    next = resumeParentState(run, work);
    attachLedger(next, ledger);
    const resume = new Resolver(next);
    if(result.outcome==='defeat' && (patrol || debt)){
      const removed = confiscate(resume,debt);
      resume.emitV2({kind:'contraband',operation:debt?'repossession':'confiscation',removed});
    }
    if (!next.lives) {
      next.phase = 'lost';
      next.round = pending.round;
      next.score = result.humanScore;
      next.target = work.target;
      next.stats.loss = {
        round: pending.round,
        score: work.score,
        manualRerollsRemaining: work.manualRerollsRemaining,
        afterAction: attemptStats.lastAction,
        afterHand: attemptStats.lastHand,
        values: work.dice.map((d) => activeFace(d).rank),
        consumed: work.consumed,
      };
      next.shop = null;
      next.roundCheckpoint = null;
      resume.emit({ type: 'RUN_LOST', message: 'Battle lost. No Lives remain.' });
    } else if (kind === 'interception' && result.outcome === 'defeat') {
      next.round = pending.round;
      next.roundAttemptNumber = work.roundAttemptNumber + 1;
      resume.startRound();
    }
  }
  if (next.phase === 'error') throw Error('Battle continuation failed.');
  const revenge = road && pending.source==='hexer-revenge' && (run.rulesRevision ?? 1) >= 30;
  if(revenge && result.outcome==='victory'){
    const f=next.quests!.favor;
    f.hexer=adjustedFavor(f.hexer??0,1);
  }
  if(patrol || debt || revenge){
    const remaining=road?run.routing!.stops.filter(o=>o.round!==pending.round):[];
    if(remaining.length)next.routing={stops:remaining};
    else delete next.routing;
    if(patrol && (clear || (road && result.outcome==='victory'))){
      changeFavor(next,'police',-2);
      (next.npcProgression.patrol??={checked:[]}).suppressed=true;
    }
    if(debt && !road && next.lives)new Resolver(next).continuePostRoundDestination();
  } else if (run.routing) {
    next.routing = structuredClone(run.routing);
    finishRoute(next, result.outcome === 'escape');
    if (next.routing.gate?.stage === 'detour') {
      const { roundSummary, specialOffer } = next;
      if (!next.shop) {
        new Resolver(next).openShop('forward', true);
        if (['review', 'rewards', 'conquest'].includes(next.routing.gate.stop.at))
          next.routing.preparedFinal = next.shop!.visitId;
      }
      next.phase = 'shop';
      next.roundSummary = roundSummary;
      next.specialOffer = specialOffer;
    }
  }
  const account = battle.inspect('opponent').board.participant?.hexer;
  const powered = config.opponent.npcPower;
  const allyPower = journal.flight?.team?.ally.npcPower;
  const receipt: BattleReceipt = {
    ...(powered && {power:{opponent:powered.exact,...(allyPower && {ally:allyPower.exact})}}),
    ...(revenge && account && {hexerGold:{stolen:account.stolen,refund:account.refund,charges:structuredClone(account.charges)}}),
    ...pending,
    ...(journal.flight?.offer.intervention && { intervention: structuredClone(journal.flight.offer.intervention) }),
    result: {
      ...result,
      livesAfter: next.lives,
      continuation: next.phase === 'shop' ? 'camp' : next.phase === 'lost' ? 'gameOver' : 'encounter',
    },
    destination: next.phase,
    payout: clear ? next.lastRoundPayout : null,
    goldChange: next.gold - run.gold,
    temperChange: next.temper - run.temper,
  };
  next.battleJournal = { receipts: [...journal.receipts, receipt] };
  if (!mandatory && journal.retry) next.battleJournal.retry = journal.retry;
  if (mandatory && !clear && next.lives) {
    const keepTeam = result.outcome === 'escape' || receipt.intervention?.source === 'voluntary'
      || ((run.rulesRevision??1)>=28 && receipt.intervention?.source==='quest');
    const intervention = receipt.intervention?.source === 'quest' && !keepTeam
      ? { source: 'solo' as const, eligible: {}, volunteers: [] }
      : receipt.intervention;
    next.battleJournal.retry = {
      round: pending.round,
      ...(keepTeam && journal.flight?.team && { team: structuredClone(journal.flight.team) }),
      ...(pending.terms && {terms: {...pending.terms}}),
      ...((pending.npcLevel !== undefined||journal.flight?.team) && journal.flight && {controller:structuredClone(journal.flight.controller)}),
      offer: {
        ...(intervention && { intervention: structuredClone(intervention) }),
        ...(pending.npcLevel !== undefined && {npcLevel:pending.npcLevel}),
        kind,
        ...(config.human.origin?.trial && { humanTrial: config.human.origin.trial }),
        source: pending.source,
        opponentName: pending.opponentName,
        first: config.first,
        baseAP: config.baseAP,
        opponent: config.opponent,
        endZone: config.endZone,
      },
    };
  }
  new Resolver(next).emitV2({ kind: 'battle_settled', settlement: structuredClone(receipt),
    // Locked and vanished Dice remain equipped even when absent from the opening roll.
    ...(mandatory && clear && { equippedCurse: rosterDice(run).some(isCollectibleCursed) }) });
  if (!journal.flight) next.nextActionId++;
  for (const key of Object.keys(run) as (keyof GameState)[])
    if (!(key in next)) Reflect.deleteProperty(run, key);
  Object.assign(run, next);
  attachLedger(run, ledger);
  return structuredClone(receipt);
}
