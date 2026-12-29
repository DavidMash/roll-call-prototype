import { TeamBattle, type TeamConfig, type Entry } from './teamBattle';
import { selectIntervention, type Volunteer, type InterventionPolicy } from './intervention';
import { constructBattle, encounterIdentity } from './runBattle';
import { develop } from './npcPower';
import { battleTerms, legacyTerms, type BattleTerms } from './battleTerms';
import { parkInteraction } from './encounterRoutes';
import type { GameState, Resolution } from './types';
import type { BattleCommand, CompetitiveBattle } from './battle';
import { enterRunBattle, settleRunBattle, type RunBattleOffer } from './runBattle';
import { chunkForResolution, cloneGameState, ledgerForState, sessionForState } from './ledger';
import type { ControllerConfig } from './npcController';
import { encodePortableJson } from './portableJson';

export type Launch = {
  team?: TeamSetup;
  offer: RunBattleOffer;
  controller: ControllerConfig;
  version: number;
};
export type BattleStep = { type: 'BATTLE'; id: string } & (
  | { op: 'enter'; version: number }
  | { op: 'move'; command: BattleCommand }
  | { op: 'ack' }
);
export type TeamSetup = Pick<TeamConfig, 'ally' | 'allyAP' | 'controllers' | 'provenance'>;
export type Flight = Launch & { terms?: BattleTerms; entry: number; sequence: number; position: string };

function position(b: CompetitiveBattle | TeamBattle) {
  if (b instanceof TeamBattle)
    return JSON.stringify(
      encodePortableJson([
        b.ticket(),
        b.teamTurn,
        b.entitled,
        b.required,
        ...(['human', 'ally', 'opponent'] as const).map((id) => {
          const s = b.inspect(id).board;
          return [
            b.ap(id),
            s.score,
            s.manualRerollsRemaining,
            s.gold,
            s.temper,
            s.lives,
            s.dice.map((d) => [d.id, d.value]),
            s.consumed,
            b.status(id).stage,
            s.scoreWagers.pendingDoubleOrNothing,
          ];
        }),
      ]),
    );
  return JSON.stringify(
    encodePortableJson([
      b.active,
      b.turn,
      b.ap,
      b.bonusAPRemaining,
      b.flurryTriggered,
      b.lastStand,
      b.required,
      b.endZone,
      ...(['human', 'opponent'] as const).map((id) => {
        const s = b.inspect(id).board;
        return [
          s.score,
          s.manualRerollsRemaining,
          s.gold,
          s.temper,
          s.lives,
          s.dice.map((d) => [d.id, d.value]),
          s.consumed,
          b.status(id).stage,
          ...(s.participant?.pressure
            ? [
                s.scoreWagers.allInArmed,
                s.scoreWagers.allInUsedThisRound,
                s.scoreWagers.pendingDoubleOrNothing,
                s.scoreWagers.doubleOrNothing,
                s.chargeXMult,
                s.chargeArmed,
              ]
            : []),
        ];
      }),
    ]),
  );
}
function record(run: GameState, step: BattleStep, start: number): Resolution {
  const ledger = ledgerForState(run);
  ledger.actions.push(structuredClone(step));
  return {
    state: run,
    session: sessionForState(run),
    events: [],
    ledgerChunk: chunkForResolution(run, step, run.nextActionId, start),
  };
}
function boundary(run: GameState, b: CompetitiveBattle | TeamBattle, step: BattleStep) {
  const start = run.nextHistorySeq;
  if (b.result) {
    const receipt = settleRunBattle(run, b, b.result.id);
    run.battleJournal!.awaiting = receipt.result.id;
  } else {
    run.nextActionId++;
    const f = run.battleJournal!.flight!;
    f.sequence = b.sequence;
    f.position = position(b);
  }
  return record(run, step, start);
}
function validController(f: Launch) {
  return (
    f.version === 3 &&
    !!f.controller &&
    ['Wanderer', 'Enforcer', 'Hunter', 'Police'].includes(f.controller.profile) &&
    [1, 2, 3].includes(f.controller.tier)
  );
}
function createTeam(run: GameState, offer: RunBattleOffer, team: TeamSetup, terms?: BattleTerms) {
  return constructBattle(
    run,
    offer,
    (c, attempt) =>
      new TeamBattle({
        ...c,
        ...(offer.intervention?.selected &&
          offer.intervention.source !== 'solo' && { assistanceSource: offer.intervention.source }),
        ally: team.ally,
        controllers: team.controllers,
        provenance: team.provenance,
        allyAP: team.allyAP,
        attempt: String(attempt),
        scheduled: true,
        windows: [],
      }),
    terms,
  );
}
// Only trusted encounter definitions opt in. Daily replay uses this same launch,
// never a participant or roll supplied by an action.
export function interventionLaunch(
  run: GameState,
  launch: Launch,
  policy: InterventionPolicy,
  equip: (id: Volunteer, opportunity: string) => TeamSetup,
): Launch {
  const { offer, controller, version } = launch;
  if (run.battleJournal?.flight) throw Error('Restore the established encounter');
  const trial = offer.kind === 'finalTrial';
  const { round, opportunity } = encounterIdentity(run, offer);
  const retry = trial && run.battleJournal?.retry;
  if (retry && retry.round === round)
    return {
      version,
      offer: retry.offer,
      controller: retry.controller ?? controller,
      ...(retry.team && { team: retry.team }),
    };
  const initiative = run.routing?.gate?.stop.initiative ?? offer.initiative;
  const intervention = selectIntervention(run, opportunity, controller.profile, trial, {
    ...policy,
    hostile: policy.hostile && initiative !== 'friendly' && initiative !== 'challenge',
  });
  return {
    version,
    controller,
    offer: { ...offer, intervention },
    ...(intervention.selected && { team: equip(intervention.selected, opportunity) }),
  };
}

function preparePower(run:GameState,launch:Launch):Launch {
  const {offer,team}=launch;
  if ((run.rulesRevision??1)<34 || (offer.kind==='finalTrial' && run.battleJournal?.retry)) return launch;
  const {round,chapter}=encounterIdentity(run,offer);
  const leg=battleTerms(run,round,offer,run.routing?.gate?.stop).goalRound;
  if(leg<=6)return launch;
  const kingdom=run.chapterPlans[chapter]?.kingdom;
  const role=kingdom && offer.kind==='finalTrial' && offer.source==='king:'+kingdom ? 'Guardian'
    : offer.source==='hexer-revenge' ? 'Hexer' : launch.controller.profile;
  const gear=(loadout:Launch['offer']['opponent'],id:typeof role)=>
    develop(loadout,id,run.seed,leg,kingdom??undefined,run.npcProgression.education);
  return {...launch,offer:{...offer,opponent:gear(offer.opponent,role)},
    ...(team && {team:{...team,ally:gear(team.ally,team.controllers.ally.profile)}})};
}

export function openEncounter(run: GameState, launch: Launch) {
  return launch.team ? openTeam(run, launch, launch.team) : openBattle(run, launch);
}
export function openTeam(run: GameState, launch: Launch, team: TeamSetup) {
  if (!validController(launch)) throw Error('Unsupported team launch');
  const retry = launch.offer.kind === 'finalTrial' ? run.battleJournal?.retry : undefined;
  if (retry) {
    if (!retry.team) throw Error('Retry requires solo play');
    team = retry.team;
    launch = { ...launch, offer: retry.offer, controller: retry.controller ?? launch.controller };
  }
  if (launch.offer.intervention && launch.offer.intervention.selected !== team.controllers.ally.profile)
    throw Error('Wrong intervention participant');
  launch = preparePower(run, {...launch,team});
  team = launch.team!;
  const battle = createTeam(run, launch.offer, team);
  const j = run.battleJournal!;
  j.flight = {
    ...structuredClone(launch),
    team: structuredClone(team),
    terms: structuredClone(j.pending!.terms),
    entry: run.nextActionId + 1,
    sequence: 0,
    position: '',
  };
  return {
    battle,
    resolution: boundary(run, battle, {
      type: 'BATTLE',
      op: 'enter',
      version: launch.version,
      id: j.pending!.id,
    }),
  };
}
export function openBattle(run: GameState, launch: Launch) {
  if (launch.team || launch.offer.intervention?.selected) throw Error('Use team entry');
  if (launch.offer.kind === 'finalTrial' && run.battleJournal?.retry?.team)
    throw Error('Retry requires the original team');
  const retry = run.battleJournal?.retry;
  if (
    launch.offer.kind === 'finalTrial' &&
    retry?.controller &&
    retry.round === run.round + Number(!run.bust)
  )
    launch = { ...launch, offer: retry.offer, controller: retry.controller };
  if (!validController(launch)) throw Error('Unsupported controller configuration.');
  launch = preparePower(run,launch);
  const battle = enterRunBattle(run, launch.offer);
  const id = run.battleJournal!.pending!.id;
  run.battleJournal!.flight = {
    ...structuredClone(launch),
    terms: structuredClone(run.battleJournal!.pending!.terms),
    entry: run.nextActionId + 1,
    sequence: 0,
    position: '',
  };
  return {
    battle,
    resolution: boundary(run, battle, { type: 'BATTLE', op: 'enter', version: launch.version, id }),
  };
}
/** Called on the synchronous success path, before visual playback. */
export function acceptedBattleCommand(
  run: GameState,
  b: CompetitiveBattle | TeamBattle,
  command: BattleCommand,
) {
  const j = run.battleJournal;
  if (
    !j?.pending ||
    !!j.flight?.team !== b instanceof TeamBattle ||
    !j.flight ||
    command.encounterId !== j.pending.id ||
    command.sequence !== j.flight.sequence ||
    JSON.stringify(b.lastCommand) !== JSON.stringify(command) ||
    b.sequence !== command.sequence + 1 ||
    b.scope('human').encounterId !== j.pending.id
  )
    throw Error('Stale battle command.');
  return boundary(run, b, { type: 'BATTLE', op: 'move', id: j.pending.id, command });
}
export function acknowledgeBattle(run: GameState, id: string) {
  const j = run.battleJournal;
  if (!j || !id || id !== j.awaiting || j.receipts.at(-1)?.result.id !== id)
    throw Error('Stale battle acknowledgment.');
  delete j.awaiting;
  parkInteraction(run);
  run.nextActionId++;
  return record(run, { type: 'BATTLE', op: 'ack', id }, run.nextHistorySeq);
}

/** The parked run is the only origin. Archive actions are read, never re-issued to the run. */
export function restoreBattle(run: GameState): CompetitiveBattle {
  const battle = reconstruct(run);
  if (battle instanceof TeamBattle) throw Error('Expected duel');
  return battle;
}
export function restoreTeam(run: GameState) {
  const battle = reconstruct(run);
  if (!(battle instanceof TeamBattle)) throw Error('Expected team');
  return battle;
}
function reconstruct(run: GameState) {
  const j = run.battleJournal,
    f = j?.flight,
    p = j?.pending;
  if (
    !j ||
    !f ||
    !p ||
    j.awaiting ||
    !validController(f) ||
    !Number.isSafeInteger(f.sequence) ||
    f.sequence < 0 ||
    f.entry + f.sequence !== run.nextActionId ||
    p.runId !== ledgerForState(run).runId ||
    p.camp !== (run.shop?.visitId ?? 0)
  )
    throw Error('Invalid battle origin.');
  const origin = cloneGameState(run);
  origin.nextActionId = f.entry - 1;
  delete origin.battleJournal!.pending;
  delete origin.battleJournal!.flight;
  // Pre-policy development journals used the attempt Round even at a suspended Camp.
  if (!!p.terms !== !!f.terms) throw Error('Missing encounter terms.');
  const choice = f.offer.intervention;
  if (
    choice &&
    (choice.selected !== f.team?.controllers.ally.profile ||
      (choice.source === 'solo') !== !choice.selected ||
      (choice.source === 'voluntary' &&
        (!choice.selected || run.npcProgression.volunteered?.[choice.selected] !== p.opportunity)))
  )
    throw Error('Inconsistent intervention ownership');
  const b = f.team
    ? createTeam(origin, f.offer, f.team, f.terms)
    : enterRunBattle(origin, f.offer, f.terms ?? legacyTerms(origin, p.round, f.offer));
  const attempt = origin.battleJournal!.pending!;
  const { terms, ...identity } = attempt;
  if (
    Object.keys(identity).some(
      (k) => identity[k as keyof typeof identity] !== p[k as keyof typeof identity],
    ) ||
    (p.terms &&
      (!terms ||
        (['goalRound', 'goalSource', 'referenceGoal', 'endZone', 'first', 'policy'] as const).some(
          (field) => terms[field] === undefined || terms[field] !== p.terms![field],
        )))
  )
    throw Error('Encounter identity mismatch.');
  const steps = run.actionJournal.slice(-f.sequence - 1);
  if (steps.length !== f.sequence + 1) throw Error('Incomplete battle journal.');
  for (const [i, s] of steps.entries()) {
    if (
      s.type !== 'BATTLE' ||
      s.id !== p.id ||
      (i === 0
        ? s.op !== 'enter' || s.version !== f.version
        : s.op !== 'move' ||
          (b instanceof TeamBattle ? b.replay(s.command as Entry) : b.submit(s.command).error))
    )
      throw Error('Invalid battle journal at ' + i);
  }
  if (b.result || position(b) !== f.position) throw Error('Battle replay diverged.');
  return b;
}
export function checkBattleSave(run: GameState) {
  const j = run.battleJournal;
  const last = run.actionJournal.at(-1);
  if (!j) {
    if (last?.type === 'BATTLE') throw Error('Missing battle journal.');
    return;
  }
  if (
    j.awaiting !== undefined &&
    (last?.type !== 'BATTLE' || last.op === 'ack' || last.id !== j.receipts?.at(-1)?.id)
  )
    throw Error('Invalid acknowledgment boundary.');
  if (last?.type === 'BATTLE' && last.op !== 'ack' && !j.pending && !j.awaiting)
    throw Error('Missing battle result.');
  if (last?.type === 'BATTLE' && last.op === 'ack' && last.id !== j.receipts?.at(-1)?.result.id)
    throw Error('Invalid acknowledged result.');
  if (
    !Array.isArray(j.receipts) ||
    new Set(j.receipts.map((r) => r.id)).size !== j.receipts.length ||
    j.receipts.some(
      (r) =>
        r.runId !== ledgerForState(run).runId ||
        r.result.id !== r.id + '/settlement' ||
        typeof r.result.humanScore !== 'bigint' ||
        typeof r.result.opponentScore !== 'bigint',
    ) ||
    (j.awaiting !== undefined && j.awaiting !== j.receipts.at(-1)?.result.id)
  )
    throw Error('Invalid battle receipts.');
  if (j.pending || j.flight) reconstruct(run);
}

/** Launch comes from the run's trusted scenario. Only Daily verification supplies a controller check. */
export function replayBattleStep(
  run: GameState,
  step: BattleStep,
  launch?: Launch,
  verify?: (b: CompetitiveBattle, c: BattleCommand) => void,
) {
  if (launch) {
    if (step.op !== 'enter' || step.version !== launch.version) throw Error('Expected authorized battle.');
    const next = openEncounter(run, launch).resolution;
    if (next.ledgerChunk.action?.type !== 'BATTLE' || step.id !== next.ledgerChunk.action.id)
      throw Error('Wrong battle identity.');
    return next;
  }
  if (step.op === 'ack') return acknowledgeBattle(run, step.id);
  if (step.op !== 'move' || step.id !== run.battleJournal?.pending?.id) throw Error('Unauthorized battle.');
  if (run.battleJournal?.flight?.team) {
    const b = restoreTeam(run);
    b.replay(step.command as Entry);
    return acceptedBattleCommand(run, b, step.command);
  }
  const b = restoreBattle(run);
  verify?.(b, step.command);
  const reply = b.submit(step.command);
  if (reply.error) throw Error(reply.error);
  return acceptedBattleCommand(run, b, step.command);
}
