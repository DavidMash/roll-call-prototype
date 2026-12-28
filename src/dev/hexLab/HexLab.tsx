import { useState, useEffect, useMemo } from 'react';
import { EncounterIntro } from '../../components/characters/EncounterIntro';
import { CharacterEyes } from '../../components/characters/CharacterEyes';
import { CollectibleDieVisual } from '../../components/CollectibleDieVisual';
import {
  CurrencyTransferController,
  CurrencyTransferLayer,
  CurrencyTransferProvider,
  useCurrencyPresentation,
  useCurrencyPlaybackActive,
} from '../../components/CurrencyTransfers';
import { SPECIAL_DICE, CURSED_EFFECT_TYPES } from '../../game/specialDice';
import { dieSummary } from '../../game/effectDescriptions';
import { availableRanks } from '../../game/dice';
import { characters } from '../../game/characters';
import { Duel, defaults, models, builds, funding } from './model';
import { cards } from './catalog';
import '../guardian.css';
import './hex.css';
const query = new URLSearchParams(location.search);
const lists: Record<string, string[]> = {
  model: models,
  build: builds,
  fund: funding,
  curse: CURSED_EFFECT_TYPES,
  card: Object.keys(cards),
  speed: ['Standard', 'Accelerated', 'Instant'],
};
const pick = (k: string, v: string) => (lists[k].includes(query.get(k) ?? '') ? query.get(k)! : v);
const o = {
  ...defaults,
  model: pick('model', 'E'),
  build: pick('build', 'balanced'),
  fund: pick('fund', 'G0'),
  curse: pick('curse', 'greedy'),
  card: pick('card', 'crown'),
  ch: Math.min(20, Math.max(3, parseInt(query.get('ch') ?? '') || 5)),
  gold: Math.min(10000, Math.max(0, parseInt(query.get('gold') ?? '20') || 0)),
  seed: query.get('seed') || 'coal',
};
const speed = pick('speed', 'Standard'),
  instant = speed === 'Instant',
  fast = speed === 'Accelerated',
  still = query.has('still') || matchMedia('(prefers-reduced-motion: reduce)').matches;
export default function HexLab() {
  const [controller] = useState(() => new CurrencyTransferController(o.gold, 0));
  useEffect(() => () => controller.cancelAndSnap(o.gold, 0), [controller]);
  return (
    <CurrencyTransferProvider controller={controller}>
      <Table coins={controller} />
      <CurrencyTransferLayer />
    </CurrencyTransferProvider>
  );
}
function Table({ coins }: { coins: CurrencyTransferController }) {
  const [d] = useState(() => new Duel(o)),
    b = d.b;
  const [intro, setIntro] = useState(
    !query.has('skip') && !instant && !['Guardian', 'Enforcer'].includes(o.model),
  );
  const [auto, setAuto] = useState(query.has('auto'));
  const [last, setLast] = useState({
    label: 'Choose a Hand or run the policy',
    detail: '',
    breakdown: '',
    ids: [] as number[],
  });
  const [inspect, setInspect] = useState({ side: 'opponent' as 'human' | 'opponent', id: 0 });
  const busy = useCurrencyPlaybackActive(),
    seq = b.sequence;
  const choices = useMemo(() => d.choices(), [d, seq]);
  const h = b.inspect('human'),
    n = b.inspect('opponent'),
    gold = useCurrencyPresentation('gold', h.board.gold);
  const die = (inspect.side === 'human' ? h : n).inventory.instances[inspect.id];
  const name =
    o.model === 'Guardian' ? 'KING HORATIO' : o.model === 'Enforcer' ? 'THE ENFORCER' : 'THE HEXER';
  function act(i: number) {
    if (seq !== b.sequence || busy || b.result) return;
    const r = d.step(choices[i]);
    const wallet = b.inspect('human').board.gold;
    const ids = r.bites.map((x) => x.id);
    const refund = d.returned && wallet > h.board.gold - r.paid ? d.returned : 0;
    const transfer = r.paid || refund;
    coins.cancelAndSnap(h.board.gold, 0);
    if (transfer && !instant && !still) {
      const plans = r.paid
        ? r.bites.map((x) => ({
            currency: 'gold' as const,
            direction: 'spend' as const,
            amount: x.amount,
            sourceName: 'greedy',
            destination: { selector: '#enemy' + x.id },
          }))
        : [];
      if (refund)
        coins['schedule'](
          [
            {
              currency: 'gold',
              direction: 'gain',
              amount: refund,
              sourceName: 'refund',
              source: { selector: '#enemy0' },
            },
          ],
          wallet,
          0,
          fast ? 0.45 : 1,
        );
      else coins['schedule'](plans, wallet, 0, fast ? 0.45 : 1);
    } else coins.cancelAndSnap(wallet, 0);
    const move = r.events
      .filter((e) => e.type === 'HAND_SCORE_FINALIZED')
      .map((e) => String(e.amount))
      .join(' + ');
    const who = r.actor === 'human' ? 'You' : name;
    const verb = r.action.type === 'PLAY' ? r.action.hand : r.action.type.replaceAll('_', ' ');
    setLast({
      label: refund
        ? 'Victory · +' + refund + ' Gold returned'
        : r.paid
          ? 'Greedy · −' + r.paid + ' Gold → ' + ids.map((id) => 'D' + (id + 1)).join(' / ')
          : who + ' · ' + verb,
      breakdown: r.events
        .filter((e) => e.resolvedDiePips)
        .map(
          (e) =>
            'D' +
            (e.resolvedDiePips!.dieId + 1) +
            ' ×' +
            e.resolvedDiePips!.occurrenceIds.length +
            ' = ' +
            e.amount,
        )
        .join('   '),
      detail:
        (r.paid ? verb + ' · ' : '') +
        (move ? move + ' points' : '') +
        (r.events.some((e) => e.effectCause === 'greedy_shared_spend') ? ' · Furnace fed' : ''),
      ids: r.actor === 'opponent' ? ids : [],
    });
  }
  useEffect(() => {
    if (intro || busy || b.result || (!auto && b.active === 'human')) return;
    const id = setTimeout(() => act(0), instant ? 0 : fast ? 290 : 780);
    return () => clearTimeout(id);
  }, [intro, busy, auto, seq]);
  if (intro)
    return (
      <EncounterIntro
        accent={characters.hexer[2]}
        name="THE HEXER"
        line="You don't seem very fond of my dice. Well, let me show you just how powerful they can be!"
        artwork={<CharacterEyes character="hexer" />}
        done={() => setIntro(false)}
        accelerated={fast}
      />
    );
  function row(side: 'human' | 'opponent') {
    const x = side === 'human' ? h : n;
    return (
      <div className="hxrow">
        {x.board.dice.map((v, i) => {
          const u = x.inventory.instances[v.id];
          return (
            <button
              key={v.id}
              id={side === 'opponent' ? 'enemy' + v.id : undefined}
              data-lit={side === 'opponent' && last.ids.includes(v.id)}
              aria-pressed={inspect.side === side && inspect.id === v.id}
              onClick={() => setInspect({ side, id: v.id })}
            >
              <CollectibleDieVisual die={u} />
              <small>D{i + 1}</small>
            </button>
          );
        })}
      </div>
    );
  }
  return (
    <main className="hx">
      <section>
        <header>
          <span>
            CH {o.ch} / {o.model} · {o.fund}
          </span>
          <span>
            TURN {b.turn} · ZONE {String(b.endZone)}
          </span>
        </header>
        <h2>
          {name} <strong>{String(n.board.score)}</strong>
        </h2>
        {row('opponent')}
        <article aria-live="polite">
          <b>{last.label}</b>
          <br />
          {busy ? 'Gold in transit' : last.detail || ' '}
          {!busy && last.breakdown && (
            <div>
              <small>PIPS · {last.breakdown}</small>
            </div>
          )}
        </article>
        <h2>
          YOU <span data-testid="stat-gold">{gold} GOLD</span> <strong>{String(h.board.score)}</strong>
        </h2>
        {row('human')}
        <p>
          {b.result
            ? b.result.outcome.toUpperCase() + ' / ' + b.result.reason
            : b.active.toUpperCase() + (b.lastStand ? ' · LAST STAND' : '')}{' '}
          · Taken {d.stolen} / Returned {d.returned}
        </p>
        <nav>
          <button onClick={() => location.reload()}>Restart</button>
          <button disabled={!!b.result} onClick={() => setAuto(!auto)}>
            {auto ? 'Pause policy' : 'Auto play'}
          </button>
        </nav>
        {!auto && b.active === 'human' && !b.result && (
          <details open={!query.has('sheet')}>
            <summary>Legal plays</summary>
            <nav>
              {choices.map((p, i) => (
                <button key={i} disabled={busy} onClick={() => act(i)}>
                  {p.type === 'PLAY' ? p.hand + ' ' + p.dieIds.map((id) => id + 1).join('·') : p.type}
                </button>
              ))}
            </nav>
          </details>
        )}
        <aside>
          <small>
            {inspect.side.toUpperCase()} / D{inspect.id + 1} · RANKS {availableRanks(die).join(' ')}
          </small>
          <h3>
            {die.effects.map((e) => SPECIAL_DICE[e.type].name + ' ' + e.level).join(' + ') || 'Basic I'}
          </h3>
          {o.model === 'Card' && inspect.side === 'opponent' && inspect.id === 0
            ? cards[o.card].note
            : die.effects.map((e) => <div key={e.type}>{dieSummary(e.type, e.level, 29, die.effects.some(x=>x.type==='pandora'))}</div>)}
        </aside>
        <details>
          <summary>Opponent Scorecard · {n.board.gold} Gold</summary>
          {d.spec.config.opponent.hands
            .map((k) => k + ' ' + (d.spec.config.opponent.levels?.[k] ?? 1))
            .join(' / ')}
        </details>
        <details open={!query.has('sheet') && !query.has('auto')}>
          <summary>Experiment settings</summary>
          <form>
            {Object.entries(lists).map(([k, list]) => (
              <label key={k}>
                {k}
                <select
                  name={k}
                  defaultValue={query.get(k) ?? ({ ...o, speed } as Record<string, string | number>)[k]}
                >
                  {list.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
            ))}
            {(['ch', 'gold', 'seed'] as const).map((k) => (
              <label key={k}>
                {k}
                <input name={k} defaultValue={o[k]} />
              </label>
            ))}
            {['auto', 'still', 'skip'].map((k) => (
              <label key={k}>
                {k}
                <input type="checkbox" name={k} defaultChecked={query.has(k)} />
              </label>
            ))}
            <button>Load fixture</button>
          </form>
        </details>
      </section>
    </main>
  );
}
