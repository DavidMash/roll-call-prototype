import { cleanupTemporaryBossFaces } from './bosses';
import { placeFlameInstance, recalculateMaxCharge } from './flames';
import { livesAfterLoss } from './config';
import { clearBootlegCopies } from './contraband';
import { Resolver } from './effects';
import { applyBoardCommand, createInitialState, finishPlayerAction, validateAction } from './engine';
import { ALL_HAND_IDS, HANDS } from './hands';
import { assertDiceInventory, collectibleDieById } from './inventory';
import { normalizeItemInventory, removeItem } from './items';
import { canonicalPlayPreview } from './playPreview';
import { emptySelection, normalizeBoardSelection, type Selection } from './selection';
import { boardSnapshot } from './telemetry';
import { membership, sameParticipant, type ParticipantBoardScope, type ParticipantDieRef, type MemberId, type ParticipantScope } from './participantScope';
import type { Action, DiceInventory, FlameSlots, GameEvent, GameState, HandId, HandLevels, ItemInventory } from './types';
import type { RunHistoryV2Event } from './runHistoryV2';

export interface ParticipantLoadout {
  reviewPair?: boolean;
  npcPower?: import('./participantScope').NpcPower;
  /** Presentation metadata captured with the opponent. Scoring uses levels alone. */
  signature?: { kingdom: import('./kingdoms').KingdomId; hand: HandId };
  inventory: DiceInventory;
  hands: readonly HandId[];
  levels?: Partial<HandLevels>;
  gold: number;
  temper: number;
  rerolls: number;
  items?: ItemInventory;
  initialScore?: bigint;
  usedHands?: HandId[];
}
export interface HumanLoadout extends ParticipantLoadout {
  /** Immutable replay origin. Only the participant transaction may edit the working run. */
  origin?: { runId: string; state: GameState; additional: boolean; campClosed?:boolean; trial?: import('./kingdoms').GuardianTrial };
  precedingShopDiePurchase?: boolean;
  upgrades?: import('./battleUpgrades').BattleUpgrades;
  lives?: number;
  flames?: FlameSlots;
  quests?: GameState['quests'];
  prey?: GameState['prey'];
}

const participantCommands = [
  'UNLOCK_WARDEN_DIE',
  'PLAY', 'MANUAL_REROLL', 'DEPLOY_TANK', 'FEED_FURNACE',
  'INVOKE_CHAMELEON', 'ACTIVATE_ITEM', 'TOGGLE_CHARGE',
  'TOGGLE_ALL_IN', 'ACCEPT_DOUBLE_OR_NOTHING', 'DECLINE_DOUBLE_OR_NOTHING',
  'ACTIVATE_BURN_IT_DOWN', 'ACTIVATE_BRIBERY', 'ACTIVATE_GREASE_THE_ENGINE', 'ACTIVATE_LIGHTNING_STRIKE', 'ACTIVATE_DARE_DEVIL', 'RESOLVE_PELT',
] as const satisfies readonly Action['type'][];
export type ParticipantAction = Extract<Action, {type: typeof participantCommands[number]}>;

/** Every numeric asset ID in a command belongs to this envelope's participant. */
export interface ParticipantCommand extends ParticipantScope {
  expectedSequence: number;
  action: ParticipantAction;
}

interface ParticipantReceipt extends ParticipantScope {
  sequence: number;
  action: ParticipantAction | null;
  events: GameEvent[];
  history: RunHistoryV2Event[];
}

function openBoard(seed: string, round: number, sequence: number, scope: ParticipantBoardScope, loadout: ParticipantLoadout, human?: HumanLoadout) {
  if (!loadout.hands.length || new Set(loadout.hands).size !== loadout.hands.length
    || loadout.hands.some(hand => !ALL_HAND_IDS.includes(hand))) throw Error('Invalid participant scorecard.');
  for (const amount of [loadout.gold, loadout.temper, loadout.rerolls])
    if (!Number.isSafeInteger(amount) || amount < 0) throw Error('Invalid participant resource.');
  if (human?.origin) {
    const state = structuredClone(human.origin.state);
    state.participant = { ...scope, ...(human.origin.additional && { additional: true }) };
    const resolver = new Resolver(state);
    if (!human.origin.additional && !human.origin.campClosed && state.shop?.visitId) {
      resolver.emitV2({ kind: 'shop_visit_completed', shopVisitId: state.shop.visitId,
        stage: state.shop.stage!, progression: state.bust ? 'retry_round' : 'next_round' });
    }
    state.round = round;
    resolver.startRound(!!state.bust, 'forward', human.origin.trial);
    return { state, events: resolver.events };
  }
  const state = createInitialState(seed);
  state.participant = scope;
  state.round = round;
  state.nextActionId = sequence;
  state.diceInventory = structuredClone(loadout.inventory);
  assertDiceInventory(state.diceInventory, []);
  state.gold = loadout.gold;
  state.temper = loadout.temper;
  state.manualRerollsRemaining = loadout.rerolls;
  for (const [hand, level] of Object.entries(loadout.levels ?? {})) {
    if (!Object.hasOwn(HANDS, hand) || typeof level !== 'number' || !Number.isSafeInteger(level) || level < 1)
      throw Error('Invalid participant Hand training.');
    state.handLevels[hand] = level;
  }
  if (loadout.items) state.itemInventory = normalizeItemInventory(loadout.items);
  if (human?.precedingShopDiePurchase === true) state.precedingShopDiePurchase = true;
  if (human?.quests) state.quests = structuredClone(human.quests);
  if (human?.prey) state.prey = structuredClone(human.prey);
  if (import.meta.env?.DEV && scope.encounterId.startsWith('power-lab/') && scope.npcPower && loadout.reviewPair) placeFlameInstance(state, 'missingPair', 100);
  if (human?.flames) {
    state.flameSlots = structuredClone(human.flames);
    if(scope.referenceGoal) recalculateMaxCharge(state);
  }
  if (loadout.initialScore !== undefined) {
    if (typeof loadout.initialScore !== 'bigint' || loadout.initialScore < 0n) throw Error('Invalid starting score.');
    state.score = loadout.initialScore;
  }
  if (loadout.usedHands) {
    if (loadout.usedHands.some(h => !loadout.hands.includes(h))) throw Error('Invalid used Hand.');
    state.consumed = [...new Set(loadout.usedHands)];
    state.scorecardCycleConsumed = [...state.consumed];
  }
  if (human?.lives !== undefined) {
    if (!Number.isSafeInteger(human.lives) || human.lives < 1) throw Error('Invalid starting Lives.');
    state.lives = state.roundStartLives = human.lives;
  }
  const resolver = new Resolver(state);
  resolver.openParticipantBoard();
  return {state, events:resolver.events};
}

/** One in-memory command stream. The working boards never share mutable inventory or effect state. */
export class ParticipantEncounter {
  private readonly boards: Record<'human'|'opponent', GameState> & {ally?:GameState};
  private readonly selections = {ally:emptySelection(), human: emptySelection(), opponent: emptySelection()};
  private readonly receipts: ParticipantReceipt[] = [];
  private sequence = 0;
  private closed = false;
  private readonly integrated: boolean;

  constructor(readonly id: string, seed: string, human: HumanLoadout, opponent: ParticipantLoadout, round = 1, referenceGoal?: bigint, ally?: ParticipantLoadout, readonly attempt?: string) {
    this.integrated = !!human.origin;
    if (!Number.isSafeInteger(round) || round < 1) throw Error('Invalid encounter Round.');
    if (!id) throw Error('An encounter needs an identity.');
    const open = (participantId: MemberId, loadout: ParticipantLoadout) => {
      const scope = {encounterId: id, participantId,
        ...(participantId !== 'human' && loadout.npcPower && (((human.origin?.state.rulesRevision ?? 1) >= 34 && round > 6) || (import.meta.env?.DEV && id.startsWith('power-lab/'))) && {npcPower:loadout.npcPower}), ...(attempt && {attempt}),
        ...(referenceGoal && participantId === 'human' && human.upgrades?.quicken && {quicken: human.upgrades.quicken}),
        ...(referenceGoal !== undefined && {referenceGoal}), availableHands: [...loadout.hands]};
      const {state, events} = openBoard(seed, round, this.sequence, scope, loadout, participantId === 'human' ? human : undefined);
      this.receipts.push({encounterId: id, participantId, ...(attempt && {attempt}), sequence: this.sequence++, action: null, events, history: state.historyV2.splice(0)});
      return state;
    };
    this.boards = {human: open('human', human), opponent: open('opponent', opponent),
      ...(ally && { ally: open('ally', ally) })};
    const origin = human.origin;
    if (origin?.additional && (origin.state.rulesRevision ?? 1) >= 30 && origin.state.shop?.road === 'hexer')
      this.boards.opponent.participant!.hexer = {available:this.boards.human.gold, stolen:0, refund:0, charges:[]};
    // Opening rolls can already contain genuine Free Plays.
    for(const pkg of this.boards.human.scoreWagers.packages)
      if(pkg.tribute) this.boards.opponent.score+=pkg.tribute;
  }

  // The local score which ties the other team. May be negative.
  peerThreshold(id: MemberId) {
    let threshold = 0n;
    for (const peer of Object.keys(this.boards) as MemberId[]) {
      if (peer === id) continue;
      const score = this.boards[peer]!.score;
      threshold += membership[id].team === membership[peer].team ? -score : score;
    }
    return threshold;
  }

  syncHumanPressure(zone: bigint, exhausted: boolean, stand: boolean) {
    const peer = this.peerThreshold('human');
    this.setHumanPressure({
      exhausted, target: exhausted ? peer : peer + zone,
      ...(stand && { recoveryFloor: peer - zone + 1n }),
    });
  }

  get nextSequence() { return this.sequence; }
  setHumanPressure(pressure: NonNullable<ParticipantBoardScope['pressure']>) {
    const state = this.boards.human;
    if (state.boss?.type==='caller' || state.boss?.type==='marathon' || state.flameSlots.some(f => f && ['allIn','doubleOrNothing','fullOfGrace'].includes(f.type)))
      state.participant = { ...state.participant!, pressure };
  }

  projectAcceptance() {
    const copy = structuredClone(this.boards.human);
    const resolver = new Resolver(copy);
    resolver.acceptDoubleOrNothing();
    finishPlayerAction(resolver);
    return {tributeDelta:resolver.tributeDelta,board:boardSnapshot(copy), recovery:(id:number)=>this.afterItem(copy,id)};
  }
  get journal(): readonly ParticipantReceipt[] { return structuredClone(this.receipts); }

  get eventSummary() {
    return this.receipts.map(receipt => ({
      sequence: receipt.sequence, owner: receipt.participantId, action: receipt.action?.type ?? 'OPEN',
      events: receipt.events.map(event => ({type:event.type, dice:event.dieIds?.slice()})),
    }));
  }
  score(scope:ParticipantScope):bigint {
    const board=this.lookup(scope);
    if(!board) throw Error('Unknown participant.');
    return board.score;
  }

  /** End temporary board ownership without running any ordinary Round settlement. */
  close(lifeCost:0|1|2 = 0, restoreGold = false): void {
    if (this.closed) return;
    const account=this.boards.opponent.participant?.hexer;
    if (account && restoreGold) {
      account.refund=account.stolen;
      this.boards.human.gold+=account.refund;
    }
    for (const board of Object.values(this.boards)) {
      if (board.participant?.referenceGoal) {
        // Keep the final visible tray even if removing a borrowed face shrinks a permanent Die.
        board.dice = structuredClone(board.dice);
        for (const item of board.itemInventory.slots) {
          if (item?.state === 'active' && (item.type === 'hotIron' || item.type === 'littleInferno')) removeItem(board,item.id);
        }
      }
      clearBootlegCopies(board.diceInventory);
    }
    this.boards.human.lives = livesAfterLoss(this.boards.human.lives,lifeCost);
    this.selections.human=emptySelection();
    this.selections.ally=emptySelection();
    this.selections.opponent=emptySelection();
    this.closed = true;
  }

  completedHumanRun() {
    if (!this.closed || !this.integrated) throw Error('No completed run battle.');
    const state = structuredClone(this.boards.human);
    state.historyV2 = structuredClone(this.receipts.filter(r => r.participantId === 'human').flatMap(r => r.history));
    if(state.boss?.type==='snakeEyes'||state.boss?.type==='infected'){
      cleanupTemporaryBossFaces(state.dice);
      cleanupTemporaryBossFaces(Object.values(state.diceInventory.instances));
    }
    delete state.participant;
    if (state.roundCheckpoint) delete state.roundCheckpoint.board.participant;
    return state;
  }

  private lookup(scope: ParticipantScope): GameState | undefined {
    return scope?.encounterId === this.id && scope.attempt === this.attempt && Object.hasOwn(this.boards, scope.participantId)
      ? this.boards[scope.participantId] : undefined;
  }

  inspect(scope: ParticipantScope) {
    const board = this.lookup(scope);
    if (!board) throw Error('Unknown participant.');
    return {board: boardSnapshot(board), inventory: structuredClone(board.diceInventory),
      quests: structuredClone(board.quests), selection: structuredClone(this.selections[scope.participantId])};
  }

  die(ref: ParticipantDieRef) {
    const board = this.lookup(ref);
    return board ? structuredClone(collectibleDieById(board, ref.dieId)) : undefined;
  }

  select(scope: ParticipantScope, selection: Selection) {
    const board = this.lookup(scope);
    if (!board) throw Error('Unknown participant.');
    if (this.closed) throw Error('Encounter is closed.');
    this.selections[scope.participantId] = normalizeBoardSelection(board, structuredClone(selection));
  }

  preview(scope: ParticipantScope, hand: HandId, dice: readonly ParticipantDieRef[],
    qualificationClaims?:Extract<ParticipantAction,{type:'PLAY'}>['qualificationClaims'], decisionMs = 0) {
    const board = this.lookup(scope);
    if (this.closed) throw Error('Encounter is closed.');
    if (!board || dice.some(ref => !sameParticipant(scope, ref))) throw Error('Invalid participant reference.');
    const dieIds = dice.map(ref => ref.dieId);
    const error = validateAction(board, {type: 'PLAY', hand, dieIds,qualificationClaims});
    if (error) throw Error(error);
    const preview = canonicalPlayPreview(board, hand, dieIds, decisionMs, qualificationClaims);
    const pressure = board.participant?.pressure;
    const tribute=board.boss?.type==='marathon' && board.boss.share && !board.bossSilenced ? preview.score/10n : 0n;
    const grossScore=preview.score;
    const net=grossScore-tribute;
    const wager = board.scoreWagers.allInArmed && pressure ? {
      needed: pressure.target > board.score ? pressure.target - board.score : 0n,
      meetsTarget: board.score + net - tribute >= pressure.target,
      // The normal preview excludes downstream Free Plays and unresolved rolls.
      uncertain: board.dice.some(d => d.owner !== 'player' || d.effects.some(e => e.type !== 'basic')) ||
        board.flameSlots.some(f => f && f.type !== 'allIn') || board.itemInventory.slots.some(Boolean),
    } : undefined;
    const caller=board.boss?.type==='caller' && !board.bossSilenced ? board.boss : undefined;
    const provisional=wager?.meetsTarget===false && !wager.uncertain ? 0n : net;
    const total=board.score+provisional;
    const penalty=caller && caller.playsRemaining<=1 && caller.calledHand!==hand && pressure && total<pressure.target ? total/2n : 0n;
    return { ...preview, score:net, grossScore, tribute, penalty, movement:provisional-(provisional?tribute:0n)-penalty, wager };
  }

  /** Only deterministic recovery Items are projected. This copy never enters the journal. */
  projectRecovery(scope: ParticipantScope, itemId: number) {
    return this.afterItem(this.lookup(scope), itemId);
  }
  private afterItem(state:GameState | undefined, itemId:number) {
    if (!state || !state.itemInventory.slots.some(i=>i?.id===itemId && ['rewinder','refreshment','emergencyPack'].includes(i.type))
      || validateAction(state,{type:'ACTIVATE_ITEM',itemId})) return null;
    const copy=structuredClone(state);
    new Resolver(copy).activateItem(itemId);
    return boardSnapshot(copy);
  }

  /** The submitting surface and its captured command must refer to the same actor and revision. */
  validate(scope: ParticipantScope, command: ParticipantCommand): string | null {
    const current = this.lookup(scope);
    if (this.closed) return 'Encounter is closed.';
    if (!current || !sameParticipant(scope, command)) return 'Invalid participant reference.';
    if (command.expectedSequence !== this.sequence) return 'Stale participant command.';
    const action = command.action;
    if (!action || !participantCommands.includes(action.type)) return 'Unavailable participant action.';
    if (['TOGGLE_ALL_IN','ACCEPT_DOUBLE_OR_NOTHING','DECLINE_DOUBLE_OR_NOTHING'].includes(action.type) &&
        (scope.participantId !== 'human' || !current.participant?.pressure)) return 'Requires a human competitive wager.';
    if (action.type === 'ACTIVATE_BURN_IT_DOWN' && !current.participant?.referenceGoal) return 'Requires a battle Reference Goal.';
    if (action.type === 'ACTIVATE_ITEM' && current.participant?.referenceGoal && scope.participantId !== 'human') return 'Opponent Items are unavailable.';
    try {
      return validateAction(current, action);
    } catch {
      return 'Invalid participant command.';
    }
  }

  submit(scope: ParticipantScope, command: ParticipantCommand): {error?: string; events: readonly GameEvent[]} {
    const error = this.validate(scope, command);
    if (error) return {error, events:[]};
    const actor = scope.participantId;
    try {
      const action = structuredClone(command.action);
      // Peer state, the encounter log and the ordinary run are outside this transaction.
      const next = structuredClone(this.boards[actor]!);
      if (actor === 'human' && this.integrated) next.nextActionId++;
      else next.nextActionId = this.sequence;
      const resolver = new Resolver(next);
      if (next.participant?.referenceGoal) resolver.opposingScore = this.peerThreshold(actor);
      if (action.type === 'RESOLVE_PELT' && actor === 'human') resolver.resolvePelt(action);
      else if (!applyBoardCommand(resolver, action)) return {error: 'Unavailable participant action.', events: []};
      if (actor === 'human') finishPlayerAction(resolver);
      assertDiceInventory(next.diceInventory, next.encounterDice);
      const result = {events: structuredClone(resolver.events)};
      const receipt = {encounterId: this.id, participantId: actor, ...(this.attempt && {attempt:this.attempt}), sequence: this.sequence,
        action, events: resolver.events, history: next.historyV2.splice(0)};

      if (actor==='human' && resolver.tributeDelta) this.boards.opponent.score += resolver.tributeDelta;
      // Publish both wallets only after the whole chain (including Free Plays) validates.
      const previous=this.boards.opponent.participant?.hexer;
      if (previous && actor==='opponent') this.boards.human.gold-=next.participant!.hexer!.stolen-previous.stolen;
      this.boards[actor] = next;
      if (previous) this.boards.opponent.participant!.hexer!.available=this.boards.human.gold;
      this.selections[actor] = emptySelection();
      this.receipts.push(receipt);
      this.sequence++;
      return result;
    } catch (cause) {
      return {error: cause instanceof Error ? cause.message : 'Participant action failed.', events: []};
    }
  }
}
