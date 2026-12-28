import { useEffect, useRef } from 'react';
import type { GameState, Action } from '../game/types';
import { questCommand, type Quest } from '../game/quests';
import { chapterNumberForRound, chapterRoundForRound } from '../game/chapters';
import { visitors } from '../dev/camp/visitor';
import { CharacterStage } from './characters/CharacterStage';
import { guardIntroSkip } from './characters/EncounterIntro';
import type { CurrencyTransferController } from './CurrencyTransfers';

export function business(run: GameState, q?: Quest) {
  if (
    run.rulesRevision !== 29 ||
    chapterRoundForRound(run.round) !== 5 ||
    q?.chapter !== chapterNumberForRound(run.round) ||
    !q.arrival ||
    q.continuation !== 'postRound'
  )
    return;
  const id = visitors.find((v) => v === q.character);
  if (!id) return;
  const lines = {
    caravan: 'What made it through?',
    cartel: 'Let’s see the shipment.',
    hunter: 'How was the hunt?',
    collector: 'Show me what you found.',
    pilgrim: q.failure ? 'I still need more practice.' : 'Count on me in the Final Trial!',
    hexer: q.failure ? "I see you've misplaced my gift." : 'And how have you two been getting along?',
  };
  return { id, line: lines[id] };
}

// The illustrated arrival already ran before settlement. Keep the same journal barrier.
export function EnterCamp({
  gate,
  submit,
}: {
  gate: { visitId: number } | { lesson: Quest };
  submit: (a: Action) => boolean;
}) {
  const sent = useRef(false);
  useEffect(() => {
    if (!sent.current)
      sent.current = submit(
        'lesson' in gate
          ? questCommand(gate.lesson, 'ACK_LESSON')
          : { type: 'ACK_CAMP', visitId: gate.visitId },
      );
  }, [gate, submit]);
  return null;
}

export type Farewell = NonNullable<ReturnType<typeof business>> & { run: string; gold: number };
export function Departure({
  payment,
  controller,
  done,
  fast,
}: {
  payment: Farewell;
  controller: CurrencyTransferController;
  done: () => void;
  fast: boolean;
}) {
  const art = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = art.current!;
    const rate = fast ? 0.42 : 1;
    let fade: Animation | undefined;
    function finish() {
      if (controller.getSnapshot().active || fade) return;
      fade = node.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180 * rate, fill: 'forwards' });
      fade.onfinish = done;
    }

    const off = controller.subscribe(finish);
    finish();
    return () => {
      off();
      fade?.cancel();
    };
  }, [controller, payment, done, fast]);
  return (
    <div ref={art} className="camp-farewell" role="status">
      <CharacterStage id={payment.id} pose="idle">
        {payment.gold > 0 && <strong data-quest-payment="">+{payment.gold} Gold</strong>}
        <button
          autoFocus
          onKeyDown={(e) => {
            if (e.repeat) e.preventDefault();
          }}
          onClick={(e) => {
            guardIntroSkip(e.detail ? { x: e.clientX, y: e.clientY } : 'key');
            done();
          }}
        >
          SKIP
        </button>
      </CharacterStage>
    </div>
  );
}
