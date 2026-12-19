import { useState, useRef, useEffect, useLayoutEffect, useMemo, type ReactNode, type CSSProperties } from 'react';
import { Modal } from '@mantine/core';
import { IconAdjustmentsHorizontal, IconRefresh, IconFlame, IconBackpack } from '@tabler/icons-react';
import { CharacterEyes } from '../components/characters/CharacterEyes';
import { HandScorecard } from '../components/HandList';
import { CollectibleDetails } from '../components/FaceDetailsModal';
import { DiceRow } from '../components/DiceRow';
import { RichDescription } from '../components/RichDescription';
import { ScoreResolution } from '../components/ScoreResolution';
import { RiveDiceProvider, type useSharedRiveDiceFile } from '../RiveDice';
import { text, term } from '../game/richText';
import { scorePosition, startAP, type BattleAction, type CompetitiveBattle } from '../game/battle';
import { battleProjection } from './battleProjection';
import { battlePlays } from '../game/battleAvailability';
import { formatExactScore } from '../game/copy';
import { HANDS, handStats, leftHand } from '../game/hands';
import { selectBoardHand, toggleBoardDie, emptySelection, type Selection } from '../game/selection';
import { isRoundOpeningRoll, createOpeningThrowPresentation } from '../game/openingThrow';
import type { GameEvent, HandId } from '../game/types';
import type { ParticipantId as Side } from '../game/participantScope';
import type { DiceDisplay } from '../uiSettings';
import type { FixtureSettings } from './battleFixtures';
import type { Mode } from './NpcControls';
import { FLAMES } from '../game/flames';
import { ITEMS } from '../game/items';
import './battlePreview.css';

const sides: Side[] = ['opponent', 'human'];
const portraits = {
  Hunter: 'hunter',
  Police: 'police',
  Enforcer: 'enforcer',
  Wanderer: 'pilgrim',
  Manual: 'hunter',
} as const;
const colors = { hunter: '#62d1c8', police: '#76beff', enforcer: '#ff776b', pilgrim: '#b1a5ff' };
const concepts = ['A', 'B', 'C'];
const scenes: Record<string, string> = {
  'Projected lead change': 'character=Hunter&rivalScore=5&select=chance',
  'Projected recovery': 'build=stand&zone=103&steps=chance&select=chance',
  'Projected counterattack': 'build=counter&steps=chance,ones,twos&flurry=1&select=chance',
  Hunter: 'character=Hunter&level=10',
  Police: 'character=Police',
  Wanderer: 'character=Wanderer&level=1',
  Enforcer: 'character=Enforcer',
  'Hunter Adrenaline': 'character=Hunter&zone=1&steps=chance&pause=1',
  'Enforcer forming': 'character=Enforcer&first=opponent&seed=lab0&steps=tank0,tank2&pause=1',
  'Enforcer ready to fire': 'character=Enforcer&first=opponent&seed=lab0&lead=90&steps=tank0,tank2,tank3&pause=1',
  'Opponent turn': 'character=Hunter&first=opponent&pause=1',
  'Four AP': 'humanAP=4',
  'Recurring AP spent': 'build=cycle&q=2&steps=chance',
  'Flurry bonus AP': 'build=cycle&q=2&flurry=1&steps=chance',
  'Adrenaline diamonds': 'build=stand&q=1&steps=chance',
  'All AP sources': 'build=stand&q=1&flurry=1&steps=chance,chance',
  'Adrenaline spent': 'build=stand&q=1&steps=chance,chance',
  'Quicken V': 'q=5&flurry=1',
  Flurry: 'build=pair&q=3&flurry=1&steps=pair',
  'Last Stand': 'build=stand&q=5&flurry=1&steps=chance',
  Recovery: 'build=rescue&flurry=1&steps=chance,ones,twos,chance&pause=1',
  Counterattack: 'build=counter&flurry=1&steps=chance,ones,twos,chance&pause=1',
  Knockout: 'build=rescue&steps=chance,ones,twos',
  'Automatic victory': 'preset=Early+victory&steps=sixes',
  Extreme: 'preset=Extreme+scoring',
  Density: 'build=density&character=Police&q=5&flurry=1&zone=10000',
};
export function previewStart(b: CompetitiveBattle, p: URLSearchParams) {
  const steps = p.get('steps');
  if (!steps) return false;
  for (const name of steps.split(',')) {
    const act: BattleAction | undefined = name.startsWith('tank')
      ? { type: 'DEPLOY_TANK', dieId: Number(name.slice(4)) }
      : battlePlays(b.inspect(b.active).board).find((a) => a.hand === name);
    if (!act || b.submit(b.command(act)).error) throw Error('Invalid preview sequence');
  }
  return true;
}
function compact(n: bigint) {
  const digits = String(n);
  return digits.length > 9
    ? digits[0] + '.' + digits.slice(1, 4) + 'e' + (digits.length - 1)
    : formatExactScore(n);
}
type Props = {
  settings: FixtureSettings;
  battle: CompetitiveBattle;
  boards: Record<Side, ReturnType<CompetitiveBattle['inspect']>>;
  frame?: GameEvent;
  locked: boolean;
  instant: boolean;
  mode: Mode;
  notice: string;
  numbers: DiceDisplay;
  file: ReturnType<typeof useSharedRiveDiceFile>;
  npcDice: number[];
  npcPlay?: Extract<BattleAction, { type: 'PLAY' }>;
  playingHand: boolean;
  send: (action: BattleAction) => void;
  finishOpening: (e: GameEvent | null) => void;
  tools: ReactNode;
  footer: ReactNode;
  abilities: ReactNode;
  setViewLock: (v: boolean) => void;
  restart: () => void;
  skip: () => void;
  select: (ids: number[]) => void;
};
type Budget = ReturnType<typeof startAP>;
function apSources(ap: Budget, bonus: number) {
  const recurring = ap.base + ap.modifier;
  const regular = ap.remaining - bonus;
  return [
    { id: 'recurring', label: 'Recurring', left: Math.min(regular, recurring), capacity: recurring },
    {
      id: 'adrenaline',
      label: 'Adrenaline',
      left: Math.max(0, regular - recurring),
      capacity: ap.starting - recurring,
    },
    { id: 'bonus', label: 'Temporary bonus', left: bonus, capacity: ap.earned },
  ];
}
type Sources = ReturnType<typeof apSources>;
function Points({ sources, turn, more }: { sources: Sources; turn: number; more: () => void }) {
  const total = sources.reduce((n, s) => n + s.capacity, 0);
  const remaining = sources.reduce((n, s) => n + s.left, 0);
  const next = sources
    .slice()
    .reverse()
    .find((s) => s.left);
  const label = sources
    .filter((s) => s.capacity)
    .map((s) => s.label + ' ' + s.left + ' of ' + s.capacity)
    .join(', ');
  const numeric = total > 4;
  // Only animate grants after mounting. Stable keys keep a rerender from
  // interrupting a refill or replaying an animation on inspection.
  const initial = useRef({ turn, bonus: sources[2].capacity });
  const refill = turn > 0 && initial.current.turn !== turn;
  const newBonuses = sources[2].capacity - (refill ? 0 : initial.current.bonus);
  const grant = newBonuses > 0;
  return (
    <button
      className="duel-ap"
      aria-haspopup="dialog"
      aria-label={remaining + ' of ' + total + ' AP. ' + label + (next ? '. Next spent: ' + next.label : '')}
      onClick={more}
    >
      <span aria-hidden="true" className={numeric ? 'ap-number' : 'ap-slots'} key={turn}>
        {numeric ? (
          <>
            <i
              key={sources[2].capacity}
              data-source={next?.id ?? 'recurring'}
              className={(next ? 'lit' : '') + (grant || refill ? ' ap-gain' : '')}
            />
            {remaining + '/' + total}
          </>
        ) : (
          sources.map((s) =>
            Array.from({ length: s.capacity }, (_, i) => {
              const lit = i < s.left;
              return (
                <i
                  key={s.id + i}
                  data-source={s.id}
                  className={
                    (lit ? 'lit' : s.id === 'recurring' ? 'spent' : 'gone') +
                    (lit && (s.id === 'bonus' ? i >= s.capacity - newBonuses : refill) ? ' ap-gain' : '')
                  }
                />
              );
            }),
          )
        )}
      </span>
      <small aria-hidden="true">AP</small>
    </button>
  );
}
export function BattlePreview(p: Props) {
  const query = new URLSearchParams(location.search);
  const { battle: b, boards, frame, settings, locked, instant, mode, numbers, file } = p;
  const [concept, setConcept] = useState(() => query.get('layout') || 'A');
  const [view, setView] = useState<Side>(
    query.get('view') === 'opponent' && b.status(b.active).stage !== 'decision' ? 'opponent' : b.active,
  );
  const [panel, open] = useState<
    | null
    | 'score'
    | 'actions'
    | { side: Side; points: Sources }
    | { side: Side; hand: HandId }
    | { side: Side; die: number }
  >(null);
  const [tools, showTools] = useState(false);
  const [paused, pause] = useState(query.has('pause'));
  const [selection, choose] = useState<Selection>(() => {
    const saved = sessionStorage.getItem('duel.hand');
    if (saved) {
      try {
        const x = JSON.parse(saved);
        if (
          x.url === location.search &&
          x.seq === b.sequence &&
          String(x.selection.dieIds) === String(boards.human.selection.dieIds)
        )
          return x.selection;
      } catch {
        /* A stale review selection cannot block a playable board. */
      }
    }
    const selected = query.get('select') as HandId;
    if (
      b.sequence === (query.get('steps')?.split(',').length ?? 0) &&
      selected &&
      Object.hasOwn(HANDS, selected) &&
      b.active === 'human' &&
      !b.result
    )
      return selectBoardHand(boards.human.board, emptySelection(), selected);
    return { ...emptySelection(), dieIds: boards.human.selection.dieIds };
  });
  useEffect(() => {
    sessionStorage.setItem('duel.hand', JSON.stringify({ url: location.search, seq: b.sequence, selection }));
  }, [selection, concept, b.sequence]);
  const [claim, setClaim] = useState(0);
  const [wide, resize] = useState(() => innerWidth >= 960);
  const dual = wide && concept !== 'C' && query.get('surface') !== 'mobile';
  const portrait = portraits[mode];
  const name = mode === 'Manual' ? 'Hunter' : mode;
  // The coordinator may have moved to the next turn before the visible Hand
  // finishes. Keep the previous budget and threat until its last frame lands.
  const last = useRef({
    actor: b.active,
    ap: b.ap,
    bonus: b.bonusAPRemaining,
    stand: b.lastStand,
    required: b.required,
    turn: b.turn,
  });
  const now = locked
    ? last.current
    : {
        actor: b.active,
        ap: b.ap,
        bonus: b.bonusAPRemaining,
        stand: b.lastStand,
        required: b.required,
        turn: b.turn,
      };
  const { actor, ap, stand, required } = now;
  const result = locked ? null : b.result;
  const [announce, say] = useState('');
  const [manual, inspect] = useState(false);
  const gesture = useRef<number[] | null>(null);
  const canView = b.status(b.active).stage !== 'decision' && !locked;
  const interactive = !result && !locked && actor === 'human' && (view === 'human' || dual);
  const [departed, depart] = useState(false);
  useEffect(() => {
    if (!result) return;
    const t = setTimeout(() => depart(true), 1600);
    return () => clearTimeout(t);
  }, [result?.id]);
  const [arriving, arrive] = useState(b.sequence === 0 && locked);
  useEffect(() => {
    const f = () => resize(innerWidth >= 960);
    window.addEventListener('resize', f);
    const t = setTimeout(() => arrive(false), 1200);
    return () => {
      clearTimeout(t);
      window.removeEventListener('resize', f);
    };
  }, []);
  useLayoutEffect(() => {
    p.setViewLock(paused || !!panel);
  }, [paused, panel]);
  useLayoutEffect(() => {
    if (locked) return;
    const old = last.current;
    if (old.actor !== actor || b.status(actor).stage === 'decision') {
      setView(actor);
      inspect(false);
      say(
        stand
          ? old.stand
            ? 'COUNTERATTACK'
            : 'LAST STAND'
          : actor === 'human'
            ? 'YOUR TURN'
            : 'THE ' + name.toUpperCase() + '’S TURN',
      );
    } else if (old.required > 0n && !required && !result) say('RECOVERED');
    last.current = now;
  }, [locked, actor, b.sequence]);
  useEffect(() => {
    if (announce) {
      const t = setTimeout(() => say(''), 1050);
      return () => clearTimeout(t);
    }
  }, [announce]);
  function navigate(id: Side) {
    if (!canView) return;
    setView(id);
    inspect(true);
    say('');
  }
  const h = boards.human.board;
  const candidates = useMemo(
    () =>
      selection.hand
        ? battlePlays(h, selection.dieIds).filter(
            (a) => a.hand === selection.hand && a.dieIds.length === selection.dieIds.length,
          )
        : [],
    [selection, h],
  );
  const action = candidates[claim] ?? candidates[0];
  const forecast =
    action && interactive && !b.error(b.command(action))
      ? b.preview('human', action.hand, action.dieIds, action.qualificationClaims)
      : null;
  const reroll: BattleAction = { type: 'MANUAL_REROLL', dieIds: selection.dieIds };
  const perform = (a: BattleAction) => {
    if (!interactive || b.error(b.command(a))) return;
    p.send(a);
    choose(emptySelection());
    setClaim(0);
  };
  const change = (s: Selection) => {
    choose(s);
    p.select(s.dieIds);
    setClaim(0);
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && action && interactive && !panel && !tools && e.target === document.body)
        perform(action);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });
  const visible = (id: Side) =>
    frame?.participant?.participantId === id && frame.board ? frame.board : boards[id].board;
  const human = visible('human').score,
    opp = visible('opponent').score;
  const pos = scorePosition(human, opp, b.endZone);
  const lead = human - opp;
  const intent =
    actor === 'opponent' && !locked && !instant && !result && p.npcPlay && !b.error(b.command(p.npcPlay))
      ? p.npcPlay
      : undefined;
  const selected = intent
    ? b.preview('opponent', intent.hand, intent.dieIds, intent.qualificationClaims)
    : forecast;
  const projected = selected ? battleProjection(actor, human, opp, b.endZone, selected.score) : null;
  const prior = useRef<typeof projected>(null);
  useLayoutEffect(() => {
    if (!locked) prior.current = projected;
  });
  const target = locked && p.playingHand ? prior.current : projected;
  const pending =
    target && (actor === 'human' ? target.difference > lead : target.difference < lead) ? target : null;
  const hint = !projected
    ? ''
    : required > 0n
      ? projected.threatens
        ? 'PROJECTED COUNTERATTACK'
        : projected.remaining
          ? compact(projected.remaining) + ' MORE TO SURVIVE'
          : 'PROJECTED RECOVERY'
      : projected.threatens
        ? 'THREATENS LAST STAND'
        : '';
  const description = projected
    ? (actor === 'human' ? 'Your' : 'Opponent’s') +
      ' selected Hand projects ' +
      formatExactScore(projected.contribution) +
      ' points before extra plays. Projected difference ' +
      String(projected.difference) +
      '. ' +
      hint
    : undefined;
  const eyes = (
    <CharacterEyes
      character={portrait}
      pose={
        instant
          ? 'idle'
          : departed
            ? 'exit'
            : arriving
              ? 'entrance'
              : result
                ? result.outcome === 'defeat'
                  ? 'pleased'
                  : 'displeased'
                : actor === 'opponent' && locked
                  ? 'speaking'
                  : 'idle'
      }
    />
  );
  const modalDie =
    panel && typeof panel === 'object' && 'die' in panel
      ? boards[panel.side].board.dice.find((d) => d.id === panel.die)
      : null;
  const next = (value: string) => {
    sessionStorage.removeItem('roll-call.dev.battle-preview.v1');
    location.assign(
      '/battle-preview?layout=' +
        concept +
        (query.get('surface') === 'mobile' ? '&surface=mobile' : '') +
        '&' +
        value,
    );
  };
  const title = result
    ? (result.reason === 'knockout' ? 'KNOCKOUT · ' : '') + result.outcome.toUpperCase()
    : stand
      ? required
        ? (actor === 'human' ? 'YOUR' : 'THEIR') + ' LAST STAND · ' + compact(required) + ' PTS TO SURVIVE'
        : 'RECOVERED · ADRENALINE'
      : actor === 'human'
        ? 'YOUR TURN'
        : 'THE ' + name.toUpperCase() + '’S TURN';
  return (
    <main
      className={
        'duel rive-dice-game layout-' +
        concept +
        (dual ? ' dual' : ' single') +
        (instant ? ' instant' : '') +
        (query.get('surface') === 'mobile' ? ' phone' : '') +
        (manual ? ' manual' : '') +
        (stand ? ' stand' : '')
      }
      data-view={view}
      data-turn={actor}
      aria-busy={locked}
      style={{ '--rival': colors[portrait], '--needle': pos + '%' } as CSSProperties}
    >
      <nav aria-label="Interface review">
        {concepts.map((c, i) => (
          <button
            key={c}
            title={
              wide && query.get('surface') !== 'mobile'
                ? ['Symmetrical', 'Player focused', 'Shared stage'][i]
                : ['Compact', 'Portrait header', 'Immersive'][i]
            }
            aria-pressed={concept === c}
            onClick={() => {
              setConcept(c);
              const url = new URL(location.href);
              url.searchParams.set('layout', c);
              history.replaceState(null, '', url);
              const key = 'roll-call.dev.battle-preview.v1';
              sessionStorage.setItem(
                key,
                JSON.stringify({ url: location.search, settings, snapshot: b.serialize() }),
              );
            }}
          >
            {c}{' '}
            <span>
              {
                (wide && query.get('surface') !== 'mobile'
                  ? ['Symmetrical', 'Player focus', 'Stage']
                  : ['Compact', 'Portrait', 'Immersive'])[i]
              }
            </span>
          </button>
        ))}
        <button onClick={p.restart} aria-label="Restart battle">
          <IconRefresh size={17} />
        </button>
        <button aria-expanded={tools} onClick={() => showTools(!tools)}>
          <IconAdjustmentsHorizontal size={17} /> Review
        </button>
      </nav>
      <aside className="battle-lab" hidden={!tools}>
        <label>
          Review scene{' '}
          <select value="" onChange={(e) => next(e.target.value)}>
            <option disabled value="">
              Choose fixture
            </option>
            {Object.entries(scenes).map(([k, v]) => (
              <option key={k} value={v}>
                {k}
              </option>
            ))}
          </select>
        </label>
        <label>
          Player build{' '}
          <select
            value=""
            onChange={(e) =>
              next(
                'character=' +
                  name +
                  '&build=' +
                  e.target.value +
                  '&q=' +
                  (settings.upgrades?.quicken ?? 0) +
                  '&flurry=' +
                  Number(!!settings.upgrades?.flurry),
              )
            }
          >
            <option disabled value="">
              Choose build
            </option>
            {['basic', 'rogue', 'balanced', 'right', 'left', 'free', 'income', 'forged', 'density'].map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        {p.tools}
        {p.footer}
      </aside>
      {paused && (
        <button className="resume" onClick={() => pause(false)}>
          Resume opponent
        </button>
      )}
      <header className="duel-head" data-danger={pos <= 12 ? 'human' : pos >= 88 ? 'opponent' : ''}>
        {concept === 'C' && <div className="sky">{eyes}</div>}
        <div className="duel-names">
          {sides.map((id) => (
            <button
              key={id}
              disabled={!canView}
              className={id}
              aria-label={'View ' + (id === 'human' ? 'your' : name) + ' board'}
              aria-pressed={view === id}
              onClick={() => navigate(id)}
            >
              {id === 'opponent' && concept === 'B' && eyes}
              <span>
                {actor === id && !result && <i aria-label="Turn">▶ </i>}
                {id === 'human' ? 'YOU' : 'THE ' + name.toUpperCase()}
              </span>
              <strong key={String(id === 'human' ? human : opp)}>{compact(id === 'human' ? human : opp)}</strong>
            </button>
          ))}
        </div>
        <button
          className="pressure"
          onClick={() => open('score')}
          aria-label="Inspect exact scores"
          aria-description={description}
        >
          <div
            role="meter"
            aria-label="End Zone position"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pos}
            data-threat={pending?.threatens ? actor : undefined}
          >
            <i />
            {pending && (
              <span
                aria-hidden="true"
                className="pressure-projection"
                data-side={pending.side}
                data-difference={String(pending.difference)}
                style={{
                  left: Math.min(pos, pending.position) + '%',
                  right: 100 - Math.max(pos, pending.position) + '%',
                }}
              >
                <em />
              </span>
            )}
          </div>
          <div className="duel-status">
            <b aria-live="polite">
              {hint && required > 0n ? 'LAST STAND · ' + compact(required) + ' PTS' : title}
            </b>
            <span className={hint ? 'projection-hint' : undefined}>
              {hint ||
                (stand
                  ? 'ADRENALINE ×2'
                  : lead === 0n
                    ? 'TIED'
                    : (lead > 0n ? 'YOU' : 'THE ' + name.toUpperCase()) +
                      ' +' +
                      compact(lead > 0n ? lead : -lead))}
              {!hint && !stand && ' · END ZONE ' + compact(b.endZone)}
            </span>
          </div>
        </button>
      </header>
      <div
        className="duel-field"
        onTouchStart={(e) => {
          gesture.current = (e.target as Element).closest('button,input,select,.dice-dock,.scorecard')
            ? null
            : [e.touches[0].clientX, e.touches[0].clientY];
        }}
        onTouchEnd={(e) => {
          if (!gesture.current) return;
          const dx = e.changedTouches[0].clientX - gesture.current[0];
          if (Math.abs(dx) > 65 && Math.abs(e.changedTouches[0].clientY - gesture.current[1]) < 25)
            navigate(dx < 0 ? 'opponent' : 'human');
          gesture.current = null;
        }}
      >
        {announce && !result && !instant && (
          <div className="duel-call" key={b.turn}>
            {announce}
          </div>
        )}
        {sides.map((id) => {
          const humanSide = id === 'human',
            board = visible(id),
            event = frame?.participant?.participantId === id ? frame : null;
          const opening = isRoundOpeningRoll(event)
            ? createOpeningThrowPresentation(
                b.scope(id).encounterId,
                { historyV2TimelineId: 1, round: board.round, roundAttemptNumber: 1 },
                event,
              )
            : null;
          const current = actor === id && !result;
          const allow = humanSide && interactive;
          const hidden = !dual && view !== id;
          // Inactive boards show their next normal budget.
          const points =
            actor === id ? ap : startAP(settings.baseAP[id], false, humanSide ? settings.upgrades?.quicken : 0);
          // Before its first turn the other board previews base AP. Afterwards
          // leave recurring slots hollow until the actual turn starts.
          const waiting = actor !== id && now.turn > 1;
          const depleted = waiting || (!current && b.status(id).stage === 'finished');
          const sources = apSources(
            depleted ? { ...points, remaining: 0 } : points,
            !depleted && actor === id ? now.bonus : 0,
          );
          const inspectDie = (die: number) => open({ side: id, die });
          return (
            <section
              className={'duel-board ' + id + (current ? ' current' : '') + (hidden ? ' away' : '')}
              key={id}
              inert={hidden}
              aria-label={humanSide ? 'Your board' : 'Opponent board'}
            >
              <div className="duel-kit">
                {humanSide ? (
                  <>
                    <span>
                      {board.gold.toLocaleString()}
                      <b>G</b>　{board.temper.toLocaleString()}
                      <em>T</em>
                    </span>
                    <button disabled={!allow} onClick={() => open('actions')}>
                      <IconFlame size={17} />
                      {board.flameSlots.filter(Boolean).length}
                      <IconBackpack size={17} />
                      {board.itemInventory.slots.filter(Boolean).length} Actions
                    </button>
                  </>
                ) : concept === 'A' ? (
                  eyes
                ) : (
                  <strong>
                    THE {name.toUpperCase()} · {current ? 'ACTIVE' : 'INSPECT'}
                  </strong>
                )}
              </div>
              <HandScorecard
                board={board}
                busy={locked}
                inspectOnly={!allow}
                selection={
                  humanSide ? selection : intent ? { hand: intent.hand, dieIds: intent.dieIds } : emptySelection()
                }
                canSubmit={false}
                submitPreview={null}
                onSubmit={() => {}}
                onAcceptDoubleOrNothing={() => {}}
                onSelect={(hand) =>
                  allow ? change(selectBoardHand(h, selection, hand)) : open({ side: id, hand })
                }
              />
              <div className="duel-caption" aria-live="polite">
                {event && !opening ? (
                  <ScoreResolution event={event} busy onSkip={p.skip} />
                ) : !humanSide && intent && selected ? (
                  <b>
                    {HANDS[intent.hand].name} · {compact(selected.score)} PTS
                  </b>
                ) : humanSide && p.notice && !locked && !forecast ? (
                  <b>{p.notice}</b>
                ) : humanSide && forecast ? (
                  <>
                    {HANDS[action.hand].name} ·{' '}
                    {!!settings.upgrades?.quicken &&
                      forecast.ordinaryScore !== undefined &&
                      !leftHand(action.hand) &&
                      compact(forecast.ordinaryScore) + ' ÷ ' + 2 ** settings.upgrades.quicken + ' → '}
                    {compact(forecast.score)} PTS {forecast.projectsFlurry ? ' · Flurry +1?' : ''}
                  </>
                ) : b.status(id).stage === 'finished' ? (
                  'FINISHED'
                ) : humanSide ? (
                  result ? (
                    'Battle complete'
                  ) : !current ? (
                    'YOU'
                  ) : selection.dieIds.length ? (
                    'Select a Hand or reroll'
                  ) : (
                    'Select a Hand or Dice'
                  )
                ) : current ? (
                  'THE ' + name.toUpperCase()
                ) : (
                  'READ ONLY · Tap a Hand or Die'
                )}
              </div>
              <RiveDiceProvider
                expandedTray
                participant={b.scope(id)}
                riveFile={file.riveFile}
                status={file.status}
                showNumbers={numbers === 'numerals'}
              >
                <div className="dice-dock">
                  <DiceRow
                    participant={b.scope(id)}
                    dice={board.dice}
                    rosterSlotById={Object.fromEntries(board.dice.map((d, i) => [d.id, i]))}
                    event={event}
                    animated
                    display={numbers}
                    roundState={board.dieRoundState}
                    openingThrow={opening}
                    beginOpeningThrow={() => true}
                    completeOpeningThrow={() => p.finishOpening(event)}
                    cancelOpeningThrow={() => p.finishOpening(event)}
                    selected={humanSide ? selection.dieIds : p.npcDice}
                    disabled={locked}
                    onClick={(die) => (allow ? change(toggleBoardDie(h, selection, die)) : inspectDie(die))}
                    detailsDisabled={locked}
                    onDetails={inspectDie}
                  />
                </div>
                {panel && typeof panel === 'object' && panel.side === id && modalDie?.owner === 'player' && (
                  <CollectibleDetails
                    board={board}
                    die={modalDie}
                    displayedFace={modalDie.value}
                    animatedDice
                    liveRuntime
                    onClose={() => open(null)}
                  />
                )}
              </RiveDiceProvider>
              {allow && candidates.length > 1 && (
                <select aria-label="Qualification" value={claim} onChange={(e) => setClaim(+e.target.value)}>
                  {candidates.map((a, i) => (
                    <option key={i} value={i}>
                      {a.qualificationClaims?.map((c) => c.effect + ' D' + (c.dieId + 1)).join(', ')}
                    </option>
                  ))}
                </select>
              )}
              <div className="duel-foot">
                <Points
                  sources={sources}
                  turn={current ? now.turn : 0}
                  more={() => open({ side: id, points: sources })}
                />
                {allow && !['decision', 'recovery'].includes(b.status(id).stage) ? (
                  <>
                    <button
                      disabled={!selection.dieIds.length || !!b.error(b.command(reroll))}
                      onClick={() => perform(reroll)}
                    >
                      REROLL <small>{board.manualRerollsRemaining} LEFT</small>
                    </button>
                    <button className="go" disabled={!action} onClick={() => perform(action)}>
                      PLAY{forecast && <small>{compact(forecast.score)} PTS</small>}
                    </button>
                  </>
                ) : (
                  <>
                    <span>{board.manualRerollsRemaining} REROLLS</span>
                    {allow ? (
                      <button className="go" onClick={() => open('actions')}>
                        {b.status(id).stage === 'decision' ? 'DECIDE' : 'RECOVERY'}
                      </button>
                    ) : (
                      <span>
                        {result
                          ? result.outcome.toUpperCase()
                          : current
                            ? 'ACTIVE'
                            : b.status(id).stage === 'finished'
                              ? 'FINISHED'
                              : 'READ ONLY'}
                      </span>
                    )}
                  </>
                )}
              </div>
            </section>
          );
        })}
      </div>
      <Modal
        opened={!!panel && !modalDie}
        onClose={() => open(null)}
        centered
        title={
          panel === 'score'
            ? 'Competitive score'
            : panel && typeof panel === 'object' && 'points' in panel
              ? 'Action Points'
              : panel === 'actions'
                ? 'Your actions'
                : panel && typeof panel === 'object' && 'hand' in panel
                  ? HANDS[panel.hand].name
                  : ''
        }
      >
        <div className="duel-modal">
          {panel === 'score' && (
            <>
              <p>
                THE {name.toUpperCase()} · {formatExactScore(opp)}
              </p>
              <p>YOU · {formatExactScore(human)}</p>
              {description && <p>{description}</p>}
              <p>Difference · {formatExactScore(lead < 0n ? -lead : lead)}</p>
              <RichDescription copy={[term('endZone'), text(' · ' + formatExactScore(b.endZone))]} />
              {projected && required > 0n && (
                <p>Projected remaining requirement · {formatExactScore(projected.remaining)} PTS</p>
              )}
              {stand && <p>{formatExactScore(required)} PTS TO SURVIVE</p>}
            </>
          )}
          {panel && typeof panel === 'object' && 'points' in panel && (
            <>
              <strong>{panel.side === 'human' ? 'YOU' : 'THE ' + name.toUpperCase()}</strong>
              <dl className="ap-breakdown">
                {panel.points.map((s) => (
                  <div key={s.id}>
                    <dt>
                      <i aria-hidden="true" className="lit" data-source={s.id} />
                      {s.label}
                    </dt>
                    <dd>
                      {s.left} / {s.capacity}
                    </dd>
                  </div>
                ))}
              </dl>
              <p>
                Spend bonus AP (+) first, then Adrenaline (−), then recurring AP. Only hollow diamonds refill next
                turn.
              </p>
              <RichDescription
                copy={[
                  term('battleAP'),
                  text(' · Playing a Hand, rerolling or using an Item costs 1 AP. '),
                  term('adrenaline'),
                  text(' doubles starting AP in '),
                  term('lastStand'),
                  text('. Flurry adds one AP once per turn for a positive manual Hand below 10% of the '),
                  term('endZone'),
                  text('.'),
                ]}
              />
            </>
          )}
          {panel === 'actions' && (
            <>
              <p>{b.status('human').reason}</p>
              {h.flameSlots.map(
                (f) =>
                  f && (
                    <p key={f.instanceId}>
                      {FLAMES[f.type].name} · {f.investedGold}G
                    </p>
                  ),
              )}
              {h.itemInventory.slots.map(
                (i) => i?.state === 'active' && <p key={i.id}>{ITEMS[i.type].name} · Active</p>,
              )}
              <div
                className="duel-options"
                onClick={(e) => {
                  if ((e.target as Element).closest('button')) {
                    open(null);
                    choose(emptySelection());
                  }
                }}
              >
                {p.abilities}
              </div>
            </>
          )}
          {panel && typeof panel === 'object' && 'hand' in panel && (
            <>
              <RichDescription
                copy={[
                  term(leftHand(panel.hand) ? 'leftHand' : 'rightHand'),
                  text(
                    ' · Level ' +
                      boards[panel.side].board.handLevels[panel.hand] +
                      ' · ×' +
                      handStats(panel.hand, boards[panel.side].board.handLevels[panel.hand]).handMultiplier +
                      ' MULT',
                  ),
                ]}
              />
              {boards[panel.side].board.scoreByHand[panel.hand] !== undefined && (
                <p>{formatExactScore(boards[panel.side].board.scoreByHand[panel.hand]!)} PTS</p>
              )}
              <p>
                {boards[panel.side].board.consumed.includes(panel.hand)
                  ? 'Used'
                  : battlePlays(boards[panel.side].board).some((a) => a.hand === panel.hand)
                    ? 'Playable'
                    : 'Unavailable'}
              </p>
            </>
          )}
        </div>
      </Modal>
    </main>
  );
}
