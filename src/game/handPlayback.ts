import { projectRiveDicePlayback } from './riveDicePresentation';
import type { PlaybackSpeed } from './playback';
import type { Action, GameEvent, Resolution } from './types';

export function usesSequencedPlayback(action?: Action | null): boolean {
  return action?.type === 'PLAY' || action?.type === 'MANUAL_REROLL' || action?.type === 'ACTIVATE_LIGHTNING_STRIKE';
}

function manualRollFirst(events: GameEvent[]): GameEvent[] {
  const index = events.findIndex(event => event.type === 'DICE_REROLL_STARTED' && event.rollReason === 'manual');
  if (index <= 0) return events;
  const setup = events.slice(0, index);
  // Curtain Call scores the old face before the roll. Only move past resource bookkeeping.
  if (!setup.every(event => event.type === 'MANUAL_REROLL_STARTED'
    || event.dieType === 'flywheel' || event.flame === 'jumpStart')) return events;
  return [{ ...events[index], board: setup[0].board }, ...setup, ...events.slice(index + 1)];
}

function settledHandTallies(events: GameEvent[]): GameEvent[] {
  const firstFinal = events.findIndex(event => event.type === 'HAND_SCORE_FINALIZED');
  if (firstFinal < 0) return events;
  const presented: GameEvent[] = [];
  let gold: NonNullable<GameEvent['breakdownGold']> = [];
  for (const [index, event] of events.entries()) {
    if (event.type === 'HAND_SCORE_FINALIZED') {
      presented.push({ ...event, type: 'HAND_SCORE_BREAKDOWN', id: -event.id - 1, breakdownGold: gold }, event);
      gold = [];
    } else if (event.treasuryCredit) presented.push(event);
    else if (index < firstFinal || (event.handScore && event.type !== 'SCORE_ADDED')) {
      if (event.type === 'GOLD_ADDED' && (event.goldSource === 'golden' || event.goldSource === 'jackpot'))
        gold.push({ source: event.goldSource, amount: Number(event.amount), dieId: event.dieIds?.[0] });
    } else presented.push(event);
  }
  return presented;
}

/** Compose simultaneous cues after the renderer has expanded individual die components. */
export function projectHandPlayback(source: Resolution, animated: boolean, speed: PlaybackSpeed = 'sequenced'): Resolution {
  return { ...source, events: projectHandEvents(source.events, source.ledgerChunk.action, animated, speed) };
}

export function projectHandEvents(input: readonly GameEvent[], submitted: Action | null | undefined, animated: boolean, speed: PlaybackSpeed = 'sequenced'): GameEvent[] {
  let source = { events: [...input] };
  const action = submitted?.type;
  let scorecardHand = submitted?.type === 'PLAY' ? submitted.hand : undefined;
  if (action === 'PLAY' && speed === 'instant') source = { ...source, events: settledHandTallies(source.events) };
  if (action === 'MANUAL_REROLL' || action === 'ACTIVATE_LIGHTNING_STRIKE')
    source = { ...source, events: manualRollFirst(source.events) };
  source.events = winningFaces(source.events);
  const resolution = animated ? projectRiveDicePlayback(source) : source;
  const raw = resolution.events;
  const events: GameEvent[] = [];
  for (let i = 0; i < raw.length; i++) {
    let event = raw[i];
    const next = raw[i + 1];
    // Bank settlement may be delayed past the original score package.
    if (event.potDelta && event.board.treasury?.id === 'bank' && !event.hand) {
      const firstRight = event.board.scoreWagers.packages.find(p => p.id === event.board.treasury?.bankPackage);
      if (firstRight) event = { ...event, hand: firstRight.initiatingHand };
    }
    // Selection clears on submit. Carry the scoring Hand across the effects and rolls
    // between decisions, switching to each Free Play when its own tally begins.
    if (event.type === 'ROUND_STARTED' || event.type === 'ROUND_RETRY_STARTED' || event.type === 'SCORECARD_REFRESHED') scorecardHand = undefined;
    if (event.handScore) scorecardHand = event.handScore.hand;
    if (event.type === 'MANUAL_REROLL_STARTED') continue;
    if (event.type === 'HAND_STARTED' && next?.handScore) continue;
    if (event.type === 'GOLD_ADDED' && (event.goldSource === 'golden' || event.goldSource === 'jackpot') && next?.dieType === event.goldSource
      && next.type === 'SPECIAL_DIE_EFFECT' && next.dieIds?.[0] === event.dieIds?.[0]) {
      event = { ...next, dieGoldAward: { source: event.goldSource, amount: Number(event.amount) } };
      i++;
    } else if (event.type === 'FLAME_TRIGGERED' && next?.type === 'HAND_XMULT_CHANGED'
      && event.hand === next.hand && event.flame === next.flame) {
      event = { ...next, flameDiagnostics: event.flameDiagnostics };
      i++;
    } else if (event.type === 'HAND_SCORE_FINALIZED' && next?.type === 'SCORE_ADDED' && next.source === event.source) {
      const award: NonNullable<GameEvent['scoreAward']> = { before: event.board.score, after: next.board.score };
      let board = next.board;
      i++;
      if (raw[i + 1]?.type === 'HAND_CONSUMED') board = raw[++i].board;
      const roll = raw[i + 1];
      if (roll?.type === 'DICE_REROLL_STARTED' && (roll.rollReason === 'post_hand' || roll.rollReason === 'winning_settle')
        && roll.dieIds?.every((id, offset) => raw[i + 2 + offset]?.type === 'DIE_ROLLED' && raw[i + 2 + offset].dieIds?.includes(id))) {
        award.roll = roll;
        board = raw[++i].board;
        while (raw[i + 1]?.type === 'DIE_ROLLED') board = raw[++i].board;
      }
      event = { ...event, board, scoreAward: award,...(next.tributeTransfer && {tributeTransfer:next.tributeTransfer}) };
    } else if (event.type === 'HAND_CONSUMED') {
      // A real effect between award and consumption keeps its place. The next board carries the Used mark.
      continue;
    } else if (event.type === 'ROUND_CLEARED') {
      event = { ...event, outcomeCue: 'win' };
    } else if (event.type === 'ROUND_BUST' && event.board.bust) {
      const failed = event.board.bust;
      const board = event.failedRoundBoard ?? events.at(-1)?.board ?? event.board;
      events.push({ ...event, id: -event.id - 1, outcomeCue: 'bust', scorecardHand,
        board: { ...board, phase: 'round', score: failed.score, target: failed.target } });
    }
    if (event.board.phase !== 'round') scorecardHand = undefined;
    events.push(scorecardHand ? { ...event, scorecardHand } : event);
  }
  // Move only the presentation boundary. Use the final package snapshot so later
  // repairs, credits and rerolls cannot appear early or roll back on the next beat.
  const clear = events.findIndex(e => e.outcomeCue === 'win');
  if (clear > 0) {
    const cue = events[clear];
    let last = clear - 1;
    while (last >= 0 && !events[last].scoreAward && events[last].type !== 'SCORE_ADDED') last--;
    if (last >= 0 && events[last].board.score === cue.board.score && !cue.board.participant) {
      events.splice(clear, 1);
      events.splice(last + 1, 0, { ...cue, scorecardHand: undefined, board: {
        ...events[last].board, roundPlayCount: cue.board.roundPlayCount,
      } });
    }
  }
  // Let the winning Score land and pulse before the last contribution.
  // Preserve the cleared board, including any intervening rerolls and Free Plays.
  const win = events.findIndex(e => e.outcomeCue === 'win' && e.board.treasury?.pot);
  if (win > 0) {
    let last = win - 1;
    while (last >= 0 && (!events[last].potDelta || events[last].board.score < events[last].board.target)) last--;
    if (last >= 0) {
      const [contribution] = events.splice(last,1);
      const cleared = events[win-1].board;
      for (let i=last; i<win; i++) {
        const e = events[i];
        if (e.board.treasury) events[i] = { ...e, board: { ...e.board,
          treasury: { ...e.board.treasury, bonus: e.board.treasury.bonus - contribution.potDelta! } } };
      }
      events.splice(win,0,{ ...contribution, board: cleared });
    }
  }
  return events;
}


// Keep the authoritative settle in the journal. Only hide the closing batch,
// never an intervening roll that a later scoring package or mutation needs.
function winningFaces(events: GameEvent[]) {
  if ((events.at(-1)?.board.rulesRevision ?? 1) < 30 ||
      !events.some(e => e.type === 'ROUND_SUMMARY_SHOWN')) return events;
  let start = events.length - 1;
  while (start > 0 && events[start].type !== 'DICE_REROLL_STARTED') start--;
  if (!start || events[start].rollReason !== 'winning_settle' ||
      events.slice(start + 1).some(e => e.handScore || e.type === 'DIE_FLIPPED')) return events;
  const faces = new Map(events[start - 1].board.dice.map(d => [d.id, d.value]));
  const ids = new Set(events[start].dieIds);
  return events.flatMap((event, index) => {
    if (index < start) return [event];
    if (index === start || event.type === 'DIE_ROLLED') return [];
    const dice = event.board.dice.map(d => ids.has(d.id) ? { ...d, value: faces.get(d.id) ?? d.value } : d);
    return [{ ...event, board: { ...event.board, dice } }];
  });
}
