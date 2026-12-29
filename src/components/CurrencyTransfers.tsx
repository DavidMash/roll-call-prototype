import { Button } from '@mantine/core';
import type { ButtonProps } from '@mantine/core';
import { createContext, useContext, useSyncExternalStore } from 'react';
import type { ComponentPropsWithoutRef, CSSProperties, ReactNode } from 'react';
import type { Action, GameEvent, GameState, GoldSource, GoldSpendSource, RoundSummary, TemperSource, TemperSpendSource } from '../game/types';

export type TransferCurrency = 'gold' | 'temper';
export type TransferDirection = 'spend' | 'gain';

interface Point { x: number; y: number }
type Anchor = { point: Point } | { selector: string };

interface TransferPlan {
  currency: TransferCurrency;
  direction: TransferDirection;
  amount: number;
  source?: Anchor;
  destination?: Anchor;
  sourceName: string;
  spendTargetId?: string;
}

export interface PendingSpendPresentation {
  actionType: 'BUY_DIE' | 'CONFIRM_FORGE' | 'RESTORE_LIFE' | 'SELL_DIE' | 'STOKE_FLAME';
  before: GameState;
  currency: TransferCurrency;
  targetId: string;
  total: number;
  landed: number;
}

export interface CurrencyParticle {
  id: number;
  currency: TransferCurrency;
  direction: TransferDirection;
  from: Point;
  to: Point;
  duration: number;
  arcX?: number;
  sourceName: string;
}

interface CurrencySnapshot {
  gold: number;
  temper: number;
  particles: CurrencyParticle[];
  active: boolean;
  pendingSpend: PendingSpendPresentation | null;
}

export const currencySpendTarget = {
  flame: (id: number | string) => `flame-${id}`,
  buyDie: (offerId: number) => `buy-die-${offerId}`,
  forge: 'forge-confirm',
  restoreLife: 'restore-life',
  disposeDie: 'dispose-die-confirm',
} as const;

export function revealCurrencySpendTarget(targetId: string) {
  document.querySelector(`[data-currency-spend-target="${targetId}"]`)
    ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

interface DelayedSpendTarget {
  actionType: PendingSpendPresentation['actionType'];
  currency: TransferCurrency;
  id: string;
  selector: string;
}

function delayedSpendTarget(action: Action, before: GameState): DelayedSpendTarget | null {
  const target = before.infernoVisit && action.type === 'STOKE_FLAME'
    ? { actionType: action.type, currency: 'gold' as const, id: currencySpendTarget.flame(action.flameInstanceId) }
    : action.type === 'BUY_DIE'
    ? { actionType: action.type, currency: 'gold' as const, id: currencySpendTarget.buyDie(action.offerId) }
    : action.type === 'CONFIRM_FORGE'
      ? { actionType: action.type, currency: 'temper' as const, id: currencySpendTarget.forge }
      : action.type === 'RESTORE_LIFE'
        ? { actionType: action.type, currency: 'gold' as const, id: currencySpendTarget.restoreLife }
        : action.type === 'SELL_DIE'
          ? { actionType: action.type, currency: 'gold' as const, id: currencySpendTarget.disposeDie }
        : null;
  return target ? { ...target, selector: `[data-currency-spend-target="${target.id}"]` } : null;
}

const GOLD_SOURCES: GoldSource[] = ['golden', 'jackpot', 'diceSale', 'itemSale', 'roundBase', 'unusedRerolls', 'interest', 'bossReward', 'specialOffer', 'infernoReward', 'lifeInsurance', 'quest', 'treasury'];
const GOLD_SPEND_SOURCES: GoldSpendSource[] = ['merchantPurchase', 'merchantRefresh', 'dicePurchase', 'diceOfferReroll', 'handTraining', 'flameInvestment', 'lifeRestore', 'furnace', 'greaseTheEngine', 'bribery', 'diceRemoval'];
const TEMPER_SOURCES: TemperSource[] = ['overkill', 'boardRefresh', 'miniBoss', 'boss', 'bonfire', 'engulfment', 'infernoReward', 'hotIron', 'treasury'];
const TEMPER_SPEND_SOURCES: TemperSpendSource[] = ['fusion', 'forge'];

const TRANSFER_TIMING = {
  flightMs: 520,
  largeFlightMs: 400,
  burstWindowMs: 750,
  minStaggerMs: 7,
  maxStaggerMs: 70,
  largeTransferThreshold: 40,
  // Keep the completed fill visible for a full observable beat. Secondary Rive
  // canvases can make a 100ms settle window collapse into the same busy frame.
  // Keep the completed fill visible across at least one slower browser/test polling
  // interval before the committed scene replaces its target control.
  fillSettleMs: 600,
} as const;

const navigationActions = new Set<Action['type']>([
  'SET_SHOP_STAGE', 'SHOP_BACK', 'CONTINUE_ROUND_SUMMARY', 'CONTINUE_INFERNO_METER',
  'CONTINUE_INFERNO_EVALUATION', 'CONTINUE_SCENARIO_RUN', 'NEXT_ROUND', 'NEXT_CHAPTER',
  'RETRY_ROUND', 'CONTINUE_SPECIAL_OFFER', 'CONTINUE_FLAME_SELECTION', 'SKIP_SPECIAL_OFFER',
  'SKIP_FLAME_SELECTION',
]);

function pointForElement(element: Element | null): Point | null {
  if (!(element instanceof HTMLElement) && !(element instanceof SVGElement)) return null;
  const rect = element.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

function visiblePointForSelector(selector: string): Point | null {
  if (typeof document === 'undefined') return null;
  const element = document.querySelector(selector);
  if (!(element instanceof HTMLElement) && !(element instanceof SVGElement)) return null;
  const rect = element.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0 || rect.right <= 0 || rect.bottom <= 0
    || rect.left >= window.innerWidth || rect.top >= window.innerHeight) return null;
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

function resolveAnchor(anchor: Anchor | undefined): Point | null {
  if (!anchor) return null;
  if ('point' in anchor) return anchor.point;
  return typeof document === 'undefined' ? null : pointForElement(document.querySelector(anchor.selector));
}

function sourceAnchor(action: Action, event: GameEvent | undefined, activation: Point | null,
  currency: TransferCurrency, sourceName: string): Anchor | undefined {
  if (currency === 'temper' && sourceName === 'bonfire' && action.type === 'STOKE_FLAME')
    return { selector: `[data-testid="fire-keeping-flame-${action.flameInstanceId}"]` };
  if (sourceName === 'itemSale' && (action.type === 'SELL_ITEM' || action.type === 'CONFIRM_ITEM_REPLACEMENT' || action.type === 'RESOLVE_PELT')) {
    const id = action.type === 'SELL_ITEM' ? action.itemId : action.replacedItemId;
    const selector = id === undefined ? '[data-incoming-pelt-sale]' : `[data-item-sale-origin="${id}"]`;
    const point = visiblePointForSelector(selector) ?? activation;
    if (point) return { point };
  }
  const dieId = event?.dieIds?.[0];
  if (dieId !== undefined) return { selector: `[data-die-id="${dieId}"]` };
  return activation ? { point: activation } : undefined;
}

function eventPlans(before: GameState, action: Action, events: GameEvent[], activation: Point | null): TransferPlan[] {
  const plans: TransferPlan[] = [];
  const delayedTarget = delayedSpendTarget(action, before);
  for (const event of events) {
    const amount = typeof event.amount === 'number' ? Math.max(0, Math.floor(event.amount)) : 0;
    if (!amount) continue;
    if (event.type === 'GOLD_SPENT') plans.push({ currency: 'gold', direction: 'spend', amount,
      destination: delayedTarget?.currency === 'gold' ? { selector: delayedTarget.selector }
        : activation ? { point: activation } : undefined,
      sourceName: event.goldSpendSource ?? 'goldSpend',
      ...(delayedTarget?.currency === 'gold' ? { spendTargetId: delayedTarget.id } : {}) });
    if (event.type === 'GOLD_ADDED') plans.push({ currency: 'gold', direction: 'gain', amount,
      source: sourceAnchor(action, event, activation, 'gold', event.goldSource ?? 'goldReward'), sourceName: event.goldSource ?? 'goldReward' });
    if (event.type === 'TEMPER_CHANGED') {
      const direction: TransferDirection = event.temperSpendSource ? 'spend' : 'gain';
      plans.push({ currency: 'temper', direction, amount,
        ...(direction === 'spend' ? { destination: delayedTarget?.currency === 'temper' ? { selector: delayedTarget.selector }
          : activation ? { point: activation } : undefined,
          ...(delayedTarget?.currency === 'temper' ? { spendTargetId: delayedTarget.id } : {}) }
          : { source: sourceAnchor(action, event, activation, 'temper', event.temperSource ?? 'temperReward') }),
        sourceName: event.temperSpendSource ?? event.temperSource ?? 'temperChange' });
    }
  }
  return plans;
}

function statPlans(before: GameState, next: GameState, action: Action, activation: Point | null): TransferPlan[] {
  const plans: TransferPlan[] = [];
  const delayedTarget = delayedSpendTarget(action, before);
  for (const source of GOLD_SPEND_SOURCES) {
    const amount = (next.stats.goldSpentBySource[source] ?? 0) - (before.stats.goldSpentBySource[source] ?? 0);
    if (amount > 0) plans.push({ currency: 'gold', direction: 'spend', amount,
      destination: delayedTarget?.currency === 'gold' ? { selector: delayedTarget.selector }
        : activation ? { point: activation } : undefined,
      sourceName: source, ...(delayedTarget?.currency === 'gold' ? { spendTargetId: delayedTarget.id } : {}) });
  }
  for (const source of GOLD_SOURCES) {
    const amount = (next.stats.goldBySource[source] ?? 0) - (before.stats.goldBySource[source] ?? 0);
    if (amount > 0) plans.push({ currency: 'gold', direction: 'gain', amount,
      source: sourceAnchor(action, undefined, activation, 'gold', source), sourceName: source });
  }
  for (const source of TEMPER_SPEND_SOURCES) {
    const amount = (next.stats.temperSpentBySource[source] ?? 0) - (before.stats.temperSpentBySource[source] ?? 0);
    if (amount > 0) plans.push({ currency: 'temper', direction: 'spend', amount,
      destination: delayedTarget?.currency === 'temper' ? { selector: delayedTarget.selector }
        : activation ? { point: activation } : undefined,
      sourceName: source, ...(delayedTarget?.currency === 'temper' ? { spendTargetId: delayedTarget.id } : {}) });
  }
  for (const source of TEMPER_SOURCES) {
    const amount = (next.stats.temperBySource[source] ?? 0) - (before.stats.temperBySource[source] ?? 0);
    if (amount > 0) plans.push({ currency: 'temper', direction: 'gain', amount,
      source: sourceAnchor(action, undefined, activation, 'temper', source), sourceName: source });
  }
  return plans;
}

function signedAmount(plan: TransferPlan): number {
  return plan.direction === 'gain' ? plan.amount : -plan.amount;
}

// Also supports future presentation-only counters without owning their balance.
export function flightEndpoints(source: Anchor | undefined, destination: Anchor | undefined) {
  return { from: resolveAnchor(source), to: resolveAnchor(destination) };
}

function hasUsableFlight(plan: TransferPlan): boolean {
  const header = resolveAnchor({ selector: `[data-testid="stat-${plan.currency}"]` });
  return plan.direction === 'spend'
    ? !!header && !!resolveAnchor(plan.destination)
    : !!resolveAnchor(plan.source) && !!header;
}

interface PendingSummary { summary: RoundSummary; gold: number; temper: number }

export class CurrencyTransferController {
  private snapshot: CurrencySnapshot;
  private listeners = new Set<() => void>();
  private timers = new Set<number>();
  private generation = 0;
  private nextParticleId = 1;
  private pendingTicks = 0;
  private committed: { gold: number; temper: number };
  private presentationTarget: { gold: number; temper: number };
  private deferredTemper = 0;
  private activation: { point: Point; at: number } | null = null;
  private pendingSummary: PendingSummary | null = null;
  // Rive assigns presentation IDs. The monotonically credited total survives that projection.
  private treasuryCredits = new Map<number, Pick<GameEvent, 'treasuryCredit' | 'amount'>>();
  private pendingDieGold = 0;
  private awaitingBust = false;
  private preserveNextSceneChange = false;

  constructor(gold: number, temper: number) {
    this.snapshot = { gold, temper, particles: [], active: false, pendingSpend: null };
    this.committed = { gold, temper };
    this.presentationTarget = { gold, temper };
  }

  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => this.listeners.delete(listener); };
  getSnapshot = () => this.snapshot;

  private publish(patch: Partial<CurrencySnapshot>) {
    this.snapshot = { ...this.snapshot, ...patch };
    for (const listener of this.listeners) listener();
  }

  private timeout(callback: () => void, delay: number): number {
    const id = window.setTimeout(() => { this.timers.delete(id); callback(); }, delay);
    this.timers.add(id);
    return id;
  }

  capturePointer(event: Pick<PointerEvent, 'target' | 'clientX' | 'clientY'>) {
    const control = (event.target as Element | null)?.closest('button, [role="button"]');
    if (!control) return;
    this.activation = { point: { x: event.clientX, y: event.clientY }, at: performance.now() };
  }

  captureClick(event: Pick<MouseEvent, 'target' | 'detail'>) {
    if (event.detail !== 0) return;
    const control = (event.target as Element | null)?.closest('button, [role="button"]');
    const point = pointForElement(control ?? null);
    if (point) this.activation = { point, at: performance.now() };
  }

  consumeActivation(): Point | null {
    const current = this.activation;
    this.activation = null;
    return current && performance.now() - current.at < 1500 ? current.point : null;
  }

  syncCommitted(gold: number, temper: number) {
    this.committed = { gold, temper };
    if (this.pendingSummary || this.awaitingBust) return;
    this.presentationTarget = { gold: gold - this.pendingDieGold - this.pendingTreasury('gold'), temper: temper - this.deferredTemper - this.pendingTreasury('temper') };
    if (this.pendingTicks === 0 && this.snapshot.particles.length === 0 && !this.pendingSummary)
      this.publish(this.presentationTarget);
  }

  cancelAndSnap(gold: number, temper: number) {
    this.generation++;
    for (const timer of this.timers) window.clearTimeout(timer);
    this.timers.clear();
    this.pendingTicks = 0;
    this.pendingSummary = null;
    this.treasuryCredits.clear();
    this.pendingDieGold = 0;
    this.awaitingBust = false;
    this.preserveNextSceneChange = false;
    this.deferredTemper = 0;
    this.committed = { gold, temper };
    this.presentationTarget = { gold, temper };
    this.publish({ gold, temper, particles: [], active: false, pendingSpend: null });
  }

  cancelAndSnapCommitted() {
    this.cancelAndSnap(this.committed.gold, this.committed.temper);
  }

  prepareResolution(before: GameState, next: GameState, action: Action, events: GameEvent[], activation: Point | null, instant = false) {
    // Existing shop fills own purchase feedback independently of Hand playback.
    if (instant && (before.phase === 'round' || action.type === 'RESOLVE_PELT' ||
      (before.infernoVisit && action.type === 'STOKE_FLAME'))) return this.cancelAndSnap(next.gold, next.temper);
    this.treasuryCredits = new Map(events.filter(e => e.treasuryCredit).map(e => [e.board.treasury!.credited ?? 0, { treasuryCredit: e.treasuryCredit, amount: e.amount }]));
    this.committed = { gold: next.gold, temper: next.temper };
    this.pendingDieGold = events.reduce((sum, event) => sum + (event.type === 'GOLD_ADDED' && (event.goldSource === 'golden' || event.goldSource === 'jackpot')
      ? Number(event.amount ?? 0) : 0), 0);
    if ((this.pendingDieGold || this.treasuryCredits.size) && events.some(event => event.type === 'ROUND_BUST')) {
      // Rollback balances belong to the bust screen. Pay the failed hand's Golden cues on its frozen board.
      this.awaitingBust = true;
      return;
    }
    if (next.phase === 'roundSummary' && next.roundSummary && before.roundSummary !== next.roundSummary) {
      this.pendingSummary = { summary: next.roundSummary, gold: next.gold, temper: next.temper };
      return;
    }
    if (navigationActions.has(action.type)) {
      this.cancelAndSnap(next.gold, next.temper);
      return;
    }
    let plans = eventPlans(before, action, events, activation);
    if (!plans.length) plans = statPlans(before, next, action, activation);
    const accounted = { gold: 0, temper: 0 };
    for (const plan of plans) accounted[plan.currency] += signedAmount(plan);
    const residualGold = next.gold - before.gold - accounted.gold;
    const residualTemper = next.temper - before.temper - accounted.temper;
    if (residualGold) plans.push({ currency: 'gold', direction: residualGold > 0 ? 'gain' : 'spend',
      amount: Math.abs(residualGold), sourceName: 'unanchoredBalanceChange' });
    if (residualTemper) plans.push({ currency: 'temper', direction: residualTemper > 0 ? 'gain' : 'spend',
      amount: Math.abs(residualTemper), sourceName: 'unanchoredBalanceChange' });
    if (this.pendingDieGold) plans = plans.filter(plan => plan.sourceName !== 'golden' && plan.sourceName !== 'jackpot');
    if (next.phase === 'round') {
      const deferredTemperSources = new Set(['overkill', 'boardRefresh', 'miniBoss', 'boss']);
      plans = plans.filter(plan => {
        const deferred = plan.direction === 'gain' && plan.currency === 'temper' && deferredTemperSources.has(plan.sourceName);
        if (deferred) this.deferredTemper += plan.amount;
        return !deferred;
      });
    }
    if (this.treasuryCredits.size) plans = plans.filter(plan => plan.sourceName !== 'treasury');
    const presentationGold = next.gold - this.pendingDieGold - this.pendingTreasury('gold');
    const presentationTemper = next.temper - this.deferredTemper - this.pendingTreasury('temper');
    const sceneChanged = before.phase !== next.phase || before.shop?.stage !== next.shop?.stage;
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (sceneChanged && (reducedMotion || !plans.some(hasUsableFlight))) {
      this.cancelAndSnap(next.gold, next.temper);
      return;
    }
    // Some committed reward actions advance atomically (for example, Special Offers). Keep the
    // captured source point alive for that resulting scene change; any later navigation still cancels.
    this.preserveNextSceneChange = sceneChanged;
    const delayedTarget = delayedSpendTarget(action, before);
    if (delayedTarget) {
      const targetPoint = visiblePointForSelector(delayedTarget.selector);
      if (!targetPoint) {
        plans = plans.map(plan => plan.spendTargetId === delayedTarget.id
          ? { ...plan, destination: undefined, spendTargetId: undefined } : plan);
      } else {
        const spend = plans.find(plan => plan.direction === 'spend' && plan.currency === delayedTarget.currency
          && plan.spendTargetId === delayedTarget.id && plan.amount > 0);
        if (!reducedMotion && spend) this.publish({ pendingSpend: { actionType: delayedTarget.actionType,
          before, currency: delayedTarget.currency, targetId: delayedTarget.id, total: spend.amount, landed: 0 } });
      }
    }
    this.schedule(plans, presentationGold, presentationTemper);
  }

  handleSceneChange(gold: number, temper: number) {
    if (this.preserveNextSceneChange) {
      this.preserveNextSceneChange = false;
      return;
    }
    this.cancelAndSnap(gold, temper);
  }

  // Scoring previews have event boards, without the surrounding run transaction.
  presentScoringFrame(event: GameEvent, scope: string, rate = 1) {
    const { gold, temper } = event.board;
    const plans: TransferPlan[] = [];
    for (const currency of ['gold', 'temper'] as const) {
      const delta = event.board[currency] - this.presentationTarget[currency];
      if (!delta) continue;
      const die = event.dieIds?.[0];
      const selector = scope + (die != null ? '[data-die-id="' + die + '"]'
        : currency === 'temper' ? '.scorecard-panel' : '.duel-flames, .charge-dock-controls');
      plans.push({ currency, direction: delta > 0 ? 'gain' : 'spend', amount: Math.abs(delta),
        sourceName: event.dieGoldAward?.source ?? event.type, source: { selector }, destination: { selector } });
    }
    if (plans.length) this.schedule(plans, gold, temper, rate);
  }

  presentDieGold(award: NonNullable<GameEvent['dieGoldAward']>, dieId?: number) {
    const credit = Math.min(this.pendingDieGold, award.amount);
    if (!credit) return;
    this.pendingDieGold -= credit;
    this.schedule([{ currency: 'gold', direction: 'gain', amount: credit, sourceName: award.source,
      source: { selector: `[data-die-id="${dieId}"]` } }], this.presentationTarget.gold + credit, this.presentationTarget.temper);
  }

  private pendingTreasury(currency: TransferCurrency) {
    let amount = 0;
    for (const event of this.treasuryCredits.values()) if (event.treasuryCredit === currency) amount += Number(event.amount);
    return amount;
  }

  presentTreasury(event: GameEvent, rate = 1) {
    const currency = event.treasuryCredit;
    if (!currency || !this.treasuryCredits.delete(event.board.treasury!.credited ?? 0)) return;
    const target = { ...this.presentationTarget };
    const amount = Number(event.amount);
    target[currency] += amount;
    const selector = event.board.treasury?.pot ? '.pot-art' : event.dieIds?.length ? `[data-die-id="${event.dieIds[0]}"]` : '.treasury-panel';
    this.schedule([{ currency, direction: 'gain', amount, sourceName: 'treasury', source: { selector } }],
      target.gold, target.temper, event.board.treasury?.pot ? rate : 1);
  }

  settleSkippedDieGold() {
    if (!this.pendingDieGold && !this.treasuryCredits.size) return;
    this.treasuryCredits.clear();
    this.pendingDieGold = 0;
    this.syncCommitted(this.committed.gold, this.committed.temper);
  }

  // The summary owns only the displayed balance. Never replace the committed target.
  displayCollection(gold:number,temper:number) {
    this.publish({gold,temper});
  }

  playPendingSummary(summary: RoundSummary) {
    const pending = this.pendingSummary;
    if (!pending || pending.summary.round !== summary.round) {
      this.cancelAndSnap(this.committed.gold, this.committed.temper);
      return;
    }
    this.cancelAndSnap(pending.gold, pending.temper);
  }

  presentHexer(gold:number,temper:number,delta:number,dieId:number,rate:number) {
    this.cancelAndSnap(gold,temper);
    this.publish({gold:gold-delta});
    const die='.duel-board.opponent:not(.away) [data-die-id="'+dieId+'"]';
    const anchor={selector:document.querySelector(die)?die:'.duel-field'};
    this.schedule([{currency:'gold',direction:delta>0?'gain':'spend',amount:Math.abs(delta),
      sourceName:delta>0?'restitution':'theft',source:anchor,destination:anchor}],gold,temper,rate);
  }

  presentSettlement(amount: number, rate: number) {
    const { gold, temper } = this.committed;
    this.cancelAndSnap(gold, temper);
    this.publish({ gold: gold - amount });
    this.schedule([{ currency:'gold', direction:'gain', amount, sourceName:'quest',
      source:{ selector:'[data-quest-payment]' } }], gold, temper, rate);
  }

  private schedule(plans: TransferPlan[], gold: number, temper: number, rate = 1) {
    this.presentationTarget = { gold, temper };
    if (!plans.length) {
      // Camp can unlock while the last reward coins are still in flight.
      // Publishing the committed total early would count those arrivals twice.
      if (!this.pendingTicks && !this.snapshot.particles.length) this.publish({ gold, temper, active: false });
      return;
    }
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const resolved = plans.map(plan => {
      const wallet = { selector: `[data-testid="stat-${plan.currency}"]` };
      const endpoints = plan.direction === 'spend'
        ? flightEndpoints(wallet, plan.destination) : flightEndpoints(plan.source, wallet);
      return { plan, ...endpoints };
    });
    const animated = reducedMotion ? [] : resolved.filter(item => item.from && item.to);
    const immediate = resolved.filter(item => reducedMotion || !item.from || !item.to);
    if (immediate.length) {
      let nextGold = this.snapshot.gold;
      let nextTemper = this.snapshot.temper;
      for (const { plan } of immediate) {
        if (plan.currency === 'gold') nextGold += signedAmount(plan);
        else nextTemper += signedAmount(plan);
      }
      this.publish({ gold: nextGold, temper: nextTemper });
    }
    // Preserve unit arrivals for everyday transfers. Large balances travel in
    // bounded groups, with the remainder distributed exactly across arrivals.
    const count = (plan: TransferPlan) => Math.min(plan.amount, 96);
    const total = animated.reduce((sum, item) => sum + count(item.plan), 0);
    if (!total) { this.publish({ gold, temper, active: false }); return; }
    const stagger = total <= 1 ? 0 : Math.max(TRANSFER_TIMING.minStaggerMs,
      Math.min(TRANSFER_TIMING.maxStaggerMs, TRANSFER_TIMING.burstWindowMs / (total - 1)));
    const duration = total > TRANSFER_TIMING.largeTransferThreshold
      ? TRANSFER_TIMING.largeFlightMs : TRANSFER_TIMING.flightMs;
    const generation = this.generation;
    let ordinal = 0;
    this.pendingTicks += total;
    this.publish({ active: true });
    for (const item of animated) for (let unit = 0; unit < count(item.plan); unit++) {
      const size = count(item.plan);
      const value = Math.floor(item.plan.amount / size) + Number(unit < item.plan.amount % size);
      // Each Jackpot level launches three coins together. Keep the individual landing ticks.
      const jackpot = item.plan.sourceName === 'jackpot';
      const lane = jackpot ? unit % 3 : 0;
      const delay = Math.round((ordinal++ - lane) * stagger * rate);
      const flightDuration = Math.round((duration + lane * stagger) * rate);
      this.timeout(() => {
        if (generation !== this.generation) return;
        const particle: CurrencyParticle = { id: this.nextParticleId++, currency: item.plan.currency,
          direction: item.plan.direction, from: item.from!, to: item.to!, duration: flightDuration, sourceName: item.plan.sourceName,
          ...(jackpot ? { arcX: (lane - 1) * 24 } : {}) };
        if (item.plan.direction === 'spend') this.tick(item.plan.currency, -value);
        this.publish({ particles: [...this.snapshot.particles, particle] });
        this.timeout(() => {
          if (generation !== this.generation) return;
          if (item.plan.direction === 'gain') {
            this.tick(item.plan.currency, value);
            if (unit === size - 1) document.querySelector('[data-testid="stat-' + item.plan.currency + '"]')
              ?.animate?.([{ filter: 'brightness(1.6)' }, { filter: 'none' }], 160);
          }
          const particles = this.snapshot.particles.filter(current => current.id !== particle.id);
          const pendingSpend = this.snapshot.pendingSpend;
          const landedSpend = pendingSpend && item.plan.spendTargetId === pendingSpend.targetId
            ? { ...pendingSpend, landed: Math.min(pendingSpend.total, pendingSpend.landed + value) } : pendingSpend;
          const spendComplete = !!landedSpend && landedSpend.landed >= landedSpend.total;
          this.publish({ particles, active: this.pendingTicks > 0 || particles.length > 0 || spendComplete,
            pendingSpend: landedSpend });
          if (spendComplete && landedSpend.actionType === 'STOKE_FLAME') {
            this.publish({ pendingSpend: null, active: this.pendingTicks > 0 || particles.length > 0 });
            return;
          }
          if (spendComplete) this.timeout(() => {
            if (generation !== this.generation || this.snapshot.pendingSpend?.targetId !== landedSpend.targetId
              || this.snapshot.pendingSpend.landed < landedSpend.total) return;
            this.publish({ pendingSpend: null,
              active: this.pendingTicks > 0 || this.snapshot.particles.length > 0 });
          }, TRANSFER_TIMING.fillSettleMs);
        }, flightDuration);
      }, delay);
    }
  }

  private tick(currency: TransferCurrency, delta: number) {
    this.pendingTicks = Math.max(0, this.pendingTicks - 1);
    this.publish(currency === 'gold' ? { gold: this.snapshot.gold + delta } : { temper: this.snapshot.temper + delta });
    if (this.pendingTicks === 0) this.publish(this.presentationTarget);
  }
}

const CurrencyTransferContext = createContext<CurrencyTransferController | null>(null);

export function CurrencyTransferProvider({ controller, children }: { controller: CurrencyTransferController; children: ReactNode }) {
  return <CurrencyTransferContext.Provider value={controller}>{children}</CurrencyTransferContext.Provider>;
}

// Reward screens can also render outside the animated run HUD.
const subscribeWithoutHud = () => () => {};
const noCurrencySnapshot = () => null;
export function useCurrencyController() { return useContext(CurrencyTransferContext); }

function useCurrencySnapshot(): CurrencySnapshot | null {
  const controller = useContext(CurrencyTransferContext);
  const snapshot = controller?.getSnapshot ?? noCurrencySnapshot;
  return useSyncExternalStore<CurrencySnapshot | null>(controller?.subscribe ?? subscribeWithoutHud, snapshot, snapshot);
}

export function useCurrencyPresentation(currency: TransferCurrency, fallback: number): number {
  return useCurrencySnapshot()?.[currency] ?? fallback;
}

export function useCurrencyPlaybackActive(): boolean {
  return useCurrencySnapshot()?.active ?? false;
}

export function usePendingSpendPresentation(): PendingSpendPresentation | null {
  return useCurrencySnapshot()?.pendingSpend ?? null;
}

export function useCancelCurrencyPlayback(): () => void {
  const controller = useContext(CurrencyTransferContext);
  return () => controller?.cancelAndSnapCommitted();
}

type CurrencySpendButtonProps = ButtonProps
  & Omit<ComponentPropsWithoutRef<'button'>, keyof ButtonProps>
  & { targetId: string };

export function CurrencySpendButton({ targetId, className, children, ...props }: CurrencySpendButtonProps) {
  const pending = usePendingSpendPresentation();
  const current = pending?.targetId === targetId ? pending : null;
  const progress = current ? current.landed / current.total : 0;
  return <Button {...props} data-currency-spend-target={targetId}
    data-currency-fill={current?.currency} data-currency-fill-landed={current?.landed}
    data-currency-fill-total={current?.total} aria-busy={current ? true : undefined}
    className={`${className ?? ''} currency-spend-button${current ? ' is-currency-filling' : ''}`.trim()}
    style={{ '--currency-spend-progress': progress } as CSSProperties}>{children}</Button>;
}

export function CurrencyTransferLayer() {
  const snapshot = useCurrencySnapshot();
  return <div className="currency-transfer-layer" aria-hidden="true" data-testid="currency-transfer-layer">
    {snapshot?.particles.map(particle => <span key={particle.id}
      className={`currency-particle currency-particle-${particle.currency}`}
      data-testid="currency-particle" data-currency={particle.currency} data-direction={particle.direction}
      data-source={particle.sourceName}
      style={{ '--currency-from-x': `${particle.from.x}px`, '--currency-from-y': `${particle.from.y}px`,
        '--currency-to-x': `${particle.to.x}px`, '--currency-to-y': `${particle.to.y}px`,
        '--currency-arc': `${particle.arcX ?? 0}px`, '--currency-duration': `${particle.duration}ms` } as React.CSSProperties} />)}
  </div>;
}
