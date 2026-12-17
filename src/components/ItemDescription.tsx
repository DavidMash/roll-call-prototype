import { Text } from '@mantine/core';
import { ITEMS, itemDescription, batteryPackRestriction } from '../game/items';
import { linkTerms } from '../game/linkedCopy';
import { text } from '../game/richText';
import type { Board, ItemType } from '../game/types';
import { RichDescription } from './RichDescription';

export function ItemDescription({ type, board, showPrerequisite = true }: {
  type: ItemType; board?: Board; showPrerequisite?: boolean;
}) {
  const condition = board && type === 'batteryPack' && showPrerequisite ? batteryPackRestriction(board) : null;
  return <div className="item-canonical-description">
    <RichDescription copy={linkTerms([text(board ? itemDescription(type, board) : ITEMS[type].description)], ['hand', 'round', 'xMult', 'charge', 'capacity',
      'scorecard', 'manualReroll', 'diceEffect', 'life', 'roundTarget', 'interest', 'gold', 'temper', 'bust',
      'shop', 'forge', 'inferno', 'stoke', 'ember', 'treasury'])} />
    {condition && <Text size="sm" mt={4} fw={650}><RichDescription copy={linkTerms([text(condition)], ['stoke', 'flame'])} /></Text>}
  </div>;
}
