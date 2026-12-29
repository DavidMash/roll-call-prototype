import {HeartLoss} from '../components/Resolution';
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { Button } from '@mantine/core';
import { CharacterEyes } from '../components/characters/CharacterEyes';
import { hearts } from '../components/BustScreen';
import { formatExactScore } from '../game/copy';
import { type BattleResult, type CompetitiveBattle } from '../game/battle';
import type { Presentation } from './battlePresentation';
import { Crown,type Guardian } from './Guardian';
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
  battle: CompetitiveBattle | import('../game/teamBattle').TeamBattle;
  ally?: string;
  teaching?: boolean;
  result: BattleResult;
  name: Rival;
  king?: boolean | Guardian;
  portrait: 'hexer' | 'hunter' | 'pilgrim' | 'enforcer' | 'police';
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
  ally,
  teaching,
  result: r,
  name: profile,
  king,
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
  const [stats] = useState(() => battleDetails(battle, !!ally));
  const name = portrait==='hexer'?'Hexer':profile;
  const [line] = useState(() => king ? null : portrait==='hexer' ? (win?'You do learn quickly.':'Perhaps you’ll keep the next one.') : remark(battle.configuration.seed, profile, r, params.get('line')));
  const reactionMs = escape ? 920 : line ? 1440 : 1150;
  const contactMs = ko ? fractureMs : escape ? 260 : 220;
  const ref = useRef<HTMLDialogElement>(null);
  const elapsed = useRef({ stage, ms: 0 });
  const skipped=useRef(-Infinity);
  const committed=useRef(false);
  const skip = () => { skipped.current=performance.now(); set('results'); };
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
  const crossed=receipt && !escape && (battle.inspect('human').board.rulesRevision??1)>=30;
  const title = crossed ? (typeof king==='object'?king.king:'THE '+name).toUpperCase() : stage === 'camp' ? 'CAMP' : outcome;
  const rate = scene.rate;
  const total = r.humanScore + (r.allyScore ?? 0n);
  const exact = [r.opponentScore, total];
  const [human] = useState(() => battle.inspect('human').board);
  const [initial] = useState(() => battle.configuration.human);
  const net = (
    [
      ['Gold', receipt?.goldChange ?? human.gold - (initial.gold ?? human.gold)],
      ['Temper', receipt?.temperChange ?? human.temper - (initial.temper ?? human.temper)],
    ] as const
  )
    .filter(([, value]) => value !== 0)
    .map(([kind, value]) => (value > 0 ? '+' : '') + value + ' ' + kind)
    .join(' · ');
  const maxLives = human.infernoRewards.upgrades.maxLives;
  const loss = r.livesBefore - r.livesAfter;
  const over = r.continuation === 'gameOver';
  const parts = [typeof king==='object'?king.king:king ? 'THE CLOCKWORK KING' : 'THE ' + name.toUpperCase(), ally ? 'YOU & THE ' + ally.toUpperCase() : 'YOU'];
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
            {typeof king==='object'?<Crown g={king}/>:king ? <strong>↔ THE PENDULUM</strong> : <CharacterEyes character={portrait} pose="idle" />}
          </div>
          {line && <p>“{line}”</p>}
        </div>
      )}
      {stage !== 'impact' && stage !== 'reaction' && (
        <section className="outcome-card">
          <div className="finish-kicker">
            {stage === 'camp'
              ? 'RETURNED SAFELY'
              : r.reason === 'stalemate'
                ? 'STALEMATE'
                : ko
                  ? 'KNOCKOUT'
                  : escape
                    ? 'ESCAPE ROPE'
                    : 'FINAL SCORE'}
          </div>
          <h1 className={crossed?'resolution-title':undefined} aria-live="polite">{title}</h1>
          {crossed&&!win&&<HeartLoss before={r.livesBefore} after={r.livesAfter}/>}
          {stage === 'camp' ? (
            <p>Camp preview · Your battle has ended.</p>
          ) : (
            <>
              {r.reason === 'comparison' && <p>Both sides ran out of moves. {total === r.opponentScore ? 'You win the tie.' : 'Final Scores decide the battle.'}</p>}
              {r.reason === 'exhaustion' && <p>{r.outcome === 'victory' ? 'Your opponent ran out of moves.' :
                ally ? 'Your team ran out of moves.' : 'You ran out of moves.'}</p>}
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
                {ally === 'Wanderer' && !escape && <div style={{width:112,margin:'auto'}}><CharacterEyes character="pilgrim" pose={win?'pleased':'displeased'}/></div>}
                {ally && (
                  <p>
                    {escape
                      ? r.outstanding && (teaching || receipt?.intervention?.source === 'voluntary')
                        ? 'Trial outstanding · ' + ally + ' will rejoin you.'
                        : 'Returning to Camp'
                      : teaching && !win
                        ? 'THE WANDERER HAS LEFT YOUR PARTY'
                        : ally === 'Wanderer'
                          ? win
                            ? '“We did it!”'
                            : '“I’m sorry. I thought I was ready.”'
                          : null}
                  </p>
                )}
                {!!receipt?.hexerGold?.stolen && <p>{receipt.hexerGold.stolen} Gold stolen · {receipt.hexerGold.refund} returned</p>}
                {net && (
                  <p>
                    {net} {receipt ? 'after settlement' : 'during battle'}
                  </p>
                )}
                {r.outcome === 'defeat' && (
                  <div className="finish-lives">
                    {loss > 0 ? (
                      <>
                        <div aria-hidden hidden={!!crossed}>
                          {hearts(r.livesBefore, maxLives)} <span>→</span> {hearts(r.livesAfter, maxLives)}
                        </div>
                        {loss} {ally ? 'HEART' + (loss === 1 ? '' : 'S') : 'Heart'} lost ·{' '}
                        {over ? 'GAME OVER' : r.livesAfter + ' remaining'}
                      </>
                    ) : receipt && r.livesBefore === 1 && r.continuation === 'camp' ? (
                      'Bad Dream · 1 Heart remaining'
                    ) : (
                      'Heart protected · No Hearts lost'
                    )}
                  </div>
                )}
                <details open={params.has('details')}>
                  <summary>Battle Details</summary>
                  <div className="detail-scores">
                    {ally && (
                      <>
                        <p>
                          You <strong>{formatExactScore(r.humanScore)}</strong>
                        </p>
                        <p>
                          {ally} <strong>{formatExactScore(r.allyScore ?? 0n)}</strong>
                        </p>
                        <p>
                          Differential <strong>{String(total - r.opponentScore)}</strong>
                        </p>
                      </>
                    )}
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
                            total > r.opponentScore ? total - r.opponentScore : r.opponentScore - total,
                          )}
                        </strong>
                      </p>
                    )}
                  </div>
                  {ally && (
                    <p>
                      Team · {stats[1]['Hands played'] + stats[2]['Hands played']} Hands ·{' '}
                      {stats[1]['Manual rerolls'] + stats[2]['Manual rerolls']} rerolls ·{' '}
                      {stats[1]['AP spent'] + stats[2]['AP spent']} AP ·{' '}
                      {stats[1]['Scorecard refreshes'] + stats[2]['Scorecard refreshes']} refreshes
                    </p>
                  )}
                  <table>
                    <thead>
                      <tr>
                        <th></th>
                        <th>{typeof king==='object'?king.king:king ? 'Clockwork King' : name}</th>
                        <th>You</th>
                        {ally && <th>{ally}</th>}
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
            onKeyDown={e=>{if(e.repeat)e.preventDefault();}}
            onClick={continueRun ? ()=>{if(!committed.current && performance.now()-skipped.current>=350){
              committed.current=true;continueRun();
            }} : (escape && stage !== 'camp' ? () => set('camp') : restart)}
          >
            {continueRun
              ? over
                ? 'GAME OVER'
                : 'CONTINUE'
              : escape && stage !== 'camp'
                ? 'CONTINUE TO CAMP'
                : over
                  ? 'NEW BATTLE'
                  : 'PLAY AGAIN'}
          </Button>
        </section>
      )}
    </dialog>
  );
}
