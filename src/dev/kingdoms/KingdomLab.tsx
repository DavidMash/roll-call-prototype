import {suggested} from '../campaign'
import {ShopScreen} from '../../components/ShopScreen'
import {MerchantScreen} from '../../components/merchant/MerchantScreen'
import { Button, Group, Select, Stack, Switch, Text } from '@mantine/core';
import { Fragment, useState } from 'react';
import { ChapterInferno } from '../../components/ChapterInferno';
import { ChapterSplash } from '../../components/ChapterSplash';
import { RunMapTransition } from '../../components/RunMapTransition';
import { BossEncounterScreen } from '../../components/BossEncounterScreen';
import { RoundScreen } from '../../components/RoundScreen';
import { RoundSummaryScreen } from '../../components/RoundSummaryScreen';
import { QuestEncounter } from '../../components/characters/QuestEncounter';
import { HexerEncounterScreen } from '../../components/HexerEncounterScreen';
import { ItemRewardScreen } from '../../components/ItemRewardScreen';
import { RulesRevisionContext } from '../../components/RulesRevisionContext';
import { DecisionTimer } from '../../game/decisionTimer';
import { emptySelection } from '../../game/selection';
import { currentQuest } from '../../game/quests';
import { dispatch, validateAction } from '../../game/engine';
import { activeEncounterDice, requiredEncounterDieIds, unavailableEncounterHands } from '../../game/bosses';
import { availableHandIds, handOptions } from '../../game/hands';
import { handScore } from '../../game/scoring';
import { TREASURIES, TREASURY_IDS, type TreasuryId } from '../../game/treasuries';
import { KINGDOM_IDS, KINGDOMS, type KingdomId } from '../../game/kingdoms';
import type { Action, GameEvent, GameState } from '../../game/types';
import { kingdomFixture, unlockFixtureShop, type KingdomScene, type TreasuryPreset } from './fixtures';

const scenes: KingdomScene[] = ['chapter', 'map', 'preparation', 'trial', 'conquest', 'quest', 'hexer', 'quiet', 'rewind', 'treasury', 'treasury-preparation', 'treasury-payout', 'treasury-hunt'];
const params = new URLSearchParams(location.search);
const initialKingdom = KINGDOM_IDS.find(id => id === params.get('kingdom')) ?? 'draconian';
const initialScene = scenes.find(s => s === params.get('scene')) ?? 'chapter';

function chapterTransitions(events: GameEvent[],state:GameState) {
  return events.filter(event => event.type === 'CHAPTER_STARTED'
    || (event.type === 'MAP_TRANSITION' && (event.board.phase === 'round'||state.routing?.gate?.stop.at==='map')));
}

import {InfernoMeterScreen} from '../../components/InfernoMeterScreen';
import {InfernoEvaluationScreen} from '../../components/InfernoEvaluationScreen';
import {InfernoRewardScreen} from '../../components/InfernoRewardScreen';
import {FlameSelectionScreen} from '../../components/FlameSelectionScreen';
import {FlameDetailsModal,type FlameDetailsTarget} from '../../components/FlameDetailsModal';
import type {Resolution} from '../../game/types';
import { cloneGameState } from '../../game/ledger';
export default function KingdomLab({integrated,initiative,onCommit,onEnter,initialEvents=[]}: {initiative?:string;onEnter?:()=>void;initialEvents?:GameEvent[];integrated?:GameState;onCommit?:(r:Resolution)=>void} = {}) {
  const [id, setId] = useState<KingdomId>(initialKingdom);
  const [treasury, setTreasury] = useState<TreasuryId | undefined>(TREASURY_IDS.find(value => value === params.get('treasury')));
  const [preset, setPreset] = useState<TreasuryPreset>(
    (['low','maximum','retry'] as const).find(value => value === params.get('preset')) ?? 'fresh');
  const [scene, setScene] = useState<KingdomScene>(initialScene);
  const [developed, setDeveloped] = useState(params.has('developed'));
  const [selected,setSelected]=useState<number|null>(null);
  const [target,setTarget]=useState<FlameDetailsTarget|null>(null);
  const [initial] = useState(() => integrated ? {state:integrated,events:initialEvents} : kingdomFixture(id, scene, developed, treasury, preset, params.has('immediate'), params.has('pot')));
  const [state, setState] = useState(initial.state);
  const [events, setEvents] = useState(() => chapterTransitions(initial.events,initial.state));
  const [selection, setSelection] = useState(emptySelection);
  const [timer] = useState(() => new DecisionTimer());
  const [error, setError] = useState('');
  const [previewKey, setPreviewKey] = useState(0);
  const event = events[0];
  const gate=state.routing?.gate

  function show(next: {state: GameState; events: GameEvent[]; error?: string}) {
    if (next.error || next.state.phase === 'error') {
      setError(next.error ?? next.state.stats.resolutionError ?? 'Resolution failed');
      return;
    }
    if ('ledgerChunk' in next) onCommit?.(next as Resolution);
    setError('');
    setState(next.state);
    setEvents(chapterTransitions(next.events,next.state));
    setSelection(emptySelection());
  }

  function submit(action: Action) { show(dispatch(state, state.infernoVisit ? { ...action, infernoActionId: state.nextActionId } : action)); }
  function loadPreview() {
    setPreviewKey(key => key + 1);
    show(kingdomFixture(id, scene, developed, treasury, preset, params.has('immediate'), params.has('pot')));
  }
  function nextShop() {
    const next = integrated ? cloneGameState(state) : structuredClone(state);
    unlockFixtureShop(next);
    const type = next.bust ? 'RETRY_ROUND' : next.shop?.kind === 'post_boss' ? 'NEXT_CHAPTER' : 'NEXT_ROUND';
    show(dispatch(next, { type }));
  }
  function suggestedPlay() {
    if (state.boss?.type === 'warden' && state.boss.startingDieId === null) {
      submit({ type: 'UNLOCK_WARDEN_DIE', dieId: state.boss.encounterDieIds[0] });
      return;
    }
    const dice = activeEncounterDice(state);
    const hands = handOptions(dice, unavailableEncounterHands(state), requiredEncounterDieIds(state),
      state.dieRoundState, availableHandIds(state));
    const choices = hands.filter(hand => !hand.consumed).flatMap(hand =>
      hand.combinations.map(ids => ({
        hand: hand.id, ids, score: handScore(dice, hand.id, ids, state.handLevels[hand.id]).score,
      })));
    const best = choices.reduce<(typeof choices)[number] | undefined>((current, choice) =>
      !current || choice.score > current.score ? choice : current, undefined);
    if (best) submit({ type: 'PLAY', hand: best.hand, dieIds: best.ids });
  }
  const advance = () => setEvents(rest => rest.slice(1));
  const quest = currentQuest(state);
  const machine = state.itemInventory.slots.find(item => item?.type === 'timeMachine');
  return <RulesRevisionContext.Provider value={state.rulesRevision ?? 1}><main data-phase={state.phase} data-round={state.round} data-gold={state.gold} style={{maxWidth:960,margin:'auto',padding:12}}>
    {!integrated && <Group mb="md" align="end">
      <Select label="Kingdom" value={id} data={KINGDOM_IDS.map(value => ({value,label:KINGDOMS[value].name}))} onChange={v => v && setId(v as KingdomId)}/>
      <Select label="Treasury" clearable placeholder="Seeded draw" value={treasury ?? null}
        data={TREASURY_IDS.map(value => ({value, label:TREASURIES[value].name}))} onChange={v => setTreasury(v as TreasuryId || undefined)}/>
      <Select label="Preview" value={scene} data={scenes} onChange={v => v && setScene(v as KingdomScene)}/>
      {scene.startsWith('treasury') && <Select label="Trial state" value={preset} data={['fresh','low','maximum','retry']}
        onChange={v => v && setPreset(v as TreasuryPreset)}/>}
      <Switch label="Developed build" checked={developed} onChange={e => setDeveloped(e.currentTarget.checked)}/>
      <Button onClick={loadPreview}>Load preview</Button>
    </Group>}
    {state.phase === 'round' && state.treasury && !event && <Group mb="xs">
      <Button variant="default" disabled={!!validateAction(state,{type:'RETREAT'})} onClick={() => submit({type:'RETREAT'})}>Retreat to Camp</Button>
      {quest?.hunt?.pendingRound !== undefined && <Button onClick={() => submit({type:'RESOLVE_PELT',questId:quest.id,round:quest.hunt!.pendingRound!,decision:'sell'})}>Sell captured Pelt</Button>}
    </Group>}
    {error && <Text role="alert" c="red">{error}</Text>}
    {onEnter&&!event&&state.phase!=='lost'&&<Button style={{position:'fixed',top:0,right:0,zIndex:10001}} size="compact-xs" key={'step-'+state.nextActionId}
      data-testid="route-step" data-id={state.nextActionId} data-round={state.round} data-phase={state.phase} data-origin={gate?.stop.at} data-count={state.battleJournal?.receipts.length??0} data-stage={quest?.stage}
      onClick={()=>gate?.stage==='ready'?onEnter():submit(suggested(state))}>
      {gate?.stage==='ready'?'Enter battle':gate?'Resume journey':'Step · '+state.round+' · '+state.phase}</Button>}
    <Fragment key={previewKey}>{event?.type === 'CHAPTER_STARTED' ? <ChapterSplash key={event.id} event={event} onComplete={advance}/> :
      event ? <RunMapTransition key={event.id} seed={state.seed} event={event} onContinue={advance}/> :
      gate&&gate.stage!=='detour'?<Group justify="center" mt="xl"><Text>Round {gate.stop.round} · {gate.stop.at}</Text>{initiative && <Text>{initiative}</Text>}
       <Button onClick={()=>gate.stage==='ready'?onEnter?.():submit(suggested(state))}>{gate.stage==='ready'?'Enter battle':'Resume journey'}</Button></Group> :
      onEnter&&state.phase==='merchant'&&state.merchant?<MerchantScreen state={state} busy={false} submit={submit}/>:
      state.phase === 'merchant' && state.merchant ? <Button onClick={() => submit({type:'MERCHANT',chapter:state.merchant!.chapter,generation:state.merchant!.generation,expectedActionId:state.nextActionId,decision:{kind:'leave'}})}>Leave Merchant</Button> :
      state.phase === 'hexer' ? <HexerEncounterScreen state={state} animatedDice submit={submit}/> :
      state.phase === 'quest' && quest ? <QuestEncounter key={quest.id} state={state} quest={quest} round={state.round} submit={submit}/> :
      state.phase === 'roundSummary' ? <RoundSummaryScreen board={state} busy={false} submit={submit}/> :
      state.phase === 'specialOffer' ? <ItemRewardScreen board={state} state={state} busy={false} submit={submit}/> :
      state.phase === 'shop' && state.shop?.encounterIntro && !state.shop.encounterIntro.acknowledged ?
        <BossEncounterScreen board={state} busy={false} submit={submit}/> :
      (onEnter||params.has('immediate'))&&state.phase==='shop'&&state.shop?<ShopScreen board={state} inventory={state.diceInventory} event={null} busy={false} submit={submit} openFlameDetails={setTarget}/>:
      state.phase === 'shop' ? <Group><Text>Camp · Round {state.round}</Text><Button onClick={nextShop}>Leave Camp</Button>
        {machine && <Button onClick={() => submit({type:'ACTIVATE_ITEM',itemId:machine.id})}>Use Time Machine</Button>}</Group> :
      state.phase === 'infernoVisit' ? <ChapterInferno key={state.infernoVisit!.stage} board={state} openFlameDetails={setTarget} busy={false} submit={submit}/> :
      integrated && state.phase==='infernoMeter' ? <InfernoMeterScreen board={state} run={state} submit={submit}/> :
      integrated && state.phase==='inferno' ? <InfernoEvaluationScreen board={state} inventory={state.diceInventory} submit={submit}/> :
      integrated && state.phase==='infernoReward' ? <InfernoRewardScreen board={state} inventory={state.diceInventory} busy={false} submit={submit}/> :
      integrated && state.phase==='flameSelection' ? <FlameSelectionScreen board={state} event={null} busy={false} selectedOffer={selected} setSelectedOffer={setSelected} submit={submit} skip={()=>{}} openFlameDetails={setTarget}/> :
      state.phase === 'infernoMeter' ? <Button onClick={() => submit({type:'CONTINUE_INFERNO_METER'})}>Continue Inferno meter</Button> :
      state.phase === 'inferno' ? <Button onClick={() => submit({type:state.infernoEvaluation?.success?'NOT_YET':'CONTINUE_INFERNO_EVALUATION'})}>Continue Inferno</Button> :
      state.phase === 'flameSelection' ? <Group data-testid="lab-flames">{state.flameSelection?.offers.map(o => <Button key={o.id} onClick={() => submit({type:'CHOOSE_FLAME',offerId:o.id})}>{o.flame}</Button>)}</Group> :
      state.phase === 'round' ? <Stack><Button variant="subtle" onClick={suggestedPlay}>Play suggested Hand</Button>
        <RoundScreen board={state} event={null} busy={false} inputBlocked={false} selection={selection} setSelection={setSelection}
          submit={submit} skip={() => {}} diceDisplay="pips" decisionTimer={timer}/></Stack> : <Text>{state.phase}</Text>}
    </Fragment>
    {integrated && target && <FlameDetailsModal board={state} target={target} busy={false} actionsEnabled={false} submit={submit} onClose={()=>setTarget(null)}/>}
  </main></RulesRevisionContext.Provider>;
}
