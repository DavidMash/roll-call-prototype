import { activeEncounterDice, unavailableEncounterHands } from './bosses';
import { battlePlayCandidates, battlePlays, recoveryRoll } from './battleAvailability';
import { actionCost, type BattleAction } from './battle';
import { activeFace, availableRankFaces, rollWeights, wholeDieEffectSuppressed } from './dice';
import { validateAction } from './engine';
import { HANDS, handStats } from './hands';
import { resolvedDiePipsContributions } from './scoring';
import { canonicalPlayPreview } from './playPreview';
import { effectOf, runtimeFor } from './specialDice';
import { resolveManualRerollCost } from './manualRerolls';
import { CONFIG } from './config';
import { heavyRestraints } from './cargo';
import type { Board, CollectibleDie, Die, HandId, Rank, SpecialDieType } from './types';
import type { NpcObservation } from './npcObservation';

import { personalities, type CombatSettings, type Profile, type Tier } from './combatProfiles';
export type { Profile, Tier } from './combatProfiles';
export const profiles = {
  Hunter: { tier: 3, ...personalities.agile },
  Wanderer: { tier: 1, ...personalities.cautious },
  Police: { tier: 2, ...personalities.disciplined },
  Enforcer: { tier: 3, ...personalities.bold },
} as const;

export interface ControllerConfig {
  combat?: CombatSettings;
  profile: Profile;
  tier: Tier;
}
export const controllerVersion = 3;
const breadth = { 1: 8, 2: 16, 3: 25 };
type Play = Extract<BattleAction, { type: 'PLAY' }>;
type Candidate = { action: Play; score: bigint; utility: bigint };
const descending = (a: bigint, b: bigint) => (a > b ? -1 : a < b ? 1 : 0);

const level = (die: Die, type: SpecialDieType) =>
  die.owner === 'player' && !wholeDieEffectSuppressed(die) ? (effectOf(die, type)?.level ?? 0) : 0;

function screen(board: Board, actions: Play[]) {
  // Roster order determines the running Pips copied by Kingpin.
  const weights = new Map(
    board.dice.map((d) => {
      const repeats = BigInt(1 + level(d, 'jealous') + Math.min(32, level(d, 'doubleTime')));
      const parts = resolvedDiePipsContributions({ id: d.id, face: activeFace(d), role: 'selected' }, 1, {
        die: d.owner === 'player' && !wholeDieEffectSuppressed(d) ? d : undefined,
        runtime: board.dieRoundState[d.id],
      });
      const halves = parts
        .filter((p) => p.effectType !== 'kingpin')
        .reduce((s, p) => s + BigInt(Math.round(p.amount * 2)), 0n);
      return [
        d.id,
        { pips: halves * repeats, factor: (1n + BigInt(level(d, 'kingpin'))) ** (repeats > 32n ? 32n : repeats) },
      ] as const;
    }),
  );
  const mult = new Map<HandId, bigint>();
  return actions
    .map((action) => {
      let pips = 0n;
      for (const d of board.dice)
        if (action.dieIds.includes(d.id)) {
          const w = weights.get(d.id)!;
          pips = (pips + w.pips) * w.factor;
        }
      if (!mult.has(action.hand))
        mult.set(
          action.hand,
          BigInt(Math.round(handStats(action.hand, board.handLevels[action.hand]).handMultiplier * 4)),
        );
      return { action, estimate: pips * mult.get(action.hand)! };
    })
    .sort((a, b) => descending(a.estimate, b.estimate));
}

function shortlist(board: Board, plays: Play[], limit: number) {
  const ranked = screen(board, plays);
  // Reserve a third of the evaluation budget for distinct Hand families.
  const selected = new Set(ranked.slice(0, Math.ceil((limit * 2) / 3)));
  const seen = new Set([...selected].map((p) => p.action.hand));
  for (const p of ranked) {
    if (selected.size >= limit) break;
    if (!seen.has(p.action.hand)) {
      selected.add(p);
      seen.add(p.action.hand);
    }
  }
  for (const p of ranked) {
    if (selected.size >= limit) break;
    selected.add(p);
  }
  return [...selected].map((p) => p.action);
}
type Outcome = { rank: Rank; weight: number };
function outcomes(board: Board, d: CollectibleDie, selected = [d.id]): Outcome[] {
  const uses = (die: CollectibleDie, t: SpecialDieType) =>
    runtimeFor(die, board.dieRoundState[die.id], t)?.invocationsRemaining ?? 0;
  const magnet = activeEncounterDice(board).find(
    (m) =>
      m.owner === 'player' &&
      !selected.includes(m.id) &&
      level(m, 'magnetic') &&
      uses(m, 'magnetic') &&
      d.faces.some((f) => f.rank === activeFace(m).rank),
  );
  if (magnet) return [{ rank: activeFace(magnet).rank, weight: 1 }];
  const clock = runtimeFor(d, board.dieRoundState[d.id], 'clockwork');
  if (clock && clock.clockworkRolls < 3 * level(d, 'clockwork')) {
    const rank =
      level(d, 'pandora') || level(d, 'diminished')
        ? d.faces[d.value % d.faces.length].rank
        : (((activeFace(d).rank % 6) + 1) as Rank);
    if (d.faces.some((f) => f.rank === rank)) return [{ rank, weight: 1 }];
  }
  if (runtimeFor(d, board.dieRoundState[d.id], 'tank')?.tankDeployed)
    return [{ rank: activeFace(d).rank, weight: 1 }];
  const weights = rollWeights(d, d.value, level(d, 'weighted') || undefined);
  return availableRankFaces(d)
    .map((f, i) => ({ rank: f.rank, weight: Math.round(1000 * weights[i]) }))
    .filter((o) => o.weight > 0);
}

export function planNpc(o: NpcObservation, c: ControllerConfig) {
  // Pure scoring and validation helpers only access the public battle fields in this encounter type.
  const b = o.visible as Board,
    strategy = c.combat?.strategy,
    style = c.combat ? personalities[c.combat.personality] : profiles[c.profile],
    cap = breadth[c.tier];
  const policy = { risk: style.risk + (o.peerFinished && o.peerScore > (o.teamScore ?? b.score) ? 25 : 0), reserve: style.reserve };
  let evaluations = 0,
    projections = 0;
  const plays = battlePlays(b);
  const score = (board: Board, p: Play) => {
    evaluations++;
    return canonicalPlayPreview(board, p.hand, p.dieIds, 0, p.qualificationClaims).score;
  };
  const remaining = b.participant!.availableHands.filter((h) => !unavailableEncounterHands(b).includes(h));
  const finishNeed = o.peerScore - (o.teamScore ?? b.score) + ((o.team ? o.team === 'home' : o.actor === 'human') ? 0n : 1n);
  const candidates: Candidate[] = shortlist(b, plays, cap)
    .map((action) => {
      const points = score(b, action);
      // A scarce made Hand preserves flexible Chance/rank entries for a later turn.
      const scarce = action.hand === 'chance' ? 0 : (HANDS[action.hand].size ?? 1);
      const planning = (c.tier - 1) * Math.min(5, scarce) * (remaining.length <= 3 ? 2 : 1);
      return { action, score: points, utility: points * BigInt(100 + planning) };
    })
    .sort((a, b) => descending(a.utility, b.utility) || descending(a.score, b.score));
  const sequences: { first: Play; follow: Play; projected: bigint }[] = [];
  if (strategy === 'Rogue' && o.ap.remaining > 1) {
    for (const p of candidates) {
      const next = candidates
        .filter(
          (q) =>
            q.action.hand !== p.action.hand &&
            q.action.dieIds.every(
              (id) => !p.action.dieIds.includes(id) && !level(b.dice.find((d) => d.id === id)!, 'liveCargo'),
            ),
        )
        .sort((a, z) => descending(a.score, z.score))[0];
      if (!next) continue;
      sequences.push({ first: p.action, follow: next.action, projected: p.score + next.score });
      p.utility += next.score * BigInt(60 + 10 * c.tier);
    }
    candidates.sort((a, z) => descending(a.utility, z.utility) || descending(a.score, z.score));
  } else if (c.tier === 3) {
    // Retained physical Dice can keep a second distinct Hand available after this play.
    // Exclude faces known to roll independently. Discount the second Hand because
    // automatic effects and the opponent's intervening play may change the outlook.
    for (const p of candidates) {
      const next = candidates.find(
        (q) =>
          q.action.hand !== p.action.hand &&
          q.action.dieIds.every(
            (id) => !p.action.dieIds.includes(id) && !level(b.dice.find((d) => d.id === id)!, 'liveCargo'),
          ),
      );
      if (next) p.utility += (next.score > p.score ? p.score : next.score) * 18n;
    }
    candidates.sort((a, z) => descending(a.utility, z.utility) || descending(a.score, z.score));
  }
  const best = candidates[0],
    now = best?.score ?? 0n;
  const groupForecasts: {
    dieIds: number[];
    resourceCost: number;
    mean: bigint;
    peak: bigint;
    restraints?: boolean;
  }[] = [];
  const dice = activeEncounterDice(b).filter((d): d is CollectibleDie => d.owner === 'player');
  const deployed = (d: CollectibleDie) => !!runtimeFor(d, b.dieRoundState[d.id], 'tank')?.tankDeployed;
  // Deployment is durable, public formation memory. No hidden plan survives a changed board.
  const formation =
    strategy === 'Heavy Hitter' && dice.some((d) => level(d, 'tank'))
      ? [...new Set(dice.map((d) => activeFace(d).rank))]
          .map((rank) => {
            const matches = dice.filter((d) => activeFace(d).rank === rank);
            const locked = matches.filter(deployed).length;
            const ids = matches.map((d) => d.id);
            const attack = candidates
              .filter((p) => p.action.dieIds.every((id) => ids.includes(id)))
              .reduce((max, p) => (p.score > max ? p.score : max), 0n);
            const potentialPips = matches.reduce(
              (sum, d) => sum + rank * Math.max(1, level(d, 'basic')) + level(d, 'tank') * CONFIG.tankScoringPips,
              0,
            );
            const weight =
              matches.length * 10 +
              rank +
              (rank >= 4 ? 3 : 0) +
              locked * 5 +
              (c.tier === 3 ? Math.min(4, potentialPips / 50) : 0);
            return {
              rank,
              ids,
              locked,
              weight,
              potentialPips,
              attack,
              targets: dice.filter((d) => !ids.includes(d.id) && !deployed(d)).map((d) => d.id),
            };
          })
          .sort((a, z) => descending(a.attack, z.attack) || z.weight - a.weight || z.rank - a.rank)[0]
      : undefined;
  const pressure =
    o.required > 0n
      ? 'Last Stand'
      : o.lead * 4n <= -3n * o.endZone
        ? 'critical'
        : o.lead * 2n <= -o.endZone
          ? 'high'
          : 'normal';
  const result = (action: BattleAction, reason: string, expected = now) => {
    const signature = JSON.stringify([
      controllerVersion,
      c.profile,
      c.combat?.strategy,
      c.combat?.personality,
      c.tier,
      o.actor,
      o.turn,
      o.sequence,
      o.ap.remaining,
      String(o.required),
      String(o.endZone),
      String(b.score),
      String(o.peerScore),
      b.dice.map((d) => [d.id, activeFace(d).rank]),
      b.consumed,
      action,
    ]);
    let hash = 2166136261;
    for (let i = 0; i < signature.length; i++) hash = Math.imul(hash ^ signature.charCodeAt(i), 16777619);
    return {
      action,
      reason,
      id: (hash >>> 0).toString(16).padStart(8, '0'),
      profile: c.profile,
      character: c.combat?.character,
      level: c.combat?.level,
      archetype: strategy,
      personality: c.combat?.personality,
      preparationAP: Math.max(0, o.ap.remaining - 1),
      pressure,
      formation,
      renewableFormation:
        formation?.locked === 5 &&
        b.participant!.availableHands.every((h) => ['threeKind', 'fourKind', 'fiveKind'].includes(h))
          ? 'Five matching deployed Tanks. The kind Hands can repeat after refresh while faces hold.'
          : undefined,
      sequences,
      objective: strategy
        ? (
            {
              Beginner: 'Dependable points',
              Soldier: 'Consistent pressure',
              Rogue: 'Rapid succession',
              'Heavy Hitter': 'Matching formation',
            } as const
          )[strategy]
        : 'General evaluation',
      remainingHands: remaining,
      refreshOnPlay: remaining.length === 1 && action.type === 'PLAY',
      followUp: action.type === 'PLAY' ? sequences.find((s) => s.first === action)?.follow : undefined,
      tier: c.tier,
      turn: o.turn,
      sequence: o.sequence,
      actor: o.actor,
      ap: o.ap,
      apBefore: o.ap.remaining,
      apCost: actionCost(action),
      rerollCost: action.type === 'MANUAL_REROLL' ? resolveManualRerollCost(b, action.dieIds).resourceCost : 0,
      groupForecasts,
      lastStand: o.lastStand,
      lead: o.lead,
      endZone: o.endZone,
      required: o.required,
      legalPlays: plays.length,
      evaluations,
      projections,
      policy,
      candidates,
      expected,
      improvement: expected - now,
      gold: b.gold,
      rerolls: b.manualRerollsRemaining,
      retained: b.dice
        .filter((d) => action.type === 'MANUAL_REROLL' && !action.dieIds.includes(d.id))
        .map((d) => d.id),
    };
  };
  if (o.status.stage === 'decision' && o.pelt)
    return result({ type: 'RESOLVE_PELT', ...o.pelt, decision: 'sell' }, 'Resolve the required Pelt decision.');
  if (o.status.stage === 'recovery') {
    const action = o.status.recoveries.find((a) => a.type === 'INVOKE_CHAMELEON' || a.type === 'MANUAL_REROLL');
    return result(
      action ?? { type: 'DECLINE_RECOVERY' },
      action ? 'Use the offered board recovery.' : 'Decline optional consumable recovery.',
    );
  }
  if (o.peerFinished) {
    const winning = candidates.find((p) => p.score >= finishNeed);
    if (winning) return result(winning.action, 'Secure victory over the finished board.', winning.score);
    // A normal strategy budget cannot hide a winning Hand. The seven-Die Roster
    // bounds this exceptional scan; stop as soon as a qualifying witness exists.
    const sampled = new Set(candidates.map((c) => c.action));
    for (const action of plays) {
      if (sampled.has(action)) continue;
      const points = score(b, action);
      if (points >= finishNeed) {
        candidates.push({ action, score: points, utility: points * 100n });
        return result(action, 'Secure victory over the finished board.', points);
      }
    }
  }
  const strongest = [...candidates].sort((a, z) => descending(a.score, z.score))[0];
  // A deployed Tank retains its current face and adds Pips. Bank that
  // improvement before evaluating a defensive shot, without using recovery AP.
  if (formation && o.required > 0n && strongest) {
    const matching = formation.ids.length === dice.length ? formation.ids : strongest.action.dieIds;
    for (const dieId of matching) {
      const deploy = { type: 'DEPLOY_TANK' as const, dieId };
      if (!validateAction(b, deploy)) return result(deploy, 'Deploy a matching Tank before the recovery shot.');
    }
  }
  if (o.required > 0n) {
    if (strongest && strongest.score >= o.required)
      return result(strongest.action, 'Recover now and retain any remaining Adrenaline AP.', strongest.score);
    for (const action of plays) {
      if (candidates.some((x) => x.action === action)) continue;
      const points = score(b, action);
      if (points >= o.required)
        return result(action, 'Recover with a legal Hand beyond the normal shortlist.', points);
    }
    if (o.ap.remaining > 1) {
      const pair = candidates.find((p) =>
        candidates.some(
          (q) =>
            q.action.hand !== p.action.hand &&
            p.score + q.score >= o.required &&
            q.action.dieIds.every((id) => !p.action.dieIds.includes(id)),
        ),
      );
      if (pair)
        return result(pair.action, 'Pursue recovery with two distinct Hands on separate Dice.', pair.score);
    }
  }
  // Last autonomous seat of a team. Take a known decisive shot before
  // considering speculative preparation, including after a teammate recovered.
  if (o.upcoming?.length === 0 && strongest && o.ap.remaining === 1 && !o.required &&
      o.lead + strongest.score >= o.endZone && (!formation || o.lead < o.endZone)) {
    return result(strongest.action, o.lead >= o.endZone
      ? 'Extend the team lead before the reply.' : 'Put the other team into Last Stand.', strongest.score);
  }
  if (formation) {
    const attack = strongest;
    const urgent =
      pressure === 'critical' ||
      pressure === 'Last Stand' ||
      (pressure === 'high' && (formation.ids.length >= 4 || style.risk < 20));
    const fire =
      attack && (urgent || formation.ids.length === dice.length || o.peerFinished || !b.manualRerollsRemaining);
    const hold = fire && formation.ids.length < dice.length ? attack.action.dieIds : formation.ids;
    // Never pin a lone face, or lock a minority that would prevent the next viable match.
    if (hold.length >= 2 && (attack || hold.length + formation.targets.length >= 3)) {
      for (const dieId of hold) {
        const deploy = { type: 'DEPLOY_TANK' as const, dieId };
        if (!validateAction(b, deploy))
          return result(
            deploy,
            'Deploy Tank ' +
              (dieId + 1) +
              ' on a matching face before ' +
              (fire ? 'firing.' : 'further preparation.'),
          );
      }
    }
    if (fire)
      return result(
        attack.action,
        urgent && formation.ids.length < dice.length
          ? 'Abandon preparation under ' + pressure + ' pressure and fire ' + HANDS[attack.action.hand].name + '.'
          : formation.ids.length === dice.length
            ? 'Fire the completed formation.'
            : 'Bank the available attack without further preparation.',
        attack.score,
      );
    if (!o.required || o.ap.remaining > 1 || !attack) {
      const dieIds: number[] = [];
      for (const id of formation.targets) {
        const proposed = [...dieIds, id];
        if (!validateAction(b, { type: 'MANUAL_REROLL', dieIds: proposed })) dieIds.push(id);
        if (c.tier === 1 && dieIds.length) break;
      }
      if (dieIds.length)
        return result(
          { type: 'MANUAL_REROLL', dieIds },
          'Keep ' +
            formation.ids.length +
            (formation.ids.length === 1 ? ' Die showing ' : ' matching ') +
            formation.rank +
            (formation.ids.length === 1 ? ' and reroll ' : 's and reroll ') +
            dieIds.length +
            ' toward a larger formation.',
        );
    }
    if (attack)
      return result(
        attack.action,
        'Fire the strongest available match with no useful group reroll.',
        attack.score,
      );
  }
  if (strongest && o.ap.remaining === 1 && o.lead < o.endZone && o.lead + strongest.score >= o.endZone)
    return result(strongest.action, 'Push the opposing board into Last Stand.', strongest.score);
  const legal = (
    a: Extract<BattleAction, { type: 'MANUAL_REROLL' | 'INVOKE_CHAMELEON' | 'DEPLOY_TANK' | 'FEED_FURNACE' }>,
  ) => !validateAction(b, a);
  if (best && strategy === 'Soldier' && best.action.dieIds.length >= 3 && best.score > 0n)
    return result(best.action, 'Protect the made ' + HANDS[best.action.hand].name + ' and conserve rerolls.');
  if (
    best &&
    strategy === 'Beginner' &&
    best.score > 0n &&
    best.action.dieIds.some((id) => activeFace(dice.find((d) => d.id === id)!).rank >= 4)
  )
    return result(best.action, 'Take dependable points on a high face.');
  if (best && strategy === 'Rogue' && remaining.length === 1 && best.score > 0n)
    return result(best.action, 'Complete the scorecard to reopen the trained Hands.');
  let prep: { action: BattleAction; utility: bigint; expected: bigint; reason: string } | undefined;
  const consider = (action: BattleAction, utility: bigint, expected: bigint, reason: string) => {
    if (action.type === 'MANUAL_REROLL' && best && strategy === 'Rogue' && o.ap.remaining === 1 && now > 0n)
      return;
    if (action.type === 'MANUAL_REROLL' && o.ap.remaining === 1 && best) {
      if (
        o.required > 0n &&
        !action.dieIds.some((id) => {
          const die = dice.find((d) => d.id === id)!;
          return (
            level(die, 'freePlay') ||
            (level(die, 'jumpingBean') &&
              (runtimeFor(die, b.dieRoundState[id], 'jumpingBean')?.invocationsRemaining ?? 0) > 0)
          );
        })
      )
        return;
      if (!o.peerFinished) utility -= now * (o.lead * 2n <= -o.endZone ? 60n : 8n);
    }
    if (utility > (best?.utility ?? -1n) && (!prep || utility > prep.utility))
      prep = { action, utility, expected, reason };
  };
  const targets = dice
    .map((d) => ({
      d,
      essential: best?.action.dieIds.includes(d.id) ?? false,
      duplicate: dice.some((other) => other.id !== d.id && activeFace(other).rank === activeFace(d).rank),
    }))
    .sort(
      (a, z) =>
        Number(a.essential) - Number(z.essential) ||
        Number(z.duplicate) - Number(a.duplicate) ||
        level(a.d, 'kingpin') - level(z.d, 'kingpin') ||
        activeFace(a.d).rank - activeFace(z.d).rank,
    );
  const memo = new Map<string, bigint>();
  function projection(d: CollectibleDie, rank: Rank) {
    if (rank === activeFace(d).rank) return now;
    const key = d.id + '/' + rank;
    if (memo.has(key)) return memo.get(key)!;
    const projected = {
      ...b,
      dice: b.dice.map((other) =>
        other.id !== d.id
          ? other
          : { ...d, faces: d.faces.map((f, i) => (i === d.value - 1 ? { ...f, rank } : f)) },
      ),
    };
    // Most forecast combinations are discarded. Validate the screened physical
    // selections in order until the first legal preview, including the score budget.
    const top = screen(projected, [...battlePlayCandidates(projected)]).find(
      (p) => !validateAction(projected, p.action),
    );
    projections++;
    const value = top ? score(projected, top.action) : 0n;
    memo.set(key, value);
    return value;
  }
  // Protect made groups, consecutive runs and high-value physical Dice. Bound
  // joint forecasts independently of the product of the Dice's face counts.
  const available = targets.map((t) => t.d).filter((d) => legal({ type: 'MANUAL_REROLL', dieIds: [d.id] }));
  const restrained = available.filter((d) => heavyRestraints(b, d));
  const release = { type: 'MANUAL_REROLL' as const, dieIds: restrained.map((d) => d.id) };
  if (
    restrained.length > 1 &&
    legal(release) &&
    !best &&
    !o.required &&
    resolveManualRerollCost(b, release.dieIds).resourceCost < b.manualRerollsRemaining
  ) {
    groupForecasts.push({
      dieIds: release.dieIds,
      resourceCost: resolveManualRerollCost(b, release.dieIds).resourceCost,
      mean: now,
      peak: now,
      restraints: true,
    });
    consider(release, now * 101n + 1n, now, 'Release multiple Heavy restraints together.');
  }
  const pool = available.filter((d) => !heavyRestraints(b, d) && !level(d, 'kingpin') && !level(d, 'magic'));
  const groups = new Map<string, CollectibleDie[]>();
  function keep(held: CollectibleDie[]) {
    const group = pool.filter((d) => !held.includes(d));
    if (group.length > 1 && held.length) groups.set(group.map((d) => d.id).join(','), group);
  }
  for (const d of dice) {
    const matching = dice.filter((x) => activeFace(x).rank === activeFace(d).rank);
    if (matching.length >= 2) keep(matching);
  }
  for (let start = 1; start <= 6; start++) {
    const run: CollectibleDie[] = [];
    for (let rank = start; rank < start + 5; rank++) {
      const next = dice.find((d) => activeFace(d).rank === rank);
      if (!next) break;
      run.push(next);
    }
    if (run.length >= 3) keep(run);
  }
  if (best) keep(dice.filter((d) => best.action.dieIds.includes(d.id)));
  keep(dice.filter((d) => level(d, 'kingpin') || level(d, 'doubleTime') || activeFace(d).rank >= 5));
  for (const group of [...groups.values()].slice(0, c.tier + 1)) {
    const ids = group.map((d) => d.id),
      action = { type: 'MANUAL_REROLL' as const, dieIds: ids };
    if (!legal(action) || !o.ap.remaining || (o.required && o.ap.remaining === 1)) continue;
    const tables = group.map((d) => outcomes(b, d, ids));
    let sum = 0n,
      peak = 0n;
    const samples = 7;
    for (let i = 0; i < samples; i++) {
      const projected = {
        ...b,
        dice: b.dice.map((d) => {
          const j = ids.indexOf(d.id);
          if (j < 0) return d;
          const table = tables[j];
          let q = ((((i * (j + 1) + j * j) % samples) + 0.5) / samples) * table.reduce((s, x) => s + x.weight, 0);
          const rank = table.find((x) => (q -= x.weight) < 0)?.rank ?? activeFace(d).rank;
          return { ...d, faces: d.faces.map((f, k) => (k === d.value - 1 ? { ...f, rank } : f)) };
        }),
      };
      const top = screen(projected, [...battlePlayCandidates(projected)]).find(
        (p) => !validateAction(projected, p.action),
      );
      projections++;
      const points = top ? score(projected, top.action) : 0n;
      sum += points;
      if (points > peak) peak = points;
    }
    const mean = sum / BigInt(samples);
    const resourceCost = resolveManualRerollCost(b, ids).resourceCost;
    groupForecasts.push({ dieIds: ids, resourceCost, mean, peak });
    const reserve = policy.reserve * resourceCost;
    if (mean > now)
      consider(
        action,
        mean * 100n + (peak - mean) * BigInt(policy.risk) - now * BigInt(reserve),
        mean,
        'Reroll unmatched Dice together while protecting the retained group.',
      );
  }
  let considered = 0;
  for (const { d, essential } of targets) {
    const action = { type: 'MANUAL_REROLL' as const, dieIds: [d.id] };
    if (legal(action) && !heavyRestraints(b, d) && (!best || considered < c.tier + 1)) {
      considered++;
      const magic =
        level(d, 'magic') && (runtimeFor(d, b.dieRoundState[d.id], 'magic')?.invocationsRemaining ?? 0) > 0;
      const possibilities = magic ? d.faces.map((f) => ({ rank: f.rank, weight: 1 })) : outcomes(b, d);
      let total = 0n,
        weight = 0n,
        peak = 0n,
        magicRank: Rank | undefined;
      for (const p of possibilities) {
        const curtain = BigInt(level(d, 'freePlay')) * BigInt(activeFace(d).rank);
        const bean =
          level(d, 'jumpingBean') &&
          p.rank === Math.min(...d.faces.map((f) => f.rank)) &&
          (runtimeFor(d, b.dieRoundState[d.id], 'jumpingBean')?.invocationsRemaining ?? 0) > 0
            ? BigInt(p.rank)
            : 0n;
        // The new face cannot fund a later manual Hand if recovery ends here.
        const future = o.required && o.ap.remaining === 1 ? 0n : projection(d, p.rank);
        const power = import.meta.env?.DEV && b.participant?.reviewPower;
        const automatic = (curtain + bean) * b.infernoMultiplier;
        const v = future + (power ? (automatic * power.numerator + power.denominator / 2n) / power.denominator : automatic);
        total += v * BigInt(p.weight);
        weight += BigInt(p.weight);
        if (v > peak) {
          peak = v;
          magicRank = p.rank;
        }
      }
      if (weight) {
        const mean = magic ? peak : total / weight;
        const cost =
          (resolveManualRerollCost(b, [d.id]).fullyCoveredByFlywheel ? 0 : b.manualRerollsRemaining <= 1 ? 2 : 1) *
          policy.reserve;
        const utility = mean * 100n + (peak - mean) * BigInt(policy.risk) - now * BigInt(cost);
        const choice =
          magic && magicRank
            ? { ...action, magicChoices: [{ dieId: d.id, outcome: { kind: 'rank' as const, rank: magicRank } }] }
            : action;
        if (legal(choice) && (!essential || mean >= now || o.peerFinished) && mean > 0n)
          consider(choice, utility, mean, 'Reroll the selected Die for its projected scoring opportunities.');
      }
    }
    if (level(d, 'chameleon') && legal({ type: 'INVOKE_CHAMELEON', dieId: d.id })) {
      const counts = new Map<Rank, number>();
      for (const other of dice.filter((x) => x.id !== d.id)) {
        const r = activeFace(other).rank;
        counts.set(r, (counts.get(r) ?? 0) + 1);
      }
      const leaders = [...counts].filter(([, n]) => n === Math.max(...counts.values()));
      if (leaders.length) {
        const mean = leaders.reduce((s, [r]) => s + projection(d, r), 0n) / BigInt(leaders.length);
        if (mean > now)
          consider(
            { type: 'INVOKE_CHAMELEON', dieId: d.id },
            mean * 95n,
            mean,
            'Copy the majority face to improve the available Hand.',
          );
      }
    }
    if (!best || !best.action.dieIds.includes(d.id)) continue;
    for (const type of ['tank', 'furnace'] as const) {
      const lr = level(d, type),
        rt = runtimeFor(d, b.dieRoundState[d.id], type);
      if (!lr || !rt) continue;
      const amount = Math.min(b.gold, CONFIG.furnaceMaxGoldPerRound - rt.furnaceGoldFed);
      const act =
        type === 'tank'
          ? { type: 'DEPLOY_TANK' as const, dieId: d.id }
          : { type: 'FEED_FURNACE' as const, dieId: d.id, amount };
      if (!legal(act)) continue;
      const temp = structuredClone(b.dieRoundState),
        r = runtimeFor(d, temp[d.id], type)!;
      if (type === 'tank') r.tankDeployed = true;
      else {
        r.furnaceGoldFed += amount;
        r.furnacePips += amount * CONFIG.furnacePipsPerGoldPerLevel * lr;
      }
      const v = score(
        { ...b, dieRoundState: temp, gold: b.gold - (type === 'furnace' ? amount : 0) },
        best.action,
      );
      if (v > now)
        consider(
          act,
          v * 100n - now * BigInt(type === 'tank' ? 25 : policy.reserve),
          v,
          'Increase the selected Hand’s projected Pips.',
        );
    }
  }
  if (
    best &&
    c.tier === 1 &&
    !o.peerFinished &&
    ['smallStraight', 'largeStraight', 'fiveKind', 'fullHouse'].includes(best.action.hand) &&
    prep?.action.type === 'MANUAL_REROLL' &&
    prep.expected < now * 2n
  )
    return result(best.action, 'Bank the strong made Hand instead of spending a reroll.', now);
  if (prep) return result(prep.action, prep.reason, prep.expected);
  const sequence = sequences.find((s) => s.first === best?.action);
  if (best && sequence)
    return result(
      best.action,
      'Play ' +
        HANDS[best.action.hand].name +
        ' while retaining Dice for ' +
        HANDS[sequence.follow.hand].name +
        '.',
    );

  if (best)
    return result(
      best.action,
      'Play ' +
        HANDS[best.action.hand].name +
        ' for ' +
        best.score.toString() +
        ' projected points; preparation did not improve its strategic value.',
      best.score,
    );
  // Use the coordinator's own reachability witness when a Hand requires several
  // Dice, successive Clockwork steps, or releasing a Heavy restraint first.
  let recovery: BattleAction | undefined;
  recoveryRoll(b, (dieId, rank) => {
    const die = dice.find((d) => d.id === dieId)!;
    const action = { type: 'MANUAL_REROLL' as const, dieIds: [dieId] };
    const choice =
      rank && !heavyRestraints(b, die) && level(die, 'magic')
        ? { ...action, magicChoices: [{ dieId, outcome: { kind: 'rank' as const, rank } }] }
        : action;
    if (legal(choice)) recovery = choice;
    else if (legal(action)) recovery = action;
  });
  if (recovery) return result(recovery, 'Reroll along a reachable path to another Hand.');
  throw Error('No legal NPC continuation for ' + o.status.stage);
}
export type NpcDecision = ReturnType<typeof planNpc>;
