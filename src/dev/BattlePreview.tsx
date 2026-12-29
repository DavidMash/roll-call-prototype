import { radiance } from '../game/overkill';
import { DecisionTimer } from '../game/decisionTimer';
import { useDecisionClock } from '../components/useDecisionClock';
import { PlayControl, playShortcut } from '../components/PlayControl';
import { GameMenu, useCampaignMenu } from '../components/TopHud';
import { RulesRevisionContext } from '../components/RulesRevisionContext';
import { riveActivePoses } from '../game/riveDicePresentation';
import { ScorecardRefresh } from '../components/RoundScreen';
import { RerollControl } from '../components/RerollControl';
import { useBattleTransfer } from './battleScoring';
import { ChargeMeter } from '../components/ChargeMeter';
import { CandidateFlamePresentationPlaybackGate, deriveFlamePresentations } from '../game/flamePresentation';
import {
  CurrencyTransferController,
  CurrencyTransferLayer,
  CurrencyTransferProvider,
} from '../components/CurrencyTransfers';
import {
  useState,
  useRef,
  useEffect,
  useLayoutEffect,
  useMemo,
  type ReactNode,
  type CSSProperties,
} from 'react';
import { useReducedMotion } from '@mantine/hooks';
import { currentQuest } from '../game/quests';
import { QuestButton } from '../components/characters/QuestEncounter';
import { GameplayHeader } from '../components/TopHud';
import { HeaderInventory, ItemInventory } from '../components/ItemInventory';
import { FlameDetailsModal, type FlameDetailsTarget } from '../components/FlameDetailsModal';
import { Button, Container, Modal, Paper } from '@mantine/core';
import { IconAdjustmentsHorizontal, IconRefresh } from '@tabler/icons-react';
import {
  expression,
  expressions,
  lines,
  reduced as reduceMotion,
  type Presentation,
} from './battlePresentation';
import { availableHandIds } from '../game/hands';
import { Crown,TrialStatus,type Guardian } from './Guardian';
import {guardian, KINGDOMS} from '../game/kingdoms';
import { CharacterEyes } from '../components/characters/CharacterEyes';
import { HandScorecard } from '../components/HandList';
import { CollectibleDetails } from '../components/FaceDetailsModal';
import { DieDirectActions, directActionCount } from '../components/DieDirectActions';
import { DiceRow } from '../components/DiceRow';
import { RichDescription } from '../components/RichDescription';
import { ScoreResolution } from '../components/ScoreResolution';
import { RiveDiceProvider, type useSharedRiveDiceFile } from '../RiveDice';
import { text, term } from '../game/richText';
import {useContext} from 'react';
import {Resolution as BoardResolution} from '../components/Resolution';
import {collection} from '../components/resolutionLedger';
import {ConquestReady,AfterScoring} from './KingdomConquest';
import { BattleFinish, ZoneBurst } from './BattleFinish';
import { compact, zoneImpact } from './battleClimax';
import { useEnergy } from './battleEnergy';
import { scorePosition, startAP, type BattleAction, type CompetitiveBattle } from '../game/battle';
import { battleProjection } from './battleProjection';
import { battlePlays } from '../game/battleAvailability';
import { formatExactScore } from '../game/copy';
import { HANDS, handStats, handRequirement, leftHand } from '../game/hands';
import { consumesSelection, normalizeBoardSelection, selectBoardHand, toggleBoardDie, emptySelection, type Selection } from '../game/selection';
import { isRoundOpeningRoll, createOpeningThrowPresentation } from '../game/openingThrow';
import type { GameEvent, HandId } from '../game/types';
import type { MemberId as Side } from '../game/participantScope';
import type { DiceDisplay } from '../uiSettings';
import type { FixtureSettings } from './battleFixtures';
import type { Mode } from './NpcControls';
import { FLAMES, hasOwnedChargeFlame } from '../game/flames';
import { allInMultiplier } from '../game/flameScaling';
import { ITEMS, itemEffect } from '../game/items';
import './battlePreview.css';

import { quickenFactor, quickenRanks, flurryRange } from '../game/battleUpgrades';
import { TeamBattle } from '../game/teamBattle';
const pair: Side[] = ['opponent', 'human'],
  trio: Side[] = ['opponent', 'human', 'ally'];
const portraits = {
  Hunter: 'hunter',
  Police: 'police',
  Enforcer: 'enforcer',
  Wanderer: 'pilgrim',
  Manual: 'hunter',
} as const;
const colors = { hexer:'#b4d798', hunter: '#62d1c8', police: '#76beff', enforcer: '#ff776b', pilgrim: '#b1a5ff' };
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
  'Enforcer ready to fire':
    'character=Enforcer&first=opponent&seed=lab0&lead=90&steps=tank0,tank2,tank3&pause=1',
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
export type PreviewProps = {
  payment?: { action: BattleAction; flurry: boolean };
  launching: boolean;
  scene: Presentation;
  speed: import('./NpcControls').Speed;
  changeSpeed: (v: import('./NpcControls').Speed) => void;
  actionLabel?: string;
  settings: Pick<FixtureSettings, 'baseAP' | 'seed' | 'upgrades'> & { combat?: { level: number } } & {
    human: { rerolls: number };
  };
  ally?: keyof typeof lines;
  joining?: string;
  reaction?: string;
  futureTribute?:bigint;
  king?: boolean | Guardian;
  saving?: boolean;
  restoredSession?: boolean;
  teaching?: boolean;
  battle: CompetitiveBattle | TeamBattle;
  boards: Record<'opponent' | 'human', ReturnType<CompetitiveBattle['inspect']>> & {
    ally?: ReturnType<CompetitiveBattle['inspect']>;
  };
  frame?: GameEvent;
  locked: boolean;
  instant: boolean;
  mode: Mode;
  notice: string;
  numbers: DiceDisplay;
  setNumbers: (v: DiceDisplay) => void;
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
  receipt?: import('../game/runBattle').BattleReceipt;
  continueRun?: () => void;
  restart: () => void;
  skip: () => void;
  stepFrame: () => void;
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
function orderedHands(ids: readonly HandId[]) {
  const order = availableHandIds({ unlockedHands: ids });
  return [...order.filter((x) => ids.includes(x)), ...ids.filter((x) => !order.includes(x))];
}
function TurnBanner({
  scene,
  king,
  name,
  portrait,
  mood,
  caption,
}: {
  caption?: string;
  scene: Presentation;
  name: string;
  futureTribute?:bigint;
  king?: boolean | Guardian;
  portrait: (typeof portraits)[Mode] | 'hexer';
  mood: ReturnType<typeof expression>;
}) {
  const enemy = scene.call.side !== 'human';
  const stressed = scene.call.stand && scene.reacted;
  const face = scene.call.stand ? (stressed ? 'stressed' : 'neutral') : mood;
  return (
    <div className="turn-shade" role="status">
      <div className="turn-band" data-mood={face} data-side={scene.call.side}>
        {enemy && typeof king==='object' ? <Crown g={king}/> : enemy && king ? <span>↔</span> : enemy && <CharacterEyes character={portrait} pose={portrait==='pilgrim' && scene.call.side==='ally' ? 'determined' : face === 'relieved' ? 'pleased' : 'idle'} />}
        <strong>{enemy ? (name.startsWith('KING ')?'':'THE ') + name.toUpperCase() + '’S TURN' : 'YOUR TURN'}</strong>
        {caption && <span data-danger={scene.call.stand}>{caption}</span>}
        {!caption && scene.call.stand && (
          <span aria-hidden={!stressed} style={{ visibility: stressed ? 'visible' : 'hidden' }}>
            {scene.call.counter ? 'COUNTERATTACK · LAST STAND' : 'LAST STAND'}
          </span>
        )}
      </div>
    </div>
  );
}
export function BattlePreview(p: PreviewProps) {
  const query = new URLSearchParams(import.meta.env.DEV ? location.search : '');
  const { battle: engine, boards, settings, instant, mode, numbers, file, scene } = p;
  const signature = useMemo(() => {
    const entry = engine.configuration.opponent.signature;
    if (!entry) return;
    const king = guardian(entry.kingdom);
    return { hand: entry.hand, color: king.primary, label: king.king + "'s signature Hand." };
  }, [engine]);
  const team = engine instanceof TeamBattle ? engine : null;
  const sides = team ? trio : pair;
  const active = engine.active ?? 'human';
  const status = (id: Side) => (id === 'ally' ? team!.status(id) : engine.status(id));
  const check = (a: BattleAction) =>
    engine instanceof TeamBattle
      ? a.type === 'DECLINE_RECOVERY'
        ? null
        : engine.humanActionError(a)
      : engine.error(engine.command(a));
  const preview = (a: Extract<BattleAction, { type: 'PLAY' }>) =>
    engine instanceof TeamBattle
      ? engine.preview(active, a)
      : engine.preview(engine.active, a.hand, a.dieIds, a.qualificationClaims, a.decisionMs);
  const b = {
    active,
    status,
    sequence: engine.sequence,
    turn: engine.turn,
    required: engine.required,
    lastStand: engine.lastStand,
    result: engine.result,
    ap: engine instanceof TeamBattle ? engine.ap(active) : engine.ap,
    bonusAPRemaining: engine.bonusAPRemaining,
    endZone: engine instanceof TeamBattle ? engine.zone : engine.endZone,
    difference: engine instanceof TeamBattle ? engine.position('home').lead : engine.difference,
    scope: (id: Side) => (id === 'ally' ? team!.scope(id) : engine.scope(id)),
  };
  const frame = scene.event ?? p.frame,
    locked = p.locked;
  const blocking = scene.busy || locked;
  const [review, reviewing] = useState((query.has('review') || query.has('freeze')) && !query.has('clean'));
  const [flame, inspectFlame] = useState<FlameDetailsTarget | null>(null);
  const [menu, toggleMenu] = useState(false);
  const [moving, move] = useState(false);
  const reduced = useReducedMotion() || reduceMotion();
  const rim = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<Side>(
    scene.target ??
      (query.get('view') === 'opponent' && b.status(b.active).stage !== 'decision' ? 'opponent' : b.active),
  );
  const [panel, open] = useState<
    | null
    | 'tips'
    | 'score'
    | 'actions'
    | { side: Side; points: Sources }
    | { side: Side; hand: HandId }
    | { side: Side; die: number }
  >(null);
  const campaign = useCampaignMenu();
  const assignment = campaign && (campaign.run.rulesRevision ?? 1) >= 29 ? currentQuest(campaign.run) : undefined;
  const animated = campaign?.diceRenderer !== 'classic';
  const [rollingChoice, setRollingChoice] = useState(false);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const menuBlocked = menu || !!campaign?.overlay;
  const [tools, showTools] = useState(false);
  const [paused, pause] = useState(query.has('pause'));
  const [selection, choose] = useState<Selection>(() => {
    const saved = sessionStorage.getItem(team ? 'allied.hand' : 'duel.hand');
    if (saved) {
      try {
        const x = JSON.parse(saved);
        if (
          x.url === location.search &&
          x.seq === b.sequence && x.turn === b.turn && b.active === 'human' &&
          x.id === b.scope('human').encounterId && x.attempt === team?.scope('human').attempt &&
          (team
            ? p.restoredSession &&
              x.attempt === team.scope('human').attempt &&
              x.id === team.scope('human').encounterId
            : String(x.selection.dieIds) === String(boards.human.selection.dieIds))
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
    sessionStorage.setItem(
      team ? 'allied.hand' : 'duel.hand',
      JSON.stringify({
        turn: b.turn, attempt: team?.scope('human').attempt,
        id: b.scope('human').encounterId,
        url: location.search,
        seq: b.sequence,
        selection,
      }),
    );
  }, [selection, b.sequence]);
  const [claimKey, setClaimKey] = useState<string>();
  const ownership = JSON.stringify([b.scope('human'), b.turn, b.active, !!b.result]);
  const lastOwner = useRef(ownership);
  const account=boards.opponent.board.participant?.hexer;
  const portrait = account ? 'hexer' : portraits[mode];
  const rival = mode === 'Manual' ? 'Hunter' : mode;
  const g=typeof p.king==='object'?p.king:undefined;
  const name = account ? 'Hexer' : g ? g.king : p.king ? 'Clockwork King' : rival;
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
  const actorTitle = name;
  const actorName = actor === 'ally' ? p.ally! : name;
  const speaker = scene.call.side === 'ally' ? p.ally! : name;
  const label = (id: Side) =>
    id === 'human' ? 'YOU' : id==='opponent'&&g?g.king:'THE ' + (id === 'ally' ? p.ally! : name).toUpperCase();
  const energy = useEnergy(p, actor, apSources(ap, now.bonus), reduced);
  const conquest=useContext(ConquestReady);
  const payout=useMemo(() => campaign && conquest && p.receipt?.payout
    ? collection(campaign.run) : null, [campaign?.run, !!conquest, p.receipt]);
  const result = locked ? null : b.result;
  const [restored] = useState(() => !!b.result);
  const [recovery, recover] = useState<Side>();
  useLayoutEffect(() => {
    if (locked || instant || result || last.current.required <= 0n) return;
    const who = last.current.actor;
    if (
      b.status(who).stage === 'decision' ||
      (who !== 'opponent' ? b.difference : -b.difference) <= -b.endZone ||
      (b.active !== who && b.lastStand)
    )
      return;
    recover(who);
    const timer = setTimeout(() => recover(undefined), 520 * scene.rate);
    return () => {
      clearTimeout(timer);
      recover(undefined);
    };
  }, [locked, b.sequence, instant]);

  const [manual, inspect] = useState(query.has('view') && !scene.busy && query.get('view') !== b.active);
  const surface = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    for (const node of surface.current!.children)
      if (
        node instanceof HTMLElement &&
        !node.matches('.turn-shade,.battle-greeting,.skip-entry,.stage-tools,.duel-field')
      )
        node.inert = scene.busy;
  }, [scene.busy, review, paused]);
  const gesture = useRef<number[] | null>(null);
  const canView =
    b.status(b.active).stage !== 'decision' &&
    !blocking && !rollingChoice && !inventoryOpen &&
    !moving &&
    (actor === 'human' || !!result || (!!team && !p.npcPlay));
  const humanReady = !p.saving && !scene.paused && !result && !blocking && actor === 'human';
  const interactive = humanReady && !menuBlocked && view === 'human';
  const duration = reduced || instant ? 0 : manual ? 210 : 350 * scene.rate;
  // Measure both destinations without moving the labels. Only the outline travels.
  useLayoutEffect(() => {
    const track = rim.current!;
    const button = track.parentElement!.querySelector<HTMLButtonElement>('button.' + view)!;
    const measure = () => {
      track.style.width = button.offsetWidth + 'px';
      track.style.transform = 'translateX(' + button.offsetLeft + 'px)';
    };
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(track.parentElement!);
    resize.observe(button);
    return () => resize.disconnect();
  }, [view, name]);
  const lastView = useRef(view);
  useLayoutEffect(() => {
    if (lastView.current === view) {
      if (!duration) move(false);
      return;
    }
    lastView.current = view;
    if (!duration) {
      move(false);
      return;
    }
    move(true);
    const timer = setTimeout(() => move(false), duration);
    return () => clearTimeout(timer);
  }, [view, !!duration]);
  useLayoutEffect(() => {
    p.setViewLock(
      (!!team && view !== actor) ||
        paused ||
        !!panel ||
        moving ||
        inventoryOpen || menuBlocked ||
        !!flame ||
        tools ||
        blocking ||
        scene.paused,
    );
  }, [view, actor, paused, panel, moving, inventoryOpen, menuBlocked, flame, tools, blocking, scene.paused]);
  useLayoutEffect(() => {
    if (locked) return;
    // The parent schedules the announcement on the same layout pass that releases playback.
    if (!scene.busy && !result && !instant && last.current.actor !== actor && (!team || scene.call.side!==actor)) return;
    if (scene.target) {
      setView(scene.target);
      inspect(false);
    } else if (
      !scene.busy &&
      (last.current.actor !== actor || b.status(actor).stage === 'decision' || (!manual && view !== actor))
    ) {
      setView(actor);
      inspect(false);
    }
    if (!scene.busy || scene.target === actor) last.current = now;
  }, [locked, actor, b.sequence, scene.stage, scene.target]);
  function navigate(id: Side) {
    if (!canView || id === view) return;
    surface.current?.querySelector<HTMLButtonElement>('.duel-names .' + id)?.focus({ preventScroll: true });
    setView(id);
    inspect(true);
  }
  const h = boards.human.board;
  const decision = useMemo(
    () => (blocking ? undefined : engine.wagerDecision),
    [engine, b.sequence, blocking],
  );
  const allIn = h.flameSlots.find((f) => f?.type === 'allIn');
  const pressure = h.participant?.pressure;
  const needed = pressure && pressure.target > h.score ? pressure.target - h.score : 0n;
  const candidates = useMemo(
    () =>
      selection.hand
        ? battlePlays(h, selection.dieIds).filter(
            (a) => a.hand === selection.hand && a.dieIds.length === selection.dieIds.length,
          )
        : [],
    [selection, h],
  );
  const claim = Math.max(0, candidates.findIndex(a => JSON.stringify(a.qualificationClaims) === claimKey));
  const [clock] = useState(() => new DecisionTimer());
  const timed = h.flameSlots.some(f => f?.type === 'speedDemon');
  const elapsed = useDecisionClock(clock, h, timed, !interactive || moving || !!flame || !!panel ||
    tools || rollingChoice || inventoryOpen || paused || scene.hidden || !!decision, b.turn);
  const action = candidates[claim];
  useLayoutEffect(() => {
    const changed = lastOwner.current !== ownership;
    lastOwner.current = ownership;
    if (changed || b.active !== 'human' || b.result) {
      choose(emptySelection());
      setClaimKey(undefined);
    } else if (!locked && selection.dieIds.length) {
      const next = normalizeBoardSelection(h, selection);
      if (next.hand && !action) next.hand = null;
      if (next.hand !== selection.hand || String(next.dieIds) !== String(selection.dieIds)) choose(next);
      if (claimKey && JSON.stringify(action?.qualificationClaims) !== claimKey) setClaimKey(undefined);
    }
  }, [ownership, b.sequence, locked]);
  const selectedPreview = useMemo(
    () => (action && humanReady && !check(action) ? preview(timed ? {...action, decisionMs: elapsed} : action) : null),
    [action, humanReady, engine, b.sequence, timed, elapsed],
  );
  const forecast = interactive ? selectedPreview : null;
  // Candidate discovery enumerates legal combinations. Never run it on transient
  // opening faces, scoring snapshots or count-up frames. Live cues still use frame.
  const [flameGate] = useState(() => new CandidateFlamePresentationPlaybackGate());
  const flameHints = useMemo(
    () => flameGate.resolve(!humanReady, () => deriveFlamePresentations(h, selectedPreview, elapsed)),
    [flameGate, humanReady, h, selectedPreview, elapsed],
  );
  const reroll: BattleAction = { type: 'MANUAL_REROLL', dieIds: selection.dieIds };
  const perform = (a: BattleAction) => {
    if (moving || menuBlocked || flame || !interactive || check(a)) return;
    const sequence = engine.sequence;
    p.send(timed && a.type === 'PLAY' ? {...a, decisionMs: clock.elapsed(performance.now())} : a);
    if (engine.sequence !== sequence && consumesSelection(a.type)) {
      choose(emptySelection());
      setClaimKey(undefined);
    }
  };
  const change = (s: Selection) => {
    choose(s);
    p.select(s.dieIds);
    setClaimKey(undefined);
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        !moving &&
        !menuBlocked &&
        !flame &&
        playShortcut(e) &&
        action &&
        interactive &&
        !panel &&
        !tools && !rollingChoice && !inventoryOpen && !document.querySelector('[role="dialog"]')
      ) {
        e.preventDefault();
        perform(action);
      }
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  });
  const visible = (id: Side) =>
    frame?.participant?.participantId === id && frame.board ? frame.board : boards[id]!.board;
  const side = frame?.participant?.participantId;
  const player = visible('human');
  // Reordering must not invalidate the availability cache on each animation frame.
  const scorecard = useMemo(
    () =>
      player.participant
        ? {
            ...player,
            participant: {
              ...player.participant,
              availableHands: orderedHands(player.participant.availableHands),
            },
          }
        : player,
    [player],
  );
  const allyScore = team ? visible('ally').score : 0n;
  const opponentScore=visible('opponent').score-(p.futureTribute??0n);
  const peer =
    side === 'opponent'
      ? player.score + allyScore
      : opponentScore - (side === 'ally' ? player.score : allyScore);
  const transfer = useBattleTransfer(frame, peer, b.endZone, scene.rate, reduced);
  const personal = (side === 'human' ? transfer.score : undefined) ?? player.score;
  const friendly = (side === 'ally' ? transfer.score : undefined) ?? allyScore;
  const human = personal + friendly,
    opp = (side === 'opponent' ? transfer.score : undefined) ?? (opponentScore-transfer.pendingTribute);
  const [wallet] = useState(() => new CurrencyTransferController(player.gold, player.temper));
  const previousGold=useRef({gross:account?.stolen??0,refund:account?.refund??0});
  useLayoutEffect(() => {
    if(!account)return;
    const {gross,refund}=previousGold.current;
    const delta=account.refund-refund-(account.stolen-gross);
    previousGold.current={gross:account.stolen,refund:account.refund};
    if(delta && !instant && !reduced && !scene.hidden)
      wallet.presentHexer(boards.human.board.gold,boards.human.board.temper,delta,account.charges.at(-1)!.dieId,scene.rate);
    else wallet.cancelAndSnap(player.gold,player.temper);
  },[account?.stolen,account?.refund,player.gold,player.temper,instant,reduced,scene.hidden,scene.rate,wallet]);
  useLayoutEffect(() => {
    if(account && (side!=='human'||!frame||account.refund))return;
    if (side === 'human' && frame && !reduced)
      wallet.presentScoringFrame(frame, '.duel-board.human:not(.away) ', scene.rate);
    else wallet.cancelAndSnap(player.gold, player.temper);
  }, [wallet, frame, side, reduced, scene.rate, player.gold, player.temper]);
  useLayoutEffect(() => () => wallet.cancelAndSnap(0, 0), [wallet]);
  const pos = scorePosition(human, opp, b.endZone);
  const lead = human - opp;
  const threatened = lead <= -b.endZone ? 'human' : lead >= b.endZone ? 'opponent' : undefined;
  const impact =
    !h.scoreWagers.pendingDoubleOrNothing &&
    (transfer.landed || frame?.type === 'SCORE_ADDED') &&
    zoneImpact(frame, peer, b.endZone);
  const fracture =
    result?.reason === 'knockout' && !restored && !instant && !reduced ? result.outcome : undefined;
  const intent =
    actor !== 'human' && !locked && !instant && !result && p.npcPlay && (team || !check(p.npcPlay))
      ? p.npcPlay
      : undefined;
  const selected = intent ? preview(intent) : forecast;
  const wager = selected?.wager;
  const projected = selected
    ? battleProjection(
        actor === 'opponent' ? 'opponent' : 'human',
        human,
        opp,
        b.endZone,
        selected.movement,
      )
    : null;
  const prior = useRef<typeof projected>(null);
  useLayoutEffect(() => {
    if (!locked) prior.current = projected;
  });
  const target = locked && p.playingHand ? prior.current : projected;
  const pending =
    target && ((target.side === 'human') === (target.contribution > 0n) ? target.difference > lead : target.difference < lead) ? target : null;
  const threat = pending?.threatens && pending.side === 'human' && pending.contribution > 0n
    && !locked && !timed && !wager?.uncertain ? radiance(pending.difference, b.endZone) : undefined;
  const hint = frame?.wagerRemoval
    ? '−' + compact(frame.wagerRemoval.before - frame.wagerRemoval.after) + ' SCORE'
    : wager
      ? wager.meetsTarget
        ? wager.uncertain
          ? 'PROJECTED SUCCESS'
          : 'ALL IN SUCCEEDS'
        : wager.uncertain
          ? 'SHORT · EXTRAS MAY HELP'
          : 'ALL IN FAILS · 0 PTS'
      : !projected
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
    ? (actor === 'human' ? 'Your' : actor === 'ally' ? 'Ally’s' : 'Opponent’s') +
      ' selected Hand projects ' +
      formatExactScore(projected.contribution) +
      ' points before extra plays. Projected difference ' +
      String(projected.difference) +
      '. ' +
      hint + (threat === undefined ? '' : ap.remaining > 1 || selected?.projectsFlurry
        ? '. Further actions may change the lead before turn end.'
        : '. Last Stand is checked at turn end after all scoring resolves.')
    : undefined;
  const mood =
    (scene.call.preview ? expressions.find((x) => x === query.get('expression')) : undefined) ??
    expression(
      scene.call.side === 'ally' ? -lead : lead,
      b.endZone,
      scene.call.stand,
      Math.min(100, Math.max(11, parseInt(query.get('strong') || '60') || 60)),
    );
  useLayoutEffect(() => {
    if (!intent || view !== actor) return;
    const row = document.querySelector<HTMLElement>(
      '.duel-board.' + actor + ' [data-tutorial="hand-' + intent.hand + '"]',
    );
    const card = row?.closest('.scorecard-panel');
    if (!row || !card) return;
    const r = row.getBoundingClientRect(),
      bounds = card.getBoundingClientRect();
    const change = Math.min(0, r.top - bounds.top) || Math.max(0, r.bottom - bounds.bottom);
    if (change) card.scrollBy({ top: change, behavior: reduced ? 'instant' : 'smooth' });
  }, [intent, view]);
  const modalDie =
    panel && typeof panel === 'object' && 'die' in panel
      ? boards[panel.side]!.board.dice.find((d) => d.id === panel.die)
      : null;
  const next = (value: string) => {
    sessionStorage.removeItem('roll-call.dev.battle-preview.v1');
    location.assign('/battle-preview?' + value);
  };
  const replay = (patch: string) => {
    const url = new URLSearchParams(query);
    for (const key of [
      'banner',
      'intro',
      'steps',
      'freeze',
      'stand',
      'view',
      'pause',
      'expression',
      'immediate',
      'speed',
    ])
      url.delete(key);
    new URLSearchParams(patch).forEach((v, k) => url.set(k, v));
    next(url.toString());
  };
  useEffect(() => {
    if (!scene.busy) return;
    const handle = (e: KeyboardEvent) => {
      if (
        e.repeat ||
        (e.key !== 'Escape' && e.target instanceof Element && e.target.closest('button,select,input'))
      )
        return;
      if (e.key === 'Escape') scene.skip();
      else if (
        (e.key === 'Enter' || e.key === ' ') &&
        (scene.stage === 'dialogue' || scene.stage === 'interject')
      )
        scene.advance();
      else return;
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    window.addEventListener('keydown', handle, true);
    return () => window.removeEventListener('keydown', handle, true);
  }, [scene]);
  const title = scene.stage === 'exhausted' ? 'OUT OF MOVES' : decision
    ? 'DOUBLE OR NOTHING'
    : scene.stage === 'banner' && scene.call.preview
      ? scene.call.side === 'human'
        ? 'YOUR TURN'
        : (name.startsWith('KING ')?'':'THE ') + name.toUpperCase() + '’S TURN'
      : scene.opening && scene.stage !== 'banner'
        ? 'OPENING ROLL'
        : result
          ? (result.reason === 'stalemate'
              ? 'STALEMATE · '
              : result.reason === 'knockout'
                ? 'KNOCKOUT · '
                : '') + (result.outcome === 'escape' ? 'ESCAPED' : result.outcome.toUpperCase())
          : stand
            ? required
              ? (actor !== 'opponent' ? 'YOUR' : 'THEIR') +
                ' LAST STAND · ' +
                compact(required) +
                ' PTS TO SURVIVE'
              : 'RECOVERED · ADRENALINE'
            : actor === 'human'
              ? 'YOUR TURN'
              : label(actor) + '’S TURN';
  useLayoutEffect(() => {
    const cards = Array.from(surface.current!.querySelectorAll<HTMLElement>('.scorecard-panel'));
    const update = () => {
      for (const card of cards) {
        const more = card.scrollHeight - card.clientHeight - card.scrollTop > 2;
        card.toggleAttribute('data-more', more);
      }
    };
    const resize = new ResizeObserver(update);
    for (const card of cards) {
      resize.observe(card);
      if (card.firstElementChild) resize.observe(card.firstElementChild);
      card.addEventListener('scroll', update, { passive: true });
    }
    update();
    return () => {
      resize.disconnect();
      for (const card of cards) card.removeEventListener('scroll', update);
    };
  }, [player, view]);
  const rerollReason = !selection.dieIds.length
    ? 'Select Dice to reroll.'
    : interactive
      ? check(reroll)
      : 'Return to your board on your turn.';
  const completed = useRef('');
  useLayoutEffect(() => {
    const paid = p.payment?.action;
    if (!paid) return;
    const label =
      paid.type === 'PLAY'
        ? 'played ' + HANDS[paid.hand].name
        : paid.type === 'MANUAL_REROLL'
          ? 'rerolled Dice'
          : 'used an Item';
    completed.current = (actor === 'human' ? 'You' : actorName) + ' ' + label + '. ';
  }, [actor, name, p.payment]);
  const arena = (
    <Container
      ref={surface}
      component="main"
      size={1180}
      px={{ base: 6, sm: 'sm' }}
      py={8}
      className={
        'app-container screen-theme active-gameplay duel rive-dice-game' +
        (stand ? ' stand' : '') +
        (instant ? ' instant' : '')
      }
      data-team={team ? 'allied' : undefined}
      data-moving={moving}
      data-view={view}
      data-turn={actor}
      data-frame={frame?.type}
      data-preparing={scene.preparing}
      data-frozen={scene.paused || scene.hidden}
      data-stage={scene.stage}
      data-sequence={b.sequence}
      data-action={p.actionLabel}
      data-speed={p.speed}
      data-reduced={reduced}
      aria-busy={blocking || moving}
      style={
        {
          '--screen-primary': p.king ? (g??KINGDOMS.clockwork).primary : '#359ffc',
          ...(p.king && {'--screen-secondary':(g??KINGDOMS.clockwork).secondary}),
          '--beat': scene.rate,
          '--banner-ms': scene.bannerMs + 'ms',
          '--rival': p.king ? (g??KINGDOMS.clockwork).primary : colors[portrait],
          '--travel': duration + 'ms',
          '--needle': pos + '%',
        } as CSSProperties
      }
    >
      {(scene.stage === 'interject' ||
        scene.stage === 'joined' ||
        scene.stage === 'dialogue' ||
        (scene.stage === 'reveal' && (!query.has('intro') || query.get('intro') === '1'))) && (
        <section className="battle-greeting" aria-label="Battle introduction">
          {p.ally && scene.stage !== 'dialogue' ? (
            <button className="joining" onClick={scene.advance}>
              <div>
                <CharacterEyes character={portrait} pose="idle" />
                <CharacterEyes character={portraits[p.ally]} pose="idle" />
              </div>
              <strong>
                {label('ally')}
                {scene.stage === 'interject' ? '' : ' HAS JOINED YOU'}
              </strong>
              {scene.stage === 'interject' && (
                <>
                  <span>{p.joining}</span>
                  <small>CONTINUE</small>
                </>
              )}
            </button>
          ) : (
            <button disabled={scene.stage !== 'dialogue'} onClick={scene.advance}>
              {p.king ? <strong>↔ THE PENDULUM</strong> : <CharacterEyes character={portrait} pose={reduced ? 'idle' : 'entrance'} />}
              <strong>THE {name.toUpperCase()}</strong>
              <span>{p.king ? (boards.human.board.bossSilenced ? 'The Pendulum is silenced.' : KINGDOMS.clockwork.rule) : lines[rival]}</span>
              <small>CONTINUE</small>
            </button>
          )}
        </section>
      )}
      {scene.stage === 'exhausted' && <div className="turn-shade" role="status" aria-atomic="true">
        <div className="turn-band exhaustion-band" data-side={scene.exhausted[0]}>
          {scene.exhausted.map(id => <div key={id}>
            <strong>{label(id).toUpperCase()}</strong>
            <p>{id === 'human' ? 'have' : 'has'} run out of moves.</p>
          </div>)}
          {!result && <small>{label(b.active)} {b.active === 'human' ? 'continue' : 'continues'}.</small>}
        </div>
      </div>}
      {team && scene.stage === 'banner' && scene.call.side === 'opponent' && p.reaction && (
        <div className="team-reaction" role="status">
          THE {p.ally?.toUpperCase()} · “{p.reaction}”
        </div>
      )}
      {scene.stage === 'banner' && (
        <TurnBanner
          scene={scene}
          name={speaker}
          king={scene.call.side==='opponent'?p.king:undefined}
          portrait={scene.call.side === 'ally' ? portraits[p.ally!] : portrait}
          mood={mood}
          caption={
            team
              ? required > 0n
                ? (scene.call.counter ? 'COUNTERATTACK · ' : '') +
                  'LAST STAND · ' +
                  compact(required) +
                  ' POINTS TO SURVIVE'
                : stand
                  ? 'RECOVERED · ADRENALINE'
                  : scene.call.side === 'ally'
                    ? p.reaction
                    : undefined
              : undefined
          }
        />
      )}
      {scene.busy && scene.opening && !scene.call.preview && (
        <button className="skip-entry" onClick={scene.skip}>
          Skip
        </button>
      )}
      {import.meta.env.DEV && review && (
        <aside className="stage-tools">
          <button onClick={() => scene.pause(!scene.paused)}>{scene.paused ? 'Resume' : 'Pause'}</button>
          <button onClick={locked ? p.stepFrame : scene.advance}>Next stage</button>
          <select
            aria-label="Presentation speed"
            value={p.speed}
            onChange={(e) => p.changeSpeed(e.target.value as PreviewProps['speed'])}
          >
            {['Standard', 'Accelerated', 'Instant'].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <button
            onClick={() => {
              scene.pause(false);
              reviewing(false);
            }}
          >
            Hide
          </button>
        </aside>
      )}
      <GameplayHeader earnedTemper={!!campaign?.run.stats.temperEarned}
        board={payout && campaign?{...visible('human'),temper:campaign.run.temper}:visible('human')}
        flamePresentation={flameHints}
        seed={settings.seed}
        event={frame?.participant?.participantId === 'human' ? frame : null}
        openFlameDetails={inspectFlame}
        openMenu={() => toggleMenu(true)}
        questTitle={campaign && assignment && ['active', 'failed'].includes(assignment.stage)
          ? stageIndicator => <QuestButton state={campaign.run} quest={assignment} round={player.round}
              disabled={!interactive || moving || !!panel || !!flame} onOpenChange={setInventoryOpen}
              stageIndicator={stageIndicator}/>
          : undefined}
        inventory={campaign ? <ItemInventory board={player}
          state={{...campaign.run, ...h, diceInventory: boards.human.inventory, battleJournal: undefined}}
          busy={!interactive || moving || !!flame || !!panel}
          onOpenChange={setInventoryOpen}
          battleError={(itemId,target) => check({type:'ACTIVATE_ITEM',itemId,target})}
          submit={a => {
            if (a.type !== 'ACTIVATE_ITEM' || !interactive || moving || flame || check(a)) return false;
            perform(a);
            return true;
          }} /> : <HeaderInventory board={player} open={() => open('actions')} />}
        progress={null}
      />
      {decision && (
        <Modal
          opened
          centered
          title="DOUBLE OR NOTHING"
          onClose={() => {}}
          withCloseButton={false}
          closeOnEscape={false}
          closeOnClickOutside={false}
          size="sm"
        >
          <div style={{ display: 'grid', gap: 12, overflowWrap: 'anywhere' }}>
            <div>
              Give up {formatExactScore(decision.offer.packageScore)} points and reopen{' '}
              <strong>{HANDS[decision.offer.hand].name}</strong> for ×{decision.offer.factor} XMULT. Replaying
              costs 1 AP. The wager carries across turns.
            </div>
            {(decision.danger || decision.blocked) && (
              <strong role="alert" style={{ color: '#ffa782' }}>
                {decision.danger && 'Accepting this wager will leave you facing Knockout. '}
                {decision.blocked && 'No recovery action remains. Accepting would mean immediate defeat.'}
              </strong>
            )}
            <Button
              data-autofocus
              variant="light"
              onClick={() => perform({ type: 'DECLINE_DOUBLE_OR_NOTHING', reason: 'ignored' })}
            >
              Keep Score
            </Button>
            <Button
              color="orange"
              disabled={decision.blocked}
              onClick={() => perform({ type: 'ACCEPT_DOUBLE_OR_NOTHING' })}
            >
              Accept wager
            </Button>
          </div>
        </Modal>
      )}
      <FlameDetailsModal
        board={h}
        target={flame}
        busy={locked}
        actionsEnabled={false}
        onClose={() => inspectFlame(null)}
        submit={() => false}
      />
      <div className="duel-summary" role="status" aria-atomic="true">
        {!blocking && !moving && (
          <>
            {!result && completed.current}
            {title}. {view === 'human' ? 'Your board' : label(view) + ' board, read only'}.{' '}
            {lead === 0n
              ? 'Tied'
              : lead > 0n
                ? 'You lead by ' + compact(lead)
                : 'You trail by ' + compact(-lead)}
            .{' '}
            {!result && (
              <>
                {ap.remaining} AP for {actor === 'human' ? 'you' : actorName}.{' '}
              </>
            )}
            {forecast && action && HANDS[action.hand].name + '. ' + description}
          </>
        )}
      </div>
      <GameMenu {...campaign} diceDisplay={numbers} setDiceDisplay={p.setNumbers}
        drawerOpen={menu} setMenu={toggleMenu} rendererSwitchDisabled={blocking}
        battleSpeed={p.speed} changeBattleSpeed={value => {
          p.changeSpeed(value as PreviewProps['speed']);
          campaign?.setSpeed(value === 'Instant' ? 'instant' : value === 'Accelerated' ? 'accelerated' : 'sequenced');
        }}>
        <Button variant="default" onClick={() => { toggleMenu(false); open('tips'); }}>Battle tips</Button>
        <Button variant="default" onClick={() => { toggleMenu(false); open('actions'); }}>Items and actions</Button>
        {paused && <Button onClick={() => { toggleMenu(false); pause(false); }}>Resume opponent</Button>}
          {import.meta.env.DEV && !p.continueRun && (
            <>
              <Button variant="default" leftSection={<IconRefresh size={17} />} onClick={p.restart}>
                Restart battle
              </Button>
              {!team && (
                <Button
                  variant="default"
                  leftSection={<IconAdjustmentsHorizontal size={17} />}
                  onClick={() => {
                    toggleMenu(false);
                    showTools(true);
                  }}
                >
                  Review
                </Button>
              )}
            </>
          )}
      </GameMenu>
      {import.meta.env.DEV && <aside className="battle-lab" hidden={!tools}>
        <Button onClick={() => showTools(false)}>Close review</Button>
        <fieldset>
          <legend>Playtesting · restart with this build</legend>
          {['early', 'intermediate', 'heavy', 'rogue', 'economic', 'late'].map((tour) => (
            <button
              key={tour}
              onClick={() =>
                next(
                  'tour=' + tour + '&character=' + name + '&intro=1&level=' + (settings.combat?.level ?? 1),
                )
              }
            >
              {tour}
            </button>
          ))}
        </fieldset>
        <fieldset>
          <legend>Presentation · isolated replay</legend>
          {Object.entries({
            'Replay introduction': 'intro=1',
            'Opponent opening': 'intro=opponent',
            'Human opening': 'intro=human',
            'Your turn': 'banner=human',
            'Their turn': 'banner=opponent',
            'Last Stand': 'banner=opponent&stand',
            'Immediate reaction': 'banner=opponent&stand&immediate',
          }).map(([label, url]) => (
            <button key={label} onClick={() => replay(url + '&review')}>
              {label}
            </button>
          ))}
          <select
            aria-label="Preview expression"
            value=""
            onChange={(e) => replay('banner=opponent&review&expression=' + e.target.value)}
          >
            <option disabled value="">
              Expression
            </option>
            {expressions.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <button
            onClick={() => {
              reviewing(true);
              showTools(false);
            }}
          >
            Show stage controls
          </button>
        </fieldset>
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
            {['basic', 'rogue', 'balanced', 'right', 'left', 'free', 'income', 'forged', 'density'].map(
              (k) => (
                <option key={k}>{k}</option>
              ),
            )}
          </select>
        </label>
        {p.tools}
        {p.footer}
      </aside>}
      {paused && !query.has('clean') && (
        <button className="resume" onClick={() => pause(false)}>
          Resume opponent
        </button>
      )}
      <header className="duel-head" data-danger={pos <= 12 ? 'human' : pos >= 88 ? 'opponent' : ''}>
        {g && <TrialStatus g={g} board={player} enabled={interactive} choose={dieId=>p.send({type:'UNLOCK_WARDEN_DIE',dieId})}/>}
        {p.king && !g && <div role="status" className="king-pendulum">
          ↔ THE PENDULUM · {player.bossSilenced ? 'SILENCED' : player.boss?.type==='pendulum' &&
            player.boss.requestedSection.toUpperCase()+' REQUESTED · OTHER SIDE ×0.5'}
        </div>}
        <div className="duel-names" role="group" aria-label="View participant board">
          <div className="view-rim" ref={rim} aria-hidden="true" />
          <button
            className="round-score-readout battle-difference"
            tabIndex={team ? -1 : undefined}
            onClick={() => open('score')}
            aria-label={'Score difference ' + (lead > 0n ? '+' : '') + formatExactScore(lead)}
            style={{
              color:
                'color-mix(in srgb, ' +
                (lead < 0n ? '#ff858b' : '#69ef9e') +
                ' ' +
                Math.abs(pos - 50) * 2 +
                '%, #f2f4f7)',
            }}
          >
            {lead > 0n ? '+' : lead < 0n ? '−' : ''}
            {compact(lead < 0n ? -lead : lead)}
          </button>
          {sides.map((id) => (
            <button
              key={id}
              disabled={!canView && !moving}
              aria-disabled={!canView}
              className={id}
              data-finished={!blocking && status(id).stage === 'finished'}
              aria-label={
                'View ' +
                (id === 'human' ? 'your' : id === 'ally' ? p.ally + ' ally' : name) +
                ' board' +
                (status(id).stage === 'finished' ? ', exhausted' : '')
              }
              onKeyDown={(e) => {
                if (team && ['ArrowLeft', 'ArrowRight'].includes(e.key)) {
                  e.preventDefault();
                  navigate(sides[sides.indexOf(view) + (e.key === 'ArrowLeft' ? -1 : 1)] ?? view);
                }
              }}
              aria-pressed={view === id}
              onClick={() => navigate(id)}
            >
              {label(id)}
            </button>
          ))}
        </div>
        <button
          className="pressure"
          data-danger={threatened}
          data-urgent={stand && threatened === (actor === 'ally' ? 'human' : actor)}
          data-break={fracture}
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
            data-radiant={threat !== undefined || undefined}
            data-still={reduced || instant}
            style={{ '--light': threat } as React.CSSProperties}
            data-threat={pending?.threatens ? actor : undefined}
          >
            <span
              className="advantage"
              style={{
                left: Math.min(50, pos) + '%',
                width: Math.abs(pos - 50) + '%',
                background: lead < 0n ? '#ed606c' : '#44cc82',
              }}
            />
            <i />
            {fracture && (
              <ZoneBurst fracture side={fracture === 'victory' ? 'opponent' : 'human'} rate={scene.rate} />
            )}
            {impact && threatened && !reduced && <ZoneBurst side={threatened} rate={scene.rate} />}
            {pending && (
              <span
                aria-hidden="true"
                className="pressure-projection"
                data-side={pending.contribution < 0n ? 'opponent' : pending.side}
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
            <b>{hint && required > 0n ? 'LAST STAND · ' + compact(required) + ' PTS' : title}</b>
            <span className={hint ? 'projection-hint' : undefined}>
              {hint ||
                (team &&
                !blocking &&
                !result &&
                actor === 'ally' &&
                status('human').stage === 'finished' &&
                !stand
                  ? 'ALLY CONTINUES'
                  : stand
                    ? 'ADRENALINE ×2'
                    : 'END ZONE ' + compact(b.endZone))}
            </span>
          </div>
        </button>
      </header>
      <div
        className="duel-field"
        data-review-turn={import.meta.env.DEV ? engine.turn : undefined}
        onTouchStart={(e) => {
          gesture.current =
            !canView ||
            e.touches.length !== 1 ||
            (e.target as Element).closest(
              'button,input,select,.dice-dock,.scorecard-row-shell,[draggable=true]',
            )
              ? null
              : [e.touches[0].clientX, e.touches[0].clientY];
        }}
        onTouchCancel={() => {
          gesture.current = null;
        }}
        onTouchEnd={(e) => {
          if (!gesture.current) return;
          const dx = e.changedTouches[0].clientX - gesture.current[0];
          if (Math.abs(dx) > 65 && Math.abs(e.changedTouches[0].clientY - gesture.current[1]) < 25)
            navigate(
              team ? (sides[sides.indexOf(view) + (dx < 0 ? 1 : -1)] ?? view) : dx < 0 ? 'opponent' : 'human',
            );
          gesture.current = null;
        }}
      >
        {sides.map((id) => {
          const name = id === 'ally' ? p.ally! : actorTitle;
          const intent = id === actor && !locked && !instant ? p.npcPlay : undefined;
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
          const hidden = view !== id;
          // Inactive boards show their next normal budget.
          const points =
            actor === id
              ? ap
              : team
                ? team.ap(id)
                : startAP(
                    id === 'ally' ? team!.ap('ally').base : settings.baseAP[id],
                    false,
                    humanSide ? settings.upgrades?.quicken : 0,
                  );
          // Before its first turn the other board previews base AP. Afterwards
          // leave recurring slots hollow until the actual turn starts.
          const waiting = team ? actor !== id && points.spent > 0 : actor !== id && now.turn > 1;
          const depleted = waiting || (!current && b.status(id).stage === 'finished');
          const sources = apSources(
            depleted ? { ...points, remaining: 0 } : points,
            !depleted && actor === id ? now.bonus : 0,
          );
          if (current) {
            if (energy.spent) sources.find((s) => s.id === energy.spent)!.left--;
            if (energy.bonus) {
              sources[2].left++;
              sources[2].capacity++;
            }
            if (energy.charging) sources[1].left = 0;
          }
          const inspectDie = (die: number) => open({ side: id, die });
          return (
            <section
              className={'duel-board ' + id + (current ? ' current' : '') + (hidden ? ' away' : '')}
              key={id}
              style={
                team
                  ? { transform: 'translateX(' + 101 * (sides.indexOf(id) - sides.indexOf(view)) + '%)' }
                  : undefined
              }
              inert={hidden || moving || scene.busy}
              aria-label={humanSide ? 'Your board' : id === 'ally' ? 'Ally board' : 'Opponent board'}
            >
              <Paper
                className={
                  'scorecard-panel' + (event?.type === 'SCORECARD_REFRESHED' ? ' is-refreshing' : '')
                }
                p="xs"
              >
                {event?.type === 'SCORECARD_REFRESHED' && <ScorecardRefresh />}
                <HandScorecard
                  signature={id === 'opponent' ? signature : undefined}
                  board={humanSide ? scorecard : board}
                  freezeAvailability={!!event && locked && event.type !== 'SCORECARD_REFRESHED'}
                  resolvingHand={event?.scorecardHand}
                  busy={locked}
                  inspectOnly={!allow}
                  selection={
                    humanSide
                      ? selection
                      : intent
                        ? { hand: intent.hand, dieIds: intent.dieIds }
                        : emptySelection()
                  }
                  canSubmit={false}
                  submitPreview={null}
                  onSubmit={() => {}}
                  onAcceptDoubleOrNothing={() => {}}
                  onSelect={(hand) =>
                    allow ? change(selectBoardHand(h, selection, hand)) : open({ side: id, hand })
                  }
                />
              </Paper>
              <div className="duel-caption">
                {event && !opening ? (
                  <>
                    <ScoreResolution event={event} busy onSkip={p.skip} />
                    {!event.handScore && event.type !== 'SCORECARD_REFRESHED' && (
                      <small>{event.message}</small>
                    )}
                  </>
                ) : scene.opening && scene.stage !== 'banner' ? (
                  <b>{humanSide ? 'YOU' : (name.startsWith('KING ')?'':'THE ') + name.toUpperCase()}</b>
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
                    {compact(forecast.score)} PTS {forecast.tribute>0n && ' · King +'+compact(forecast.tribute)}{forecast.penalty>0n && ' · Decree −'+compact(forecast.penalty)} {forecast.projectsFlurry ? ' · Flurry +1?' : ''}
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
                  (name.startsWith('KING ')?'':'THE ') + name.toUpperCase()
                ) : (
                  'Viewing The ' + name + '’s board · Read only'
                )}
              </div>
              <RiveDiceProvider
                activePoses={riveActivePoses(
                  board,
                  humanSide
                    ? selection
                    : { hand: intent?.hand ?? null, dieIds: id === actor ? p.npcDice : [] },
                )}
                expandedTray
                participant={b.scope(id)}
                riveFile={animated ? file.riveFile : null}
                status={file.status}
                showNumbers={numbers === 'numerals'}
              >
                <Paper className="dice-dock gameplay-dock" p="xs">
                  <DiceRow
                    participant={b.scope(id)}
                    directActionRows={humanSide ? Math.max(0, ...board.dice.map(d => d.owner === 'player' ? directActionCount(d) : 0)) : 0}
                    renderDirectActions={humanSide ? die => die.owner === 'player' && <DieDirectActions
                      board={board} die={die} busy={locked} actionsEnabled={allow} check={check} submit={perform} /> : undefined}
                    dice={board.dice.filter(d=>board.bossSilenced||board.boss?.type!=='magician'||board.boss.returned||d.id!==board.boss.missingDieId)}
                    wardenLockedIds={!board.bossSilenced&&board.boss?.type==='warden'&&!scene.busy?board.boss.encounterDieIds.filter(id=>board.boss?.type==='warden'&&!board.boss.activeDieIds.includes(id)):[]}
                    rosterSlotById={Object.fromEntries(board.dice.map((d, i) => [d.id, i]))}
                    event={event?.scoreAward?.roll ?? event}
                    animated={animated}
                    display={numbers}
                    fetchTarget={board.fetchTarget}
                    hotPotatoDieId={board.interactiveFlames.hotPotatoDieId}
                    roundState={board.dieRoundState}
                    openingThrow={
                      reduced
                        ? null
                        : opening && {
                            ...opening,
                            durationMs: opening.durationMs * scene.rate,
                            staggerMs: opening.staggerMs * scene.rate,
                          }
                    }
                    beginOpeningThrow={() => true}
                    completeOpeningThrow={() => (scene.busy ? scene.complete(event) : p.finishOpening(event))}
                    cancelOpeningThrow={() => (scene.busy ? scene.complete(event) : p.finishOpening(event))}
                    selected={humanSide ? selection.dieIds : id === actor ? p.npcDice : []}
                    disabled={locked}
                    onClick={(die) => (allow ? change(toggleBoardDie(h, selection, die)) : inspectDie(die))}
                    detailsDisabled={locked}
                    onDetails={inspectDie}
                  />
                </Paper>
                {panel && typeof panel === 'object' && panel.side === id && modalDie?.owner === 'player' && (
                  <CollectibleDetails
                    board={board}
                    die={modalDie}
                    displayedFace={modalDie.value}
                    animatedDice={animated}
                    liveRuntime
                    onClose={() => open(null)}
                  />
                )}
              </RiveDiceProvider>
              {humanSide && !!h.flameSlots.some(Boolean) && (
                <div className="duel-flames">
                  {allIn && pressure && (
                    <button
                      aria-pressed={board.scoreWagers.allInArmed}
                      data-testid="battle-all-in"
                      title={'Required Score from this Play and Free Plays: ' + formatExactScore(needed)}
                      disabled={!allow || !!check({ type: 'TOGGLE_ALL_IN' })}
                      onClick={() => p.send({ type: 'TOGGLE_ALL_IN' })}
                    >
                      ALL IN ×{allInMultiplier(allIn.investedGold)} ·{' '}
                      {board.scoreWagers.allInUsedThisRound
                        ? 'USED'
                        : (board.scoreWagers.allInArmed ? 'ARMED · ' : '') + compact(needed) + (g?.id==='feudal'&&!board.bossSilenced?' NET NEEDED':' NEEDED')}
                    </button>
                  )}
                  {board.scoreWagers.doubleOrNothing && (
                    <strong style={{ fontSize: 12 }}>
                      Replay {HANDS[board.scoreWagers.doubleOrNothing.hand].name} ×
                      {board.scoreWagers.doubleOrNothing.factor}
                    </strong>
                  )}
                  {hasOwnedChargeFlame(board) && (
                    <ChargeMeter board={board} event={event} duration={reduced ? 0 : 600 * scene.rate} />
                  )}
                  {(
                    [
                      ['ACTIVATE_BURN_IT_DOWN', 'Burn It Down', 'burnItDown'],
                      ['TOGGLE_CHARGE', board.chargeArmed ? 'Disarm Charge' : 'Arm Charge', null],
                      ['ACTIVATE_BRIBERY', 'Bribe', 'bribery'],
                      ['ACTIVATE_GREASE_THE_ENGINE', 'Grease the Engine', 'greaseTheEngine'],
                      ['ACTIVATE_DARE_DEVIL', 'Dare Devil', 'dareDevil'],
                    ] as const
                  ).map(([type, label, kind]) => {
                    if (kind ? !h.flameSlots.some((f) => f?.type === kind) : !hasOwnedChargeFlame(h))
                      return null;
                    const a = { type };
                    const reason = b.active === 'human' ? check(a) : 'Wait for your turn.';
                    return (
                      <button
                        key={type}
                        title={reason ?? undefined}
                        aria-description={reason ?? undefined}
                        disabled={!allow || !!reason}
                        onClick={() => perform(a)}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              )}
              {allow && candidates.length > 1 && (
                <select aria-label="Qualification" value={claim} onChange={(e) => setClaimKey(JSON.stringify(candidates[+e.target.value]?.qualificationClaims))}>
                  {candidates.map((a, i) => (
                    <option key={i} value={i}>
                      {a.qualificationClaims?.map((c) => c.effect + ' D' + (h.dice.findIndex(d => d.id === c.dieId) + 1)).join(', ')}
                    </option>
                  ))}
                </select>
              )}
              <Paper className="duel-foot gameplay-actions-panel" p="xs">
                <Points
                  sources={sources}
                  turn={current ? now.turn : 0}
                  more={() => open({ side: id, points: sources })}
                />
                {humanSide ? (
                  result ? (
                    <strong>{scene.stage === 'exhausted' ? 'FINISHED' : result.outcome.toUpperCase()}</strong>
                  ) : (
                    <>
                      <RerollControl onOpenChange={setRollingChoice} board={board} dieIds={selection.dieIds} diceDisplay={numbers} animatedDice={animated}
                        disabled={!allow} battle={{ reason: rerollReason, maxRerolls: settings.human.rerolls, canPredict: a => !check(a) }}
                        submit={a => { if (a.type === 'MANUAL_REROLL' || a.type === 'ACTIVATE_LIGHTNING_STRIKE') perform(a); }} />
                      {allow && !b.status(id).dungeon && ['decision', 'recovery'].includes(b.status(id).stage) ? (
                        <Button className="go" onClick={() => open('actions')}>
                          {b.status(id).stage === 'decision' ? 'DECIDE' : 'RECOVERY'}
                        </Button>
                      ) : (
                        <PlayControl battle label={forecast ? 'PLAY ' + HANDS[action.hand].name : 'PLAY'}
                          description={forecast ? 'PLAY ' + HANDS[action.hand].name + ' · ' + forecast.score + ' points · 1 AP' : 'PLAY · Select a legal Hand on your turn'}
                          reason={forecast ? 'Spend 1 AP' : 'Select a legal Hand on your turn.'}
                          equation={forecast ? compact(forecast.score) + ' PTS' : null}
                          disabled={!allow || !forecast} onPlay={() => perform(action)} />
                      )}
                    </>
                  )
                ) : (
                  <>
                    <div className="sky">
                      <small>{board.manualRerollsRemaining} REROLLS</small>
                    </div>
                    {scene.busy ? (
                      <strong>
                        {scene.stage === 'exhausted' ? 'FINISHED' : scene.stage === 'banner' ? (name.startsWith('KING ')?'':'THE ') + name.toUpperCase() : 'OPENING ROLL'}
                      </strong>
                    ) : !current && !result ? (
                      <Button variant="default" className="return-board" onClick={() => navigate('human')}>
                        RETURN TO YOUR BOARD
                      </Button>
                    ) : (
                      <strong>
                        {result || b.status(id).stage === 'finished'
                          ? 'FINISHED'
                          : p.launching && p.payment?.action.type === 'PLAY'
                            ? HANDS[p.payment.action.hand].name
                            : intent
                              ? HANDS[intent.hand].name
                              : event?.hand
                                ? HANDS[event.hand].name
                                : event?.type === 'DICE_REROLL_STARTED' || event?.type === 'DIE_ROLLED'
                                  ? 'REROLLING'
                                  : (p.actionLabel ?? 'SELECTING DICE')}
                      </strong>
                    )}
                  </>
                )}
              </Paper>
            </section>
          );
        })}
      </div>
      <Modal
        opened={!!panel && !modalDie}
        onClose={() => open(null)}
        centered
        title={
          panel === 'tips'
            ? 'Battle tips'
            : panel === 'score'
              ? 'BATTLE SCORE'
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
          {panel === 'tips' && (
            <>
              <RichDescription
                copy={
                  stand
                    ? [
                        term('lastStand'),
                        text(team ? ' · Recover before your team’s turn ends to avoid a Knockout. ' : ' · Recover before your turn ends to avoid a Knockout. '),
                        term('adrenaline'),
                        text(' doubles your starting AP.'),
                      ]
                    : [
                        term('battleAP'),
                        text(
                          ' · A manual Hand, Manual Reroll action or Item costs 1 AP. Plan your turn before spending the last one.',
                        ),
                      ]
                }
              />
              <p>Select a name to inspect that board. Only your board accepts actions.</p>
              {team && (
                <p>
                  Swipe or use the arrow keys on a name. Your ally acts independently. Your Scores add
                  together. Both teammates can recover during Last Stand, each with their own Adrenaline. A
                  dash marks an exhausted board.
                </p>
              )}
              <RichDescription
                copy={[
                  text(team ? 'Finish your team’s turn with a lead at least as large as the ' : 'Finish your turn with a lead at least as large as the '),
                  term('endZone'),
                  text(' to force a '),
                  term('lastStand'),
                  text('.'),
                ]}
              />
              <RichDescription
                copy={[
                  text('Use every possible Hand this cycle to refresh your Scorecard and earn 2 '),
                  term('temper'),
                  text('.'),
                ]}
              />
              <Button onClick={() => open(null)}>Got it</Button>
            </>
          )}
          {panel === 'score' && (
            <>
              <p>
                {label('opponent')} · {formatExactScore(opp)}
              </p>
              {(['opponent','ally'] as const).map(side => {
                const power = boards[side]?.board.participant?.npcPower;
                return power && <p key={side} style={{overflowWrap:'anywhere'}}>
                  <strong style={{color:power.color}}>{label(side)} POWER ×{power.exact}</strong><br/>
                  Multiplies every Hand this character scores.
                </p>;
              })}
              <p>YOU · {formatExactScore(personal)}</p>
              {team && (
                <>
                  <p>
                    {label('ally')} · {formatExactScore(friendly)}
                  </p>
                  <p>Team · {formatExactScore(human)}</p>
                </>
              )}
              {description && <p>{description}</p>}
              <p>
                {lead === 0n ? 'Tied' : lead > 0n ? 'Your lead' : 'Your deficit'} ·{' '}
                {formatExactScore(lead < 0n ? -lead : lead)}
              </p>
              {!result && (
                <p>
                  {actor === 'human' ? 'You' : 'The ' + actorName} ·{' '}
                  {formatExactScore(
                    b.endZone > (actor !== 'opponent' ? lead : -lead)
                      ? b.endZone - (actor !== 'opponent' ? lead : -lead)
                      : 0n,
                  )}{' '}
                  points to threaten Last Stand
                </p>
              )}
              <RichDescription copy={[term('endZone'), text(' · ' + formatExactScore(b.endZone))]} />
              {projected && required > 0n && (
                <p>Projected remaining requirement · {formatExactScore(projected.remaining)} PTS</p>
              )}
              {stand && <p>{formatExactScore(required)} PTS TO SURVIVE</p>}
            </>
          )}
          {panel && typeof panel === 'object' && 'points' in panel && (
            <>
              <strong>{label(panel.side)}</strong>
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
                Spend bonus AP (+) first, then Adrenaline (−), then recurring AP. Only hollow diamonds refill
                next turn.
              </p>
              <RichDescription
                copy={[
                  term('battleAP'),
                  text(' · A manual Hand, Manual Reroll action or Item costs 1 AP. '),
                  term('adrenaline'),
                  text(' doubles starting AP in '),
                  term('lastStand'),
                  text('. Free Plays cost no AP.'),
                  text(h.participant?.quicken ? ' Quicken '+quickenRanks[h.participant.quicken]+' · '+(1+h.participant.quicken)+' AP each turn. Right Hands score '+quickenFactor(h.participant.quicken)+'.' : ''),
                  text(engine.hasFlurry ? ' Flurry · once per turn. ' + flurryRange(b.endZone)
                    + (b.active === 'human' && engine.flurryTriggered ? ' Already used this turn.' : '') : ''),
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
              {h.itemInventory.slots.map(
                (i) =>
                  i?.state === 'held' && (
                    <p key={i.id}>
                      {ITEMS[i.type].name} · {itemEffect(i.type,h)}
                    </p>
                  ),
              )}
              {interactive && (
                <div
                  className="duel-options"
                  onClick={(e) => {
                    if ((e.target as Element).closest('button')) {
                      open(null);
                    }
                  }}
                >
                  {p.abilities}
                </div>
              )}
            </>
          )}
          {panel && typeof panel === 'object' && 'hand' in panel && (
            <>
              {panel.side === 'opponent' && signature?.hand === panel.hand && <p>{signature.label}</p>}
              <RichDescription
                copy={[
                  term(leftHand(panel.hand) ? 'leftHand' : 'rightHand'),
                  text(' · '+handRequirement(panel.hand)),
                  text(
                    ' · Level ' +
                      boards[panel.side]!.board.handLevels[panel.hand] +
                      ' · ×' +
                      handStats(panel.hand, boards[panel.side]!.board.handLevels[panel.hand]).handMultiplier +
                      ' MULT',
                  ),
                ]}
              />
              {boards[panel.side]!.board.scoreByHand[panel.hand] !== undefined && (
                <p>{formatExactScore(boards[panel.side]!.board.scoreByHand[panel.hand]!)} PTS</p>
              )}
              <p>
                {boards[panel.side]!.board.consumed.includes(panel.hand)
                  ? 'Used'
                  : battlePlays(boards[panel.side]!.board).some((a) => a.hand === panel.hand)
                    ? 'Playable'
                    : 'Unavailable'}
              </p>
            </>
          )}
        </div>
      </Modal>
    </Container>
  );
  return (
    <CurrencyTransferProvider controller={wallet}>
      {transfer.effects}
      <CurrencyTransferLayer />
      <RulesRevisionContext.Provider value={player.rulesRevision ?? 1}>{arena}</RulesRevisionContext.Provider>
      {recovery && !result && (
        <div className="recovery-note" role="status" data-side={recovery}>
          {label(recovery)} · RECOVERED
        </div>
      )}
      {result && !scene.busy && (payout&&campaign&&conquest?
        <BoardResolution run={campaign.run} title={g?.king??p.receipt?.opponentName} ledger={payout}
         done={conquest} speed={campaign.speed} still={reduced}/> : conquest ? <AfterScoring ready={conquest}/> :
        <BattleFinish
          key={result.id}
          battle={engine}
          ally={p.ally}
          teaching={p.teaching}
          result={p.receipt?.result ?? result}
          receipt={p.receipt}
          name={rival}
          king={p.king}
          portrait={portrait}
          restored={restored}
          continueRun={p.continueRun}
          restart={p.restart}
          instant={instant}
          reduced={reduced}
          scene={scene}
        />
      )}
    </CurrencyTransferProvider>
  );
}
