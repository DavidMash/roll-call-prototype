import { WorldMap } from './WorldMap';
import { geography } from '../game/worldMap';
import { chapterDamage } from '../game/engulfment';
import type { GameState } from '../game/types';
import { useMemo } from 'react';
import { TREASURIES, treasuryRule, TREASURY_GOLD, TREASURY_TEMPER } from '../game/treasuries';
import { kingdomInfo, type Kingdom } from '../game/kingdoms';
import { Button, Modal, Paper, Stack, Text } from '@mantine/core';
import { useReducedMotion } from '@mantine/hooks';
import { useEffect, useRef, useState } from 'react';
import { EncounterBonus } from './EncounterBonus';
import { EncounterRule } from './EncounterRule';
import { BOSSES, encounterInfo } from '../game/bosses';
import { chapterNumberForRound, chapterRoundForRound } from '../game/chapters';
import { formatExactScore, formatPlayerNumber } from '../game/copy';
import { startingTargetForScenario } from '../game/goals';
import type { ExactScore } from '../game/scoreMath';
import { encounterTarget, nodeLabel, routeWindow } from '../game/progression';
import { SCREEN_THEMES } from '../game/screenThemes';
import type { GameEvent, RunNode } from '../game/types';
import { RunActionPortal } from './RunActionRow';

const MAP_AUTO_CONTINUE_SECONDS = 3;
const MAP_AUTO_CONTINUE_MS = MAP_AUTO_CONTINUE_SECONDS * 1000;
const MAP_EXIT_MS = 280;

type MapRow = 'bottom' | 'middle' | 'top';
type MapAlignment = 'start' | 'center' | 'end';
type MapNodeState = 'completed' | 'current' | 'upcoming';

export function chapterMapNodeState(index: number, currentIndex: number): MapNodeState {
  if (index < currentIndex) return 'completed';
  if (index === currentIndex) return 'current';
  return 'upcoming';
}

export const formatMapTarget = (target: ExactScore): string => `TARGET ${formatExactScore(target)}`;

export interface ChapterMapPoint {
  x: number;
  y: number;
  row: MapRow;
  align: MapAlignment;
  slot: number;
}

/** Twelve normalized board slots form three four-position bands. */
export const CHAPTER_MAP_SLOTS: readonly ChapterMapPoint[] = [
  { x: 16, y: 84, row: 'bottom', align: 'start', slot: 0 },
  { x: 39, y: 84, row: 'bottom', align: 'center', slot: 1 },
  { x: 61, y: 84, row: 'bottom', align: 'center', slot: 2 },
  { x: 84, y: 84, row: 'bottom', align: 'end', slot: 3 },
  { x: 84, y: 50, row: 'middle', align: 'end', slot: 4 },
  { x: 61, y: 50, row: 'middle', align: 'center', slot: 5 },
  { x: 39, y: 50, row: 'middle', align: 'center', slot: 6 },
  { x: 16, y: 50, row: 'middle', align: 'start', slot: 7 },
  { x: 16, y: 16, row: 'top', align: 'start', slot: 8 },
  { x: 39, y: 16, row: 'top', align: 'center', slot: 9 },
  { x: 61, y: 16, row: 'top', align: 'center', slot: 10 },
  { x: 84, y: 16, row: 'top', align: 'end', slot: 11 },
] as const;

const NODE_SLOT_INDEXES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] as const;
export const CHAPTER_MAP_POINTS: readonly ChapterMapPoint[] = NODE_SLOT_INDEXES.map(index => CHAPTER_MAP_SLOTS[index]);

const ROUTE_SEGMENTS = [
  'M 16 84 L 39 84',
  'M 39 84 L 61 84',
  'M 61 84 L 84 84',
  'M 84 84 C 94 84, 94 50, 84 50',
  'M 84 50 L 61 50',
  'M 61 50 L 39 50',
  'M 39 50 L 16 50',
  'M 16 50 C 6 50, 6 16, 16 16',
  'M 16 16 L 39 16',
  'M 39 16 L 61 16',
  'M 61 16 L 84 16',
] as const;

function compactGlyph(node: RunNode) {
  if (node.type === 'normal_round') return '◎';
  if (node.type === 'shop') return '$';
  if (node.type === 'mini_boss_round' || node.type === 'treasury_round') return '◆';
  if (node.type === 'boss_round') return '!';
  return '•';
}

function visibleNodeLabel(node: RunNode, kingdom?: Kingdom) {
  if (node.type === 'boss_round' && kingdom) return kingdom.trialName;
  if (node.type === 'normal_round') return `R${formatPlayerNumber(chapterRoundForRound(node.round))}`;
  if (node.type === 'shop') return 'CAMP';
  if (node.type === 'mini_boss_round' || node.type === 'boss_round') return node.boss ? BOSSES[node.boss].name : nodeLabel(node);
  return nodeLabel(node);
}

function accessibleNodeLabel(node: RunNode, chapterNumber: number, state: MapNodeState, kingdom?: Kingdom) {
  const stateLabel = state === 'current' ? 'current destination' : state;
  if (node.type === 'normal_round') return `Chapter ${chapterNumber} Round ${chapterRoundForRound(node.round)}, ${stateLabel}`;
  if (node.type === 'shop') {
    return node.id.startsWith('shop:after-round:')
      ? `Final Camp after Chapter ${chapterNumber} ${kingdom ? 'Final Trial' : 'Boss'}, ${stateLabel}`
      : `Camp after Chapter ${chapterNumber} Round ${Math.max(1, chapterRoundForRound(node.round) - 1)}, ${stateLabel}`;
  }
  if (node.type === 'mini_boss_round') return `${node.boss ? BOSSES[node.boss].name : `Chapter ${chapterNumber}`} Mini-Boss, ${stateLabel}`;
  if (node.type === 'boss_round' && kingdom) return `${kingdom.trialName} Final Trial, ${stateLabel}`;
  if (node.type === 'boss_round') return `${node.boss ? BOSSES[node.boss].name : `Chapter ${chapterNumber}`} Boss, ${stateLabel}`;
  return `${nodeLabel(node)}, ${stateLabel}`;
}

export function RunMapTransition({ seed, event, onContinue, run, instant }: { run?:GameState; instant?:boolean; seed: string; event: GameEvent; onContinue: () => void }) {
  const [arrival, setArrival] = useState(false);
  const [countdown, setCountdown] = useState(MAP_AUTO_CONTINUE_SECONDS);
  const [inspecting, setInspecting] = useState<'trial' | 'treasury' | null>(null);
  const [exiting, setExiting] = useState(false);
  const reducedMotion = useReducedMotion();
  const continued = useRef(false);
  const exitingRef = useRef(false);
  const exitTimeoutRef = useRef<number | null>(null);
  const onContinueRef = useRef(onContinue);
  const reducedMotionRef = useRef(reducedMotion);
  onContinueRef.current = onContinue;
  reducedMotionRef.current = reducedMotion;
  const continueOnce = () => {
    if (continued.current) return;
    continued.current = true;
    if (treasury && stops[step]?.type === 'treasury_round' && !instant && event.direction !== 'backward'
        && (run?.roundAttemptNumber ?? 1) <= 1) setArrival(true);
    else onContinueRef.current();
  };
  const beginContinue = () => {
    if (continued.current || exitingRef.current) return;
    if (reducedMotionRef.current) { continueOnce(); return; }
    exitingRef.current = true;
    setExiting(true);
    exitTimeoutRef.current = window.setTimeout(continueOnce, MAP_EXIT_MS);
  };
  useEffect(() => {
    if (inspecting) return;
    const deadline = performance.now() + MAP_AUTO_CONTINUE_MS;
    setCountdown(MAP_AUTO_CONTINUE_SECONDS);
    const interval = window.setInterval(() => {
      setCountdown(Math.max(1, Math.ceil((deadline - performance.now()) / 1000)));
    }, 100);
    const timeout = window.setTimeout(beginContinue, MAP_AUTO_CONTINUE_MS);
    return () => {
      window.clearInterval(interval);
      window.clearTimeout(timeout);
      if (exitTimeoutRef.current !== null) window.clearTimeout(exitTimeoutRef.current);
    };
  }, [event.id, inspecting]);

  const destination = event.toNode ?? '';
  const destinationRound = Number(destination.match(/\d+/)?.[0] ?? event.round);
  const chapterNumber = chapterNumberForRound(destinationRound);
  const plan = event.board.chapterPlans[chapterNumber];
  const nodes = routeWindow(seed, destination, 2, plan);
  const destinationIndex = nodes.findIndex(node => node.id === destination);
  const currentIndex = destinationIndex >= 0 ? destinationIndex : 0;
  const rewardAnchorId = event.fromNode?.startsWith('flame:after-round:') || event.fromNode?.startsWith('special:after-round:')
    ? `boss:${Number(event.fromNode.match(/\d+/)?.[0] ?? 0)}` : event.fromNode;
  const fromIndex = nodes.findIndex(node => node.id === rewardAnchorId);
  const activeSegmentIndex = fromIndex >= 0 && Math.abs(fromIndex - currentIndex) === 1
    ? Math.min(fromIndex, currentIndex) : -1;
  const treasury = plan?.treasury && TREASURIES[plan.treasury];
  const miniBossColor = (treasury ? treasury.primary : undefined) ?? SCREEN_THEMES[plan?.miniBoss ?? 'round'].accent;
  const kingdom = plan?.kingdom && kingdomInfo(plan.kingdom,event.board.rulesRevision);
  const trialNode = nodes.find(node => node.type === (inspecting === 'treasury' ? 'treasury_round' : 'boss_round'));
  const inspected = trialNode?.boss && encounterInfo(event.board, trialNode.round, trialNode.boss);
  const bossColor = kingdom?.primary ?? SCREEN_THEMES[plan?.boss ?? 'round'].accent;

  const id=plan?.kingdom;
  const world=useMemo(()=>id && (event.board.rulesRevision??1)>=20 ? geography(seed,chapterNumber,id):undefined,[id,event.board.rulesRevision,seed,chapterNumber]);
  const damage=useMemo(()=>world && run ? chapterDamage(run,chapterNumber):[],[run,world,chapterNumber]);
  const stops=nodes.filter(n=>n.type!=='shop');
  const step=stops.findIndex(n=>n.id===destination);
  const goal=step<0?null:encounterTarget(stops[step],r=>event.board.bossSchedule[r]??null,
    startingTargetForScenario(event.board.scenario),event.board.bossSilenced && !event.board.silencerUsed,event.board.rulesRevision);
  function inspect(what:'trial'|'treasury'){
    if(!exitingRef.current&&!continued.current)setInspecting(what);
  }

  if (arrival && treasury && plan?.treasury) return <section className="treasury-arrival" data-testid="treasury-arrival"
    style={{'--accent': treasury.primary} as React.CSSProperties}>
    <span aria-hidden="true">◆</span>
    <h1>{treasury.name}</h1>
    <p>{treasury.mechanic === 'juggler' ? 'Manually Play a Left Hand to roll an extra available Die and earn up to 25 Gold.'
      : treasuryRule(plan.treasury,event.board.rulesRevision ?? 1)}</p>
    <strong>{run?.treasury?.settledPreviously ? 'Treasury reward already collected' :
      'On completion · +' + TREASURY_GOLD + ' Gold · +' + TREASURY_TEMPER + ' Temper'}</strong>
    <Button autoFocus variant="default" onClick={() => onContinueRef.current()}>Begin Treasury</Button>
  </section>;

  return <Paper className={`run-map-transition ${world?'world-travel':''} ${event.boss ? 'boss-reveal' : ''} ${exiting ? 'map-exiting' : ''}`}
    data-kingdom={plan?.kingdom} data-direction={event.direction ?? 'forward'}
    data-testid="run-map-transition" data-destination={destination} role="status" aria-live="polite"
    style={{ '--map-exit-duration': `${MAP_EXIT_MS}ms`, '--chapter-mini': miniBossColor,
      '--chapter-boss': bossColor } as React.CSSProperties}>
    <div className="map-toolbar">
      <div className="map-kicker">CHAPTER {chapterNumber}{kingdom && ` · ${kingdom.name}`}</div>
      <RunActionPortal><div className="run-action-primary"><div className="map-continue"
        style={{ '--map-auto-continue-duration': `${MAP_AUTO_CONTINUE_MS}ms` } as React.CSSProperties}>
        <span className="map-continue-fill" aria-hidden="true" />
        <Button size="sm" variant="transparent" className="map-continue-button" onClick={beginContinue} aria-label="Continue"
          title={`Automatically continues in ${countdown} second${countdown === 1 ? '' : 's'}`}>
          <span>CONTINUE</span><span className="map-continue-countdown" data-testid="map-countdown" aria-hidden="true">{countdown}</span>
        </Button>
      </div></div></RunActionPortal>
    </div>

    {world && id && step>=0 && kingdom && treasury ? <>
      <div className="travel-position"><strong>ROUND {step+1} / 6</strong>
        {plan.merchantRound && <span>{event.board.merchant?.chapter===chapterNumber && event.board.merchant.complete?'✓':'M'} Merchant · {chapterRoundForRound(plan.merchantRound)}</span>}
        {goal!==null&&<span data-testid="current-round-target">{step===5?'END ZONE':'TARGET'} {formatExactScore(goal)}</span>}
      </div>
      <div className="travel-space">
        <WorldMap map={world} id={id} chapter={chapterNumber} step={step} damage={damage} instant={instant}
          merchant={plan.merchantRound ? chapterRoundForRound(plan.merchantRound)-1:undefined}
          visited={event.board.merchant?.chapter===chapterNumber && event.board.merchant.complete}
          inspect={inspect} treasury={treasury.name}/>
      </div>
      <div className="travel-inspect">
        <button onClick={()=>inspect('treasury')} aria-haspopup="dialog"><small>03 · TREASURY</small>{treasury.name}</button>
        <button onClick={()=>inspect('trial')} aria-haspopup="dialog"><small>06 · CASTLE</small>{kingdom.trialName}</button>
      </div>
    </> : <div className="run-map-track" aria-label={`Chapter ${chapterNumber} route`} data-testid="run-map-track" data-chapter={chapterNumber}
      data-tutorial="chapter-map" data-current-node={nodes[currentIndex]?.id} data-slot-count={CHAPTER_MAP_SLOTS.length}>
      <svg className="chapter-map-route" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {ROUTE_SEGMENTS.map((path, index) => {
          const complete = index < currentIndex;
          const active = index === activeSegmentIndex;
          const progress = index / Math.max(1, ROUTE_SEGMENTS.length - 1);
          const miniWeight = Math.round((1 - Math.min(1, progress)) * 100);
          const arcColor = `color-mix(in srgb, ${miniBossColor} ${miniWeight}%, ${bossColor})`;
          const style = { '--segment-color': arcColor, '--segment-dash-offset': `${-(index * .1)}` } as React.CSSProperties;
          return <g key={path}>
            {complete && <path d={path} pathLength="1" className="map-route-progress completed" style={style} />}
            <path d={path} pathLength="1"
              className={`map-route-segment ${complete ? 'completed' : 'upcoming'} ${active ? `route-active route-${event.direction ?? 'forward'}` : ''}`}
              data-segment-index={index} data-testid={active ? 'active-map-connector' : undefined} style={style} />
          </g>;
        })}
      </svg>

      <div className="chapter-map-nodes" role="list">
        {nodes.map((node, index) => {
          const point = CHAPTER_MAP_POINTS[index];
          if (!point) return null;
          const state = chapterMapNodeState(index, currentIndex);
          const displayNode = state === 'current' && event.boss ? { ...node, boss: event.boss } : node;
          const target = encounterTarget(displayNode, round => event.board.bossSchedule[round] ?? null,
            startingTargetForScenario(event.board.scenario), state === 'current' && event.board.bossSilenced && !event.board.silencerUsed, event.board.rulesRevision);
          const formattedTarget = target === null ? null : formatExactScore(target);
          const progress = index / Math.max(1, nodes.length - 1);
          const miniWeight = Math.round((1 - Math.min(1, progress)) * 100);
          const arcColor = `color-mix(in srgb, ${miniBossColor} ${miniWeight}%, ${bossColor})`;
          const middle = !!treasury && node.type === 'treasury_round';
          const inspectable = middle || !!kingdom && node.type === 'boss_round';
          const label = middle ? treasury.name : visibleNodeLabel(displayNode, kingdom);
          const merchantHere = plan?.merchantRound===node.round && node.type.endsWith('_round');
          const merchantDone = event.board.merchant?.chapter===chapterNumber && event.board.merchant.complete;
          const accessible = middle ? treasury.name + ' Treasury, ' + state : accessibleNodeLabel(displayNode, chapterNumber, state, kingdom);
          const NodeTag = inspectable ? 'button' : 'div';
          return <div key={node.id} className={`run-map-stop row-${point.row} align-${point.align} is-${state}`}
            role="listitem" data-testid={`chapter-map-node-${index}`} data-node-id={node.id} data-node-kind={node.type}
            data-node-label={middle ? 'TREASURY' : nodeLabel(node)} data-node-index={index} data-slot-index={point.slot} data-row={point.row} data-state={state}
            data-map-x={point.x} data-map-y={point.y} data-pulse={state === 'current' ? 'true' : undefined}
            style={{ left: `${point.x}%`, top: `${point.y}%`, '--node-arc-color': arcColor } as React.CSSProperties}>
            <NodeTag type={inspectable ? 'button' : undefined}
              onClick={inspectable ? () => { if (!exitingRef.current && !continued.current) setInspecting(middle ? 'treasury' : 'trial'); } : undefined}
              aria-haspopup={inspectable ? 'dialog' : undefined}
              className={`run-map-node node-${node.type === 'treasury_round' ? 'mini_boss_round' : node.type}`} aria-current={state === 'current' ? 'step' : undefined}
              aria-label={accessible+(merchantHere?(merchantDone?', Merchant visited':', upcoming Merchant'):'')} title={accessible+(merchantHere?' · Merchant':'')}
              data-tutorial={state === 'current' ? 'chapter-map-current' : undefined}>
              {state !== 'current' && <span className="node-glyph" aria-hidden="true">{compactGlyph(node)}</span>}
              {state === 'current' && <span className="current-node-copy">
                <span className="node-label">{label}</span>
                {formattedTarget !== null && <span className="node-target" data-testid="current-round-target">
                  <span>TARGET</span><span className="node-target-value">{formattedTarget}</span>
                </span>}
              </span>}
              {node.type === 'boss_round' && <span className="boss-reward-badge" aria-label="Flame reward" title="Flame reward">🔥</span>}
            </NodeTag>
            {merchantHere && <span className="map-merchant" data-testid="map-merchant" aria-hidden="true">Merchant {merchantDone?'✓':''}</span>}
            {inspectable && state !== 'current' && <span className="map-trial-caption" aria-hidden="true">{label}</span>}
          </div>;
        })}
      </div>
    </div>}
    {inspected && trialNode && <Modal opened={!!inspecting} onClose={() => setInspecting(null)} centered
      title={`${inspected.tier} · ${inspected.name}`}>
      <Stack gap="sm">
        <EncounterRule encounter={inspected}/>
        <Text>{world && inspecting==='trial'?'End Zone':'Goal'} · {formatExactScore(encounterTarget(trialNode, r => event.board.bossSchedule[r],
          startingTargetForScenario(event.board.scenario), false, event.board.rulesRevision)!)}</Text>
        <EncounterBonus treasuryPaid={inspected?.treasuryPaid} treasury={!!inspected?.treasury} miniBoss={inspected.mini}/>
        <Button variant="default" onClick={() => setInspecting(null)}>Close</Button>
      </Stack>
    </Modal>}
  </Paper>;
}
