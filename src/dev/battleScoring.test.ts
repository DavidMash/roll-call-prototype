import { it, expect } from 'vitest';
import { CompetitiveBattle } from '../game/battle';
import { battlePlays } from '../game/battleAvailability';
import { configuredBattle, fixtureSettings, equipHuman } from './battleFixtures';
import { battleFrames, beatMs } from './battleScoring';
import { bannerDuration } from './battlePresentation';

it.each(['basic', 'tally', 'income', 'forged', 'free', 'extreme', 'flames', 'completion'])(
  'projects %s without touching either journal or score',
  (build) => {
    const settings = fixtureSettings('Equal boards');
    equipHuman(settings, build);
    settings.upgrades = { quicken: 2, flurry: true };
    const b = new CompetitiveBattle(configuredBattle(settings));
    const action = battlePlays(b.inspect('human').board).find((a) => a.hand === 'chance')!;
    const raw = b.submit(b.command(action));
    expect(raw.error).toBeUndefined();
    const saved = b.serialize(),
      copy = structuredClone(raw.events);
    const frames = battleFrames(raw.events, action);
    expect(raw.events).toEqual(copy);
    expect(b.serialize()).toEqual(saved);
    expect(frames.every((e) => e.participant?.participantId === 'human')).toBe(true);
    const awards = frames.filter((e) => e.scoreAward);
    expect(awards.length).toBeGreaterThan(0);
    expect(awards.length).toBe(raw.events.filter((e) => e.type === 'HAND_SCORE_FINALIZED').length);
    expect(awards.at(-1)?.scoreAward?.after).toBe(b.inspect('human').board.score);
    expect(beatMs(awards[0], 1)).toBe(1200);
    if (build === 'flames') {
      expect(frames.filter((e) => e.type === 'HAND_XMULT_CHANGED')).toHaveLength(2);
      expect(frames.some((e) => e.dieGoldAward)).toBe(true);
    }
    if (build === 'completion') expect(frames.some((e) => e.type === 'SCORECARD_REFRESHED')).toBe(true);
  },
);
it('uses the full cinematic budget for initial and special turns', () => {
  for (const side of ['human', 'opponent', 'ally'] as const)
    for (const stand of [true, false]) {
      const ms = side === 'human' ? (stand ? 1750 : 1250) : stand ? 2000 : 1500;
      expect(bannerDuration({ side, stand }, 'Standard')).toBe(ms);
      expect(bannerDuration({ side, stand }, 'Accelerated')).toBe(ms * 0.4);
      expect(bannerDuration({ side, stand, counter: true }, 'Standard')).toBe(2000);
      expect(bannerDuration({ side, stand }, 'Instant')).toBe(0);
      const recurring = { side, stand, recurring: true };
      const repeat = stand ? ms : side === 'human' ? 600 : 750;
      expect(bannerDuration(recurring, 'Standard')).toBe(repeat);
      expect(bannerDuration(recurring, 'Accelerated')).toBe(repeat * .4);
      expect(bannerDuration(recurring, 'Instant')).toBe(0);
      expect(bannerDuration({...recurring, counter:true}, 'Standard')).toBe(2000);
    }
});

it('keeps both Curtain Call transfers and the final physical reroll in order', () => {
  const s = fixtureSettings('Equal boards');
  equipHuman(s, 'free');
  const b = new CompetitiveBattle(configuredBattle(s));
  const action = { type: 'MANUAL_REROLL' as const, dieIds: [0, 1] };
  const raw = b.submit(b.command(action));
  expect(raw.error).toBeUndefined();
  const frames = battleFrames(raw.events, action);
  const awards = frames.filter((e) => e.scoreAward);
  expect(awards.map((e) => e.playSource)).toEqual(['freePlay', 'freePlay']);
  expect(awards[0].scoreAward?.after).toEqual(awards[1].scoreAward?.before);
  expect(frames.indexOf(awards[1])).toBeLessThan(
    frames.findIndex((e) => e.type === 'DICE_REROLL_STARTED' && e.rollReason === 'manual'),
  );
});

it('tracks each participant across reload and additional AP without consuming an announcement', () => {
  const s = fixtureSettings('Equal boards');
  s.upgrades = {quicken:1,flurry:false};
  const b = new CompetitiveBattle(configuredBattle(s));
  for (const repeat of [false,false,false,true]) {
    expect(b.recurringTurn).toBe(repeat);
    expect(CompetitiveBattle.restore(b.serialize()).recurringTurn).toBe(repeat);
    const a = battlePlays(b.inspect(b.active).board)[0];
    expect(b.submit(b.command(a)).error).toBeUndefined();
  }
});
