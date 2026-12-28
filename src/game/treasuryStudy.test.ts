import { mkdirSync, writeFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { dispatch, newRun } from './engine';
import { ensureChapterPlan } from './chapters';
import { Resolver } from './effects';
import { POT_IDS, TREASURIES, type PotId } from './treasuries';
import { bankGold, potLimit } from './treasuryPot';
import { availableHandIds, rightHand } from './hands';
import { canonicalPlayPreview } from './playPreview';
import { legalHandCombinations } from './selection';
import { createCollectibleDie } from './dice';
import { rosterDice } from './inventory';
import { createDieEffect } from './specialDice';
import { placeFlameInstance, recalculateMaxCharge } from './flames';
import type { Action, GameState } from './types';

const builds=['basic','trained','intermediate','seven','forged','charge','exceptional'];
function start(id:PotId|null,b:number,n:number) {
  const s=newRun('gold-'+n,undefined,{rulesRevision:24}).state;
  const chapter=[1,1,2,2,3,3,5][b];
  const plan=ensureChapterPlan(s,chapter);
  s.round=chapter*6-3;
  s.chapterLifecycle[chapter]={specialOfferConsumed:true,precedingHands:{
    [s.round-2]:['ones','pair','twos','chance'],[s.round-1]:['pair','sixes','chance']}};
  if(id){
    plan.treasury=id;
    plan.miniBoss=TREASURIES[id].mechanic;
    s.bossSchedule[s.round]=plan.miniBoss;
  }else{
    delete plan.treasury;
    delete s.bossSchedule[s.round];
  }
  if(b>=3){
    const inv=s.diceInventory;
    for(let i=5;i<7;i++){inv.instances[i]=createCollectibleDie(i);inv.roster.push(i)}
    inv.nextDieId=7;
  }
  if(b>=4)for(const d of rosterDice(s).slice(0,3)) d.effects=[createDieEffect(d.id,'bonus',2),createDieEffect(d.id,'golden')];
  if(b>=5){
    placeFlameInstance(s,'momentum',100);recalculateMaxCharge(s);
    placeFlameInstance(s,'sixPack',50);
  }
  for(const hand of availableHandIds(s))s.handLevels[hand]=[1,2,3,3,5,6,15][b];
  s.infernoMultiplier=[1n,1n,2n,2n,3n,4n,100n][b];
  new Resolver(s).startRound();
  if(b>=5)s.chargeXMult=2;
  return s;
}
function choose(s:GameState,policy:number):Action|null {
  const t=s.treasury;
  const options=availableHandIds(s).flatMap(hand=>{
    const dieIds=legalHandCombinations(s,hand)[0];
    if(!dieIds)return [];
    const {score}=canonicalPlayPreview(s,hand,dieIds);
    const right=rightHand(hand);
    const reward=!t?0:t.id==='bank' && right && !t.bankPackage?bankGold(score,s.target):
      t.id==='tax' && right && t.bonus?-5:t.bonus===potLimit(t)?0:
      t.id==='mint' && dieIds.includes(t.targetId!)?5:t.id==='mine'?dieIds.length:
      t.id==='archive' && t.eligible.includes(hand)&&!t.rewarded.includes(hand)?5:0;
    const value=Number(score*1000n/s.target)+[0,25,250][policy]*reward;
    return [{hand,dieIds,value,score}];
  }).sort((a,b)=>b.value-a.value);
  if(options.length){
    const {hand,dieIds,score}=options[0];
    if (s.manualRerollsRemaining && score+s.score<s.target && score*25n<s.target &&
        !(policy && t?.id==='vault' && t.bonus)) {
      const weakest=s.dice.reduce((a,d)=>d.value<a.value?d:a);
      return {type:'MANUAL_REROLL',dieIds:[weakest.id]};
    }
    return {type:'PLAY',hand,dieIds};
  }
  return s.manualRerollsRemaining?{type:'MANUAL_REROLL',dieIds:[s.dice[0].id]}:null;
}
function comparable(s:GameState){
  return [s.randomState,s.rngState,s.target,s.phase,s.dice,s.manualRerollsRemaining,s.consumed,s.score,s.handLevels,s.chargeXMult,
    s.dieRoundState,s.lives,s.temper,s.gold-(s.roundSummary?.sources.treasuryGold??0),
    availableHandIds(s).map(h=>legalHandCombinations(s,h))];
}
it.each(POT_IDS)('%s matches ordinary opening, reroll and play through settlement',id=>{
  for(const b of [0,5]){
    let s=start(id,b,2), ordinary=start(null,b,2);
    expect(ordinary.treasury).toBeUndefined();
    expect(s.treasury?.id).toBe(id);
    expect(comparable(s)).toEqual(comparable(ordinary));
    for(let k=0;k<30 && s.phase==='round';k++){
      const a:Action|null=k===0?{type:'MANUAL_REROLL',dieIds:[s.dice[0].id]}:k===1&&b===5?{type:'TOGGLE_CHARGE'}:choose(s,0);
      if(!a)break;
      const x=dispatch(s,a),y=dispatch(ordinary,a);
      expect([x.error,y.error]).toEqual([undefined,undefined]);
      s=x.state;ordinary=y.state;
      expect(comparable(s)).toEqual(comparable(ordinary));
    }
    expect(s.phase).not.toBe('round');
  }
});
it.runIf(process.env.POT_STUDY)('bounded reward study',()=>{
  const results:unknown[]=[];
  for(const id of POT_IDS)for(let b=0;b<builds.length;b++)for(let n=0;n<4;n++){
    const initial=start(id,b,n);
    for(let policy=0;policy<3;policy++){
      let s=initial,plays=0,rolls=0,changes=0;
      for(let k=0;k<40&&s.phase==='round';k++){
        const action:Action|null=k===0&&b>=5?{type:'TOGGLE_CHARGE'}:choose(s,policy);
        if(!action)break;
        if(action.type==='PLAY'){
          plays++;
          if(policy&&JSON.stringify(action)!==JSON.stringify(choose(s,0)))changes++;
        } else if(action.type==='MANUAL_REROLL')rolls++;
        const res=dispatch(s,action);
        expect(res.error).toBeUndefined();
        s=res.state;
      }
      expect(s.phase).not.toBe('round');
      results.push([id,builds[b],n,policy,s.roundSummary?.sources.treasuryGold??0,
        plays,rolls,Number(!s.roundSummary),changes,s.gold,s.temper]);
    }
  }
  mkdirSync('artifacts/phase-7d1',{recursive:true});
  writeFileSync('artifacts/phase-7d1/rewards.json',JSON.stringify(results));
},240000);
