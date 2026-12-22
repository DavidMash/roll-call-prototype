import {useState} from 'react';
import {ChapterInferno} from '../../components/ChapterInferno';
import {InfernoMeterScreen} from '../../components/InfernoMeterScreen';
import {InfernoEvaluationScreen} from '../../components/InfernoEvaluationScreen';
import {InfernoRewardScreen} from '../../components/InfernoRewardScreen';
import {FlameSelectionScreen} from '../../components/FlameSelectionScreen';
import {FlameDetailsModal,type FlameDetailsTarget} from '../../components/FlameDetailsModal';
import {dispatch} from '../../game/engine';
import type {Action} from '../../game/types';
import { ShopScreen } from '../../components/ShopScreen';
import { QuestEncounter } from '../../components/characters/QuestEncounter';
import { ItemRewardScreen } from '../../components/ItemRewardScreen';
import { currentQuest } from '../../game/quests';
import {openInfernoFixture,infernoScenes} from './fixture';

import PowerReview from './PowerReview';

export default function InfernoLab(){
 const tier=new URLSearchParams(location.search).get('powers');
 if(tier && /^[0-5]$/.test(tier)) return <PowerReview tier={Number(tier)}/>;
 return <VisitReview/>;
}
function VisitReview(){
 const scene=new URLSearchParams(location.search).get('scene')??'first';
 const [state,setState]=useState(()=>openInfernoFixture(scene));
 const [selected,setSelected]=useState<number|null>(null);
 const [target,setTarget]=useState<FlameDetailsTarget|null>(null);
 const [error,setError]=useState('');
 function submit(action:Action){
   const result=dispatch(state,state.infernoVisit?{...action,infernoActionId:state.nextActionId}:action);
   setError(result.error??'');setState(result.state);
 }
 return <main style={{maxWidth:960,margin:'auto',padding:10,overflowY:'auto',height:'100dvh'}}>
 <form><label>Encounter <select name="scene" defaultValue={scene}>{infernoScenes.map(s=><option key={s}>{s}</option>)}</select></label> <button>Restart</button></form>
 {error && <p role="alert">{error}</p>}
 {scene==='rewind' && state.phase==='shop' && <button onClick={()=>{
   const item=state.itemInventory.slots.find(i=>i?.type==='timeMachine');
   if(item) submit({type:'ACTIVATE_ITEM',itemId:item.id});
 }}>Use Time Machine</button>}
 {state.phase==='quest' && currentQuest(state) ? <QuestEncounter state={state} quest={currentQuest(state)!} round={state.round} submit={submit}/> :
 state.phase==='specialOffer' ? <ItemRewardScreen board={state} state={state} busy={false} submit={submit}/> :
 state.phase==='shop' ? <ShopScreen board={state} inventory={state.diceInventory} event={null} busy={false} submit={submit} openFlameDetails={setTarget}/> :
 state.phase==='infernoVisit' ? <ChapterInferno key={state.infernoVisit!.stage} board={state} busy={false} submit={submit}/> :
 state.phase==='infernoMeter' ? <InfernoMeterScreen board={state} submit={submit}/> :
 state.phase==='inferno' ? <InfernoEvaluationScreen board={state} inventory={state.diceInventory} submit={submit}/> :
 state.phase==='infernoReward' ? <InfernoRewardScreen board={state} inventory={state.diceInventory} busy={false} submit={submit}/> :
 state.phase==='flameSelection' ? <FlameSelectionScreen board={state} event={null} busy={false} selectedOffer={selected} setSelectedOffer={setSelected} submit={submit} skip={()=>{}} openFlameDetails={setTarget}/> :
 <h1>Chapter {Math.ceil(state.round/6)} · Round {state.round}</h1>}
 <FlameDetailsModal board={state} target={target} busy={false} actionsEnabled={false} submit={submit} onClose={()=>setTarget(null)}/>
 </main>;
}