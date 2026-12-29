import { expect, it } from 'vitest';
import { configuredBattle, fixtureSettings, finishFixture } from '../dev/battleFixtures';
import { CompetitiveBattle, type BattleAction } from './battle';
import { battlePlays } from './battleAvailability';
import { offeringHandObservation } from './engulfment';

function setup(kind:string) {
  const s = fixtureSettings('Alternating');
  finishFixture(s,kind);
  return s;
}
const start = (s:ReturnType<typeof setup>) => new CompetitiveBattle(configuredBattle(s));
const human = (b:CompetitiveBattle) => b.inspect('human').board;
function step(b:CompetitiveBattle, action?:BattleAction) {
  const cmd = b.command(action ?? battlePlays(b.inspect(b.active).board)[0]);
  const result = b.submit(cmd);
  expect(result.error).toBeUndefined();
  expect(b.submit(cmd).error).toBeTruthy();
  return result.events;
}
function restore(b:CompetitiveBattle) {
  const copy = CompetitiveBattle.restore(b.serialize());
  expect(copy.serialize()).toEqual(b.serialize());
  return copy;
}
const accept = {type:'ACCEPT_DOUBLE_OR_NOTHING'} as const;
const arm = {type:'TOGGLE_ALL_IN'} as const;
const decline = {type:'DECLINE_DOUBLE_OR_NOTHING',reason:'ignored'} as const;
const six = {type:'PLAY', hand:'sixes',dieIds:[0]} as const;
const play = (b:CompetitiveBattle) => step(b,{...six,dieIds:[0]});

it('uses descendant Free Plays, preserves opening points and never rolls during forecast',()=>{
  const f=setup('uncertain');
  f.zone='500';
  f.human.score='10';
  const b=start(f);
  const before=human(b).score;
  expect(before).toBe(15n);
  step(b,arm);
  const frozen=b.serialize();
  const a=battlePlays(human(b)).find(p=>p.hand==='chance')!;
  const forecast=b.preview('human',a.hand,a.dieIds);
  expect(forecast.score).toBe(144n);
  expect(forecast.wager?.uncertain).toBe(true);
  expect(b.serialize()).toEqual(frozen);
  step(b,a);
  const pkg=human(b).scoreWagers.packages.at(-1)!;
  expect(pkg.plays.some(p=>p.source==='jumpingBean')).toBe(true);
  expect(pkg.score).toBeGreaterThan(forecast.score);
  expect(pkg.removedScore).toBe(pkg.score);
  expect(human(b).score).toBe(before);
  f.zone=String(before+pkg.score);
  const exact=start(f);
  step(exact,arm);step(exact,a);
  expect(exact.difference).toBe(exact.endZone);
  expect(exact.lastStand).toBe(true);
});

it.each([1,2,3,4,5] as const)('keeps the Quicken %i manual contribution and Flurry independent of removal',quicken=>{
  const s=setup('allin');
  s.upgrades={quicken,flurry:true};
  s.human.ranks=[6,6];
  s.human.hands.push('pair');
  s.zone='5000';
  const b=start(s);
  step(b,arm);
  const a=battlePlays(human(b)).find(p=>p.hand==='pair')!;
  const gross=b.preview('human',a.hand,a.dieIds).score;
  expect(gross).toBe(288n >> BigInt(quicken));
  const events=step(b,a);
  expect(events.find(e=>e.type==='HAND_SCORE_FINALIZED')?.amount).toBe(gross);
  expect(human(b).score).toBe(0n);
  expect(b.ap).toMatchObject({spent:1,earned:1,remaining:1+quicken});
});

it('suppresses the offer on contact and keeps successful wagers after the opponent recovers',()=>{
  const s=setup('wager');
  s.zone='6';
  const b=start(s);
  play(b);
  expect(b.wagerDecision).toBeUndefined();
  expect(b.active).toBe('opponent');
  const c=start(setup('allin'));
  step(c,arm);play(c);step(c);
  expect(c.required).toBe(0n);
  expect(human(c).score).toBe(72n);
  expect(human(c).scoreWagers.allInUsedThisRound).toBe(true);
});

it('checks Grace anew after recovery while Adrenaline remains',()=>{
  const f=setup('grace');
  f.human.hands.push('twos'); f.human.dice.push([]); f.human.ranks!.push(2);
  let b = start(f);
  step(b);
  expect(b.required).toBe(1n);
  b=restore(b);
  expect(b.preview('human','sixes',[0]).score).toBe(30n);
  play(b);
  expect(human(b).score).toBe(30n);
  expect(b.lastStand).toBe(true);
  expect(b.required).toBe(0n);
  expect(b.preview('human','ones',[1]).score).toBe(1n);
});

it('uses the same Quicken division on both sides of the Inferno evidence comparison',()=>{
  const s=setup('allin');
  s.upgrades={quicken:1,flurry:false};
  s.human.ranks=[6,6];
  s.human.hands.push('pair');
  s.zone='10';
  const b=start(s);
  step(b,arm);
  step(b,battlePlays(human(b)).find(a=>a.hand==='pair')!);
  const record=b.events.flatMap(r=>r.history).find(e=>e.kind==='hand_scored')!;
  expect(record.score.quicken).toBe(1);
  expect(offeringHandObservation(record,new Set([1]))).toEqual({factor:12,weight:12n});
});
it.each([72,73])('settles All In at zone %i without changing prior points', zone=>{
  const s=setup('allin');
  const base=10n**400n;
  s.human.score=s.opponent.score=String(base);
  s.zone=String(zone);
  s.baseAP.human=2;
  let b=start(s);
  step(b,arm);
  b=restore(b);
  expect(b.ap.remaining).toBe(2);
  expect(b.preview('human','sixes',[0]).wager).toEqual({needed:BigInt(zone),meetsTarget:zone===72,uncertain:false});
  const events=play(b);
  expect(human(b).score).toBe(base+(zone===72?72n:0n));
  expect(events.some(e=>e.wagerRemoval)).toBe(zone===73);
  expect(b.ap.remaining).toBe(1);
  expect(b.error(b.command(arm))).toBeTruthy();
  expect(b.error(b.command({...six,dieIds:[0]}))).toBeTruthy();
  restore(b);
});
it('requires a full counterattack, even if provisional points recover',()=>{
  const s=setup('lastbet');
  s.zone='1000';
  s.opponent.score='1494';
  const b=start(s);
  step(b);step(b,arm);
  expect(b.preview('human','sixes',[0]).wager?.needed).toBe(2500n);
  play(b);
  expect(b.required).toBe(501n);
});
it('keeps a decision at zero AP, then preserves redemption through opponent actions',()=>{
  let b=start(setup('wager'));
  play(b);
  expect(b.ap.remaining).toBe(0);
  expect(b.wagerDecision?.blocked).toBe(false);
  expect(b.error(b.command(arm))).toBeTruthy();
  b=restore(b);
  step(b,accept);
  expect(b.active).toBe('opponent');
  expect(human(b).score).toBe(0n);
  expect(b.error(b.command(arm))).toBeTruthy();
  b=restore(b);
  step(b);
  expect(human(b).scoreWagers.doubleOrNothing?.hand).toBe('sixes');
  expect(b.preview('human','sixes',[0]).score).toBe(54n);
  play(b);
  expect(human(b).score).toBe(54n);
  expect(human(b).scoreWagers.doubleOrNothing).toBeNull();
  expect(b.wagerDecision).toBeUndefined();
});
it('warns on renewed danger, restores Grace and forbids a fatal final-AP acceptance',()=>{
  const s=setup('danger');
  s.flames.push({type:'fullOfGrace',investment:100});
  let b=start(s);
  step(b);play(b);
  expect(b.wagerDecision).toMatchObject({danger:true,blocked:false});
  step(b,accept);
  b=restore(b);
  expect(b.required).toBe(1n);
  expect(b.preview('human','sixes',[0]).score).toBe(270n);
  play(b);
  expect(b.active).toBe('opponent');
  expect(b.lastStand).toBe(true);
  const f=setup('danger');
  f.opponent.score='100';
  b=start(f);
  step(b);play(b);step(b,decline);
  step(b,{type:'PLAY',hand:'ones',dieIds:[1]});
  expect(b.wagerDecision).toMatchObject({danger:true,blocked:true});
  expect(b.submit(b.command(accept)).error).toContain('Knockout');
  step(b,decline);
  expect(b.active).toBe('opponent');
});
it.each(['allIn','doubleOrNothing'] as const)('uses the exhausted tie threshold for %s',type=>{
  const f=setup('wager');
  f.flames=[{type,investment:100}];
  f.opponent.hands=['ones'];
  f.opponent.score=type==='allIn'?'72':'6';
  const b=start(f);
  if(type==='allIn') step(b,arm);
  play(b);
  expect(b.wagerDecision).toBeUndefined();
  expect(b.result?.outcome).toBe('victory');
});
it.each(['fullOfGrace','allIn','doubleOrNothing'] as const)('keeps the alternating cycle open to %s',type=>{
  const s=fixtureSettings('Alternating');
  s.first='opponent';
  s.flames=[{type,investment:100}];
  const b=start(s);
  step(b);
  if(type==='allIn') step(b,arm);
  step(b);
  if(type==='doubleOrNothing') step(b,accept);
  while(!b.result && b.sequence<12) step(b);
  expect(b.result?.outcome).toBe('victory');
});

it.each([0,750,1000,3000,4999,5000,7500,undefined])('Speed Demon decision snapshot %s survives replay',decisionMs=>{
  const f=fixtureSettings('Alternating');
  f.human.dice=[[],[]]; f.human.ranks=[6,1];
  f.flames=[{type:'speedDemon',investment:50}];
  const b=start(f);
  const forecast=b.preview('human','sixes',[0],undefined,decisionMs);
  step(b,{...six,dieIds:[0],...(decisionMs===undefined?{}:{decisionMs})});
  const actual=human(restore(b)).score;
  if(decisionMs===undefined) expect(actual).toBe(6n);
  else {
    expect(actual).toBe(forecast.score);
    if(decisionMs<=1000)expect(actual).toBe(15n);
    if(decisionMs>=5000)expect(actual).toBe(6n);
  }
});
