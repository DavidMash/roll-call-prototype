import { describe, expect, it } from 'vitest';
import { KINGDOMS, KINGDOM_IDS, kingdomForChapter } from './kingdoms';
import { bossTypeForRound, miniBossAt } from './bosses';
import { ensureChapterPlan } from './chapters';
import { dispatch, newRun } from './engine';
import { Resolver } from './effects';
import { grantItem } from './items';
import { liveQuestRegistry, selectChapterCharacter } from './quests';
import { getRoundGoalBreakdown } from './goals';
import { MemoryRunRepository } from './runRepository';
import { kingdomFixture } from '../dev/kingdoms/fixtures';

describe('revision 12 kingdoms', () => {
  it('maps the seven kingdoms and their Trials to the existing mechanics', () => {
    expect(KINGDOM_IDS.map(id=>[id,KINGDOMS[id].trial,KINGDOMS[id].mechanic])).toEqual([
      ['draconian','dungeon','warden'],['clockwork','pendulum','pendulum'],['hypnotized','grandIllusion','magician'],
      ['corrupted','blight','infected'],['vassalized','royalDecree','caller'],['feudal','endlessHarvest','marathon'],
      ['militant','firstLegion','snakeEyes'],
    ]);
  });
  it.each(KINGDOM_IDS)('opens the scheduled %s Trial with both fixture builds', id => {
    const kingdom = KINGDOMS[id];
    for (const developed of [false, true]) {
      const {state} = kingdomFixture(id, 'trial', developed);
      expect(state.round).toBe(6 * kingdom.chapter);
      expect(state.phase).toBe('round');
      expect(state.boss?.type).toBe(kingdom.mechanic);
      expect(state.chapterPlans[kingdom.chapter]?.kingdom).toBe(id);
      expect(state.roundCheckpoint?.board.chapterPlans[kingdom.chapter]?.kingdom).toBe(id);
      expect(state.historyV2).toContainEqual(expect.objectContaining({
        kind:'round_attempt_started', kingdom:id, boss:kingdom.mechanic, round:state.round,
      }));
    }
  });
  it('exhausts expanding bags and excludes repeats at refill, including beyond Round 60', () => {
    for(let seed=0;seed<100;seed++){
      const sequence=Array.from({length:21},(_,i)=>kingdomForChapter(String(seed),i+1));
      for(let i=0;i<sequence.length;i++){
        const id=sequence[i];
        expect(KINGDOMS[id].chapter).toBeLessThanOrEqual(i+1);
        expect(id).not.toBe(sequence[i-1]);
        expect(bossTypeForRound(String(seed),6*(i+1),12)).toBe(KINGDOMS[id].mechanic);
        expect(bossTypeForRound(String(seed),6*i+3,12)).not.toBe('pendulum');
      }
      for(const start of [0,7,14])expect(new Set(sequence.slice(start,start+7))).toEqual(new Set(KINGDOM_IDS));
    }
  });
  it('materializes the same plan independently of character RNG and Shop actions', () => {
    const a=newRun('independent-kingdom').state, b=newRun(a.seed).state;
    a.round=7;
    selectChapterCharacter(a,2,liveQuestRegistry(a.rulesRevision));
    a.gold=70; a.rngState+=32; a.nextOfferId+=10;
    expect(ensureChapterPlan(a,2)).toEqual(ensureChapterPlan(b,2));
    expect(ensureChapterPlan(a,2)).toBe(a.chapterPlans[2]);
  });
  it('pays Pendulum as a Final Trial and goes to Flame selection exactly once', () => {
    const {state}=kingdomFixture('clockwork','conquest',false);
    const die=state.dice[0];die.value=6;
    const cleared=dispatch(state,{type:'PLAY',hand:'sixes',dieIds:[die.id]});
    expect(cleared.state.phase).toBe('roundSummary');
    expect(cleared.state.lastRoundPayout?.bossRewardGold).toBe(20);
    expect(cleared.state.roundSummary?.temper).toMatchObject({boss:3,miniBoss:0});
    expect(cleared.state.historyV2).toContainEqual(expect.objectContaining({kind:'round_attempt_finished',kingdom:'clockwork',boss:'pendulum',outcome:'cleared'}));
    const next=dispatch(cleared.state,{type:'CONTINUE_ROUND_SUMMARY'});
    expect(next.state.phase).toBe('flameSelection');
    expect(dispatch(next.state,{type:'CONTINUE_ROUND_SUMMARY'}).error).toBeTruthy();
  });
  it('preserves transitional midpoint income and Item acquisition', () => {
    const state=newRun('midpoint-v12',undefined,{rulesRevision:12}).state;state.round=3;
    new Resolver(state).startRound();state.infernoMultiplier=10000n;state.dice[0].value=6;
    const won=dispatch(state,{type:'PLAY',hand:'sixes',dieIds:[state.dice[0].id]});
    expect(won.state.lastRoundPayout?.bossRewardGold).toBe(15);
    expect(won.state.roundSummary?.temper).toMatchObject({miniBoss:2,boss:0});
    expect(dispatch(won.state,{type:'CONTINUE_ROUND_SUMMARY'}).state.phase).toBe('specialOffer');
  });
  it('suppresses the promoted Pendulum in place and preserves the frozen Chapter on rewind', () => {
    const {state}=kingdomFixture('clockwork','trial',false);
    const item=grantItem(state,'silencer');
    const silenced=dispatch(state,{type:'ACTIVATE_ITEM',itemId:item.id});
    expect(silenced.state.bossSilenced).toBe(true);
    expect(silenced.state.boss?.type).toBe('pendulum');
    const fixture=kingdomFixture('feudal','rewind',false).state;
    const machine=fixture.itemInventory.slots.find(i=>i?.type==='timeMachine')!;
    const rewound=dispatch(fixture,{type:'ACTIVATE_ITEM',itemId:machine.id});
    expect(rewound.error).toBeUndefined();
    expect(rewound.state.round).toBe(13);
    expect(rewound.state.chapterPlans[3]).toEqual(fixture.chapterPlans[3]);
  });
  it('preserves the Final Trial and opening goal after a checkpoint rollback', () => {
    const {state} = kingdomFixture('feudal','trial',false);
    const plan = structuredClone(state.chapterPlans[3]);
    const checkpoint = state.roundCheckpoint!;
    const rope = grantItem(state,'escapeRope');
    const back = dispatch(state,{type:'ACTIVATE_ITEM',itemId:rope.id});
    expect(back.error).toBeUndefined();
    expect(back.state.chapterPlans[3]).toEqual(plan);
    expect(back.state.roundCheckpoint?.board.chapterPlans).toEqual(checkpoint.board.chapterPlans);
    const resolver = new Resolver(back.state);
    resolver.startRound();
    expect(back.state.boss?.type).toBe('marathon');
    expect(back.state.target).toBe(state.target);
    expect(resolver.events.some(event => event.type === 'CHAPTER_STARTED')).toBe(false);
  });
  it('uses the revision 16 Harvest Goal for both planning and the opened Trial',()=>{
    const state = kingdomFixture('feudal','trial',false).state;
    const preview = getRoundGoalBreakdown(state.round,'marathon',r=>state.bossSchedule[r],undefined,state.rulesRevision);
    expect(preview.bossModifier).toBe(1.25);
    expect(state.target).toBe(preview.finalGoal);
    expect(getRoundGoalBreakdown(state.round,'marathon',undefined,undefined,15).bossModifier).toBe(1.5);
  });

  it.each([11,12] as const)('round-trips a frozen plan in a portable revision %i snapshot', async rulesRevision=>{
    const result=newRun('portable-kingdom',undefined,{rulesRevision});
    const repo=new MemoryRunRepository();
    await repo.commit('normal',result.session,[result.ledgerChunk]);
    const other=new MemoryRunRepository();
    await other.importSnapshot((await repo.exportSnapshot('normal'))!,{replaceExisting:false});
    const restored=(await other.load('normal'))!.session.state;
    expect(restored.chapterPlans).toEqual(result.state.chapterPlans);
    expect(Boolean(restored.chapterPlans[1]?.kingdom)).toBe(rulesRevision===12);
    expect(miniBossAt(6,'pendulum',rulesRevision)).toBe(rulesRevision===11);
    expect(getRoundGoalBreakdown(18,'marathon',undefined,undefined,rulesRevision).bossModifier).toBe(rulesRevision===12?1.5:3);
  });
});
