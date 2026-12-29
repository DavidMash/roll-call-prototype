import { SUSTAINED_RULESET as issuedRules } from './rulesRevision';
import { placeFlameInstance } from './flames';
import { it, expect } from 'vitest';
import { powerAction, powerFixture, powerCamp, powerBattle } from '../dev/inferno/powers';
import { configuredBattle, equipHuman, fixtureSettings } from '../dev/battleFixtures';
import { CompetitiveBattle } from './battle';
import { newRun, dispatch } from './engine';
import {
  infernoBattleUpgrades as powers,
  infernoRewardEligible,
  generateInfernoRewardSelection,
  quickenOffers,
  isBattlePower,
} from './infernoRewards';
import { TeamBattle } from './teamBattle';
import { battlePlays } from './battleAvailability';
import { handOptions } from './hands';
import { canonicalPlayPreview } from './playPreview';
import { battleHandScore } from './battleUpgrades';
import { loadPersistedRun, savePersistedRun } from './persistence';
import { dailyChallengeAt, replayDailyActions } from '../../server/dailyRunVerifier';
import { sessionForState, chunkForResolution, cloneGameState } from './ledger';
import { integrationFixture } from '../dev/integratedFixtures';
import { enterRunBattle, settleRunBattle } from './runBattle';
import { unlockFixtureShop } from '../dev/kingdoms/fixtures';
import { addressedRng } from './rng';
import type { GameState, InfernoRewardOfferId } from './types';

function claim(s: GameState, offerId: InfernoRewardOfferId) {
  return powerAction(s, { type: 'CHOOSE_INFERNO_REWARD', offerId });
}
function combined() {
  return claim(claim(powerFixture(4), 'quicken5'), 'flurry');
}
it('keeps ordinary runs out of the pool, even on a forged offer', () => {
  const s = newRun('ordinary', undefined, { rulesRevision: 18 }).state;
  expect(powers(s.infernoRewards)).toBeUndefined();
  for (let i = 0; i < 100; i++)
    expect(
      generateInfernoRewardSelection(s, addressedRng(s.seed, 'offer.inferno', i)).offers.some(isBattlePower),
    ).toBe(false);
  const forged = powerFixture(0);
  delete forged.infernoRewards.competitivePowers;
  expect(() => claim(forged, 'quicken')).toThrow();
});
it.each(quickenOffers)('grants exactly the offered tier %s', (id) => {
  const tier = quickenOffers.indexOf(id);
  const s = powerFixture(tier);
  expect(s.infernoRewards.pending?.offers).toContain(id);
  expect(quickenOffers.filter((x) => infernoRewardEligible(s, x))).toEqual([id]);
  const next = claim(s, id);
  expect(powers(next.infernoRewards)).toEqual({ quicken: tier + 1, flurry: false });
  expect(next.flameSlots).toEqual(s.flameSlots);
  expect(next.itemInventory).toEqual(s.itemInventory);
  expect(next.historyV2.some((e) => e.kind === 'inferno_reward_claimed' && e.offerId === id)).toBe(true);
  expect(() => claim(next, id)).toThrow();
});
it('rejects a skipped tier and excludes maximum ownership', () => {
  const s = powerFixture(0);
  s.infernoRewards.pending!.offers[0] = 'quicken5';
  expect(() => claim(s, 'quicken5')).toThrow();
  const max = powerFixture(5);
  expect(max.infernoRewards.pending!.offers.some((x) => x.startsWith('quicken'))).toBe(false);
  const done = claim(max, 'flurry');
  expect(generateInfernoRewardSelection(done, addressedRng('max', 'offer')).offers.some(isBattlePower)).toBe(
    false,
  );
  expect(infernoRewardEligible(done, 'flurry')).toBe(false);
  expect(() => claim(done, 'flurry')).toThrow();
});
it('restores a frozen multi-claim and replays the same two choices in a trusted Daily setup', () => {
  const s = powerFixture(4);
  const action = {
    type: 'CHOOSE_INFERNO_REWARD',
    offerId: 'flurry',
    infernoActionId: s.nextActionId,
  } as const;
  const partial = dispatch(s, action).state;
  let json = '';
  const store = {
    getItem: () => json,
    setItem: (_: string, v: string) => {
      json = v;
    },
  };
  expect(savePersistedRun(store, partial)).toBe(true);
  const copy = loadPersistedRun(store, s.seed)!;
  expect(copy.infernoRewards).toEqual(partial.infernoRewards);
  expect(dispatch(copy, action).error).toBeTruthy();
  expect(() => claim(copy, 'flurry')).toThrow();
  const second = { ...action, offerId: 'quicken5', infernoActionId: copy.nextActionId } as const;
  const next = dispatch(copy, second).state;
  const replay = replayDailyActions({ ...dailyChallengeAt(Date.now(), issuedRules), seed: s.seed }, [action, second], () => {
    const state = cloneGameState(s);
    return {
      state,
      session: sessionForState(state),
      ledgerChunk: chunkForResolution(state, null, null, 0),
      events: [],
    };
  });
  expect(replay.state.infernoRewards).toEqual(next.infernoRewards);
  expect(powers(next.infernoRewards)).toEqual({ quicken: 5, flurry: true });
});
it('preserves ordinary Pair preview, scoring and the next roll after earning both powers', () => {
  const s = newRun('ordinary-pair', { next: () => 0.95 }, { rulesRevision: 23 }).state;
  const ids = handOptions(s.dice, [], [], s.dieRoundState, ['pair'])[0].combinations[0];
  const action = { type: 'PLAY', hand: 'pair', dieIds: ids } as const;
  const baseline = dispatch(s, action);
  expect(baseline.error).toBeFalsy();
  const expected = canonicalPlayPreview(s, 'pair', ids);
  s.infernoRewards = combined().infernoRewards;
  expect(canonicalPlayPreview(s, 'pair', ids)).toEqual(expected);
  const after = dispatch(s, action);
  expect(after.error).toBeFalsy();
  expect(after.state.score).toBe(baseline.state.score);
  expect(after.state.dice).toEqual(baseline.state.dice);
  expect(after.state.randomState).toEqual(baseline.state.randomState);
});
it.each([false, true])('keeps acquired powers human-only after the Chapter boundary, danger %s', (stand) => {
  const camp = powerCamp(combined());
  expect(camp.round).toBe(13);
  expect(powers(camp.roundCheckpoint!.board.infernoRewards)).toEqual({ quicken: 5, flurry: true });
  expect(battleHandScore(camp.participant, 'pair', 1000n)).toBe(1000n);
  const b = powerBattle(camp, stand);
  if (!(b instanceof TeamBattle)) throw Error();
  if (stand) b.step();
  expect(b.active).toBe('human');
  expect(b.ap('human').remaining).toBe(stand ? 12 : 6);
  expect(b.configuration.allyAP).toBe(1);
  expect(b.entitled).toEqual(stand ? ['human', 'ally'] : []);
  for (const id of ['human', 'ally', 'opponent'] as const)
    expect(battleHandScore(b.inspect(id).board.participant, 'pair', 1000n)).toBe(
      id === 'human' ? 31n : 1000n,
    );
  const play = battlePlays(b.inspect('human').board).find((x) => x.hand === 'chance')!;
  const preview = b.preview('human', play);
  expect(preview.projectsFlurry).toBe(true);
  b.human(b.ticket(), play);
  expect(b.ap('human').earned).toBe(1);
  expect(b.position('home').lead).toBe(preview.difference);
});
it.each(['retry', 'trialEscape'] as const)('preserves earned powers through %s', (name) => {
  const { run, offer } = integrationFixture(name);
  run.infernoRewards = combined().infernoRewards;
  const b = enterRunBattle(run, offer);
  for (let i = 0; i < 22 && !b.result; i++) {
    const board = b.inspect(b.active).board;
    const rope = board.itemInventory.slots.find((s) => s?.type === 'escapeRope');
    const cmd = b.command(
      rope
        ? { type: 'ACTIVATE_ITEM', itemId: rope.id }
        : (battlePlays(board)[0] ?? { type: 'MANUAL_REROLL', dieIds: [board.dice[0].id] }),
    );
    expect(b.submit(cmd).error).toBeFalsy();
  }
  expect(b.result?.outcome).toBe(name === 'retry' ? 'defeat' : 'escape');
  settleRunBattle(run, b, b.result!.id);
  unlockFixtureShop(run);
  const again = enterRunBattle(run, offer);
  expect(again.configuration.human.upgrades).toEqual({ quicken: 5, flurry: true });
  expect(again.ap.starting).toBe(6);
});

it('advances a single ledger through five sequential claims and one Flurry', () => {
  let s = newRun('chain', undefined, { rulesRevision: 23 }).state;
  s.infernoRewards.competitivePowers = true;
  for (const [i, id] of [...quickenOffers, 'flurry' as const].entries()) {
    // Isolate the transaction from Chapter scheduling, retaining every previous claim.
    s.phase = 'infernoReward';
    s.infernoRewards.pending = {
      offers: [id],
      screenNumber: ++s.infernoRewards.screenCount,
      recycledOfferIds: [],
      claimCount: 1,
      claimedOnScreen: [],
      makeRoomOfferId: null,
    };
    s = claim(s, id);
    expect(powers(s.infernoRewards)).toEqual({ quicken: Math.min(i + 1, 5), flurry: i === 5 });
  }
  expect(s.infernoRewards.claimedOfferIds).toEqual([...quickenOffers, 'flurry']);
});
it('compares matched Pair previews, committed scores and AP across tiers', () => {
  const rewards = newRun('matched-pair', undefined, { rulesRevision: 23 }).state.infernoRewards;
  rewards.competitivePowers = true;
  for (let q = 0; q <= 5; q++)
    for (const flurry of [false, true]) {
      rewards.claimedOfferIds = quickenOffers.slice(0, q);
      if (flurry) rewards.claimedOfferIds.push('flurry');
      const settings = fixtureSettings('Equal boards');
      equipHuman(settings, 'pair');
      settings.upgrades = powers(rewards)!;
      const b = new CompetitiveBattle(configuredBattle(settings));
      const preview = b.preview('human', 'pair', [0, 1]);
      const reply = b.submit(b.command({ type: 'PLAY', hand: 'pair', dieIds: [0, 1] }));
      expect(reply.error).toBeFalsy();
      expect(b.inspect('human').board.score).toBe(preview.score);
      expect(preview.score).toBe([24n, 12n, 6n, 3n, 1n, 1n][q]);
      expect(!!reply.flurry).toBe(flurry && q >= 2);
    }
});
it('samples successive one-claim screens with actual deferral and recycling', () => {
  const reached = [0, 0, 0, 0, 0];
  let withFlurry = 0;
  for (let i = 0; i < 40; i++) {
    let s = newRun('powers-study-' + i, undefined, { rulesRevision: 23 }).state;
    s.infernoRewards.competitivePowers = true;
    for (let n = 1; n <= 16; n++) {
      const r = s.infernoRewards;
      r.pending = generateInfernoRewardSelection(s, addressedRng(s.seed, 'offer.inferno', n));
      if (!r.pending.offers.length) break;
      r.screenCount = n;
      s.phase = 'infernoReward';
      const offers = r.pending.offers;
      const id =
        offers.find((x) => x.startsWith('quicken')) ?? offers.find((x) => x === 'flurry') ?? offers[0];
      s = claim(s, id);
      if (s.infernoRewards.pending?.makeRoomOfferId) break;
    }
    const u = powers(s.infernoRewards)!;
    for (let j = 0; j < u.quicken; j++) reached[j]++;
    if (u.flurry) withFlurry++;
  }
  console.log('40 runs, up to 16 screens', { reached, withFlurry });
  expect(reached[4]).toBeGreaterThan(0);
  expect(withFlurry).toBeGreaterThan(0);
});

it.each([false,true])('sustained Flames stay on the human board, Last Stand %s', stand => {
  const camp = powerCamp(combined());
  camp.rulesRevision = 23;
  camp.lives = 1;
  camp.shop!.diePurchased = true;
  placeFlameInstance(camp, 'epinephrine', 100);
  placeFlameInstance(camp, 'punchCard', 100);
  unlockFixtureShop(camp);
  const b = powerBattle(camp, stand);
  if (!(b instanceof TeamBattle)) throw Error();
  if (stand) b.step();
  for (const side of ['ally','opponent'] as const)
    expect(b.inspect(side).board.flameSlots.filter(Boolean)).toHaveLength(0);
  const play = battlePlays(b.inspect('human').board).find(x => x.hand === 'chance')!;
  const preview = b.preview('human', play);
  expect(canonicalPlayPreview(b.inspect('human').board, play.hand, play.dieIds).xMultFactors.map(x => x.value)).toEqual([2,1.5]);
  b.human(b.ticket(), play);
  expect(b.position('home').lead).toBe(preview.difference);

});

it('restores and replays the same revision 23 Flame award', () => {
  const s = newRun('pair-23', {next:()=>0.95}, {rulesRevision:23}).state;
  s.lives = 1;
  s.precedingShopDiePurchase = true;
  placeFlameInstance(s, 'epinephrine', 50);
  placeFlameInstance(s, 'punchCard', 100);
  const action = {type:'PLAY',hand:'pair',dieIds:[0,1] as number[]} as const;
  const expected = canonicalPlayPreview(s,'pair',[0,1]);
  const next = dispatch(s, action);
  expect(next.error).toBeFalsy();
  expect(next.state.score).toBe(expected.score);
  const replay = replayDailyActions({...dailyChallengeAt(Date.now(), issuedRules), seed:s.seed},[action],()=>({
    state:cloneGameState(s),session:sessionForState(s),ledgerChunk:chunkForResolution(s,null,null,0),events:[]
  }));
  let json = '';
  const store = {getItem:()=>json,setItem:(_:string,v:string)=>{json=v;}};
  expect(savePersistedRun(store,next.state)).toBe(true);
  expect(loadPersistedRun(store,s.seed)?.score).toBe(replay.state.score);
});
