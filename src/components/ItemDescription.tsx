import { useEffect, useState } from 'react';
import { Modal, Text } from '@mantine/core';
import { ITEMS, itemEffect, itemUseInstruction, itemDescription, batteryPackRestriction } from '../game/items';
import { linkTerms } from '../game/linkedCopy';
import { text } from '../game/richText';
import type { Board, ItemType } from '../game/types';
import { RichDescription } from './RichDescription';

export function ItemDescription({ type, board, mode="card", status, onInspectChange, showPrerequisite = true }: {
  type: ItemType; onInspectChange?: (open: boolean) => void; status?: string; mode?: 'card'|'short'|'full'; board?: Board; showPrerequisite?: boolean;
}) {
  const [open,setOpen]=useState(false);
  useEffect(() => {
    if (!open || !onInspectChange) return;
    onInspectChange(true);
    return () => onInspectChange(false);
  }, [open, onInspectChange]);
  if(board && mode!=='full') return <div className="item-canonical-description">
    {itemEffect(type,board)}
    {mode==='card' && <> <button type="button" className="item-read-more" aria-label={'Inspect '+ITEMS[type].name} onClick={()=>setOpen(true)}>Info</button>
      <Modal opened={open} onClose={()=>setOpen(false)} title={ITEMS[type].name} centered>
        <ItemDescription type={type} board={board} mode="full" showPrerequisite={showPrerequisite}/>
        <Text size="sm" mt="xs">{itemUseInstruction(type,board.rulesRevision??1)}</Text>
        {status && <Text size="sm" fw={700}>{status}</Text>}
      </Modal></>}
  </div>;
  const condition = board && type === 'batteryPack' && showPrerequisite ? batteryPackRestriction(board) : null;
  return <div className="item-canonical-description">
    <RichDescription copy={linkTerms([text(board ? itemDescription(type, board) : ITEMS[type].description)], ['hand', 'round', 'xMult', 'charge', 'capacity',
      'scorecard', 'manualReroll', 'diceEffect', 'life', 'roundTarget', 'interest', 'gold', 'temper', 'bust',
      'shop', 'forge', 'inferno', 'stoke', 'ember', 'treasury'])} />
    {condition && <Text size="sm" mt={4} fw={650}><RichDescription copy={linkTerms([text(condition)], ['stoke', 'flame'])} /></Text>}
  </div>;
}
