import { Button, Group, Stack, Text } from '@mantine/core';
import { useState } from 'react';
import { HandScorecard } from '../../components/HandList';
import { activeEncounterDice } from '../../game/bosses';
import { activeFace } from '../../game/dice';
import { validateAction } from '../../game/engine';
import { HANDS } from '../../game/hands';
import { emptySelection, selectBoardHand } from '../../game/selection';
import type { Action, GameState } from '../../game/types';
import { hunterPlay } from './hunterFixtures';

export function HunterWorkbench({state, busy, submit}: {state: GameState; busy: boolean; submit: (action:Action)=>void}) {
  const [selection, setSelection] = useState(emptySelection);
  const dice = activeEncounterDice(state);
  const rollFirst: Action = {type:'MANUAL_REROLL',dieIds:dice.slice(0,1).map(d=>d.id)};
  const rollAll: Action = {type:'MANUAL_REROLL',dieIds:dice.map(d=>d.id)};
  const play = selection.hand ? {type:'PLAY' as const,hand:selection.hand,dieIds:selection.dieIds} : null;
  const marked = hunterPlay(state);
  const send = (action: Action) => { setSelection(emptySelection()); submit(action); };
  return <Stack gap="xs">
    <Text>{state.prey?.captured ? 'Captured' : 'PREY'} · {state.prey?.hand ? HANDS[state.prey.hand].name : 'No eligible Hand'}</Text>
    <Text size="sm">Dice · {dice.map(d=>activeFace(d).rank).join(' · ')}</Text>
    <HandScorecard board={state} selection={selection} busy={busy} canSubmit={!!play && !validateAction(state,play)} submitPreview={null}
      onSelect={hand=>setSelection(selectBoardHand(state,selection,hand))} onSubmit={()=>{if(play)send(play);}} onAcceptDoubleOrNothing={()=>send({type:'ACCEPT_DOUBLE_OR_NOTHING'})}/>
    <Group>
      <Button disabled={busy || !marked} onClick={()=>{if(marked)send(marked);}}>Play marked Hand</Button>
      <Button disabled={busy || !!validateAction(state,rollFirst)} onClick={()=>send(rollFirst)}>Roll first Die</Button>
      <Button disabled={busy || !!validateAction(state,rollAll)} onClick={()=>send(rollAll)}>Roll available Dice</Button>
    </Group>
  </Stack>;
}
