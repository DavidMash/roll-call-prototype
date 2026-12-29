import {palette,resolve} from './infernoPalette';
import {firstGift} from '../game/campProgress';
import { Button, Stack, Text } from '@mantine/core';
import { IconFlame } from '@tabler/icons-react';
import { useState } from 'react';
import { FLAMES } from '../game/flames';
import { infernoStory } from '../game/infernoStory';
import type { Action, GameState } from '../game/types';
import { EncounterIntro } from './characters/EncounterIntro';
import { InfernoEyes } from './EncounterEyes';
import { FlameInvestment } from './FlameInvestment';
import type { FlameDetailsTarget } from './FlameDetailsModal';
import { useCurrencyController, useCurrencyPlaybackActive, usePendingSpendPresentation } from './CurrencyTransfers';

function VisitEntrance({run,instant,done}:{run:GameState;instant?:boolean;done:()=>void}) {
  const [story] = useState(()=>infernoStory(run));
  const [rewound,setRewound] = useState(!!run.infernoVisit?.timeTravelled);
  const fire = <IconFlame color={palette(resolve(String(run.engulfmentLevel)),0)[2]} aria-hidden size={68} stroke={1.4}/>;
  if (rewound) return <EncounterIntro key="rewind" narration name="" accent="#ffb15c" artwork={fire}
    line="Messing with time can be a powerful thing..." subtitle="Let's see how powerful those flames of yours are."
    instant={instant} done={()=>setRewound(false)}/>;
  const anonymous = story.stage==='discovery'||story.stage==='temptation';
  return <EncounterIntro key={story.stage} narration={anonymous} name={anonymous?'':'THE INFERNO'}
    accent="#ff9944" artwork={anonymous ? fire : <InfernoEyes pose="watching"/>}
    line={story.line} subtitle={story.second} instant={instant} done={done}/>;
}

export function ChapterInferno({board,busy,submit,instant,openFlameDetails}:{
  board:GameState; busy:boolean; submit:(a:Action)=>void; instant?:boolean;
  openFlameDetails?:(target:FlameDetailsTarget)=>void;
}) {
  const transfers = useCurrencyController();
  const pending = usePendingSpendPresentation();
  const transferring = useCurrencyPlaybackActive();
  if (pending?.actionType==='STOKE_FLAME' && pending.before.infernoVisit?.stage==='invest') {
    board = pending.before;
    busy = true;
  }
  const visit = board.infernoVisit!;
  const flame = board.flameSlots.find(f=>f?.instanceId===visit.flameInstanceId);
  function advance() {
    const {chapter,stage} = visit;
    if (!busy && (stage==='intro'||stage==='invest'||stage==='closing'))
      submit({type:'ADVANCE_INFERNO_VISIT',chapter,stage});
  }
  return <Stack className="chapter-inferno" data-stage={visit.stage} align="center" gap="sm" data-testid="chapter-inferno">
    {visit.stage==='intro' && !busy && <VisitEntrance run={board} instant={instant} done={advance}/>}
    {visit.stage==='invest' && <>
      <FlameInvestment board={board} busy={busy} submit={submit} openFlameDetails={openFlameDetails}/>
      {pending?.actionType==='STOKE_FLAME'
        ? <Button variant="default" onClick={()=>transfers?.cancelAndSnapCommitted()}>Skip</Button>
        : <Button disabled={busy} variant="default" onClick={advance}>{firstGift(board)?"FINISH INVESTING":"Not now"}</Button>}
    </>}
    {visit.stage==='closing' && <>
      <IconFlame aria-hidden size={56} color="#ff9944"/>
      {flame && <Text aria-live="polite" data-testid={'fire-keeping-flame-'+flame.instanceId}>
        {FLAMES[flame.type].name} · {flame.investedGold}G invested{flame.stage==='bonfire' && ' · Bonfire · +10 Temper'} · {board.gold}G remaining
      </Text>}
      <Button autoFocus disabled={busy||transferring} onClick={advance}>{(board.rulesRevision ?? 1) >= 26?'Continue to Camp':'Next Chapter'}</Button>
    </>}
  </Stack>;
}
