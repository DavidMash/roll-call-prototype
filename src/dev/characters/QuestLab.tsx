import { Button, Group, Select, Stack, Text } from '@mantine/core';
import { useEffect, useRef, useState, useMemo } from 'react';
import { HexerEncounterScreen } from '../../components/HexerEncounterScreen';
import { isHexerChapter } from './hexerChapterFixtures';
import { ChapterSplash } from '../../components/ChapterSplash';
import { InfernoRewardScreen } from '../../components/InfernoRewardScreen';
import { ItemInventory } from '../../components/ItemInventory';
import { isItemSaleFixture } from './itemSaleFixtures';
import { ItemRewardScreen } from '../../components/ItemRewardScreen';
import { RunMapTransition } from '../../components/RunMapTransition';
import { QuestButton, QuestEncounter } from '../../components/characters/QuestEncounter';
import { chapterPosition } from '../../game/chapters';
import { dispatch, newRun } from '../../game/engine';
import { currentQuest, liveQuestRegistry, createChapterQuest, selectChapterCharacter } from '../../game/quests';
import { IndexedDbRunRepository } from '../../game/runRepository';
import type { Action, GameEvent, GameState, Resolution } from '../../game/types';
import { CargoManifest, type CargoManifestRow } from '../../components/characters/CargoManifest';
import {LessonReview} from './LessonReview';
import {availableHandIds,HANDS} from '../../game/hands';
import {legalHandCombinations} from '../../game/selection';
import {AlliedStage} from '../AlliedStage';
import {AlliedPlay} from '../AlliedPlay';
import {enterLesson,resumeLesson,saveLessonMove} from '../alliedTrial';
import {acknowledgeBattle} from '../../game/battlePersistence';
import {cloneGameState} from '../../game/ledger';
import {lessonAction,reviewAction,readyTrial} from './questFixtures';
import { advanceFixture, fixtures, fixtureRegistry, questFixture, type Fixture } from './questFixtures';
import { CargoWorkbench } from './CargoWorkbench';
import { HuntDetails, PeltDecision } from '../../components/characters/Hunt';
import { HunterWorkbench } from './HunterWorkbench';
import { CharacterStage } from '../../components/characters/CharacterStage';
import { hunterScenario, isHunterFixture } from './hunterFixtures';
import { collectorScenario } from './collectorFixtures';
import { isCollectorFixture } from './collectorStart';
import { caravanScenario, isCaravanFixture } from './caravanFixtures';
import { cargoFixtures } from './cargoFixtures';
import './gallery.css';
import './questLab.css';

const requested=new URLSearchParams(location.search).get('lesson');
const presetLesson=requested?.startsWith('lesson')&&Object.hasOwn(fixtures,requested)?requested as Fixture:undefined;
const storage = new IndexedDbRunRepository('roll-call-development-quest-lab'+(presetLesson?'-'+presetLesson:''));
function RotationReview() {
  const [seed, setSeed] = useState('rotation-0');
  function draw(revision: 22 | 23) {
    const s = newRun(seed, undefined, {rulesRevision:revision}).state;
    const registry = liveQuestRegistry(revision);
    return Array.from({length:8}, (_, i) => {
      const chapter = i + 2;
      s.round = (chapter - 1) * 6 + 1;
      const id = selectChapterCharacter(s,chapter,registry);
      if (id && id !== 'hexer') createChapterQuest(s,chapter,id,registry).stage='declined';
      return id === 'pilgrim' ? 'Wanderer' : id;
    });
  }
  const next = draw(23);
  return <Stack p="xl">
    <h2>Opening presenters · fixed starter inventory and neutral Favor</h2>
    <label>Seed <input value={seed} onChange={e=>setSeed(e.target.value)}/></label>
    <table><thead><tr><th>Chapter</th><th>Revision 22</th><th>Revision 23</th></tr></thead>
      <tbody>{draw(22).map((id,i)=><tr key={i}><th>{i+2}</th><td>{id}</td><td>{next[i]}</td></tr>)}</tbody>
    </table>
  </Stack>;
}
export default function QuestLab() {
  return new URLSearchParams(location.search).has('rotation') ? <RotationReview/> : <InteractiveQuestLab/>;
}
function InteractiveQuestLab() {
  const [fixture, setFixture] = useState<Fixture>('standard');
  const [state, setState] = useState<GameState>();
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const [event, setEvent] = useState<GameEvent>();
  const writing = useRef(false);
  const [beats, setBeats] = useState<GameEvent[]>([]);
  useEffect(() => {
    let mounted = true;
    storage.load('normal').then(saved => {
      if(mounted&&!saved&&presetLesson){void run(()=>[questFixture(presetLesson)],presetLesson);return;}
      if (mounted && saved) { setState(saved.session.state); setFixture(saved.scenario as Fixture); }
    }).catch(e => { if (mounted) setError(String(e)); }).finally(() => { if (mounted) setBusy(false); });
    return () => { mounted = false; };
  }, []);

  async function run(operation: () => Resolution[], preset = fixture) {
    if (writing.current) return;
    writing.current = true;
    setBusy(true);
    setError('');
    try {
      const steps = operation();
      const last = steps.at(-1)!;
      if (last.error || last.state.phase === 'error') throw new Error(last.error ?? last.state.stats.resolutionError ?? 'Resolution failed');
      await storage.commit('normal', last.session, steps.map(s => s.ledgerChunk), preset);
      setBeats((Object.hasOwn(cargoFixtures, preset) || isCaravanFixture(preset)) && steps.length === 1 ? last.events.filter(e =>
        e.type === 'SPECIAL_DIE_EFFECT' || e.type === 'DICE_REROLL_STARTED') : []);
      setState(last.state); setFixture(preset);
      setEvent(last.events.find(e => e.type === 'CHAPTER_STARTED' || (last.state.phase === 'round' && e.type === 'MAP_TRANSITION')));
    } catch (e) { setError(String(e)); }
    finally { writing.current = false; setBusy(false); }
  }
  const reset = (preset: Fixture) => run(() => isHunterFixture(preset) ? hunterScenario(preset) : isCollectorFixture(preset) ? collectorScenario(preset) : isCaravanFixture(preset) ? caravanScenario(preset) : [questFixture(preset)],preset);
  const submit = (action: Action) => { if (state) void run(() => [dispatch(state, action, undefined, { questRegistry: fixtureRegistry(fixture) })]); };
  const q = state && currentQuest(state);
  const flight=state?.battleJournal?.flight;
  const [fresh,entry]=useState(false);
  const [closing,close]=useState<ReturnType<typeof resumeLesson>>();
  // A presentation session owns one mutable coordinator for the entire flight.
  const technical=new URLSearchParams(location.search).has('technical');
  const trial=useMemo(()=>state&&flight?resumeLesson(state):undefined,[technical?flight:!!flight,error]);
  const awaiting=state?.battleJournal?.awaiting;
  const ready=state&&fixture.startsWith('lesson')&&readyTrial(state);
  const content = q?.character === 'caravan' ? <CargoManifest previewLevels shipment={q.terms.requirements.map(r => ({
    kind: ({live:'Live',heavy:'Heavy',fragile:'Fragile'} as const)[r.id as 'live'|'heavy'|'fragile'],
    count: r.required, current: q.stage === 'offer' ? undefined : q.progress[r.id] ?? 0,
  } satisfies CargoManifestRow))}/> : undefined;
  const where = state && chapterPosition(state.round);
  if(state && (trial||closing) && !technical){
    const b=(trial??closing)!;
    return <AlliedStage battle={b} busy={busy} fresh={fresh} controller={flight?.controller} error={error}
      commit={owner=>{if(owner.result)close(owner);void run(()=>[saveLessonMove(state,owner)])}}
      receipt={awaiting?state.battleJournal?.receipts.at(-1):undefined}
      continueRun={()=>{if(awaiting&&!busy){close(undefined);entry(false);void run(()=>[acknowledgeBattle(cloneGameState(state),awaiting)])}}}
      restart={()=>location.reload()}/>;
  }
  return <main className="quest-lab">
    <header><a href="/character-gallery">Character gallery</a> · <a href="/cargo-dice">Cargo Dice editor</a><h1>Quest development</h1>
      <Group align="end"><Select label="Fixture" allowDeselect={false} value={fixture} data={Object.entries(fixtures).map(([value,label]) => ({value,label}))}
        onChange={v => { if (v && Object.hasOwn(fixtures,v)) void reset(v as Fixture); }} disabled={busy}/>
        <Button variant="default" disabled={busy} onClick={() => void reset(fixture)}>Reset fixture</Button></Group>
    </header>
    {error && <Text role="alert" c="red">{error}</Text>}
    {state&&trial?<AlliedPlay battle={trial} busy={busy} controller={flight?.controller} commit={()=>void run(()=>[saveLessonMove(state,trial)])}/>
    :state&&awaiting?<><h2>Trial {state.battleJournal!.receipts.at(-1)!.result.outcome} · {state.lives} Hearts</h2><Button disabled={busy} onClick={()=>void run(()=>[acknowledgeBattle(cloneGameState(state),awaiting)])}>Continue from Trial</Button></>
    :event?.type === 'CHAPTER_STARTED' ? <ChapterSplash event={event} onComplete={() => setEvent(undefined)}/>
      : event?.type === 'MAP_TRANSITION' && state ? <RunMapTransition seed={state.seed} event={event} onContinue={() => setEvent(undefined)}/>
      : fixture === 'huntSixPreview' && state && q?.hunt ? <CharacterStage id="hunter" pose="idle" line="All these… in a single Chapter?">
        <Text size="sm">Six-Pelt settlement preview · current inventory limit is five slots.</Text>
        <HuntDetails round={12} q={{...q,stage:'settlement',hunt:{...q.hunt,delivered:6}}}/>
      </CharacterStage>
      : state?.phase === 'hexer' && state.hexer.pendingEncounter ? <HexerEncounterScreen state={state} animatedDice submit={submit}/>
      : state?.phase === 'quest' && q ? <QuestEncounter state={state} key={q.id} quest={q} round={state.round} submit={submit} content={content} busy={busy}/>
      : state?.phase === 'infernoReward' && isItemSaleFixture(fixture) ? <InfernoRewardScreen board={state} inventory={state.diceInventory} busy={busy} submit={submit}/>
      : state?.phase === 'specialOffer' ? <ItemRewardScreen board={state} state={state} submit={submit} busy={busy}/>
      : state && <Stack gap="sm" className="quest-lab-stage">
        <h2>Chapter {where!.chapterNumber} · {state.phase === 'shop' ? 'Camp' : 'Round ' + where!.chapterRound}</h2>
        <Text>{state.gold} Gold{fixture.startsWith('lesson')&&' · '+state.lives+' Hearts'}</Text>
        {fixture.startsWith('lesson')&&<>
          <Text size="sm">Development only · Police stand in for the Guardian.</Text>
          <LessonReview world={state} run={state}/>
          {ready?<Group>
            <Button disabled={busy} onClick={()=>{entry(true);void run(()=>[enterLesson(state,fixture==='lessonPressure').resolution])}}>{state.battleJournal?.retry&&!state.battleJournal.retry.team?'Retry solo':'Enter allied Trial'}</Button>
          </Group>:<Group>
          {lessonAction(state,fixture)&&<Button disabled={busy} onClick={()=>submit(lessonAction(state,fixture)!)}>Next action · {lessonAction(state,fixture)!.type}</Button>}
          {state.phase==='round'&&<details><summary>Choose a playable Hand</summary><Group>
            {availableHandIds(state).map(hand=>{
              const dieIds=legalHandCombinations(state,hand)[0];
              return dieIds&&<Button key={hand} disabled={busy} onClick={()=>submit({type:'PLAY',hand,dieIds})}>Play {HANDS[hand].name}</Button>;
            })}
          </Group></details>}
          {state.phase==='round'&&q?.lesson&&state.round%6!==0&&legalHandCombinations(state,q.lesson.hand).length>0&&<Button disabled={busy} onClick={()=>void run(()=>[reviewAction(state,'free')])}>Resolve Free Play</Button>}
          </Group>}
        </>}
        {(isItemSaleFixture(fixture) || isHunterFixture(fixture)) && <ItemInventory board={state} state={state} busy={busy} submit={action => {
          if (writing.current) return false;
          const step = dispatch(state, action);
          if (step.error) return false;
          void run(() => [step]);
          return true;
        }}/>}
        {(Object.hasOwn(cargoFixtures, fixture) || ((isCaravanFixture(fixture) || isCollectorFixture(fixture)) && ['round','shop'].includes(state.phase))) && <CargoWorkbench state={state} beats={beats} busy={busy} submit={submit}/>}
        {(isHexerChapter(fixture) || isHunterFixture(fixture) || isCaravanFixture(fixture) || isCollectorFixture(fixture)) && state.phase === 'shop' && state.itemInventory.slots.some(i => i?.type === 'timeMachine') &&
          <Button onClick={() => submit({type:'ACTIVATE_ITEM',itemId:state.itemInventory.slots.find(i => i?.type === 'timeMachine')!.id})}>Use Time Machine</Button>}
        {q?.hunt?.pendingRound !== undefined && <PeltDecision state={state} quest={q} submit={submit}/>}
        {isHunterFixture(fixture) && state.phase === 'round' && <HunterWorkbench state={state} busy={busy} submit={submit}/>}
        {isHunterFixture(fixture) && state.phase === 'shop' && state.bust && <Button onClick={() => submit({type:'RETRY_ROUND'})}>Retry hunted Round</Button>}
        {q && <QuestButton state={state} quest={q} round={state.round} content={content}/>}
        {state.quests?.contracts.at(-1)?.settlement && !q && <Text>Settlement · {state.quests.contracts.at(-1)!.settlement!.outcome}</Text>}
        {isHexerChapter(fixture) && state.phase === 'round' && <Button disabled={busy} onClick={() => void run(() => advanceFixture(state,fixture,'shop'))}>Play to next Camp</Button>}
        {!ready&&<Group>{q ? <>
          {state.phase === 'round' && <Button disabled={busy} variant="default" onClick={() => void run(() => advanceFixture(state,fixture,'shop'))}>Play to next Camp</Button>}
          <Button disabled={busy} onClick={() => void run(() => advanceFixture(state,fixture,'settlement'))}>Play to settlement</Button>
        </> : !isItemSaleFixture(fixture) && <Button disabled={busy} onClick={() => void run(() => advanceFixture(state,fixture,'chapter'))}>Enter next Chapter</Button>}</Group>}
      </Stack>}
    {!state && !busy && <p>Select a fixture or reset to start at the final Camp.</p>}
  </main>;
}
