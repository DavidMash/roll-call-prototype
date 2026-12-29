// Offline, aggregate-only review of local Free Play archives. Never import this from the app.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { newRun, dispatch, normalizeGameState } from '../../../src/game/engine';
import { ledgerForState, cloneGameState, compactRuntimeLedger, attachLedger } from '../../../src/game/ledger';
import { restoreBattle, restoreTeam, replayBattleStep } from '../../../src/game/battlePersistence';
import { guardianLaunch } from '../../../src/dev/king';
import { streetLaunch } from '../../../src/dev/alliedTrial';
import { compactCore } from '../../../src/game/runRepository';
import { encodePortableJson, decodePortableJson } from '../../../src/game/portableJson';
import { sameSaveValue } from '../../../src/cloud/saveTransfer';
import { classifyRunHistoryV2Timelines } from '../../../src/game/runHistoryV2Timeline';
import { scheduledGoal } from '../../../src/game/goals';
import * as inferno from '../../../src/game/engulfment';
const root = 'artifacts/phase-7f1/';
fs.mkdirSync(root, { recursive: true });
const json = (x: any) => JSON.stringify(x, (_, v) => (typeof v === 'bigint' ? v.toString() : v));
const write = (id: string, x: any) => fs.writeFileSync(root + id + '.json', json(x));
const read = (path: string) => fs.readFileSync(path, 'utf8');
const pick = (s: any, keys: string) => Object.fromEntries(keys.split(' ').map((k) => [k, s[k]]));
const gear = (s: any) =>
  s.diceInventory.roster
    .filter((i: any) => i != null)
    .map((i: number) => s.diceInventory.instances[i].effects.map((e: any) => e.type + e.level).join('+'));
const flames = (s: any) =>
  s.flameSlots.filter(Boolean).map((f: any) => [f.instanceId, f.type, f.investedGold]);
export function archive(path: string, id: string, feedback?: string,
  observe?: (before: ReturnType<typeof newRun>['state'], after: ReturnType<typeof newRun>['state'], action: string, ordinal: number) => void) {
  assert(/^[a-zA-Z0-9_-]{1,32}$/.test(id));
  const raw = read(path),
    a = JSON.parse(raw),
    final = a.session.state;
  assert(final.runMode === 'normal' && a.chunks.length, 'Expected complete Free Play chunks');
  assert(!/^(math|natural|summary)$|-detail$/i.test(id) && (id === 'R5' || id.toUpperCase() !== 'R5'));
  const original = id === 'R5';
  const meta = original ? JSON.parse(read('artifacts/phase-7a/runs.json'))[33] : null;
  if (original) assert.equal(createHash('sha256').update(raw).digest('hex'), meta.archive_hash);
  const notes = feedback
    ? JSON.parse(read(feedback))
        .filter((n: any) => n.run_id === a.runId)
        .map((n: any) => ({ action: n.latest_action_id, round: n.round }))
    : null;
  let r = newRun(final.seed, undefined, { rulesRevision: final.rulesRevision }),
    s = r.state;
  ledgerForState(s).runId = a.runId;
  const rows: any[] = [],
    events: any[] = [],
    meters: any[] = [],
    battles: any[] = [],
    seen = new Map(),
    current = newRun(final.seed, undefined, { rulesRevision: 31 }).state;
  let stand = '',
    last = '',
    duplicates = 0,
    stands = 0,
    recoveries = 0;
  for (const c of a.chunks) {
    const i = c.ordinal,
      x = decodePortableJson(c.action) as any;
    if (seen.has(i)) {
      assert(sameSaveValue(c, seen.get(i)), 'conflicting duplicate');
      duplicates++;
      continue;
    }
    seen.set(i, c);
    assert.equal(i, rows.length);
    assert.equal(i, s.nextActionId + Number(!!x));
    const previous = rows.at(-1);
    let move = '',
      side = '';
    if (x?.type === 'BATTLE') {
      if (x.op === 'move') {
        const b = s.battleJournal!.flight!.team ? restoreTeam(s) : restoreBattle(s);
        side = x.command.participantId;
        move = x.command.action.type;
        if (b.lastStand && !stand) {
          stand = side;
          stands++;
        } else if (!b.lastStand && stand) {
          stand = '';
          recoveries++;
        }
      }
      r = replayBattleStep(
        cloneGameState(s),
        x,
        x.op === 'enter'
          ? s.routing?.gate?.stage === 'ready'
            ? streetLaunch(s)
            : guardianLaunch(s)
          : undefined,
      );
    } else if (x) r = dispatch(s, x);
    assert(!r.error, 'command ' + i);
    assert(sameSaveValue(encodePortableJson(r.ledgerChunk.action), c.action), 'action ' + i);
    assert(sameSaveValue(encodePortableJson(r.ledgerChunk.events), c.events), 'events ' + i);
    observe?.(s, r.state, x?.type ?? 'START', i);
    s = r.state;
    events.push(...r.ledgerChunk.events);
    const receipt = s.battleJournal?.receipts.at(-1);
    if (receipt && receipt.id !== last) {
      last = receipt.id;
      const t = receipt.result;
      battles.push({
        i,
        ...pick(receipt, 'round kind opponentName attempt'),
        ...(receipt.power && {power:receipt.power}),
        ...pick(receipt.terms, 'referenceGoal endZone'),
        ...pick(t, 'reason outcome humanScore allyScore opponentScore turn'),
        margin: t.humanScore + (t.allyScore ?? 0n) - t.opponentScore,
        stand,
        stands,
        recoveries,
      });
      stand = '';
      stands = recoveries = 0;
    }
    const meter = s.infernoMeter?.current;
    if (meter && !meters.some((m) => m.round === s.round && m.timeline === s.historyV2TimelineId)) {
      const e = s.infernoEvaluation;
      const evidence = inferno.evaluateEngulfmentOffering(s, inferno.ownedEngulfmentAssets(s));
      meters.push({
        i,
        timeline: s.historyV2TimelineId,
        checkpoints: meter.checkpointCount,
        round: s.round,
        power: evidence.offeringMultiplier,
        window: evidence.evidenceRounds.map((w) => [w.round, w.multiplier]),
        counted: inferno.countedPowers(evidence.evidenceRounds.map(w => w.multiplier), s.rulesRevision),
        assets: flames(s),
        deal: e
          ? pick(
              e,
              'selectedEffectiveValue earnedInfernoFactor flamesSnuffed flamesPreserved tier requestedDieId requestedDieInterest rewardClaimCount',
            )
          : null,
      });
    }
    const row: any = {
      i,
      refresh: r.ledgerChunk.events.filter((e) => e.kind === 'scorecard_refreshed').length,
      timeline: s.historyV2TimelineId,
      action: x?.type ?? 'START',
      move,
      side,
      ...pick(s, 'round phase lives gold temper infernoMultiplier manualRerollsRemaining'),
      used: s.consumed.length,
      stand,
      flames: flames(s),
    };
    if (
      i === 0 ||
      s.round !== previous?.round ||
      ['CONFIRM_FORGE', 'BUY_DIE', 'ENGULF_NOW', 'TRAIN_HAND', 'CHOOSE_INFERNO_REWARD'].includes(row.action)
    ) {
      row.loadout = gear(s);
      row.levels = { ...s.handLevels };
    }
    if (
      !previous ||
      s.gold !== previous.gold ||
      s.temper !== previous.temper ||
      i === a.chunks.length - 1 ||
      s.round !== previous.round
    )
      row.accounts = structuredClone(
        pick(s.stats, 'goldBySource goldSpentBySource temperBySource temperSpentBySource'),
      );
    rows.push(row);
    compactRuntimeLedger(s);
    if (original && i === 1003) {
      const z = compactCore(s);
      attachLedger(z, ledgerForState(s));
      s = normalizeGameState(z);
      compactRuntimeLedger(s);
    }
  }
  const core = encodePortableJson(compactCore(s)) as any;
  delete core.debugTrace;
  delete final.debugTrace;
  assert(
    sameSaveValue(core, final),
    'final projection differs: ' +
      Object.keys(core)
        .filter((k) => !sameSaveValue(core[k], final[k]))
        .join(','),
  );
  const timeline = classifyRunHistoryV2Timelines(events, s.historyV2Coverage);
  const starts = new Map<string, number>();
  const attempts: any[] = [],
    hands: any[] = [],
    excluded: any[] = [],
    milestones: any[] = [];
  for (const e of events) {
    const i = e.actionId;
    if (e.kind === 'round_attempt_started' && !e.nonQualifyingBattle)
      starts.set([e.round, e.attempt, e.timelineId].join('/'), i);
    if (!timeline.isCanonical(e)) {
      excluded.push([
        i,
        e.seq,
        e.kind,
        e.kind === 'round_attempt_finished' ? pick(e, 'round attempt target score outcome livesAfter') : null,
      ]);
      continue;
    }
    if (
      e.kind === 'scorecard_refreshed' ||
      e.kind === 'checkpoint_restored' ||
      e.kind === 'chapter_inferno' ||
      e.kind === 'inferno_reward_claimed'
    )
      milestones.push({ i, kind: e.kind, ...pick(e, 'round step reason rewardId') });
    if (e.kind === 'hand_scored' && (!e.participant || e.participant.participantId === 'human')) {
      const ids = new Set<number>(rows[Math.max(0, i - 1)].flames.map((f: any) => f[0]));
      hands.push({
        i,
        timeline: e.timelineId,
        ...pick(e, 'round attempt hand playSource level nonQualifyingBattle'),
        ...pick(e.score, 'finalPips handMult finalMult finalXMult awarded infernoMultiplier'),
        factor: inferno.selectedOfferingFactor(e, ids),
        sources: e.xMultContributions.map((f: any) => pick(f, 'sourceId sourceInstanceId factor')),
      });
    }
    if (e.kind === 'round_attempt_finished')
      attempts.push({
        i,
        start: starts.get([e.round, e.attempt, e.timelineId].join('/')),
        timeline: e.timelineId,
        ...pick(e, 'round attempt target score boss guardian kingdom livesBefore livesAfter outcome'),
        equivalent31: scheduledGoal(current, e.round).targetBreakdown.finalGoal,
      });
    if (e.kind === 'engulfment_attempted')
      milestones.push({
        i,
        ...pick(
          e,
          'round success infernoMultiplierBefore infernoMultiplierAfter selectedEffectivePower fullCollectionEffectivePower earnedInfernoFactor flamesSnuffed',
        ),
      });
  }
  const canonical = new Set(events.filter((e) => timeline.isCanonical(e)).map((e) => e.actionId));
  const abandoned = new Set(excluded.map(([i]) => i).filter((i) => !canonical.has(i)));
  for (const stream of [rows, meters, battles])
    for (const entry of stream) if (abandoned.has(entry.i)) entry.excluded = true;
  const summary = {
    elapsedMinutes: original ? (meta.last_activity - meta.created_at) / 60000 : null,
    id,
    revision: s.rulesRevision,
    actions: rows.length - 1,
    duplicates,
    events: events.length,
    round: s.round,
    lives: s.lives,
    phase: s.phase,
    inferno: s.infernoMultiplier,
    stats: pick(
      s.stats,
      'goldEarned goldSpent temperEarned temperSpent goldBySource goldSpentBySource temperBySource temperSpentBySource trainingPurchasesTotal chargeGained chargeConsumed',
    ),
    clears: attempts.filter((a) => a.outcome === 'cleared').length,
    guardians: battles.filter((b) => !b.excluded && b.kind === 'finalTrial' && b.outcome === 'victory')
      .length,
  };
  console.log(json(summary), meters.length, hands.length);
  if (!observe) write(id, { summary, rows, attempts, battles, hands, excluded, meters, milestones, notes });
}
if (process.argv[2] === 'archive') archive(process.argv[3], process.argv[4], process.argv[5]);

import { journey } from '../../../src/dev/camp/journey';
if (process.argv[2] === 'natural') {
  const sample: any[] = [];
  for (const seed of ['clock-22', 'castle-87', 'dispatch-147'])
    for (const variant of ['train', 'dice', 'right', 'invest'] as const) {
      const visits = new Set(),
        gifts = new Map(),
        fires = new Set(),
        meter = new Map(),
        offers = new Set(),
        decisions = new Set();
      let last: any = null,
        status = 'bound',
        error = '',
        peak = 0,
        clears = 0;
      try {
        const result = journey(
          seed,
          31,
          variant === 'invest' ? 'right' : variant,
          'leg-31',
          'pass',
          undefined,
          {
            invest: variant === 'invest',
            observe(s) {
              last = s;
              if (s.phase === 'infernoVisit') visits.add(s.round);
              if (s.phase === 'roundSummary') clears = Math.max(clears, s.round);
              for (const [i, name, paid] of flames(s)) {
                gifts.set(i, [name, paid]);
                if (paid === 100) fires.add(i);
              }
              if (s.infernoMeter.current)
                meter.set(s.infernoMeter.current.round, s.infernoMeter.current.actualFlamePower);
              if (s.infernoEvaluation) offers.add(s.infernoEvaluation.evaluationIndex);
              if (s.infernoEvaluation?.engulfed) decisions.add(s.engulfmentLevel);
              peak = Math.max(peak, s.engulfmentLevel);
            },
          },
        );
        last = result.run.state;
        status = last.phase === 'lost' ? 'loss' : last.round >= 30 ? 'horizon' : 'bound';
      } catch (e) {
        status = 'policy stop';
        error = String(e).slice(0, 140);
      }
      const row = {
        seed,
        variant,
        status,
        error,
        round: last?.round,
        phase: last?.phase,
        hearts: last?.lives,
        clears,
        visits: [...visits],
        flames: [...gifts.values()],
        bonfires: fires.size,
        powers: [...meter],
        offers: offers.size,
        accepted: peak,
        training: last?.stats.trainingGoldSpent,
      };
      sample.push(row);
      write('natural', sample);
      console.log(json(row));
    }
}

import { guardianZone } from '../../../src/game/battleTerms';
import { kingdomForChapter } from '../../../src/game/kingdoms';
import { handStats } from '../../../src/game/hands';
import { quoteTraining, createTrainingSession } from '../../../src/game/training';
import {
  placeFlameInstance,
  flameBaseMultiplier,
  FLAME_IDS,
  flameStokeLimits,
} from '../../../src/game/flames';
import { formatExactScore } from '../../../src/game/copy';
import { finalizeScore } from '../../../src/game/scoring';
import { resolve } from '../../../src/components/infernoPalette';
import { diePurchasePrice } from '../../../src/game/diceEconomy';
import { createDieEffect } from '../../../src/game/specialDice';
import { fusionCost } from '../../../src/game/forge';
import { Resolver } from '../../../src/game/effects';
import {
  infernoDiePowerRange,
  infernoMeterPosition,
  infernoMeterScaleMax,
  revealedInfernoCheckpointCount,
} from '../../../src/game/infernoMeter';
import { appendEvidenceRound } from '../../../src/dev/evidenceRound';
if (process.argv[2] === 'math') {
  const s = newRun('clock-22', undefined, { rulesRevision: 31 }).state;
  const chapters = [
    ...Array.from({ length: 20 }, (_, i) => i + 1),
    25,
    30,
    40,
    50,
    75,
    100,
    150,
    200,
    500,
    1000,
  ];
  const goals = chapters.map((chapter) => {
    const get = (n: number) => scheduledGoal(s, n).targetBreakdown.finalGoal;
    const rounds = Array.from({ length: 6 }, (_, i) => get(6 * chapter - 5 + i));
    assert(rounds.every((v, i) => !i || v > rounds[i - 1]));
    const king = kingdomForChapter(s.seed, chapter);
    const z = guardianZone(rounds[5]);
    const score = finalizeScore(
      30,
      handStats('chance', chapter).handMultiplier,
      1,
      50n ** BigInt(chapter),
    ).finalScore;
    assert.equal(decodePortableJson(encodePortableJson(score)), score);
    assert(!/Infinity|NaN/.test(formatExactScore(score)));
    assert.equal(resolve(String(chapter)), resolve(String(chapter + 6)));
    const go = rounds[0],
      prev = chapter === 1 ? null : get(6 * chapter - 11);
    return {
      chapter,
      king,
      rounds,
      zone: z,
      previous: prev,
      growth: prev ? Number((go * 1000000n) / prev) / 1e6 : null,
      base: scheduledGoal(s, 6 * chapter).targetBreakdown.chapterBase,
      stressScore: score,
      hue: resolve(String(chapter)),
    };
  });
  const tiers = inferno.INFERNO_TIER_POWER_THRESHOLDS.map((power, i) => {
    const factor = inferno.INFERNO_TIER_FACTORS[i],
      count = revealedInfernoCheckpointCount(0, power, power),
      pos = infernoMeterPosition(power, count, infernoMeterScaleMax(count, power));
    assert(Number.isFinite(pos));
    return {
      power,
      factor,
      count,
      pos,
      claims: inferno.INFERNO_TIER_REWARD_CLAIMS[i],
      chapters: Math.log(factor) / (6 * Math.log(1.26)),
      computedTier: inferno.infernoTier(inferno.flameInterest(power)),
    };
  });
  const session = createTrainingSession(s.handLevels);
  const training = [1, 2, 5, 10, 20, 50, 52, 53, 100, 200, 1000, 10000].map((level) => {
    const levels = { ...s.handLevels, chance: level };
    const cost = quoteTraining(session, levels, 'chance').normalPrice;
    return {
      level,
      cost,
      balanced: quoteTraining(
        createTrainingSession(
          Object.fromEntries(Object.keys(levels).map((h) => [h, level])) as typeof levels,
        ),
        levels,
        'chance',
      ).normalPrice,
      mult: handStats('chance', level).handMultiplier,
      straight: handStats('largeStraight', level).handMultiplier,
      fusion: fusionCost([createDieEffect(0, 'basic', level)]),
    };
  });
  assert.equal(training.find((t) => t.level === 53)!.cost, null);
  const offers = chapters.map((chapter) => {
    const z = newRun('clock-22', undefined, { rulesRevision: 31 }).state;
    z.round = chapter * 6;
    new Resolver(z).openFlameSelection();
    return z.flameSelection!.offers.map((o) => o.flame);
  });
  const factors = FLAME_IDS.map((type) => ({
    type,
    curve: [0, 25, 50, 75, 100].map((v) => flameBaseMultiplier(type, v, 31)),
  }));
  const builds: any[] = [];
  for (const [level, basic, investment, kinds] of [
    [1, 1, 0, []],
    [10, 1, 0, []],
    [10, 2, 0, []],
    [10, 2, 100, ['oneShort']],
    [10, 2, 100, ['oneShort', 'heavyHitters']],
    [10, 2, 100, ['oneShort', 'heavyHitters', 'speedDemon', 'highRoller']],
  ] as const) {
    const run = newRun('power', undefined, { rulesRevision: 31 }).state;
    run.handLevels.fourKind = level;
    for (const d of Object.values(run.diceInventory.instances)) {
      d.value = 6;
      d.effects = [createDieEffect(d.id, 'basic', basic)];
    }
    for (const f of kinds) placeFlameInstance(run, f, investment);
    const play = dispatch(run, {
      type: 'PLAY',
      hand: 'fourKind',
      dieIds: run.dice.slice(0, 4).map((d) => d.id),
      decisionMs: 750,
    });
    assert.equal(play.error, undefined);
    const h = play.ledgerChunk.events.find((e) => e.kind === 'hand_scored')!;
    builds.push({
      level,
      basic,
      kinds,
      ...pick(h.score, 'finalPips finalMult finalXMult awarded'),
      factors: h.xMultContributions.map((f) => f.factor),
    });
  }
  const controls = [];
  const stress = [];
  for (const n of [3, 6]) {
    const x = newRun('control', undefined, { rulesRevision: 31 }).state;
    const a = placeFlameInstance(x, 'oneShort', 100),
      b = placeFlameInstance(x, 'heavyHitters', 100);
    const factors = [a, b].map((f, i) => ({ instanceId: f.instanceId, factor: builds[4].factors[i] }));
    for (let i = 1; i <= n; i++) appendEvidenceRound(x, i, factors);
    const before = inferno.createInfernoEvaluation(x)!;
    assert(before);
    const unused = placeFlameInstance(x, 'momentum', 0);
    assert.equal(flameStokeLimits({ ...x, gold: 1000 }, unused.instanceId).maximumAmount, 100);
    const deal = inferno.createInfernoEvaluation(x)!;
    assert.equal(deal.effectiveValue, before.effectiveValue);
    assert(!deal.selectedFlameInstanceIds.includes(unused.instanceId));
    // Isolate the display inversion from the eligibility and score calculations.
    if (n === 6)
      for (const level of [100, 1000, 10000, 30000]) {
        const test = cloneGameState(x);
        const die = test.diceInventory.instances[test.diceInventory.roster[0]!];
        die.effects = [createDieEffect(die.id, 'basic', level)];
        const evaln = inferno.createInfernoEvaluation(test)!;
        const range = infernoDiePowerRange(evaln)!;
        const pos = infernoMeterPosition(range.final, 6, infernoMeterScaleMax(6, range.final));
        stress.push({
          level,
          interest: evaln.finalInterest,
          tier: evaln.tier,
          displayFinite: Number.isFinite(range.final),
          positionFinite: Number.isFinite(pos),
        });
      }
    x.infernoEvaluation = deal;
    x.phase = 'inferno';
    const decline = cloneGameState(x);
    decline.infernoVisit = { chapter: 1, stage: 'performance', greeting: 'first' };
    new Resolver(decline).deferEngulfment();
    assert.equal(decline.infernoMultiplier, 1n);
    new Resolver(x).engulfNow();
    controls.push({
      n,
      power: before.effectiveValue,
      withIdle: deal.effectiveValue,
      declineCooldown: decline.infernoDealCooldownRounds,
      declineKept: flames(decline),
      factor: x.infernoMultiplier,
      kept: flames(x),
    });
  }
  assert(offers.every((o) => o.length === 3));
  assert.deepEqual(
    builds.map((b) => b.awarded),
    [144n, 2964n, 5928n, 35568n, 106704n, 1280448n],
  );
  const repeated = newRun('repeat', undefined, { rulesRevision: 31 }).state;
  const deals = [];
  for (let j = 0; j < 8; j++) {
    const x = placeFlameInstance(repeated, 'oneShort', 100),
      y = placeFlameInstance(repeated, 'heavyHitters', 100);
    for (let r = 1; r <= 6; r++)
      appendEvidenceRound(repeated, 6 * j + r, [
        { instanceId: x.instanceId, factor: 6 },
        { instanceId: y.instanceId, factor: 3 },
      ]);
    repeated.round = 6 * (j + 1);
    repeated.infernoEvaluation = inferno.createInfernoEvaluation(repeated);
    assert(repeated.infernoEvaluation);
    repeated.phase = 'inferno';
    new Resolver(repeated).engulfNow();
    assert.equal(repeated.infernoMultiplier, 15n ** BigInt(j + 1));
    deals.push(repeated.infernoMultiplier);
  }
  const result = {
    deals,
    stress,
    goals,
    tiers,
    training,
    offers,
    builds,
    controls,
    factors,
    prices: ['basic', 'golden', 'bonus', 'clockwork'].map((d) => [d, diePurchasePrice(d as any)]),
  };
  console.log(json({ builds, controls, tiers }));
  write('math', result);
}
