import { Stack, Text } from '@mantine/core';
import type { ReactNode } from 'react';
import { ITEMS, itemSellValue } from '../game/items';
import { hunterSaleWarning } from '../game/hunter';
import type { GameState, ItemInstance } from '../game/types';
import { CurrencyAmount } from './CurrencyAmount';

export function ItemSaleReview({ item, children, state, incomingPelt }: { item: ItemInstance; state?: GameState; incomingPelt?: boolean; children?: ReactNode }) {
  const definition = ITEMS[item.type];
  return <Stack gap="xs" aria-live="polite" data-item-sale-origin={item.id}>
    <Text>Sell <strong>{definition.name}</strong> for <CurrencyAmount currency="gold" value={itemSellValue(definition)} />?</Text>
    {state && item.type === 'pelt' && <Text c="yellow" size="sm">{hunterSaleWarning(state, incomingPelt)}</Text>}
    {children}
  </Stack>;
}
