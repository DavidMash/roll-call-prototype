import { expect, it } from 'vitest';
import { configuredBattle, fixtureSettings, finishFixture } from '../dev/battleFixtures';
import { recoveryFixture } from '../dev/integratedFixtures';
import { CompetitiveBattle, type BattleAction } from './battle';
import { battlePlays } from './battleAvailability';
import { StalemateProof } from './battleStalemate';
import { enterRunBattle, settleRunBattle } from './runBattle';
import { renderRunHistoryV2Event } from './runHistoryV2Renderer';
import { currentQuest } from './quests';
import type { Board } from './types';

function step(b: CompetitiveBattle, action?: BattleAction) {
  const board = b.inspect(b.active).board;
  const a = action ?? battlePlays(board)[0];
  if (!a) throw Error('Expected a legal Hand');
  const res = b.submit(b.command(a));
  expect(res.error).toBeUndefined();
  return res.events;
}
const fixed = () => fixtureSettings('Alternating');

it.each(['6', '100'])('proves closed fixed-card turns at zone %s from either Hand order', zone => {
  const f = fixed();
  f.zone = zone;
  f.opponent.hands.reverse();
  const b = new CompetitiveBattle(configuredBattle(f));
  for (let i = 0; i < 6 && !b.result; i++) step(b);
  expect(b.result).toMatchObject({ reason:'stalemate', outcome:'defeat', livesAfter:2,
    stalemate:{ classification:zone === '6' ? 'counterattack-cycle' : 'matched-turns',
      actions:b.sequence, differential:b.difference, refreshes:{ human:1, opponent:1 } } });
  expect(CompetitiveBattle.restore(b.serialize()).result).toEqual(b.result);
  expect(b.submit(b.lastCommand!).error).toBeTruthy();
});

it('proves a single compulsory deployed formation but never infers it from repeated volleys alone', () => {
  const f = fixed();
  f.zone = '1000000';
  for (const side of [f.human,f.opponent]) {
    side.dice = Array.from({length:5}, () => [['tank',1]]);
    side.ranks = [6,6,6,6,6];
    side.hands = ['fiveKind'];
  }
  for (const deploy of [false,true]) {
    const b = new CompetitiveBattle(configuredBattle(f));
    for (let i = 0; i < 2; i++) {
      if (deploy) for (let dieId = 0; dieId < 5; dieId++) step(b,{type:'DEPLOY_TANK',dieId});
      step(b);
    }
    if (deploy) expect(b.result?.stalemate?.classification).toBe('matched-turns');
    else expect(b.result).toBeNull();
  }
});

it('bounds all Tank Hand orders only when even a whole volley cannot threaten', () => {
  function volley(zone: bigint, unequal = false) {
    const f = fixed();
    f.zone = String(zone);
    for (const side of [f.human,f.opponent]) {
      side.dice = Array.from({length:5}, () => [['tank',1]]);
      side.ranks = [6,6,6,6,6];
      side.hands = ['threeKind','fourKind','fiveKind'];
    }
    if (unequal) f.human.dice[0] = [['tank',2]];
    f.opponent.hands.reverse();
    const b = new CompetitiveBattle(configuredBattle(f));
    for (let i = 0; i < 6; i++) {
      if (i < 2) for (let dieId = 0; dieId < 5; dieId++) step(b,{type:'DEPLOY_TANK',dieId});
      step(b);
    }
    return b;
  }
  const b = volley(1000000n);
  expect(b.result?.stalemate?.classification).toBe('locked-formations');
  const total = b.result!.humanScore;
  expect(volley(total + 1n).result?.reason).toBe('stalemate');
  expect(volley(total).result).toBeNull();
  expect(volley(1000000n,true).result).toBeNull();
});

it.each(['training','rerolls','flame','item','AP','upgrade','random','grant'] as const)(
  'does not certify a loop across %s variation', change => {
    const f = fixed();
    f.zone = '1000000';
    if (change === 'training') f.human.training = {sixes:3};
    if (change === 'rerolls') f.human.rerolls = 1;
    if (change === 'flame') f.flames = [{ type:'burnItDown', investment:50 }];
    if (change === 'item') f.items = ['escapeRope'];
    if (change === 'AP') f.baseAP.human = 2;
    if (change === 'upgrade') f.upgrades = { quicken:1, flurry:true };
    if (change === 'random') {
      delete f.human.ranks;
      f.human.hands = ['chance'];
    }
    const config = configuredBattle(f);
    if (change === 'grant') config.grants = { 12:1 };
    const b = new CompetitiveBattle(config);
    for (let i = 0; i < 12; i++) step(b);
    expect(b.result).toBeNull();
  });

it('leaves extended alternating threats playable until a different legal action breaks the cycle', () => {
  const f = fixed();
  f.human.rerolls = 2;
  const b = new CompetitiveBattle(configuredBattle(f));
  step(b);
  for (let i = 0; i < 33; i++) {
    expect(b.lastStand).toBe(true);
    step(b);
    step(b);
    expect(b.result).toBeNull();
  }
  expect(b.active).toBe('human');
  step(b,{type:'MANUAL_REROLL',dieIds:[0]});
  step(b,{type:'MANUAL_REROLL',dieIds:[0]});
  expect(b.result).toMatchObject({reason:'knockout',outcome:'defeat'});
});

it('allows a run of zero Hands followed by a scoring Item', () => {
  const f = fixed();
  finishFixture(f,'stalemate');
  f.items = ['cherryBomb'];
  const b = new CompetitiveBattle(configuredBattle(f));
  for (let i = 0; i < 8; i++) step(b);
  expect(b.difference).toBe(-1n);
  step(b,{type:'ACTIVATE_ITEM',itemId:1});
  expect(b.result?.outcome).toBe('victory');
});

it('retains Burn It Down and Charge recovery during Last Stand', () => {
  const f = fixed();
  f.first = 'opponent';
  f.flames = [{type:'burnItDown',investment:50}];
  f.human.score = f.opponent.score = '5';
  f.referenceGoal = '5';
  f.zone = '6';
  const b = new CompetitiveBattle(configuredBattle(f));
  step(b);
  expect(b.lastStand).toBe(true);
  step(b,{type:'ACTIVATE_BURN_IT_DOWN'});
  step(b,{type:'TOGGLE_CHARGE'});
  expect(b.inspect('human').board.chargeArmed).toBe(true);
  step(b);
  expect(b.inspect('human').board.chargeArmed).toBe(false);
  expect(b.required).toBe(0n);
  expect(b.inspect('human').board.score).toBeGreaterThan(6n);
  expect(b.result).toBeNull();
});

it('fails open on unresolved wagers, Charge and pending decisions', () => {
  const f = fixed();
  finishFixture(f,'stalemate');
  const c = configuredBattle(f);
  const b = new CompetitiveBattle(c);
  const status = {human:b.status('human'),opponent:b.status('opponent')};
  const initial = b.inspect('human').board;
  const events = step(b);
  const after = b.inspect('human').board;
  function check(edit:(board:Board)=>void) {
    const proof = new StalemateProof();
    proof.observe('human',initial,[]);
    const copy = structuredClone(after);
    edit(copy);
    proof.observe('human',copy,events);
    return proof.confirm(c,status,'human',-1n,100n,1);
  }
  expect(check(()=>{})).toBeDefined();
  expect(check(s=>s.chargeXMult=2)).toBeUndefined();
  expect(check(s=>s.scoreWagers.allInArmed=true)).toBeUndefined();
  expect(check(s=>s.scoreWagers.pendingDoubleOrNothing={
    packageId:'test',hand:'chance',packageScore:0n,factor:2,roundScore:0n,target:100n
  })).toBeUndefined();
  expect(check(s=>s.scoreWagers.doubleOrNothing={
    hand:'chance',acceptedPackageId:'test',factor:2,acceptedAtPlayCount:1
  })).toBeUndefined();
  status.human.stage = 'decision';
  expect(check(()=>{})).toBeUndefined();
});

it.each(['trial','interception','additional','terminal','badDream','caravan'] as const)(
  'uses existing %s defeat policy and records a single receipt', name => {
    const {run,offer} = recoveryFixture(name === 'interception' ? 'intercept' : name);
    const prepared = recoveryFixture('stalemate').offer;
    offer.opponent = prepared.opponent;
    offer.endZone = prepared.endZone;
    for (const d of Object.values(run.diceInventory.instances)) for (const face of d.faces) face.rank = 6;
    const lives = run.lives;
    const b = enterRunBattle(run,offer);
    for (let i = 0; i < 40 && !b.result; i++) step(b);
    expect(b.result?.reason).toBe('stalemate');
    const id = b.result!.id;
    const receipt = settleRunBattle(run,b,id);
    expect(receipt.payout).toBeNull();
    expect(run.lives).toBe(lives - Number(name!=='badDream'));
    expect(!!run.battleJournal?.retry).toBe(name==='trial'||name==='badDream'||name==='caravan');
    if (name==='caravan') expect(currentQuest(run)?.stage).toBe('failed');
    if (name==='terminal') expect(run.phase).toBe('lost');
    if (name==='additional') expect(()=>enterRunBattle(run,offer)).toThrow(/consumed/);
    if (name==='interception') expect(run.phase).toBe('round');
    expect(renderRunHistoryV2Event(run.historyV2.at(-1)!)).toContain('zero-loop');
    expect(()=>settleRunBattle(run,b,id)).toThrow();
    expect(run.battleJournal!.receipts).toHaveLength(1);
    expect(run.lives).toBe(receipt.result.livesAfter);
  });
