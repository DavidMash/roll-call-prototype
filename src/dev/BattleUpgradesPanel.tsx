import { useState } from 'react';
import { RichDescription } from '../components/RichDescription';
import { text, term } from '../game/richText';
import { quickenFactor, quickenRanks, noUpgrades, type BattleUpgrades } from '../game/battleUpgrades';
import { startAP, type CompetitiveBattle } from '../game/battle';

export function BattleUpgradesPanel({
  battle,
  upgrades = noUpgrades,
  base,
  apply,
}: {
  battle: CompetitiveBattle;
  upgrades?: BattleUpgrades;
  base: number;
  apply: (u: BattleUpgrades) => void;
}) {
  const [q, setQ] = useState(upgrades.quicken);
  const [f, setF] = useState(upgrades.flurry);
  const preview = new URLSearchParams(location.search).has('rewards');
  const ap = (n: number, last = false) => startAP(base, last, n).starting;
  const zone = battle.endZone;
  const active = upgrades.quicken;
  return (
    <section className="upgrade-panel">
      <details open={preview}>
        <summary>Battle Upgrades · Player</summary>
        <div className="action-grid">
          <label>
            Quicken{' '}
            <select aria-label="Quicken" value={q} onChange={(e) => setQ(Number(e.target.value))}>
              {quickenRanks.map((rank, i) => (
                <option key={rank} value={i}>
                  {rank}
                </option>
              ))}
            </select>
          </label>
          <label>
            <input type="checkbox" checked={f} onChange={(e) => setF(e.target.checked)} /> Flurry
          </label>
          <button onClick={() => apply({ quicken: q, flurry: f })}>Apply & restart</button>
        </div>
        <p>
          {ap(q)} starting AP · {ap(q, true)} Adrenaline AP · Right Hands {quickenFactor(q)}
        </p>
        <RichDescription
          copy={[
            text(q ? 'Gain ' + q + ' additional ' : 'Quicken is off. No additional '),
            term('battleAP'),
            text(' each turn in battles. '),
            term('rightHand', 'Right Hands'),
            text(' score ' + quickenFactor(q) + '. '),
            term('leftHand', 'Left Hands'),
            text(' keep their full value. '),
            term('adrenaline'),
            text(' doubles starting AP during '),
            term('lastStand'),
            text('.'),
          ]}
        />
        <RichDescription
          copy={[
            text('Flurry · Once per turn, play a positive-scoring manual Hand worth less than 10% of the '),
            term('endZone'),
            text(
              ' to gain 1 AP. ' +
                (zone <= 10n
                  ? 'No positive score qualifies.'
                  : 'Qualifying scores: 1–' + String((zone - 1n) / 10n) + '.'),
            ),
          ]}
        />
        <details open={preview}>
          <summary>Inferno Deal preview</summary>
          <div className="upgrade-cards">
            <article className="inferno-reward-card">
              <strong>
                QUICKEN {quickenRanks[q]}
                {q < 5 ? ' → ' + quickenRanks[q + 1] : ' · MAX'}
              </strong>
              {q < 5 ? (
                <>
                  <p>
                    Starting AP {ap(q)} → {ap(q + 1)}
                  </p>
                  <b>
                    Right Hands {quickenFactor(q)} → {quickenFactor(q + 1)}
                  </b>
                </>
              ) : (
                <p>Maximum level reached. Excluded from future offers.</p>
              )}
            </article>
            <article className="inferno-reward-card">
              <strong>FLURRY{f ? ' · OWNED' : ''}</strong>
              <p>
                {f
                  ? 'Already owned. Excluded from future offers.'
                  : 'Once per turn, play a Hand worth less than 10% of the End Zone to gain 1 AP. Only positive manual scores qualify.'}
              </p>
            </article>
          </div>
          <small>Preview only · Permanent battle upgrades · No Flame slot required</small>
        </details>
      </details>
      {(active > 0 || upgrades.flurry) && (
        <div className="upgrade-live">
          {active > 0 && (
            <>
              Quicken {quickenRanks[active]} · Right Hands {quickenFactor(active)}{' '}
            </>
          )}
          {upgrades.flurry && (
            <>
              {' '}
              · Flurry{' '}
              {battle.flurryTriggered ? 'triggered · +1 AP' : battle.flurryAvailable ? 'available' : 'inactive'}
            </>
          )}
        </div>
      )}
    </section>
  );
}
