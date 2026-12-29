import {
  useMemo,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { Button } from '@mantine/core';
import { formatOpponentStat, formatPlayerNumber, formatScoreProgress, recoveryCopy } from '../game/copy';
import type { GameState, Board } from '../game/types';
import type { PlaybackSpeed } from '../game/playback';
import { flightEndpoints, useCurrencyController } from './CurrencyTransfers';
import { objective, type Coin, type collection } from './resolutionLedger';
import './resolution.css';

export function HeartLoss({ before, after }: { before: number; after: number }) {
  return (
    <div className="fracture" role="img" aria-label={before + ' Hearts, ' + after + ' remaining'}>
      {Array.from({ length: before }, (_, i) => (
        <span aria-hidden key={i}>
          {i < after ? (
            '♥'
          ) : (
            <>
              ♡<b>♥</b>
              <b>♥</b>
              <i />
            </>
          )}
        </span>
      ))}
    </div>
  );
}

type Ledger = ReturnType<typeof collection>;
const coins = ['gold', 'temper'] as const;
const zero = { gold: 0, temper: 0 };
const unit = (k: Coin) => (k === 'gold' ? 'G' : 'T');
const counter = (k: Coin) => '[data-counter="' + k + '"]';
const wallet = (k: Coin) => '[data-testid="stat-' + k + '"]';
const amount = (v: number, k: Coin) => formatOpponentStat(v) + unit(k);

export function Resolution({
  run,
  ledger,
  title,
  speed,
  still,
  done,
  guidance,
  failure,
  terminal,
  onReady,
  disabled = false,
}: {
  run: GameState;
  ledger: Ledger;
  title?: string;
  speed: PlaybackSpeed;
  still: boolean;
  done: () => void;
  guidance?: ReactNode;
  failure?: NonNullable<Board['bust']>;
  terminal?: ReactNode;
  onReady?: (ready: boolean) => void;
  disabled?: boolean;
}) {
  const view = useRef<HTMLDialogElement>(null),
    layer = useRef<HTMLDivElement>(null),
    button = useRef<HTMLButtonElement>(null);
  const controller = useCurrencyController();
  // Retain one receipt across frame changes and wallet ticks.
  const [plan] = useState(ledger);
  const rows = plan?.rows ?? [],
    total = plan?.total ?? zero;
  // Keep one flight per currency. Only the two lines from the same boss share a button.
  const groups = useMemo(() => {
    const result: { index: number; entries: typeof rows }[] = [];
    plan?.rows.forEach((entry, index) => {
      const previous = result.at(-1);
      if (entry.source === 'boss' && previous?.entries[0].source === 'boss') previous.entries.push(entry);
      else result.push({ index, entries: [entry] });
    });
    return result;
  }, [plan]);
  const [phase, set] = useState<'collect' | 'ready' | 'pay'>(speed === 'instant' ? 'ready' : 'collect');
  const [shown, reveal] = useState(0),
    [counts, count] = useState(zero),
    [received, credit] = useState(zero);
  const [open, inspect] = useState(-1);
  const acknowledged = useRef(false),
    finished = useRef(false),
    callback = useRef(done);
  callback.current = done;
  const rate = speed === 'accelerated' ? 0.42 : 1;
  const ready = phase === 'ready';
  useLayoutEffect(() => {
    const d = view.current!;
    d.showModal();
    return () => d.close();
  }, []);
  useLayoutEffect(() => {
    onReady?.(ready);
    if (ready) button.current?.focus({ preventScroll: true });
    return () => onReady?.(false);
  }, [ready, onReady]);
  useEffect(() => {
    if (!plan) return;
    controller?.displayCollection(
      run.gold - total.gold + received.gold,
      run.temper - total.temper + received.temper,
    );
  }, [controller, plan, received, run.gold, run.temper, total]);
  useLayoutEffect(() => {
    if (ready) return;
    const timers: number[] = [];
    const later = (ms: number, f: () => void) => timers.push(window.setTimeout(f, ms * rate));
    const root = layer.current!;
    const roll = document.querySelector<HTMLElement>(
      '.human .reroll-action-resource, .app-container .reroll-action-resource',
    );
    const complete = () => {
      if (phase === 'collect') {
        set('ready');
        return;
      }
      if (finished.current) return;
      finished.current = true;
      controller?.displayCollection(run.gold, run.temper);
      callback.current();
    };
    function fly(
      k: Coin,
      value: number,
      source: string,
      target: string,
      start: number,
      pay = false,
      reroll = false,
    ) {
      if (!value) return;
      const n = still ? 1 : Math.min(12, value);
      if (title && reroll) source = '.duel-field';
      const to = flightEndpoints({ selector: source }, { selector: target });
      const from = to.from ?? flightEndpoints({ selector: '.resolution-title' }, undefined).from;
      for (let i = 0; i < n; i++) {
        const tick = Math.floor(value / n) + (i < value % n ? 1 : 0);
        const launch = start + i * 13;
        later(launch, () => {
          if (pay && !i)
            document.querySelector(source)?.animate([{ filter: 'brightness(1.8)' }, { filter: 'none' }], 160);
          if (pay) count((c) => ({ ...c, [k]: Math.max(0, c[k] - tick) }));
          if (source === '.pot-art')
            document.querySelector('.gold-pot')?.setAttribute('data-emptied', 'true');
          if (reroll && roll && !title)
            roll.dataset.remaining =
              String(value - Math.floor(value / n) * (i + 1) - Math.min(i + 1, value % n)) + ' LEFT';
          if (still || !from || !to.to) return;
          const p = document.createElement('span');
          p.className = 'currency-particle currency-particle-' + k;
          p.dataset.source = pay ? 'collection' : source;
          p.style.cssText =
            '--currency-from-x:' +
            from.x +
            'px;--currency-from-y:' +
            from.y +
            'px;--currency-to-x:' +
            to.to.x +
            'px;--currency-to-y:' +
            to.to.y +
            'px;--currency-duration:' +
            320 * rate +
            'ms;--currency-arc:' +
            ((i % 5) - 2) * (pay ? 18 : 7) +
            'px';
          root.append(p);
          p.onanimationend = () => p.remove();
        });
        later(launch + (still ? 60 : 320), () => {
          (pay ? credit : count)((c) => ({ ...c, [k]: c[k] + tick }));
          if (i === n - 1)
            document
              .querySelector(target)
              ?.animate([{ filter: 'brightness(1.75)' }, { filter: 'none' }], 160);
        });
      }
    }
    if (speed === 'instant') complete();
    else if (phase === 'pay') {
      count(total);
      credit(zero);
      for (const k of coins) fly(k, total[k], counter(k), wallet(k), still ? 0 : 80, true);
      later(still ? 160 : 665, complete);
    } else {
      count(zero);
      reveal(0);
      let at = still ? 130 : failure ? 1050 : 680;
      rows.forEach((row, i) => {
        later(at, () => reveal(i + 1));
        fly(
          row.currency,
          row.value,
          row.origin,
          counter(row.currency),
          at,
          false,
          row.origin === '.reroll-action',
        );
        at += still ? 65 : row.value ? 245 : 95;
      });
      later(at + (still ? 80 : rows.length ? 345 : 50), complete);
    }
    return () => {
      timers.forEach(clearTimeout);
      root.replaceChildren();
      if (roll) delete roll.dataset.remaining;
      document.querySelector('.gold-pot')?.removeAttribute('data-emptied');
    };
  }, [phase, plan, still, speed, rate, controller, run.gold, run.temper]);
  useLayoutEffect(() => {
    if (phase !== 'collect' && plan && !title) {
      const r = document.querySelector<HTMLElement>('.reroll-action-resource');
      if (r) {
        r.dataset.remaining = '0 LEFT';
        return () => {
          delete r.dataset.remaining;
        };
      }
    }
  }, [phase, plan, title]);
  const skipped = useRef(-Infinity);
  const action = () => {
    if (!ready) {
      if (phase === 'collect') {
        skipped.current = performance.now();
        set('ready');
      }
      return;
    }
    if (acknowledged.current || disabled || performance.now() - skipped.current < 350) return;
    acknowledged.current = true;
    if (!plan || speed === 'instant') {
      controller?.displayCollection(run.gold, run.temper);
      callback.current();
    } else set('pay');
  };
  return (
    <dialog
      ref={view}
      className="resolution-film"
      aria-labelledby="resolution-heading"
      data-phase={phase}
      data-static={still || speed === 'instant' || ready || undefined}
      data-loss={!!failure}
      style={{ '--pace': rate } as CSSProperties}
      onCancel={(e) => {
        e.preventDefault();
        if (!ready) action();
        else inspect(-1);
      }}
      onKeyDown={(e) => {
        if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault();
      }}
    >
      <div className="resolution-scroll">
        <section data-testid={failure ? 'bust-resolution' : 'round-summary'} className="resolution-body">
          {plan && (
            <span className="visually-hidden" data-testid="summary-score">
              {formatScoreProgress(run.score, run.target)}
            </span>
          )}
          <h1 className="resolution-title" id="resolution-heading">
            {title ?? objective(run)}
          </h1>
          {failure ? (
            <div className="loss-copy">
              <HeartLoss before={failure.livesBefore} after={failure.livesAfter} />
              <strong>
                {recoveryCopy(failure).title} · {formatScoreProgress(failure.score, failure.target)}
              </strong>
              <p>{failure.livesAfter ? recoveryCopy(failure).result : 'Run Over · No Hearts remain'}</p>
              {failure.lifeInsuranceTriggered && (
                <p data-testid="bust-life-insurance">
                  Life Insurance +{failure.lifeInsuranceGold}G · {failure.lifeInsuranceHandPlays} Hands
                </p>
              )}
            </div>
          ) : (
            <>
              <div className="resolution-totals" aria-live={ready ? 'polite' : 'off'}>
                {coins.map(
                  (k) =>
                    total[k] > 0 && (
                      <strong
                        key={k}
                        data-counter={k}
                        className={'currency-' + k}
                        data-testid={'summary-' + k}
                        title={formatPlayerNumber(total[k]) + unit(k)}
                      >
                        +{amount(ready ? total[k] : counts[k], k)}
                      </strong>
                    ),
                )}
              </div>
              <div className="resolution-rows" data-tutorial="payout">
                {groups.map(({ index: i, entries }) => {
                  const r = entries[0];
                  return (
                    <div
                      key={i}
                      style={{ visibility: phase === 'collect' && i >= shown ? 'hidden' : 'visible' }}
                    >
                      <button
                        type="button"
                        disabled={!ready}
                        onClick={() => inspect(open === i ? -1 : i)}
                        aria-expanded={open === i}
                        data-tutorial={
                          r.label === 'Interest'
                            ? 'payout-interest'
                            : r.origin === '.reroll-action'
                              ? 'payout-rerolls'
                              : undefined
                        }
                      >
                        <span>{r.label}</span>
                        <span className="receipt-values">
                          {entries.map((v, j) => (
                            <b
                              key={v.currency}
                              style={{
                                visibility: phase === 'collect' && i + j >= shown ? 'hidden' : 'visible',
                              }}
                              className={'currency-' + v.currency}
                              data-max={
                                (phase !== 'collect' || i + j < shown) &&
                                !!v.cap &&
                                v.cap > 0 &&
                                v.value === v.cap
                              }
                            >
                              {amount(v.value, v.currency)}
                              {v.cap !== undefined && <small> / {formatOpponentStat(v.cap)}</small>}
                            </b>
                          ))}
                        </span>
                      </button>
                      {open === i &&
                        entries.map((r) => (
                          <p key={r.currency}>
                            {r.detail} Earned {formatPlayerNumber(r.value)}
                            {unit(r.currency)}
                            {r.cap !== undefined ? ' of ' + formatPlayerNumber(r.cap) + unit(r.currency) : ''}
                            .
                          </p>
                        ))}
                    </div>
                  );
                })}
                {ready && plan?.delivered && <small>Already paid · {plan.delivered}</small>}
              </div>
            </>
          )}
          {ready && guidance}
        </section>
      </div>
      <footer>
        {ready && terminal ? (
          terminal
        ) : (
          <Button
            key={phase}
            ref={button}
            disabled={phase === 'pay' || (ready && disabled)}
            onClick={action}
            onKeyDown={(e) => {
              if (e.repeat) e.preventDefault();
            }}
          >
            {phase === 'collect' ? 'SKIP' : phase === 'pay' ? 'COLLECTING…' : 'CONTINUE →'}
          </Button>
        )}
      </footer>
      <div ref={layer} className="currency-transfer-layer" aria-hidden />
    </dialog>
  );
}
