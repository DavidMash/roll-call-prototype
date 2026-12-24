import { EncounterArrival } from '../components/EncounterArrival';
import type { Launch } from '../game/battlePersistence';
import { useState } from 'react';
import KingTrial from './KingTrial';
import { pressureLaunch, zones } from './pressureReview';
import { guardian } from '../game/kingdoms';
import { specialize } from './signatureReview';
import { graduatedKing, guardianLaunch } from './king';
import { streetLaunch } from './alliedTrial';
import { reviewCamp } from './guardianFixture';
import { fixtureAction } from './characters/questFixtures';
import { dispatch } from '../game/engine';
const options = new URLSearchParams(location.search);
// Isolated from the normal run slot. A refresh restarts this seeded review.
export default function GuardianReview() {
  const [initial] = useState(() => {
    try {
      const state = reviewCamp(options);
      const street = !!options.get('street');
      const launch = street ? streetLaunch(state) : guardianLaunch(state);
      const signature = options.get('signature');
      if (signature && !street) {
        const id = state.chapterPlans[Math.ceil((state.round + 1) / 6)]!.kingdom!;
        launch.offer.opponent = graduatedKing(state.seed,launch.offer.npcLevel!).opponent;
        const {hand, available} = specialize(launch, id, signature);
        const mark = options.has('mark') && available ?
          `.duel-board.opponent [data-testid="scorecard-row-${hand}"] {box-shadow: inset 3px 0 ${guardian(id).primary}}` : '';
        return { state, launch, street, mark };
      }
      const pct = Number(options.get('zone'));
      if (options.has("model") || zones.includes(pct))
        pressureLaunch(state, launch, options.get('model'), zones.includes(pct) ? pct : street || (state.rulesRevision ?? 1) < 23 ? 100 : 33);
      return { state, launch, street };
    } catch (error) {
      return String(error);
    }
  });
  return typeof initial === 'string' ? (
    <p>{initial} Check seed, Chapter, Kingdom and ally eligibility.</p>
  ) : (
    <>{initial.mark && <style>{initial.mark}</style>}<Review {...initial} /></>
  );
}
function Review({
  state,
  launch,
  street,
}: {
  state: ReturnType<typeof reviewCamp>;
  launch: Launch;
  street: boolean;
}) {
  const [run, set] = useState(state);
  const [finished, finish] = useState(false);
  const [prepared, begin] = useState<Launch | undefined>(street ? launch : undefined);
  if (finished)
    return (
      <main>
        <h1>{run.battleJournal?.receipts.at(-1)?.result.outcome.toUpperCase()}</h1>
        <p>
          {run.lives} Hearts · {run.phase}
        </p>
        {run.battleJournal?.retry && (
          <button
            onClick={() => {
              let next = run;
              for (let n = 0; n < 16; n++) {
                const action = fixtureAction(next);
                if (!action) throw Error('Missing review continuation');
                if (action.type === 'RETRY_ROUND' || action.type === 'NEXT_ROUND') break;
                next = dispatch(next, action).state;
              }
              set(next);
              begin(undefined);
              finish(false);
            }}
          >
            Retry Trial
          </button>
        )}
        <button onClick={() => location.reload()}>Restart fixture</button>
      </main>
    );
  if (!prepared && !run.battleJournal?.pending && !run.battleJournal?.awaiting)
    return (
      <EncounterArrival
        run={run}
        instant={options.has('instant')}
        prepared={run.battleJournal?.retry ? undefined : launch}
        begin={begin}
      />
    );
  return (
    <KingTrial
      prepared={prepared}
      run={run}
      instant={options.has('instant')}
      saving={false}
      commit={(r) => {
        set(r.state);
        if (r.ledgerChunk.action?.type === 'BATTLE' && r.ledgerChunk.action.op === 'ack') finish(true);
      }}
    />
  );
}
