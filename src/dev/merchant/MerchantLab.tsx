import { useState } from 'react';
import { MerchantIntro, MerchantScreen } from '../../components/merchant/MerchantScreen';
import { dispatch } from '../../game/engine';
import { liveMerchantFixture } from './liveFixture';
export default function MerchantLab() {
  const params = new URLSearchParams(location.search);
  const [intro,setIntro] = useState(params.has('intro'));
  const round = Number(params.get('round') ?? 3),
    fixture = params.get('fixture') ?? 'normal';
  const [state, setState] = useState(() =>
    liveMerchantFixture([3, 4, 5].includes(round) ? round : 3, fixture, params.has('balance') ? 23 : undefined),
  );
  if (intro && state.merchant) return <MerchantIntro state={state} done={() => setIntro(false)}/>;
  return (
    <>
      <form>
        <label>
          Round{' '}
          <select name="round" defaultValue={round}>
            {[3, 4, 5].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <label>
          Visit{' '}
          <select name="fixture" defaultValue={fixture}>
            {[
              'normal',
              'friendly',
              'special',
              'premium',
              'poor',
              'full',
              'active',
              'pelt',
              'partial',
              'rewind',
            ].map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        </label>
        <button>Restart encounter</button>
      </form>
      {state.phase === 'merchant' ? (
        <MerchantScreen
          state={state}
          busy={false}
          submit={(action) => setState((s) => dispatch(s, action).state)}
        />
      ) : (
        <h1>
          {state.phase === 'round' ? 'Round ' + state.round + ' · Merchant visit completed' : 'Camp'} ·{' '}
          {state.gold}G
        </h1>
      )}
    </>
  );
}
