import { projectRiveDicePlayback } from './riveDicePresentation';
import type { GameEvent, Resolution } from './types';

/** Compose simultaneous cues after the renderer has expanded individual die components. */
export function projectHandPlayback(source: Resolution, animated: boolean): Resolution {
  const resolution = animated ? projectRiveDicePlayback(source) : source;
  const raw = resolution.events;
  const events: GameEvent[] = [];
  let opening: GameEvent | undefined;
  for (let i = 0; i < raw.length; i++) {
    let event = raw[i];
    const next = raw[i + 1];
    if (event.type === 'HAND_STARTED' && next?.handScore) {
      opening = event;
      continue;
    }
    if (event.type === 'GOLD_ADDED' && event.goldSource === 'golden' && next?.dieType === 'golden'
      && next.type === 'SPECIAL_DIE_EFFECT' && next.dieIds?.[0] === event.dieIds?.[0]) {
      event = { ...next, goldenAward: Number(event.amount) };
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
      event = { ...event, board, scoreAward: award };
    } else if (event.type === 'HAND_CONSUMED') {
      // A real effect between award and consumption keeps its place. The next board carries the Used mark.
      continue;
    } else if (event.type === 'ROUND_CLEARED') {
      event = { ...event, outcomeCue: 'win' };
    } else if (event.type === 'ROUND_BUST' && event.board.bust) {
      const failed = event.board.bust;
      const board = event.failedRoundBoard ?? events.at(-1)?.board ?? event.board;
      events.push({ ...event, id: -event.id - 1, outcomeCue: 'bust',
        board: { ...board, phase: 'round', score: failed.score, target: failed.target } });
    }
    if (opening) {
      event = { ...event, handOpening: opening.hand };
      opening = undefined;
    }
    events.push(event);
  }
  return { ...resolution, events };
}

