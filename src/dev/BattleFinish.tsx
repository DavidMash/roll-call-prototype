import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { Button } from '@mantine/core';
import { CharacterEyes } from '../components/characters/CharacterEyes';
import { hearts } from '../components/BustScreen';
import { formatExactScore } from '../game/copy';
import { type BattleResult, type CompetitiveBattle } from '../game/battle';
import type { Presentation } from './battlePresentation';
import { battleDetails, compact, impactMs, remark, resultCopy, type Rival } from './battleClimax';
import './battleFinish.css';

const fractureMs = 480;

export function ZoneBurst({
  side,
  rate,
  fracture = false,
}: {
  side: string;
  rate: number;
  fracture?: boolean;
}) {
  return (
    <span
      className="zone-sparks"
      data-side={side}
      data-fracture={fracture}
      aria-hidden
      style={{ '--time': (fracture ? fractureMs : impactMs) * rate + 'ms' } as CSSProperties}
    >
      {Array.from({ length: fracture ? 16 : 9 }, (_, i) => (
        <b
          key={i}
          style={
            {
              '--angle': i * 137.5 + 'deg',
              '--reach': (fracture ? 30 : 14) + (i % 4) * 6 + 'px',
            } as CSSProperties
          }
        />
      ))}
    </span>
  );
}

type Props = {
  battle: CompetitiveBattle;
  result: BattleResult;
  name: Rival;
  portrait: 'hunter' | 'pilgrim' | 'enforcer' | 'police';
  scene: Presentation;
  instant: boolean;
  restored: boolean;
  reduced: boolean;
  receipt?: import('../game/runBattle').BattleReceipt;
  continueRun?: () => void;
  restart: () => void;
};
export function BattleFinish({
  battle,
  result: r,
  name,
  portrait,
  scene,
  instant,
  reduced,
  restored,
  receipt,
  continueRun,
  restart,
}: Props) {
  const win = r.outcome === 'victory',
    escape = r.outcome === 'escape',
    ko = r.reason === 'knockout';
  const params = new URLSearchParams(location.search);
  const [stage, set] = useState<'impact' | 'reaction' | 'title' | 'results' | 'camp'>(
    restored || instant || reduced ? 'results' : 'impact',
  );
  const [stats] = useState(() => battleDetails(battle));
  const [line] = useState(() => remark(battle.configuration.seed, name, r, params.get('line')));
  const reactionMs = escape ? 920 : line ? 1440 : 1150;
  const contactMs = ko ? fractureMs : escape ? 260 : 220;
  const ref = useRef<HTMLDialogElement>(null);
  const elapsed = useRef({ stage, ms: 0 });
  const skip = () => set('results');
  const ready = stage === 'results' || stage === 'camp';
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  useLayoutEffect(() => {
    if (ready)
      ref.current?.querySelector<HTMLButtonElement>('.outcome-continue')?.focus({ preventScroll: true });
  }, [stage]);
  useEffect(() => {
    if (ready) return;
    if (instant || reduced) {
      skip();
      return;
    }
    if (scene.hidden || scene.paused) return;
    const ms = stage === 'impact' ? contactMs : stage === 'reaction' ? reactionMs : 1050;
    if (elapsed.current.stage !== stage) elapsed.current = { stage, ms: 0 };
    const start = performance.now();
    const timer = setTimeout(
      () => set(stage === 'impact' ? 'reaction' : stage === 'reaction' && !escape ? 'title' : 'results'),
      Math.max(0, ms - elapsed.current.ms) * scene.rate,
    );
    return () => {
      clearTimeout(timer);
      elapsed.current.ms += (performance.now() - start) / scene.rate;
    };
  }, [stage, scene.hidden, scene.paused, instant, reduced, scene.rate]);
  const outcome = escape ? 'ESCAPED' : win ? 'VICTORY' : 'DEFEAT';
  const title = stage === 'camp' ? 'CAMP' : outcome;
  const rate = scene.rate;
  const exact = [r.opponentScore, r.humanScore];
  const [human] = useState(() => battle.inspect('human').board);
  const [initial] = useState(() => battle.configuration.human);
  const net = (
    [
      ['Gold', receipt?.goldChange ?? (human.gold - (initial.gold ?? human.gold))],
      ['Temper', receipt?.temperChange ?? (human.temper - (initial.temper ?? human.temper))],
    ] as const
  )
    .filter(([, value]) => value !== 0)
    .map(([kind, value]) => (value > 0 ? '+' : '') + value + ' ' + kind)
    .join(' · ');
  const maxLives = human.infernoRewards.upgrades.maxLives;
  const loss = r.livesBefore - r.livesAfter;
  const over = r.continuation === 'gameOver';
  const parts = ['THE ' + name.toUpperCase(), 'YOU'];
  return (
    <dialog
      ref={ref}
      className="battle-finish"
      data-stage={stage}
      data-result={r.outcome}
      data-ko={ko}
      data-name={name}
      data-static={instant || restored || reduced}
      data-paused={scene.hidden || scene.paused}
      aria-label="Battle outcome"
      onCancel={(e) => {
        e.preventDefault();
        if (!ready) skip();
      }}
      style={{ '--pace': rate, '--reaction': reactionMs * rate + 'ms' } as CSSProperties}
    >
      {!ready && (
        <button className="finish-skip" onClick={skip}>
          Skip
        </button>
      )}
      {stage === 'reaction' && (
        <div className="reaction-stage">
          <div className="finish-eyes">
            <CharacterEyes character={portrait} pose="idle" />
          </div>
          {line && <p>“{line}”</p>}
        </div>
      )}
      {stage !== 'impact' && stage !== 'reaction' && (
        <section className="outcome-card">
          <div className="finish-kicker">
            {stage === 'camp' ? 'RETURNED SAFELY' : ko ? 'KNOCKOUT' : escape ? 'ESCAPE ROPE' : 'FINAL SCORE'}
          </div>
          <h1 aria-live="polite">{title}</h1>
          {stage === 'camp' ? (
            <p>Camp preview · Your battle has ended.</p>
          ) : (
            <>
              <p className="outcome-margin">{resultCopy(r)}</p>
              <div className="final-scores">
                {parts.map((label, i) => (
                  <div key={label} data-winner={!escape && i === Number(win)}>
                    <span>{label}</span>
                    <strong title={formatExactScore(exact[i])}>{compact(exact[i])}</strong>
                  </div>
                ))}
              </div>
              <div className="consequences" hidden={!ready}>
                {net && <p>{net} {receipt ? 'after settlement' : 'during battle'}</p>}
                {r.outcome === 'defeat' && (
                  <div className="finish-lives">
                    {loss > 0 ? (
                      <>
                        <div aria-hidden>
                          {hearts(r.livesBefore, maxLives)} <span>→</span> {hearts(r.livesAfter, maxLives)}
                        </div>
                        {loss} Life lost · {over ? 'GAME OVER' : r.livesAfter + ' remaining'}
                      </>
                    ) : (
                      receipt && r.livesBefore === 1 && r.continuation === 'camp' ? 'Bad Dream · 1 Life remaining' : 'Life protected · No Lives lost'
                    )}
                  </div>
                )}
                <details open={params.has('details')}>
                  <summary>Battle Details</summary>
                  <div className="detail-scores">
                    {parts.map((label, i) => (
                      <p key={label}>
                        {label}
                        <strong>{formatExactScore(exact[i])}</strong>
                      </p>
                    ))}
                    {!escape && (
                      <p>
                        Exact margin
                        <strong>
                          {formatExactScore(
                            r.humanScore > r.opponentScore
                              ? r.humanScore - r.opponentScore
                              : r.opponentScore - r.humanScore,
                          )}
                        </strong>
                      </p>
                    )}
                  </div>
                  <table>
                    <thead>
                      <tr>
                        <th></th>
                        <th>{name}</th>
                        <th>You</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(Object.keys(stats[0]) as (keyof (typeof stats)[number])[]).map((k) => (
                        <tr key={k}>
                          <th>{k}</th>
                          {stats.map((v, i) => (
                            <td key={i}>{v[k]}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </details>
              </div>
            </>
          )}
          <Button
            disabled={!ready}
            className="outcome-continue"
            fullWidth
            size="md"
            color={win ? 'teal' : 'gray'}
            onClick={continueRun ?? (escape && stage !== 'camp' ? () => set('camp') : restart)}
          >
            {continueRun ? over ? 'GAME OVER' : 'CONTINUE' : escape && stage !== 'camp' ? 'CONTINUE TO CAMP' : over ? 'NEW BATTLE' : 'PLAY AGAIN'}
          </Button>
        </section>
      )}
    </dialog>
  );
}
