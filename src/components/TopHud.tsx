import {progressive,showTemper} from '../game/campProgress';
import { ActionIcon, Badge, Box, Button, Divider, Drawer, Group, SegmentedControl, Stack, Switch, Text, Tooltip, UnstyledButton } from '@mantine/core';
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import type { Action, Board, FlameInstance, GameEvent, GameState } from '../game/types';
import { flameInstances, FLAMES, FLAME_SLOT_COUNT } from '../game/flames';
import type { PlaybackSpeed } from '../useGame';
import { loadDialogueAuto, saveDialogueAuto, PLAYBACK_SPEED_OPTIONS, type DiceDisplay, type DiceRenderer } from '../uiSettings';
import { formatExactScore, formatPlayerNumber, formatOpponentStat } from '../game/copy';
import { activeItems, itemDescription, ITEMS, PLAYBOOK_LEVELS } from '../game/items';
import { activeSpecialOfferStatusItems } from '../game/specialOffers';
import { chapterPosition } from '../game/chapters';
import type { FlameDetailsTarget } from './FlameDetailsModal';
import { infernoRoman } from '../game/engulfment';
import { RoundGoalBar } from './RoundScoreTransfer';
import { CurrencyAmount, type Currency } from './CurrencyAmount';
import { withSpeedDemonDecisionTime, type FlamePresentation } from '../game/flamePresentation';
import type { DecisionTimer } from '../game/decisionTimer';
import { useCurrencyPresentation, usePendingSpendPresentation } from './CurrencyTransfers';
import type { Quest } from '../game/quests';
import { QuestButton } from './characters/QuestEncounter';
import { inventoryVisible } from '../game/items';
import { ItemInventory } from './ItemInventory';
import { IconHelpCircle, IconInfoCircle } from '@tabler/icons-react';

const CONTEXTUAL_FLAME_TYPES = new Set<string>([
  'burnItDown', 'greaseTheEngine', 'lightningStrike', 'dareDevil', 'allIn', 'bribery',
]);


function HudStat({ testId, currency, label, value, accessibleValue = value }: { testId: string; currency: Currency; label: string; value: number; accessibleValue?: number }) {
  const formatted = formatPlayerNumber(accessibleValue);
  return <div className="hud-stat" data-testid={testId} aria-label={`${label} ${formatted}`}>
    <span className="hud-stat-label">{label}</span>
    <strong className={`hud-stat-value currency-${currency}${Math.abs(value) >= 1_000_000 ? ' is-large' : ''}`}
      data-compact={`${formatOpponentStat(value)}${currency === 'gold' ? 'G' : 'T'}`}
      data-mobile-compact={`${formatOpponentStat(value)}${currency === 'gold' ? 'G' : 'T'}`}>
      <span className="hud-stat-full"><CurrencyAmount currency={currency} value={value} accessible={false} /></span>
    </strong>
  </div>;
}

function CurrencyHudStat({ currency, label, committed }: { currency: 'gold' | 'temper'; label: string; committed: number }) {
  const presented = useCurrencyPresentation(currency, committed);
  return <HudStat testId={`stat-${currency}`} currency={currency} label={label} value={presented} accessibleValue={committed} />;
}

interface FlameBadgeProps {
  flame: FlameInstance;
  presentation?: FlamePresentation;
  resolved: { text: string; eventId: number } | null;
  openFlameDetails: (target: FlameDetailsTarget) => void;
}

function FlameBadgeView({ flame, presentation, resolved, openFlameDetails }: FlameBadgeProps) {
  const state = presentation?.state ?? 'normal';
  return <span className="flame-badge-wrap" style={{ '--flame-progress': presentation?.progress ?? 0 } as CSSProperties}>
    <Badge component="button" type="button" data-testid={`active-flame-${flame.instanceId}`}
      data-flame-state={state} data-flame-progress={presentation?.progress} size="xs"
      color={flame.stage === 'bonfire' ? 'red' : 'orange'} variant="light"
      className={`flame-detail-trigger flame-state-${state}`}
      aria-label={`View ${FLAMES[flame.type].name} ${flame.stage} details. ${presentation?.accessibleLabel ?? 'Normal'}`}
      onClick={() => openFlameDetails({ flameInstanceId: flame.instanceId, kind: flame.stage })}>
      <span>🔥 {FLAMES[flame.type].shortName}</span>
      {presentation?.statusText && !CONTEXTUAL_FLAME_TYPES.has(flame.type)
        && <span className="flame-badge-status">{presentation.statusText}</span>}
    </Badge>
    {resolved && <span key={`${resolved.eventId}:${flame.instanceId}`} className="resolution-pop flame-resolution-pop"
      role="status" aria-live="polite">{resolved.text}</span>}
  </span>;
}

/** Owns the frequent visual clock update so it cannot invalidate TopHud or RoundScreen. */
function SpeedDemonFlameBadge({ flame, presentation, resolved, openFlameDetails, decisionTimer, decisionId }:
  FlameBadgeProps & { decisionTimer: DecisionTimer; decisionId: number }) {
  const [decisionMs, setDecisionMs] = useState(() => decisionTimer.elapsed(performance.now()));
  useEffect(() => {
    const update = () => setDecisionMs(decisionTimer.elapsed(performance.now()));
    const frame = window.requestAnimationFrame(update);
    const interval = window.setInterval(update, 50);
    return () => { window.cancelAnimationFrame(frame); window.clearInterval(interval); };
  }, [decisionTimer, decisionId]);
  const base = presentation ?? { instanceId: flame.instanceId, flame: flame.type, state: 'normal',
    accessibleLabel: `${FLAMES.speedDemon.name}: normal` };
  return <FlameBadgeView flame={flame}
    presentation={withSpeedDemonDecisionTime(base, flame.investedGold, decisionMs)}
    resolved={resolved} openFlameDetails={openFlameDetails} />;
}

export function TopHud({ board: resolvedBoard, state, event, flamePresentation = [], decisionTimer, speed, setSpeed,
  diceDisplay, setDiceDisplay, diceRenderer, setDiceRenderer, rendererSwitchDisabled = false,
  animatedDiceUnavailable = false, openRunInfo, openHelp, openRestoreLives, openFlameDetails,
  openPlaytestNote, accountControl, quest, onQuestOpenChange, returnToTitle, busy, submit, onMenuOpenChange, onItemInventoryOpenChange,
  tipsEnabled, setTipsEnabled }: {
  board: Board;
  state: GameState;
  event?: GameEvent | null;
  flamePresentation?: FlamePresentation[];
  decisionTimer?: DecisionTimer;
  speed: PlaybackSpeed;
  setSpeed: (speed: PlaybackSpeed) => void;
  diceDisplay: DiceDisplay;
  setDiceDisplay: (display: DiceDisplay) => void;
  diceRenderer: DiceRenderer;
  setDiceRenderer: (renderer: DiceRenderer) => void;
  rendererSwitchDisabled?: boolean;
  animatedDiceUnavailable?: boolean;
  openRunInfo: () => void;
  openHelp: () => void;
  openRestoreLives?: () => void;
  openFlameDetails: (target: FlameDetailsTarget) => void;
  openPlaytestNote?: () => void;
  accountControl?: ReactNode;
  quest?: Quest;
  onQuestOpenChange?: (open: boolean) => void;
  returnToTitle: () => void;
  busy: boolean;
  submit: (action: Action) => boolean;
  onMenuOpenChange?: (opened: boolean) => void;
  onItemInventoryOpenChange?: (opened: boolean) => void;
  tipsEnabled: boolean;
  setTipsEnabled: (enabled: boolean) => void;
}) {
  const pendingSpend = usePendingSpendPresentation();
  const board = pendingSpend?.actionType === 'RESTORE_LIFE' ? pendingSpend.before : resolvedBoard;
  const [drawerOpen, setDrawerOpen] = useState(false);
  function setMenu(opened: boolean) {
    setDrawerOpen(opened);
    onMenuOpenChange?.(opened);
  }
  return <>
  <GameplayHeader earnedTemper={state.stats.temperEarned>0} {...{board, event, flamePresentation, decisionTimer, accountControl, openRestoreLives, openFlameDetails}}
    seed={state.seed} openMenu={() => setMenu(true)}
    questTitle={quest ? stageIndicator => <QuestButton state={state} quest={quest} round={board.round} onOpenChange={onQuestOpenChange}
      disabled={busy} stageIndicator={stageIndicator}/> : undefined}
    inventory={<ItemInventory board={board} state={state} busy={busy} submit={submit} onOpenChange={onItemInventoryOpenChange} />}
    progress={board.phase === 'round' && <RoundGoalBar score={board.score} target={board.target} />} />
  <GameMenu {...{drawerOpen, setMenu, speed, setSpeed, diceDisplay, setDiceDisplay, diceRenderer, setDiceRenderer, rendererSwitchDisabled, animatedDiceUnavailable, openRunInfo, openHelp, openPlaytestNote, returnToTitle, tipsEnabled, setTipsEnabled}} />
  </>;
}

/** The wallet, inventory and Flames always belong to the player. */
export function GameplayHeader({ board, earnedTemper=false, seed, event, flamePresentation = [], decisionTimer, accountControl,
  openRestoreLives, openFlameDetails, questTitle, inventory, progress, openMenu }: {
  board: Board; earnedTemper?:boolean; seed: string; event?: GameEvent | null; flamePresentation?: FlamePresentation[];
  decisionTimer?: DecisionTimer; accountControl?: ReactNode; openRestoreLives?: () => void;
  openFlameDetails: (target: FlameDetailsTarget) => void; questTitle?: (stage: ReactNode) => ReactNode;
  inventory: ReactNode; progress: ReactNode; openMenu: () => void;
}) {
  const maxLives = board.infernoRewards.upgrades.maxLives;
  const hearts = Array.from({ length: maxLives }, (_, index) => index < board.lives ? '♥' : '♡').join(' ');
  const lastHeart = board.lives === 1;
  const previousLives = useRef({ seed: seed, lives: board.lives });
  const [pulse, setPulse] = useState(false);
  useEffect(() => {
    const previous = previousLives.current;
    previousLives.current = { seed: seed, lives: board.lives };
    const enteredDanger = previous.seed === seed && previous.lives > 1 && board.lives === 1;
    setPulse(enteredDanger);
    if (enteredDanger) {
      const end = window.setTimeout(() => setPulse(false), 1000);
      return () => window.clearTimeout(end);
    }
  }, [board.lives, seed]);
  const lifeLabel = `${lastHeart ? 'Last Heart. ' : ''}${board.lives} of ${maxLives} Hearts`;
  const specialOfferStatuses: { type: string; label: string; description: string }[] = activeSpecialOfferStatusItems(board.specialOfferEffects);
  const tax = activeItems(board, 'taxEvasion')[0]?.active;
  if (tax?.kind === 'taxEvasion') specialOfferStatuses.push({
    type: 'taxEvasion', label: `Tax Evasion · ${tax.roundsRemaining} Round${tax.roundsRemaining === 1 ? '' : 's'}`,
    description: (board.rulesRevision??1)>=16 ?
      'Double Interest and cap · '+tax.roundsRemaining+(tax.roundsRemaining===1?' payout':' payouts')+' left.'+
      ((board.rulesRevision??1)>=21?' Police detection +25 percentage points.':'') : itemDescription('taxEvasion',board),
  });
  const books = activeItems(board, 'playbook').length;
  if (books) specialOfferStatuses.push({ type: 'playbook', label: `Playbook · +${PLAYBOOK_LEVELS * books} levels`,
    description: ITEMS.playbook.description });
  // The boundary Camp previews Chapter 2 while the ledger still settles Round 6.
  const opening = (board.rulesRevision ?? 1) >= 26 ? chapterPosition(board.round).chapterRound === 6 && (!!board.infernoVisit || (board.shop?.kind === 'post_boss' && !board.bust)) : progressive(board) && board.round === 6 && (board.infernoVisit?.chapter === 1 || board.shop?.kind === 'post_boss');
  const chapter = chapterPosition(board.round + Number(opening));
  const stageLabel = board.runMode === 'scenario' ? `Scenario Round ${formatPlayerNumber(board.round)}`
    : chapter.chapterNumber===1 ? `Round ${formatPlayerNumber(chapter.chapterRound)}` : `Chapter ${formatPlayerNumber(chapter.chapterNumber)}, Round ${formatPlayerNumber(chapter.chapterRound)}`;
  const presentationByInstance = new Map(flamePresentation.map(item => [item.instanceId, item]));
  function resolvedContribution(instanceId: number, flameType: import('../game/types').Flame): { text: string; eventId: number } | null {
    if (!event) return null;
    const xFactor = event.type === 'HAND_XMULT_CHANGED' && event.xMultFactor?.flameInstanceId === instanceId
      ? event.xMultFactor : undefined;
    if (xFactor && xFactor.value > 1) return { text: `×${formatPlayerNumber(xFactor.value)} XMULT`, eventId: event.id };
    const factor = event.type === 'CHARGE_CHANGED' && event.flame === flameType
      ? event.flameDiagnostics?.chargeFactorApplied ?? 1 : 1;
    return factor > 1 ? { text: `×${formatPlayerNumber(factor)} CHARGE`, eventId: event.id } : null;
  }
  const stageIndicator = <span className="title-stage" data-testid="stat-round" aria-label={stageLabel}>
    <strong className="hud-stage-value">
      {board.runMode === 'scenario' ? <><span className="hud-stage-segment"><span className="hud-stage-letter">S</span></span>{' '}
        <span className="hud-stage-segment"><span className="hud-stage-letter">R</span>{formatPlayerNumber(board.round)}</span></>
        : <>{chapter.chapterNumber>1 && <span className="hud-stage-segment"><span className="hud-stage-letter">C</span>{formatPlayerNumber(chapter.chapterNumber)}</span>}
          <span className="hud-stage-segment"><span className="hud-stage-letter">R</span>{formatPlayerNumber(chapter.chapterRound)}</span></>}
    </strong>
  </span>;
  const showItems = inventoryVisible(board);
  return <Box component="header" className="top-hud" data-pockets={showItems ? undefined : "hidden"}>
    <Group className="top-hud-row" justify="space-between" wrap="nowrap">
      <div className="game-title-block">
        {questTitle?.(stageIndicator) ?? <><Text className="game-title">ROLL CALL</Text>{stageIndicator}</>}
      </div>
      <div className="hud-resources">
        <Group className="hud-stats" gap="xs" wrap="nowrap">
          <CurrencyHudStat currency="gold" label="Gold" committed={board.gold} />
          {(showTemper(board)||((board.rulesRevision??1)>=30 && (board.temper>board.roundTemper.boardRefresh || earnedTemper)))&&<CurrencyHudStat currency="temper" label="Temper" committed={board.temper} />}
          <span className="sr-only" role="status">{lastHeart ? 'Last Heart remaining' : ''}</span>
          <div className="hud-heart-indicator" data-pulse={pulse || undefined}>
            {board.phase === 'shop' && openRestoreLives
              ? <Tooltip label="Restore lost Hearts" withArrow><UnstyledButton className="hud-lives interactive" data-testid="stat-lives"
                data-tutorial="lives" data-last-heart={lastHeart || undefined} data-expanded={maxLives > 3 || undefined}
                aria-label={`${lifeLabel}; restore Hearts`} onClick={openRestoreLives}>
                  <span className="hud-lives-full" aria-hidden="true">{hearts}</span>
                  <span className="hud-lives-overflow" aria-hidden="true">{board.lives}/{maxLives}</span>
                </UnstyledButton></Tooltip>
              : <div className="hud-lives" data-testid="stat-lives" data-tutorial="lives" data-last-heart={lastHeart || undefined} data-expanded={maxLives > 3 || undefined}
                  aria-label={lifeLabel}>
                  <span className="hud-lives-full" aria-hidden="true">{hearts}</span>
                  <span className="hud-lives-overflow" aria-hidden="true">{board.lives}/{maxLives}</span>
                </div>}
          </div>
        </Group>
      </div>
      {showItems && <div className="hud-items">{inventory}</div>}
      <div className="hud-controls">
        {accountControl}
        <ActionIcon className="menu-trigger" variant="subtle" color="gray" size="lg" aria-label="Open menu" onClick={() => openMenu()}>
          <span aria-hidden="true" className="hamburger-icon"><i /><i /><i /></span>
        </ActionIcon>
      </div>
    </Group>
    {progress}
    {(board.flameSlots.some(Boolean) || board.phase === 'flameSelection') && <Group gap={4} px="xs" py={3} className="bonfire-strip" data-tutorial="flames"
      data-testid="flames-strip" aria-label={`${flameInstances(board).length} of ${FLAME_SLOT_COUNT} Flames owned`}>
      <Text size="xs" fw={700} c="orange">FLAMES · {flameInstances(board).length}/{FLAME_SLOT_COUNT}</Text>{board.flameSlots.flatMap(flame => {
        if (!flame) return [];
        const presentation = presentationByInstance.get(flame.instanceId);
        const state = presentation?.state ?? 'normal';
        const resolved = resolvedContribution(flame.instanceId, flame.type);
        if (flame.type === 'speedDemon' && board.phase === 'round' && decisionTimer) return [<SpeedDemonFlameBadge
          key={flame.instanceId} flame={flame} presentation={presentation} resolved={resolved}
          openFlameDetails={openFlameDetails} decisionTimer={decisionTimer} decisionId={board.decisionId} />];
        return [<span className="flame-badge-wrap" key={flame.instanceId}
          style={{ '--flame-progress': presentation?.progress ?? 0 } as CSSProperties}>
          <Badge component="button" type="button" data-testid={`active-flame-${flame.instanceId}`}
            data-flame-state={state} data-flame-progress={presentation?.progress} size="xs"
            color={flame.stage === 'bonfire' ? 'red' : 'orange'} variant="light"
            className={`flame-detail-trigger flame-state-${state}`}
            aria-label={`View ${FLAMES[flame.type].name} ${flame.stage} details. ${presentation?.accessibleLabel ?? 'Normal'}`}
            onClick={() => openFlameDetails({ flameInstanceId: flame.instanceId, kind: flame.stage })}>
            <span>🔥 {FLAMES[flame.type].shortName}</span>
            {presentation?.statusText && !CONTEXTUAL_FLAME_TYPES.has(flame.type)
              && <span className="flame-badge-status">{presentation.statusText}</span>}
          </Badge>
          {resolved && <span key={`${resolved.eventId}:${flame.instanceId}`} className="resolution-pop flame-resolution-pop"
            role="status" aria-live="polite">{resolved.text}</span>}
        </span>];
      })}
    </Group>}
    {board.engulfmentLevel > 0 && <Group gap="xs" px="xs" py={3}
      className="inferno-strip" aria-label="Inferno status">
      <Text size="xs" fw={900} c="orange" data-testid="inferno-badge">INFERNO {infernoRoman(board.engulfmentLevel)} · ×{formatExactScore(board.infernoMultiplier)}</Text>
    </Group>}
    {specialOfferStatuses.length > 0 && <Group gap={4} px="xs" py={3} wrap="nowrap" className="special-effects-strip" data-tutorial="special-offer-status"
      aria-label="Active Special Offers" data-testid="special-effects-status">
      <Text className="special-effects-heading" size="xs" fw={700}>SPECIAL EFFECTS</Text>
      <div className="special-effects-badges">{specialOfferStatuses.map(status => <Tooltip key={status.type}
        label={status.description} multiline maw={320} withArrow events={{ hover: true, focus: true, touch: true }}>
        <Badge component="button" type="button" tabIndex={0} size="xs" color="teal" variant="light"
          className="special-effect-badge" data-testid={`special-effect-${status.type}`}
          aria-label={`${status.label}. ${status.description}`}>{status.label}</Badge>
      </Tooltip>)}</div>
    </Group>}
  </Box>;
}

type MenuSettings = Pick<React.ComponentProps<typeof TopHud>, 'speed' | 'setSpeed' | 'diceDisplay' | 'setDiceDisplay' | 'diceRenderer' | 'setDiceRenderer' | 'rendererSwitchDisabled' | 'animatedDiceUnavailable' | 'openRunInfo' | 'openHelp' | 'openPlaytestNote' | 'returnToTitle' | 'tipsEnabled' | 'setTipsEnabled'>;
export const CampaignMenu = createContext<(MenuSettings & { overlay: boolean; run: GameState }) | null>(null);
export const useCampaignMenu = () => useContext(CampaignMenu);
export function GameMenu({ drawerOpen, setMenu, children, battleSpeed, changeBattleSpeed, speed, setSpeed, diceDisplay, setDiceDisplay, diceRenderer, setDiceRenderer, rendererSwitchDisabled, animatedDiceUnavailable, openRunInfo, openHelp, openPlaytestNote, returnToTitle, tipsEnabled, setTipsEnabled }: Partial<MenuSettings> & Pick<MenuSettings, 'diceDisplay' | 'setDiceDisplay'> & {
  drawerOpen: boolean; setMenu: (open: boolean) => void; children?: ReactNode;
  battleSpeed?: string; changeBattleSpeed?: (value: string) => void;
}) {
  const [automatic, setAutomatic] = useState(loadDialogueAuto);
  function launch(action: () => void) {
    setMenu(false);
    action();
  }
  return (
  <Drawer opened={drawerOpen} onClose={() => setMenu(false)} position="right" size={320} title="Menu"
    transitionProps={{ duration: 0 }} classNames={{ content: 'game-menu-drawer', header: 'game-menu-header', body: 'game-menu-body' }}>
    <Stack gap="md" flex={1}>
      {openPlaytestNote && <Button variant="light" fullWidth onClick={() => launch(openPlaytestNote)}>Add a playtest note</Button>}
      <div><Text size="xs" fw={800} tt="uppercase" mb={6}>Game speed</Text>
        <SegmentedControl fullWidth aria-label="Playback speed" value={battleSpeed ?? speed}
          onChange={value => changeBattleSpeed ? changeBattleSpeed(value) : setSpeed?.(value as PlaybackSpeed)}
          data={battleSpeed ? ['Standard','Accelerated','Instant'] : PLAYBACK_SPEED_OPTIONS} />
      </div>
      {setDiceRenderer && <div><Text size="xs" fw={800} tt="uppercase" mb={6}>Dice renderer</Text>
        <SegmentedControl fullWidth aria-label="Dice renderer" value={diceRenderer} disabled={rendererSwitchDisabled}
          onChange={value => setDiceRenderer(value as DiceRenderer)}
          data={[{ label: 'ANIMATED', value: 'animated' }, { label: 'CLASSIC', value: 'classic' }]} />
        {rendererSwitchDisabled && <Text size="xs" c="dimmed" mt={4}>Renderer can be changed after playback finishes.</Text>}
        {animatedDiceUnavailable && <Text size="xs" c="orange" mt={4} role="status">
          Animated dice unavailable; using Classic dice.
        </Text>}
      </div>}
      <div><Text size="xs" fw={800} tt="uppercase" mb={6}>Dice face style</Text>
        <SegmentedControl fullWidth aria-label="Dice display" value={diceDisplay}
          onChange={value => setDiceDisplay(value as DiceDisplay)}
          data={[{ label: 'NUMERALS', value: 'numerals' }, { label: 'PIPS', value: 'pips' }]} />
      </div>
      <Switch checked={automatic} label="Auto-advance dialogue" description="Continue four seconds after the reveal. Turn off for unlimited reading."
        onChange={({currentTarget})=>{setAutomatic(currentTarget.checked);saveDialogueAuto(currentTarget.checked);}}/>
      {setTipsEnabled && <div><Text size="xs" fw={800} tt="uppercase" mb={6}>Tips</Text>
        <Switch checked={tipsEnabled} onChange={event => setTipsEnabled(event.currentTarget.checked)}
          label={tipsEnabled ? 'Tips on' : 'Tips off'} aria-label="Tips" />
      </div>}
      {children}
      {returnToTitle && openHelp && openRunInfo && <>
      <Divider />
      <Button variant="subtle" color="gray" fullWidth onClick={() => launch(returnToTitle)}>Return to main menu</Button>
      <Group justify="center" gap="xs" mt="auto">
        <Tooltip label="Run Info" withArrow events={{ hover: true, focus: true, touch: false }}>
          <ActionIcon size={44} variant="subtle" color="gray" aria-label="Run Info" onClick={() => launch(openRunInfo)}>
            <IconInfoCircle size={19} aria-hidden="true" />
          </ActionIcon>
        </Tooltip>
        <Tooltip label="How to Play" withArrow events={{ hover: true, focus: true, touch: false }}>
          <ActionIcon size={44} variant="subtle" color="gray" aria-label="How to Play" onClick={() => launch(openHelp)}>
            <IconHelpCircle size={19} aria-hidden="true" />
          </ActionIcon>
        </Tooltip>
      </Group></>}
    </Stack>
  </Drawer>
  );
}
