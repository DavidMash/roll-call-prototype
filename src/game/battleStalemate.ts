import type { BattleConfig } from './battle';
import type { BattleAvailability } from './battleAvailability';
import { activeFace } from './dice';
import type { MemberId, ParticipantId } from './participantScope';
import { runtimeFor } from './specialDice';
import type { Board, GameEvent, HandId } from './types';

export interface Stalemate {
  classification: 'zero-loop' | 'matched-turns' | 'counterattack-cycle' | 'locked-formations';
  explanation: string;
  actions: number;
  refreshes: Record<ParticipantId, number>;
  differential: bigint;
}

// Prove that ALL choices have a fixed contribution. Never infer this from a
// streak. The only random face allowed below is suppressed by pure Hollow.
function fixedCard(b: Board) {
  const hands = b.participant!.availableHands;
  const w = b.scoreWagers;
  if (
    b.boss ||
    b.treasury ||
    b.prey ||
    b.scenario ||
    b.manualRerollsRemaining ||
    b.itemInventory.slots.some(Boolean) ||
    b.flameSlots.some(Boolean) ||
    b.chargeArmed ||
    b.chargeXMult !== 1 ||
    w.allInArmed ||
    w.pendingDoubleOrNothing ||
    w.doubleOrNothing ||
    w.packages.at(-1)?.complete === false ||
    b.dice.some((d) => d.owner !== 'player' || d.bootlegCopy || d.faces.some((f) => f.bossMutation))
  )
    return;
  const d = b.dice[0];
  if (d?.owner !== 'player') return;
  if (b.dice.length === 1) {
    if (
      hands.length === 1 &&
      hands[0] === 'chance' &&
      d.effects.length === 1 &&
      d.effects[0].type === 'hollow'
    )
      return 'hollow';
    if (
      hands.every((h) => h === 'sixes' || h === 'chance') &&
      d.faces.every((f) => f.rank === 6) &&
      d.effects.every((e) => e.type === 'basic')
    )
      return 'fixed';
  }
  // Every valid subset for a given kind scores identically. Deployment
  // blocks post-Hand rolls and pure Tanks cannot override deployment.
  if (
    hands.every((h) => h === 'threeKind' || h === 'fourKind' || h === 'fiveKind') &&
    b.dice.length === 5 &&
    b.dice.every(
      (die) =>
        die.owner === 'player' &&
        die.effects.length === 1 &&
        activeFace(die).rank === activeFace(d).rank &&
        die.effects[0].level === d.effects[0].level &&
        die.effects[0].type === 'tank' &&
        runtimeFor(die, b.dieRoundState[die.id], 'tank')?.tankDeployed,
    )
  )
    return 'formation';
}

// Rebuilt from accepted commands, never serialized as a second source of truth.
export class StalemateProof {
  private readonly refreshes: Record<ParticipantId, number> & { ally?: number } = { human: 0, opponent: 0 };
  private readonly evidence = {
    ally: new Map<HandId, bigint>(),
    human: new Map<HandId, bigint>(),
    opponent: new Map<HandId, bigint>(),
  };
  private readonly rates: Partial<Record<MemberId, bigint>> = {};
  private readonly volleys: Partial<Record<MemberId, { hands: number; total: bigint }>> = {};
  private readonly stable: Partial<Record<MemberId, ReturnType<typeof fixedCard>>> = {};

  observe(id: MemberId, board: Board, events: readonly GameEvent[]) {
    const refresh = events.filter(
      (e) => e.type === 'SCORECARD_REFRESHED' && e.refreshCause === 'all_hands_used',
    ).length;
    this.refreshes[id] = (this.refreshes[id] ?? 0) + refresh;
    const previous = this.stable[id];
    const kind = (this.stable[id] = fixedCard(board));
    const scores = this.evidence[id];
    delete this.volleys[id];
    const contributions = events.filter((e) => e.type === 'HAND_SCORE_FINALIZED');
    const hand = contributions[0];
    if (
      !kind ||
      kind !== previous ||
      contributions.length !== 1 ||
      hand.playSource !== 'manual' ||
      !hand.hand ||
      typeof hand.amount !== 'bigint'
    ) {
      scores.clear();
      delete this.rates[id];
      return;
    }
    scores.set(hand.hand, hand.amount);
    if (this.rates[id] !== hand.amount) delete this.rates[id];
    if (!refresh) return;
    // Use the engine's exact trained scores for a complete card, including
    // both legal Hand orders. Partial initial cards supply no certificate.
    const amount = hand.amount;
    const hands = board.participant!.availableHands;
    if (kind === 'formation' && hands.every((h) => scores.has(h)) && !board.consumed.length)
      this.volleys[id] = { hands: hands.length, total: hands.reduce((sum, h) => sum + scores.get(h)!, 0n) };
    if (hands.every((h) => scores.get(h) === amount) && (kind !== 'hollow' || amount === 0n))
      this.rates[id] = amount;
    scores.clear();
  }

  // Only at the start of a complete team turn. Every survivor must have
  // demonstrated a renewable, choice-independent rate across a whole card.
  confirmTeam(
    config: BattleConfig,
    allyAP: number,
    status: Record<MemberId, BattleAvailability>,
    homeNext: boolean,
    stand: boolean,
    differential: bigint,
    zone: bigint,
    actions: number,
  ): Stalemate | undefined {
    if (config.human.upgrades?.flurry || config.human.upgrades?.quicken) return;
    let home = 0n,
      away = 0n;
    for (const id of ['human', 'ally', 'opponent'] as const) {
      if (status[id].stage === 'finished') continue;
      const rate = this.rates[id];
      if (status[id].stage !== 'play' || rate === undefined) return;
      const total = rate * BigInt(id === 'ally' ? allyAP : (config.baseAP?.[id] ?? 1));
      if (id === 'opponent') away += total;
      else home += total;
    }
    if (home !== away) return;
    const deficit = homeNext ? -differential : differential;
    const info = { actions, differential, refreshes: { ...this.refreshes } };
    if (stand) {
      if (deficit >= zone && 2n * home - deficit >= zone)
        return {
          ...info,
          classification: 'counterattack-cycle',
          explanation: 'Both teams must counterattack forever.',
        };
      return;
    }
    if (home === 0n)
      return {
        ...info,
        classification: 'zero-loop',
        explanation: 'Every remaining board can only renew zero-point Hands.',
      };
    if (deficit < zone && deficit > -zone && home - deficit < zone)
      return {
        ...info,
        classification: 'matched-turns',
        explanation: 'Every full team turn renews equal points inside the End Zones.',
      };
  }

  confirm(
    config: BattleConfig,
    status: Record<ParticipantId, BattleAvailability>,
    next: ParticipantId,
    differential: bigint,
    zone: bigint,
    actions: number,
  ): Stalemate | undefined {
    const rate = this.rates[next];
    if (status[next].stage !== 'play' || config.grants) return;
    const peer = next === 'human' ? 'opponent' : 'human';
    const diagnostic = { actions, differential, refreshes: { ...this.refreshes } };
    if (status[peer].stage === 'finished' && rate === 0n && this.stable[next] === 'hollow')
      return {
        ...diagnostic,
        classification: 'zero-loop',
        explanation: 'One side has finished. The only remaining Hand always scores zero.',
      };
    if (
      status[peer].stage !== 'play' ||
      config.human.upgrades?.flurry ||
      config.human.upgrades?.quicken ||
      (config.baseAP?.human ?? 1) !== (config.baseAP?.opponent ?? 1)
    )
      return;
    const { human, opponent } = this.volleys;
    // At synchronized refreshes with one AP, each side has played k or k+1
    // Hands. Matched full cycles cancel. Even across a refresh the remaining
    // difference is bounded by one whole card, regardless of Hand order.
    if (
      human &&
      opponent &&
      human.hands === opponent.hands &&
      human.hands > 1 &&
      human.total === opponent.total &&
      (config.baseAP?.human ?? 1) === 1 &&
      differential + human.total < zone &&
      differential - human.total > -zone
    )
      return {
        ...diagnostic,
        classification: 'locked-formations',
        explanation: 'The formations match every cycle. No Hand order can reach the End Zone.',
      };
    if (rate === undefined || this.rates[peer] !== rate) return;
    const total = BigInt(config.baseAP?.human ?? 1) * rate;
    const deficit = next === 'human' ? -differential : differential;
    // Both normal turns stay inside the zone, or both doubled replies
    // necessarily reach the opposite zone. Two turns restore the deficit.
    if (deficit >= zone && 2n * total - deficit >= zone)
      return {
        ...diagnostic,
        classification: 'counterattack-cycle',
        explanation: 'Every Last Stand forces another counterattack.',
      };
    if (deficit > -zone && deficit < zone && total - deficit < zone)
      return {
        ...diagnostic,
        classification: 'matched-turns',
        explanation: 'Both sides must keep scoring equally. Neither can reach the End Zone.',
      };
  }
}
