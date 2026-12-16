import { Button, Group, Select, Stack, Text } from '@mantine/core';
import { useEffect, useState } from 'react';
import { RiveDiceProvider, RiveDieVisual, useSharedRiveDiceFile } from '../../RiveDice';
import { FaceDetailsModal, type FaceDetailsTarget } from '../../components/FaceDetailsModal';
import { ShopScreen } from '../../components/ShopScreen';
import { cargoInventory } from '../../game/cargo';
import { activeFace } from '../../game/dice';
import { availableShopStages, validateAction } from '../../game/engine';
import { HANDS, handOptions } from '../../game/hands';
import { SPECIAL_DICE } from '../../game/specialDice';
import { currentQuest } from '../../game/quests';
import type { Action, GameEvent, GameState } from '../../game/types';

export function CargoWorkbench({ state, beats, busy, submit }: {
  state: GameState; beats: GameEvent[]; busy: boolean; submit: (action: Action) => void;
}) {
  const file = useSharedRiveDiceFile();
  const [index, setIndex] = useState(0);
  const [numbers, setNumbers] = useState(false);
  const [selected, select] = useState(2);
  const [details, setDetails] = useState<FaceDetailsTarget | null>(null);
  useEffect(() => { setIndex(0); }, [beats]);
  const event = beats[index];
  useEffect(() => {
    if (!event) return;
    const timer = window.setTimeout(() => setIndex(i => i + 1), 650);
    return () => clearTimeout(timer);
  }, [event]);
  const board = event?.board ?? state;
  const die = state.diceInventory.instances[selected];
  const disabled = busy || !!event;
  const qty = cargoInventory(state.diceInventory, undefined, state.rulesRevision ?? 1);
  const clone = state.itemInventory.slots.find(item => item?.type === 'cloneMachine');
  const actionButton = (label: string, action: Action) => <Button key={label} variant="default" size="xs"
    disabled={disabled || !!validateAction(state, action)} onClick={() => submit(action)}>{label}</Button>;
  return <RiveDiceProvider riveFile={file.riveFile} status={file.status} showNumbers={numbers}>
    <Stack gap="xs">
      {currentQuest(state)?.character !== 'collector' && <Text>{qty.physicalDice} Cargo Dice · {qty.totalLevels} Cargo levels · {qty.value} Gold in Cargo components</Text>}
      <Group><Button size="xs" variant="default" onClick={() => setNumbers(!numbers)}>{numbers ? 'Show pips' : 'Show numbers'}</Button>
        <Select label="Die" value={String(selected)} data={Object.values(state.diceInventory.instances).map(d => ({ value: String(d.id),
          label: 'Die ' + d.id + ' · ' + (d.effects.map(e => SPECIAL_DICE[e.type].name).join(' + ') || 'Normal') }))} onChange={id => id !== null && select(Number(id))}/>
        {state.phase === 'shop' && clone && die && actionButton('Clone selected Die', { type: 'ACTIVATE_ITEM', itemId: clone.id, target: { kind: 'die', dieId: selected } })}</Group>
      {state.phase === 'round' && <>
        <Group gap={4}>{board.dice.map(d => <button className="cargo-lab-die" key={d.id} aria-label={'Inspect Die ' + d.id}
          onClick={() => setDetails({ dieId: d.id, face: activeFace(d).rank })}>
          <RiveDieVisual die={d} runtime={board.dieRoundState[d.id]} event={event} label={'Die ' + d.id} presentationId={'cargo-' + d.id}/>
        </button>)}</Group>
        <Text size="sm" role="status">{event?.message ?? 'Ready'} · {board.manualRerollsRemaining} Manual Rerolls</Text>
        <Group gap="xs">{actionButton('Reroll selected Die', { type: 'MANUAL_REROLL', dieIds: [selected] })}
          {handOptions(state.dice, state.consumed).flatMap(h => {
            const ids = h.combinations.find(combo => combo.includes(selected));
            return ids && !h.consumed ? [actionButton('Play ' + HANDS[h.id].name, { type: 'PLAY', dieIds: ids, hand: h.id })] : [];
          })}</Group>
        <FaceDetailsModal board={board} target={details} onClose={() => setDetails(null)} diceDisplay={numbers ? 'numerals' : 'pips'}
          busy={disabled} actionsEnabled={false} animatedDice submit={submit}/>
      </>}
      {state.phase === 'shop' && <>
        <Group>{availableShopStages(state).map(stage => actionButton(stage, { type: 'SET_SHOP_STAGE', stage }))}</Group>
        <ShopScreen board={state} inventory={state.diceInventory} event={null} busy={busy} submit={submit}
          quest={currentQuest(state)} animatedDice openFlameDetails={() => {}}/>
      </>}
    </Stack>
  </RiveDiceProvider>;
}
