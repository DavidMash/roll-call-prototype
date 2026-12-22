import { availableShopStages, dispatch, newRun } from '../../game/engine';
import { Resolver } from '../../game/effects';
import { ALL_HAND_IDS, HANDS } from '../../game/hands';
import { legalHandCombinations } from '../../game/selection';
import { activeEncounterDice } from '../../game/bosses';
import { grantItem, increaseItemCapacity } from '../../game/items';
import { chunkForResolution, sessionForState } from '../../game/ledger';
import { currentQuest, emptyQuestJournal, liveQuestRegistry, offerChapterQuest } from '../../game/quests';
import { addressedRng } from '../../game/rng';
import { rosterDice, syncActiveDiceProjection } from '../../game/inventory';
import { activeFace } from '../../game/dice';
import { createDieEffect, resetDieRoundState } from '../../game/specialDice';
import type { Action, GameState } from '../../game/types';

export const hunterFixtures = {
  huntChapter:'Hunter · Chapter introduction', huntLeft:'Hunter · Left Hand', huntRight:'Hunter · Right Hand',
  huntDown:'Hunter · Chance to Pair', huntUp:'Hunter · Pair to Chance', huntSkipped:'Hunter · used and impossible Hands',
  huntGroup:'Hunter · grouped Manual Reroll', huntCargo:'Hunter · separate Live Cargo roll', huntFree:'Hunter · Curtain Call capture',
  huntClear:'Hunter · winning capture', huntFull:'Hunter · full inventory', huntActive:'Hunter · active inventory',
  huntMaximum:'Hunter · five slots', huntSale:'Hunter · held Pelt sale', huntRetry:'Hunter · retreat after capture', huntBust:'Hunter · Bust after capture',
  huntRewind:'Hunter · Time Machine after capture', huntZero:'Hunter · settle 0', huntOne:'Hunter · settle 1',
  huntTwo:'Hunter · settle 2', huntThree:'Hunter · settle 3', huntFour:'Hunter · settle 4',
  huntFive:'Hunter · settle 5', huntSixPreview:'Hunter · six-Pelt settlement preview', huntFavored:'Hunter · Favored settlement',
} as const;
export type HunterFixture = keyof typeof hunterFixtures;
export const isHunterFixture = (key: string): key is HunterFixture => Object.hasOwn(hunterFixtures, key);

export function hunterPlay(s: GameState): Action | undefined {
  const hand = s.prey?.hand;
  if (!hand) return;
  const dieIds = legalHandCombinations(s,hand)[0];
  return dieIds && {type:'PLAY',hand,dieIds};
}

export function hunterScenario(preset: HunterFixture) {
  const favored = preset === 'huntFavored' ? 2 : 0;
  const probe = newRun('hunt-probe', undefined, { rulesRevision: 18 }).state;
  let seed: string | undefined;
  for (let i=0; i<2000; i++) {
    const candidate = 'hunter-trail-' + i;
    const q = offerChapterQuest({...probe, seed:candidate, quests:emptyQuestJournal()}, 2, liveQuestRegistry(probe.rulesRevision));
    if (q?.hunt) { seed = candidate; break; }
  }
  if (!seed) throw new Error('Missing Hunter fixture seed.');
  const start = newRun(seed,undefined,preset==='huntRewind'?{rulesRevision:17}:{rulesRevision:18});
  let s = start.state;
  s.round = 6; s.quests = emptyQuestJournal(); s.quests.favor.hunter = favored;
  for (const hand of ALL_HAND_IDS) s.handLevels[hand] = 10000;
  const resolver = new Resolver(s);
  resolver.openShop(); s.shop!.stage = availableShopStages(s).at(-1)!; s.shop!.exitUnlocked = true;
  const steps = [{...start, ledgerChunk:chunkForResolution(s,null,null,0)}];
  function act(action: Action) { const result = dispatch(s,action); if (result.error) throw new Error(result.error); steps.push(result); s=result.state; }
  const finish = () => {
    const last = steps.at(-1)!;
    const chunk = last.ledgerChunk;
    last.session = sessionForState(s);
    last.ledgerChunk = chunkForResolution(s,chunk.action,chunk.actionId,chunk.events[0]?.seq ?? s.nextHistorySeq);
    return steps;
  };
  if (preset === 'huntChapter') return finish();
  act({type:'NEXT_CHAPTER'});
  const questId = currentQuest(s)!.id;
  act({type:'SHOW_QUEST_OFFER',questId}); act({type:'ACCEPT_QUEST',questId});
  const q = currentQuest(s)!;
  const tiers = {huntZero:0,huntOne:1,huntTwo:2,huntThree:3,huntFour:4,huntFive:5,huntFavored:4} as const;
  if (Object.hasOwn(tiers,preset)) {
    const n = tiers[preset as keyof typeof tiers];
    s.round = 12;
    while (s.itemInventory.capacity < n) increaseItemCapacity(s);
    for (let i=0;i<n;i++) { grantItem(s,'pelt'); q.hunt!.captures[7+i]='chance'; }
    new Resolver(s).openShop();
    if (q.stage === 'active') new Resolver(s).beginQuestSettlement();
    return finish();
  }
  if (preset === 'huntSale' || preset === 'huntMaximum') {
    q.hunt!.captures[7] = 'chance';
    if (preset === 'huntSale') q.hunt!.captures[8] = 'pair';
    s.round = preset === 'huntSale' ? 10 : 8;
    new Resolver(s).startRound();
  }
  const first = activeEncounterDice(s)[0];
  s.prey!.hand = 'chance';
  s.manualRerollsRemaining = 24;
  if (preset !== 'huntClear') {
    for (const hand of ALL_HAND_IDS) s.handLevels[hand] = 1;
    s.target = 5000n;
  }
  if (preset === 'huntLeft' || preset === 'huntFree') s.prey!.hand = ALL_HAND_IDS.find(hand => HANDS[hand].rank === activeFace(first).rank)!;
  if (preset === 'huntFree' || preset === 'huntCargo') {
    const effect = createDieEffect(first.id,preset === 'huntFree' ? 'freePlay' : 'liveCargo');
    s.diceInventory.instances[first.id].effects.push(effect);
    syncActiveDiceProjection(s);
    s.dieRoundState = resetDieRoundState(rosterDice(s));
  }
  if (preset === 'huntRight' || preset === 'huntUp') s.prey!.hand = 'pair';
  if (preset === 'huntDown' || preset === 'huntUp') {
    while ((addressedDirection(s.seed,s.round,s.prey!.step + 1)) !== (preset === 'huntDown')) s.prey!.step++;
  }
  if (preset === 'huntSkipped') {
    s.consumed=['pair']; s.diceInventory.storage[0]=s.diceInventory.roster[4]; s.diceInventory.roster[4]=null; syncActiveDiceProjection(s);
  }
  if (preset === 'huntMaximum') { increaseItemCapacity(s); increaseItemCapacity(s); }
  if (preset === 'huntFull' || preset === 'huntActive' || preset === 'huntMaximum') {
    for (const type of (preset === 'huntActive' ? ['lifeInsurance','andresHammer','taxEvasion'] : ['lifeInsurance','hotIron','playbook']) as import('../../game/types').ItemType[]) {
      const item = grantItem(s,type);
      if (preset === 'huntActive') {
        item.state = 'active';
        item.active = type === 'lifeInsurance' ? {kind:'lifeInsurance'} : type === 'andresHammer' ? {kind:'andresHammer'} : {kind:'taxEvasion',roundsRemaining:2};
      }
    }
    if (preset === 'huntMaximum') {grantItem(s,'pelt'); grantItem(s,'timeMachine');}
  }
  if (preset === 'huntSale') {grantItem(s,'pelt'); grantItem(s,'pelt');}
  if (preset === 'huntRewind' || preset === 'huntRetry' || preset === 'huntBust') {
    act(hunterPlay(s)!);
    if (preset === 'huntRewind') {
      s.round = 9; new Resolver(s).startRound(); new Resolver(s).openShop();
      grantItem(s,'timeMachine');
    } else if (preset === 'huntBust') new Resolver(s).retreat();
    else { const rope=grantItem(s,'escapeRope'); act({type:'ACTIVATE_ITEM',itemId:rope.id}); }
  }
  if (s.bust && s.shop) s.shop.stage = availableShopStages(s).at(-1)!;
  return finish();
}
export function hunterStart(preset: HunterFixture) { return hunterScenario(preset).at(-1)!; }
const addressedDirection = (seed:string, round:number, step:number) => addressedRng(seed,'hunter.movement',round,step).next() < .5;
