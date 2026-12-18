import { clearBootlegCopies } from './contraband';
import { Resolver } from './effects';
import { applyBoardCommand, createInitialState, finishPlayerAction, validateAction } from './engine';
import { ALL_HAND_IDS, HANDS } from './hands';
import { assertDiceInventory, collectibleDieById } from './inventory';
import { normalizeItemInventory } from './items';
import { canonicalPlayPreview } from './playPreview';
import { emptySelection, normalizeBoardSelection, type Selection } from './selection';
import { boardSnapshot } from './telemetry';
import { sameParticipant, type ParticipantBoardScope, type ParticipantDieRef, type ParticipantId, type ParticipantScope } from './participantScope';
import type { Action, DiceInventory, FlameSlots, GameEvent, GameState, HandId, HandLevels, ItemInventory } from './types';
import type { RunHistoryV2Event } from './runHistoryV2';

export interface ParticipantLoadout {
  inventory: DiceInventory;
  hands: readonly HandId[];
  levels?: Partial<HandLevels>;
  gold: number;
  temper: number;
  rerolls: number;
  items?: ItemInventory;
}
export interface HumanLoadout extends ParticipantLoadout {
  flames?: FlameSlots;
  quests?: GameState['quests'];
  prey?: GameState['prey'];
}

const participantCommands = [
  'PLAY', 'MANUAL_REROLL', 'DEPLOY_TANK', 'FEED_FURNACE',
  'INVOKE_CHAMELEON', 'ACTIVATE_ITEM', 'TOGGLE_CHARGE',
  'ACTIVATE_BRIBERY', 'ACTIVATE_GREASE_THE_ENGINE', 'ACTIVATE_LIGHTNING_STRIKE', 'ACTIVATE_DARE_DEVIL', 'RESOLVE_PELT',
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
  if (human?.quests) state.quests = structuredClone(human.quests);
  if (human?.prey) state.prey = structuredClone(human.prey);
  if (human?.flames) state.flameSlots = structuredClone(human.flames);
  const resolver = new Resolver(state);
  resolver.openParticipantBoard();
  return {state, events:resolver.events};
}

/** One in-memory command stream. The two working boards never share mutable inventory or effect state. */
export class ParticipantEncounter {
  private readonly boards: Record<ParticipantId, GameState>;
  private readonly selections = {human: emptySelection(), opponent: emptySelection()};
  private readonly receipts: ParticipantReceipt[] = [];
  private sequence = 0;
  private closed = false;

  constructor(readonly id: string, seed: string, human: HumanLoadout, opponent: ParticipantLoadout, round = 1) {
    if (!Number.isSafeInteger(round) || round < 1) throw Error('Invalid encounter Round.');
    if (!id) throw Error('An encounter needs an identity.');
    const open = (participantId: ParticipantId, loadout: ParticipantLoadout) => {
      const scope = {encounterId: id, participantId, availableHands: [...loadout.hands]};
      const {state, events} = openBoard(seed, round, this.sequence, scope, loadout, participantId === 'human' ? human : undefined);
      this.receipts.push({encounterId: id, participantId, sequence: this.sequence++, action: null, events, history: state.historyV2.splice(0)});
      return state;
    };
    this.boards = {human: open('human', human), opponent: open('opponent', opponent)};
  }

  get nextSequence() { return this.sequence; }
  get journal(): readonly ParticipantReceipt[] { return structuredClone(this.receipts); }

  /** End temporary board ownership without running any ordinary Round settlement. */
  close(): void {
    if (this.closed) return;
    for (const board of Object.values(this.boards)) clearBootlegCopies(board.diceInventory);
    this.closed = true;
  }

  private lookup(scope: ParticipantScope): GameState | undefined {
    return scope?.encounterId === this.id && Object.hasOwn(this.boards, scope.participantId)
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

  preview(scope: ParticipantScope, hand: HandId, dice: readonly ParticipantDieRef[]) {
    const board = this.lookup(scope);
    if (this.closed) throw Error('Encounter is closed.');
    if (!board || dice.some(ref => !sameParticipant(scope, ref))) throw Error('Invalid participant reference.');
    const dieIds = dice.map(ref => ref.dieId);
    const error = validateAction(board, {type: 'PLAY', hand, dieIds});
    if (error) throw Error(error);
    return canonicalPlayPreview(board, hand, dieIds);
  }

  /** The submitting surface and its captured command must refer to the same actor and revision. */
  validate(scope: ParticipantScope, command: ParticipantCommand): string | null {
    const current = this.lookup(scope);
    if (this.closed) return 'Encounter is closed.';
    if (!current || !sameParticipant(scope, command)) return 'Invalid participant reference.';
    if (command.expectedSequence !== this.sequence) return 'Stale participant command.';
    const action = command.action;
    if (!action || !participantCommands.includes(action.type)) return 'Unavailable participant action.';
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
      const next = structuredClone(this.boards[actor]);
      next.nextActionId = this.sequence;
      const resolver = new Resolver(next);
      if (action.type === 'RESOLVE_PELT' && actor === 'human') resolver.resolvePelt(action);
      else if (!applyBoardCommand(resolver, action)) return {error: 'Unavailable participant action.', events: []};
      if (actor === 'human') finishPlayerAction(resolver);
      assertDiceInventory(next.diceInventory, next.encounterDice);
      const result = {events: structuredClone(resolver.events)};
      const receipt = {encounterId: this.id, participantId: actor, sequence: this.sequence,
        action, events: resolver.events, history: next.historyV2.splice(0)};

      this.boards[actor] = next;
      this.selections[actor] = emptySelection();
      this.receipts.push(receipt);
      this.sequence++;
      return result;
    } catch (cause) {
      return {error: cause instanceof Error ? cause.message : 'Participant action failed.', events: []};
    }
  }
}
