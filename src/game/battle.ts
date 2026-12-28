import { noUpgrades, qualifiesForFlurry, validateUpgrades } from './battleUpgrades';
import { activeEncounterDice } from './bosses';
import { StalemateProof, type Stalemate } from './battleStalemate';
import { boardAvailability, type BattleAvailability } from './battleAvailability';
import {
  ParticipantEncounter,
  type HumanLoadout,
  type ParticipantAction,
  type ParticipantLoadout,
} from './participants';
import {
  sameParticipant,
  type ParticipantDieRef,
  type ParticipantId,
  type ParticipantScope,
} from './participantScope';
import { currentQuest } from './quests';
import { decodePortableJson, encodePortableJson } from './portableJson';
import type { GameEvent, HandId } from './types';

export const battleActors = ['human', 'opponent'] as const;
const other = (actor: ParticipantId): ParticipantId => (actor === 'human' ? 'opponent' : 'human');
export interface BattleConfig {
  id: string;
  seed: string;
  first: ParticipantId;
  referenceGoal: bigint;
  endZone?: bigint;
  baseAP?: Partial<Record<ParticipantId, number>>;
  // Development-only deterministic grant fixture, indexed by accepted command.
  grants?: Record<number, number>;
  human: HumanLoadout;
  opponent: ParticipantLoadout;
  names: Record<ParticipantId, string>;
  encounter: 'oneTime' | 'roundReplacement' | 'chapterSettlement' | 'mandatoryTrial';
  defeatLifeCost?: 0 | 1;
  round?: number;
}
export interface BattleResult {
  id: string;
  encounter: BattleConfig['encounter'];
  turn: number;
  reason: 'knockout' | 'escape' | 'exhaustion' | 'comparison' | 'stalemate';
  stalemate?: Stalemate;
  outcome: 'victory' | 'defeat' | 'escape';
  continuation: 'encounter' | 'camp' | 'gameOver';
  outstanding: boolean;
  allyScore?: bigint;
  humanScore: bigint;
  opponentScore: bigint;
  livesBefore: number;
  livesAfter: number;
}
export type BattleAction = ParticipantAction | { type: 'DECLINE_RECOVERY' };
export interface BattleCommand extends ParticipantScope {
  turn: number;
  sequence: number;
  action: BattleAction;
}

export function scorePosition(human: bigint, opponent: bigint, zone: bigint) {
  if (zone <= 0n) throw Error('End Zone must be positive.');
  const delta = human - opponent;
  return delta >= zone ? 100 : delta <= -zone ? 0 : Number(((zone + delta) * 500000n + zone / 2n) / zone) / 10000;
}
export function actionCost(action: BattleAction) {
  return ['PLAY', 'MANUAL_REROLL', 'ACTIVATE_LIGHTNING_STRIKE', 'ACTIVATE_ITEM'].includes(action.type) ? 1 : 0;
}
export function recoveryNeeded(lead: bigint, zone: bigint) {
  return lead <= -zone ? 1n - zone - lead : 0n;
}
export function startAP(base: number, adrenaline = false, modifier = 0) {
  const multiplier = adrenaline ? 2 : 1,
    starting = (base + modifier) * multiplier;
  return { base, modifier, multiplier, starting, earned: 0, spent: 0, remaining: starting };
}

/** Only the initiating manual contribution can earn AP, even in a Free Play chain. */
export function resolveActionAP(
  points: ReturnType<typeof startAP>, action: BattleAction, events: readonly GameEvent[],
  zone: bigint, eligible: boolean, grant = 0,
) {
  const score = eligible && action.type === 'PLAY'
    ? events.find(e => e.type === 'HAND_SCORE_FINALIZED' && e.playSource === 'manual')?.amount
    : undefined;
  const flurry = typeof score === 'bigint' && qualifiesForFlurry(score, zone);
  const earned = grant + Number(flurry);
  const cost = actionCost(action);
  points.spent += cost;
  points.earned += earned;
  points.remaining = points.starting + points.earned - points.spent;
  return { flurry, earned, cost };
}

export class CompetitiveBattle {
  private readonly participants: ParticipantEncounter;
  get hasFlurry() { return !!this.config.human.upgrades?.flurry; }
  private readonly config: BattleConfig;
  private readonly accepted: BattleCommand[] = [];
  private actor: ParticipantId;
  private ordinal = 1;
  readonly endZone: bigint;
  private points = startAP(1);
  // Presentation only. Replaying committed commands reconstructs this split.
  private unspentBonus = 0;
  get bonusAPRemaining() {
    return this.unspentBonus;
  }
  get ap() {
    return { ...this.points };
  }
  get difference() {
    return this.score('human') - this.score('opponent');
  }
  get lastStand() {
    return !this.settled && this.points.multiplier === 2;
  }
  get required() {
    return this.lastStand
      ? recoveryNeeded(this.actor === 'human' ? this.difference : -this.difference, this.endZone)
      : 0n;
  }
  private triggered = false;
  get flurryAvailable() {
    return this.actor === 'human' && !this.settled && !!this.config.human.upgrades?.flurry && !this.triggered;
  }
  get flurryTriggered() {
    return this.triggered;
  }
  private begin(id: ParticipantId, threat = false) {
    this.actor = id;
    this.triggered = false;
    this.unspentBonus = 0;
    this.points = startAP(
      this.config.baseAP?.[id] ?? 1,
      threat,
      id === 'human' ? this.config.human.upgrades?.quicken : 0,
    );
  }
  private readonly availability = {} as Record<ParticipantId, BattleAvailability>;
  private settled: BattleResult | null = null;
  private readonly proof = new StalemateProof();

  constructor(config: BattleConfig) {
    if (
      !battleActors.includes(config.first) ||
      typeof config.referenceGoal !== 'bigint' ||
      config.referenceGoal <= 0n ||
      (config.defeatLifeCost !== undefined && ![0, 1].includes(config.defeatLifeCost))
    )
      throw Error('Invalid competitive encounter configuration.');
    this.config = structuredClone(config);
    this.actor = config.first;
    this.endZone = config.endZone ?? config.referenceGoal;
    if (typeof this.endZone !== 'bigint' || this.endZone <= 0n) throw Error('Choose a positive End Zone.');
    const upgrades = config.human.upgrades ?? noUpgrades;
    validateUpgrades(upgrades);
    const maxBase = Math.max((config.baseAP?.human ?? 1) + upgrades.quicken, config.baseAP?.opponent ?? 1);
    const grants = Object.values(config.grants ?? {});
    if (
      Object.values(config.baseAP ?? {}).some((n) => !Number.isSafeInteger(n) || n < 1) ||
      grants.some((n) => !Number.isSafeInteger(n) || n < 0) ||
      !Number.isSafeInteger(maxBase * 2 + Number(upgrades.flurry) + grants.reduce((a, b) => a + b, 0))
    )
      throw Error('Invalid AP configuration.');
    this.begin(this.actor);
    this.participants = new ParticipantEncounter(
      config.id,
      config.seed,
      config.human,
      config.opponent,
      config.round ?? 1,
      config.referenceGoal,
    );
    for (const id of battleActors) this.check(id);
    this.advance(false);
    this.syncPressure();
  }
  private syncPressure() {
    if (this.actor !== 'human' || this.settled) return;
    this.participants.syncHumanPressure(this.endZone, this.availability.opponent.stage === 'finished', this.lastStand);
  }

  get wagerDecision() {
    if (this.settled || this.actor !== 'human' || !this.availability.human.wager) return;
    const offer = this.inspect('human').board.scoreWagers.pendingDoubleOrNothing;
    if (!offer) return;
    const after = this.participants.projectAcceptance();
    const lead = after.board.score - this.score('opponent') - after.tributeDelta;
    const danger = this.lastStand && recoveryNeeded(lead, this.endZone) > 0n;
    let blocked = danger && !this.points.remaining;
    // Reopening a spent row does not guarantee a legal combination on the new roll.
    if (!blocked && lead < 0n) {
      blocked = boardAvailability(after.board, false, after.recovery).stage === 'finished';
    }
    return { offer, danger, blocked };
  }
  get active() {
    return this.actor;
  }
  // Derived from accepted commands, including after restoration. Ignore extra AP on this turn.
  get recurringTurn() {
    return this.accepted.some(c => c.participantId === this.active && c.turn < this.turn);
  }
  get turn() {
    return this.ordinal;
  }
  get lastCommand() { return structuredClone(this.accepted.at(-1)); }
  get sequence() {
    return this.accepted.length;
  }
  get result() {
    return structuredClone(this.settled);
  }
  get events() {
    return this.participants.journal;
  }
  get eventSummary() {
    return this.participants.eventSummary;
  }
  name(id: ParticipantId) {
    return this.config.names[id];
  }
  private score(id: ParticipantId) {
    return this.participants.score(this.scope(id));
  }
  completedHumanRun() {
    return this.participants.completedHumanRun();
  }
  get configuration() {
    return structuredClone(this.config);
  }
  scope(participantId: ParticipantId) {
    return { encounterId: this.config.id, participantId };
  }
  inspect(id: ParticipantId) {
    return this.participants.inspect(this.scope(id));
  }
  status(id: ParticipantId) {
    return structuredClone(this.availability[id]);
  }
  command(action: BattleAction): BattleCommand {
    return { ...this.scope(this.actor), turn: this.ordinal, sequence: this.sequence, action };
  }
  select(scope: ParticipantScope, turn: number, sequence: number, dice: ParticipantDieRef[]): string | null {
    if (
      this.settled ||
      this.availability[this.actor].stage === 'decision' ||
      !sameParticipant(scope, this.scope(this.actor)) ||
      turn !== this.turn ||
      sequence !== this.sequence
    )
      return 'This selection is no longer active.';
    const available = new Set(activeEncounterDice(this.inspect(this.actor).board).map((d) => d.id));
    if (
      dice.some((ref) => !sameParticipant(scope, ref) || !available.has(ref.dieId)) ||
      new Set(dice.map((ref) => ref.dieId)).size !== dice.length
    )
      return 'Invalid participant Die selection.';
    this.participants.select(scope, { hand: null, dieIds: dice.map((ref) => ref.dieId) });
    return null;
  }
  preview(
    id: ParticipantId,
    hand: HandId,
    ids: number[],
    claims?: Extract<ParticipantAction, { type: 'PLAY' }>['qualificationClaims'],
    decisionMs?: number,
  ) {
    const scope = this.scope(id);
    const preview = this.participants.preview(
      scope,
      hand,
      ids.map((dieId) => ({ ...scope, dieId })),
      claims, decisionMs,
    );
    const score = this.score(id),
      peer = this.score(other(id));
    return {
      ...preview,
      projectsFlurry: id === 'human' && this.flurryAvailable && qualifiesForFlurry(preview.grossScore, this.endZone),
      projectedLeadChange: score <= peer && score + preview.movement > peer,
    };
  }
  private check(id: ParticipantId, events: readonly GameEvent[] = []) {
    const { board, quests } = this.inspect(id);
    this.proof.observe(id, board, events);
    this.availability[id] = boardAvailability(
      board,
      currentQuest({ quests })?.hunt?.pendingRound !== undefined,
      (itemId) => this.participants.projectRecovery(this.scope(id), itemId),
    );
  }
  private settle(outcome: BattleResult['outcome'], reason: BattleResult['reason'], stalemate?: Stalemate) {
    if (this.settled) return;
    const human = this.inspect('human').board,
      opponent = this.inspect('opponent').board;
    this.participants.close(outcome === 'defeat' ? (this.config.defeatLifeCost ?? 1) : 0, outcome !== 'defeat');
    const lives = this.inspect('human').board.lives;
    this.settled = {
      id: this.config.id + '/settlement',
      encounter: this.config.encounter,
      turn: this.turn,
      outcome,
      reason,
      ...(stalemate && { stalemate }),
      humanScore: human.score,
      opponentScore: opponent.score,
      livesBefore: human.lives,
      livesAfter: lives,
      continuation: lives === 0 ? 'gameOver' : outcome === 'escape' ? 'camp' : 'encounter',
      outstanding: outcome !== 'victory' && ['roundReplacement', 'mandatoryTrial'].includes(this.config.encounter),
    };
  }
  private advance(committed: boolean) {
    if (this.availability[this.actor].stage === 'decision') return;
    const done = this.availability[this.actor].stage === 'finished';
    const peer = other(this.actor),
      peerDone = this.availability[peer].stage === 'finished';
    const ending = done || !this.points.remaining;
    if (ending && this.required > 0n) {
      this.settle(this.actor === 'human' ? 'defeat' : 'victory', 'knockout');
      return;
    }
    if (done && peerDone) {
      this.settle(this.difference >= 0n ? 'victory' : 'defeat', 'comparison');
      return;
    }
    if (this.availability.human.stage === 'finished' && this.difference < 0n) {
      this.settle('defeat', 'exhaustion');
      return;
    }
    // Once the rival is finished, even a tie secures the human win.
    // Mandatory decisions, failed recovery and double exhaustion take priority.
    if (this.availability.opponent.stage === 'finished' && this.difference >= 0n) {
      this.settle('victory', 'exhaustion');
      return;
    }
    if (!ending) return;
    if (committed && !done) {
      const proof = this.proof.confirm(this.config, this.availability, peerDone ? this.actor : peer,
        this.difference, this.endZone, this.sequence);
      if (proof) return this.settle('defeat', 'stalemate', proof);
    }
    const lead = this.actor === 'human' ? this.difference : -this.difference;
    if (committed) this.ordinal++;
    this.begin(peerDone ? this.actor : peer, committed && !peerDone && lead >= this.endZone);
  }
  error(command: BattleCommand): string | null {
    if (this.settled) return 'This battle has settled.';
    if (!command || !command.action || typeof command.action.type !== 'string') return 'Invalid battle command.';
    if (command.encounterId !== this.config.id || command.participantId !== this.actor)
      return 'Only the active participant may act.';
    if (command.turn !== this.ordinal || command.sequence !== this.sequence)
      return 'This battle command is stale.';
    const action = command.action,
      status = this.availability[this.actor];
    if (action.type === 'DECLINE_RECOVERY')
      return status.stage === 'recovery' ? null : 'There is no optional recovery.';
    if (status.stage === 'decision') {
      const wager = this.wagerDecision;
      if (wager) {
        if (action.type !== 'ACCEPT_DOUBLE_OR_NOTHING' && action.type !== 'DECLINE_DOUBLE_OR_NOTHING')
          return status.reason;
        if (action.type === 'ACCEPT_DOUBLE_OR_NOTHING' && wager.blocked)
          return wager.danger ? 'Accepting would cause immediate Knockout. No recovery action remains.'
            : 'Accepting would leave you behind with no legal action.';
      } else if (action.type !== (status.dungeon?'UNLOCK_WARDEN_DIE':'RESOLVE_PELT')) return status.reason;
    }
    if (status.stage === 'finished') return status.reason;
    if (status.stage === 'recovery' && !status.recoveries.some((r) => matchesRecovery(r, action)))
      return status.reason;
    if (actionCost(action) > this.points.remaining) return 'Insufficient AP.';
    return this.participants.validate(this.scope(this.actor), {
      ...command,
      expectedSequence: this.participants.nextSequence,
      action,
    });
  }
  submit(input: BattleCommand): { flurry?: boolean; error?: string; events: readonly GameEvent[] } {
    let command: BattleCommand;
    try {
      command = structuredClone(input);
    } catch {
      return { error: 'Invalid battle command.', events: [] };
    }
    const error = this.error(command);
    if (error) return { error, events: [] };
    const actor = this.actor,
      action = command.action;
    let events: readonly GameEvent[] = [];
    let flurry = false;
    if (action.type === 'DECLINE_RECOVERY') {
      this.availability[actor] = { stage: 'finished', reason: 'Optional recovery declined.', recoveries: [] };
    } else {
      const rope =
        action.type === 'ACTIVATE_ITEM' &&
        this.inspect(actor).board.itemInventory.slots.some(
          (i) => i?.id === action.itemId && i.type === 'escapeRope',
        );
      const response = this.participants.submit(this.scope(actor), {
        ...command,
        expectedSequence: this.participants.nextSequence,
        action,
      });
      if (response.error) return response;
      events = response.events;
      const ap = resolveActionAP(this.points, action, events, this.endZone, this.flurryAvailable,
        this.config.grants?.[command.sequence]);
      flurry = ap.flurry;
      this.triggered ||= flurry;
      this.unspentBonus = Math.max(0, this.unspentBonus - ap.cost) + ap.earned;
      if (rope) this.settle('escape', 'escape');
      else {
        this.check(actor, events);
      }
    }
    this.accepted.push(command);
    if (!this.settled) this.advance(true);
    this.syncPressure();
    return flurry ? { events, flurry } : { events };
  }
  serialize() {
    const selected = this.settled ? [] : this.inspect(this.actor).selection.dieIds;
    return encodePortableJson({ version: 2, config: this.config, commands: this.accepted, selected });
  }
  static restore(snapshot: unknown) {
    const data = decodePortableJson(snapshot) as {
      version: number;
      config: BattleConfig;
      commands: BattleCommand[];
      selected?: number[];
    };
    if (data.version !== 2 || !Array.isArray(data.commands)) throw Error('Unsupported battle replay.');
    const battle = new CompetitiveBattle(data.config);
    for (const command of data.commands) {
      const result = battle.submit(command);
      if (result.error) throw Error(result.error);
    }
    if (data.selected?.length) {
      const scope = battle.scope(battle.active);
      const error = battle.select(
        scope,
        battle.turn,
        battle.sequence,
        data.selected.map((dieId) => ({ ...scope, dieId })),
      );
      if (error) throw Error(error);
    }
    return battle;
  }
}

export function matchesRecovery(candidate: ParticipantAction, action: BattleAction) {
    switch (candidate.type) {
      case 'ACTIVATE_ITEM':
        return action.type === candidate.type && candidate.itemId === action.itemId;
      case 'INVOKE_CHAMELEON':
        return action.type === candidate.type && candidate.dieId === action.dieId;
      case 'MANUAL_REROLL':
        return (
          action.type === candidate.type &&
          Array.isArray(action.dieIds) &&
          action.dieIds.length === 1 &&
          candidate.dieIds[0] === action.dieIds[0]
        );
      default:
        return false;
    }
  }
