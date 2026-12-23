import {EncounterArrival} from '../components/EncounterArrival';
import type {Launch} from '../game/battlePersistence';
import { useState } from 'react';
import KingTrial from './KingTrial';
import { reviewModel } from './guardianModels';
import { reviewCamp } from './guardianFixture';
import { fixtureAction } from './characters/questFixtures';
import { dispatch } from '../game/engine';
const options = new URLSearchParams(location.search);
// Isolated from the normal run slot. A refresh restarts this seeded review.
export default function GuardianReview() {
  const [run, set] = useState(() => reviewCamp(options));
  const [finished, finish] = useState(false);
  const [prepared,begin]=useState<Launch>();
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
              begin(undefined); finish(false);
            }}
          >
            Retry Trial
          </button>
        )}
        <button onClick={() => location.reload()}>Restart fixture</button>
      </main>
    );
  if(!prepared&&!run.battleJournal?.pending&&!run.battleJournal?.awaiting) return <EncounterArrival run={run} instant={options.has('instant')} begin={launch => begin(launch && !run.battleJournal?.retry
    ? reviewModel(launch, options.get('model'), run.chapterPlans[Math.ceil((run.round + 1) / 6)]!.kingdom!)
    : launch)}/>;
  return (
    <KingTrial prepared={prepared}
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
