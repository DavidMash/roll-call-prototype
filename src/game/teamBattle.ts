import { qualifiesForFlurry } from './battleUpgrades';
import {
  actionCost,
  resolveActionAP,
  matchesRecovery,
  recoveryNeeded,
  startAP,
  type BattleAction,
  type BattleResult,
  type BattleConfig,
} from './battle';
import { StalemateProof, type Stalemate } from './battleStalemate';
import { boardAvailability, type BattleAvailability } from './battleAvailability';
import { validateUpgrades, noUpgrades } from './battleUpgrades';
import { membership, type MemberId, type TeamId } from './participantScope';
import { ParticipantEncounter, type ParticipantLoadout } from './participants';
import { currentQuest } from './quests';
import { planNpc, controllerVersion, type ControllerConfig, type NpcDecision } from './npcController';
import { visibleBoard, type NpcObservation } from './npcObservation';
import { decodePortableJson, encodePortableJson } from './portableJson';
import type { GameEvent } from './types';

let planningGeneration = 0;
const members = Object.keys(membership) as MemberId[];
type Autonomous = Exclude<MemberId, 'human'>;
export interface TeamConfig extends Omit<BattleConfig, 'grants'> {
  assistanceSource?: 'voluntary' | 'quest';
  provenance?: Pick<import('./npcProgression').NpcProgression, 'characters' | 'education'>;
  attempt: string;
  ally: ParticipantLoadout;
  controllers: Record<Autonomous, ControllerConfig>;
  allyAP: number;
  scheduled?: boolean;
  // A finite diagnostic script supplies action windows. No automatic round robin or team settlement.
  windows: { actor: MemberId; adrenaline?: boolean }[];
}
export interface Ticket {
  encounterId: string;
  attempt: string;
  participantId: MemberId;
  team: TeamId;
  turn: number;
  sequence: number;
}
export type Entry = Ticket & { action: BattleAction };
const key = (t: Ticket) =>
  JSON.stringify([controllerVersion, t.encounterId, t.attempt, t.team, t.participantId, t.turn, t.sequence]);
export function teamMembers(team: TeamId) {
  return members.filter((id) => membership[id].team === team);
}
export function teamPosition(home: bigint, away: bigint, zone: bigint, team: TeamId) {
  const score = team === 'home' ? home : away;
  const opposing = team === 'home' ? away : home;
  const lead = score - opposing;
  return {
    score,
    opposing,
    lead,
    required: recoveryNeeded(lead, zone),
    threat: lead >= zone,
    winning: lead > 0n || (lead === 0n && team === 'home'),
  };
}

/** Scheduled encounters rotate whole teams. Legacy diagnostic scripts
 * retain their finite windows and never infer a winner from the script length. */
export class TeamBattle {
  // Cosmetic Worker correlation only. Never serialized or used by the planner.
  private readonly generation = ++planningGeneration;
  get hasFlurry() { return !!this.config.human.upgrades?.flurry; }
  get flurryTriggered() { return this.refunded; }
  private readonly config: TeamConfig;
  private readonly boards: ParticipantEncounter;
  private readonly entries: Entry[] = [];
  private readonly availability = {} as Record<MemberId, BattleAvailability>;
  private readonly allocations = {} as Record<MemberId, ReturnType<typeof startAP>>;
  private index = 0;
  private refunded = false;
  // Transient playback attribution, rebuilt by the existing ordered replay.
  private bonus = 0;
  get bonusAPRemaining() {
    return this.bonus;
  }
  readonly zone: bigint;
  constructor(input: TeamConfig) {
    const c = (this.config = structuredClone(input));
    this.zone = c.endZone ?? c.referenceGoal;
    if (
      typeof c.attempt !== 'string' ||
      !c.attempt ||
      !['human', 'opponent'].includes(c.first) ||
      (!c.scheduled && (!c.windows.length || c.windows[0].actor !== c.first)) ||
      c.windows.some((w) => !members.includes(w.actor)) ||
      typeof this.zone !== 'bigint' ||
      this.zone <= 0n ||
      typeof c.referenceGoal !== 'bigint' ||
      c.referenceGoal <= 0n ||
      [c.allyAP, ...Object.values(c.baseAP ?? {})].some(
        (n) => !Number.isSafeInteger(n) || !Number.isSafeInteger((n + 5) * 2 + 1) || n < 1,
      )
    )
      throw Error('Invalid team encounter');
    validateUpgrades(c.human.upgrades ?? noUpgrades);
    this.boards = new ParticipantEncounter(
      c.id,
      c.seed,
      c.human,
      c.opponent,
      c.round,
      c.referenceGoal,
      c.ally,
      c.attempt,
    );
    for (const id of members) {
      this.allocations[id] = this.allocate(id, false);
      this.check(id);
    }
    if (c.scheduled) {
      if (!this.compare())
        this.startTeam(
          this.exhausted(this.initiative) ? (this.initiative === 'home' ? 'away' : 'home') : this.initiative,
          false,
        );
    } else this.beginWindow();
  }
  private readonly proof = new StalemateProof();
  private settled?: BattleResult;
  private queue: MemberId[] = [];
  private acted: MemberId[] = [];
  private stand = false;
  private cycle = 0;
  get result() {
    return structuredClone(this.settled);
  }
  get lastCommand() {
    return structuredClone(this.entries.at(-1));
  }
  // Derived from accepted commands, including after restoration. Ignore extra AP on this turn.
  get recurringTurn() {
    return this.entries.some(c => c.participantId === this.active && c.turn < this.turn);
  }
  get turn() {
    return this.index + 1;
  }
  get teamTurn() {
    return this.cycle;
  }
  get lastStand() {
    return this.stand;
  }
  get entitled() {
    return this.stand ? [...this.acted, ...this.queue] : [];
  }
  get required() {
    return this.active && this.stand ? this.position(membership[this.active].team).required : 0n;
  }
  completedHumanRun() {
    return this.boards.completedHumanRun();
  }
  get wagerDecision() {
    if (this.active !== 'human' || !this.availability.human.wager) return;
    const offer = this.inspect('human').board.scoreWagers.pendingDoubleOrNothing!;
    const after = this.boards.projectAcceptance();
    const lead = after.board.score - this.boards.peerThreshold('human') - after.tributeDelta;
    const danger = this.stand && lead <= -this.zone;
    const done = boardAvailability(after.board, false, after.recovery).stage === 'finished';
    const blocked =
      lead < 0n &&
      ((danger && !this.queue.includes('ally') && (!this.ap('human').remaining || done)) ||
        (done && this.availability.ally.stage === 'finished'));
    return { danger, blocked, offer };
  }
  private finish(outcome: BattleResult['outcome'], reason: BattleResult['reason'], stalemate?: Stalemate) {
    const c = this.config,
      before = this.inspect('human').board.lives;
    const teaching =
      c.assistanceSource !== 'voluntary' &&
      c.encounter === 'mandatoryTrial' &&
      c.controllers.ally.profile === 'Wanderer' &&
      (((this.inspect('human').board.rulesRevision??1)>=28&&c.assistanceSource==='quest')||currentQuest(this.inspect('human'))?.lesson?.assistance==='guaranteed');
    this.boards.close(outcome === 'defeat' ? (c.defeatLifeCost ?? (teaching ? 2 : 1)) : 0, outcome !== 'defeat');
    const lives = this.inspect('human').board.lives;
    this.settled = {
      id: c.id + '/settlement',
      turn: this.turn,
      encounter: c.encounter,
      outcome,
      reason,
      ...(stalemate && { stalemate }),
      humanScore: this.inspect('human').board.score,
      allyScore: this.inspect('ally').board.score,
      opponentScore: this.score('away'),
      livesBefore: before,
      livesAfter: lives,
      continuation: !lives ? 'gameOver' : outcome === 'escape' ? 'camp' : 'encounter',
      outstanding: outcome !== 'victory' && ['mandatoryTrial', 'roundReplacement'].includes(c.encounter),
    };
    this.queue = [];
  }
  private compare() {
    const home = this.position('home');
    if (this.exhausted('home') && this.exhausted('away'))
      this.finish(home.winning ? 'victory' : 'defeat', 'comparison');
    else if (home.canClaim) this.finish('victory', 'exhaustion');
    else if (this.position('away').canClaim) this.finish('defeat', 'exhaustion');
    return !!this.settled;
  }
  private startTeam(side: TeamId, stand: boolean) {
    this.cycle++;
    this.acted = [];
    this.queue = this.remaining(side);
    this.stand = stand;
    for (const id of this.queue) this.allocations[id] = this.allocate(id, stand);
    const proof = this.proof.confirmTeam(
      this.config,
      this.config.allyAP,
      this.availability,
      side === 'home',
      stand,
      this.position('home').lead,
      this.zone,
      this.sequence,
    );
    if (proof) return this.finish('defeat', 'stalemate', proof);
    this.beginWindow();
  }
  private advance(id: MemberId) {
    const side = membership[id].team,
      peer = side === 'home' ? 'away' : 'home';
    const ending = !this.allocations[id].remaining || this.availability[id].stage === 'finished';
    if (ending && this.queue.length === 1 && this.required > 0n)
      return this.finish(side === 'home' ? 'defeat' : 'victory', 'knockout');
    if (this.compare() || !ending) return;
    this.index++;
    this.acted.push(this.queue.shift()!);
    if (this.queue.length) return this.beginWindow();
    const solo = this.exhausted(peer);
    this.startTeam(solo ? side : peer, !solo && this.position(side).threat);
  }

  private allocate(id: MemberId, adrenaline: boolean) {
    return startAP(
      id === 'ally' ? this.config.allyAP : (this.config.baseAP?.[id] ?? 1),
      adrenaline,
      id === 'human' ? this.config.human.upgrades?.quicken : 0,
    );
  }
  get configuration() {
    return structuredClone(this.config);
  }
  get events() {
    return this.boards.journal;
  }
  get sequence() {
    return this.entries.length;
  }
  get active(): MemberId | undefined {
    return this.config.scheduled ? this.queue[0] : this.config.windows[this.index]?.actor;
  }
  get initiative() {
    return membership[this.config.first].team;
  }
  scope(participantId: MemberId) {
    return { participantId, encounterId: this.config.id, attempt: this.config.attempt };
  }
  inspect(id: MemberId) {
    return this.boards.inspect(this.scope(id));
  }
  ap(id: MemberId) {
    return { ...this.allocations[id] };
  }
  status(id: MemberId) {
    return structuredClone(this.availability[id]);
  }
  remaining(team: TeamId) {
    return teamMembers(team).filter((id) => this.availability[id].stage !== 'finished');
  }
  exhausted(team: TeamId) {
    return !this.remaining(team).length;
  }
  score(team: TeamId) {
    return teamMembers(team).reduce((sum, id) => sum + this.boards.score(this.scope(id)), 0n);
  }
  position(team: TeamId) {
    const p = teamPosition(this.score('home'), this.score('away'), this.zone, team);
    return { ...p, canClaim: p.winning && this.exhausted(team === 'home' ? 'away' : 'home') };
  }
  preview(id: MemberId, play: Extract<BattleAction, { type: 'PLAY' }>) {
    const scope = this.scope(id);
    const p = this.boards.preview(
      scope,
      play.hand,
      play.dieIds.map((dieId) => ({ ...scope, dieId })),
      play.qualificationClaims, play.decisionMs,
    );
    const change = p.movement;
    return {
      ...p,
      projectsFlurry:
        id === 'human' &&
        !!this.config.human.upgrades?.flurry &&
        !this.refunded &&
        qualifiesForFlurry(p.grossScore, this.zone),
      difference: this.position('home').lead + (membership[id].team === 'home' ? change : -change),
    };
  }
  private check(id: MemberId, events: readonly GameEvent[] = []) {
    const { board, quests } = this.inspect(id);
    if (this.config.scheduled) this.proof.observe(id, board, events);
    this.availability[id] = boardAvailability(
      board,
      currentQuest({ quests })?.hunt?.pendingRound !== undefined,
      (item) => this.boards.projectRecovery(this.scope(id), item),
    );
  }
  private beginWindow() {
    while (!this.config.scheduled && this.active && this.availability[this.active].stage === 'finished')
      this.index++;
    const id = this.active;
    if (!id) return;
    const stand = this.config.scheduled ? this.stand : !!this.config.windows[this.index].adrenaline;
    if (!this.config.scheduled) this.allocations[id] = this.allocate(id, stand);
    this.refunded = false;
    this.bonus = 0;
    if (id === 'human') {
      this.boards.syncHumanPressure(this.zone, this.exhausted('away'), stand);
    }
  }
  ticket(): Ticket {
    const id = this.active;
    if (!id) throw Error('No diagnostic window');
    return { ...this.scope(id), team: membership[id].team, turn: this.index + 1, sequence: this.sequence };
  }
  private requestKey(ticket: Ticket) {
    return this.config.scheduled ? this.generation + '/' + key(ticket) : key(ticket);
  }
  request() {
    const ticket = this.ticket(),
      id = ticket.participantId;
    if (id === 'human') throw Error('Human decision');
    const team = ticket.team,
      peer = team === 'home' ? 'away' : 'home',
      p = this.position(team);
    const lastStand = this.allocations[id].multiplier === 2;
    const observation: NpcObservation = {
      actor: id,
      team,
      ...(this.config.scheduled && { acted: [...this.acted], upcoming: this.queue.slice(1) }),
      teammates: teamMembers(team).filter((x) => x !== id),
      opponents: teamMembers(peer),
      teamScore: p.score,
      ap: this.ap(id),
      required: lastStand ? p.required : 0n,
      lastStand,
      endZone: this.zone,
      lead: p.lead,
      turn: ticket.turn,
      sequence: ticket.sequence,
      visible: visibleBoard(this.inspect(id).board),
      peerScore: p.opposing,
      peerFinished: this.exhausted(peer),
      status: this.status(id),
      pelt: null,
    };
    const config = structuredClone(this.config.controllers[id]);
    if (config.combat) config.combat.seed = '';
    return { request: this.requestKey(ticket), observation, config };
  }
  accept(response: { request: string; decision: NpcDecision }) {
    const d = response.decision;
    if (
      !this.active ||
      this.active === 'human' ||
      d.profile !== this.config.controllers[this.active].profile ||
      response.request !== this.requestKey(this.ticket()) ||
      d.actor !== this.active ||
      d.sequence !== this.sequence ||
      d.turn !== this.index + 1
    )
      throw Error('Stale NPC response');
    return this.commit({ ...this.ticket(), action: d.action });
  }
  step() {
    const r = this.request();
    return this.accept({ request: r.request, decision: planNpc(r.observation, r.config) });
  }
  humanActionError(action: Exclude<BattleAction, { type: 'DECLINE_RECOVERY' }>) {
    if (this.active !== 'human' || actionCost(action) > this.allocations.human.remaining)
      return 'No human action available.';
    const scope = this.scope('human');
    return this.boards.validate(scope, { ...scope, action, expectedSequence: this.boards.nextSequence });
  }
  human(ticket: Ticket, action: BattleAction) {
    if (ticket.participantId !== 'human') throw Error('Autonomous participant');
    return this.commit({ ...ticket, action });
  }
  private commit(entry: Entry) {
    if (!this.active || key(entry) !== key(this.ticket())) throw Error('Stale team command');
    entry = structuredClone(entry);
    const id = this.active,
      ap = this.allocations[id],
      status = this.availability[id],
      action = entry.action;
    const cost = actionCost(action);
    if (cost > ap.remaining) throw Error('Insufficient AP');
    if (
      status.stage === 'decision' &&
      !(status.wager
        ? ['ACCEPT_DOUBLE_OR_NOTHING', 'DECLINE_DOUBLE_OR_NOTHING'].includes(action.type)
        : action.type === (status.dungeon?'UNLOCK_WARDEN_DIE':'RESOLVE_PELT'))
    )
      throw Error(status.reason);
    if (
      status.stage === 'recovery' &&
      action.type !== 'DECLINE_RECOVERY' &&
      !status.recoveries.some((r) => matchesRecovery(r, action))
    )
      throw Error(status.reason);
    if (this.config.scheduled && action.type === 'ACCEPT_DOUBLE_OR_NOTHING' && this.wagerDecision?.blocked)
      throw Error('Accepting would leave no recovery opportunity.');
    let escape = false;
    let events: readonly GameEvent[] = [];
    if (action.type === 'DECLINE_RECOVERY') {
      if (status.stage !== 'recovery') throw Error('No recovery');
      this.availability[id] = { stage: 'finished', reason: 'Recovery declined', recoveries: [] };
    } else {
      const scope = this.scope(id);
      if (
        action.type === 'ACTIVATE_ITEM' &&
        this.inspect(id).board.itemInventory.slots.some(
          (item) => item?.id === action.itemId && item.type === 'escapeRope',
        )
      )
        escape = true;
      const result = this.boards.submit(scope, {
        ...scope,
        expectedSequence: this.boards.nextSequence,
        action,
      });
      if (result.error) throw Error(result.error);
      events = result.events;
      const eligible = id === 'human' && !!this.config.human.upgrades?.flurry && !this.refunded;
      const resultAP = resolveActionAP(ap, action, events, this.zone, eligible);
      this.refunded ||= resultAP.flurry;
      this.bonus = Math.max(0, this.bonus - resultAP.cost) + resultAP.earned;
      this.check(id, events);
    }
    this.entries.push(entry);
    const stage = this.availability[id].stage;
    if (escape) this.finish('escape', 'escape');
    else if (this.config.scheduled) {
      if (stage !== 'decision') this.advance(id);
    } else if (stage !== 'decision' && (!ap.remaining || stage === 'finished')) {
      this.index++;
      this.beginWindow();
    }
    return events;
  }
  serialize() {
    return encodePortableJson({
      version: 'team-1',
      membership,
      controllerVersion,
      config: this.config,
      commands: this.entries,
    });
  }
  static restore(snapshot: unknown) {
    const data = decodePortableJson(snapshot) as {
      membership: typeof membership;
      version: string;
      controllerVersion: number;
      config: TeamConfig;
      commands: Entry[];
    };
    if (
      members.some(
        (id) =>
          data.membership?.[id]?.team !== membership[id].team ||
          data.membership[id].control !== membership[id].control,
      ) ||
      data.version !== 'team-1' ||
      data.controllerVersion !== controllerVersion ||
      !Array.isArray(data.commands)
    )
      throw Error('Unsupported team snapshot');
    const battle = new TeamBattle(data.config);
    for (const command of data.commands) battle.replay(command);
    return battle;
  }
  replay(command: Entry) {
    const battle = this;
    const ticket = battle.ticket();
    if (
      Object.keys(command).some((k) => k !== 'action' && !Object.hasOwn(ticket, k)) ||
      key(command) !== key(ticket)
    )
      throw Error('Invalid team command envelope');
    // A portable diagnostic cannot install hand-picked autonomous actions.
    if (battle.active && battle.active !== 'human') {
      const r = battle.request();
      const expected = planNpc(r.observation, r.config).action;
      if (JSON.stringify(encodePortableJson(expected)) !== JSON.stringify(encodePortableJson(command.action)))
        throw Error('Unexpected autonomous command');
    }
    battle.commit(command);
  }
}
