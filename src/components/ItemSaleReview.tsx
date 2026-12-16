import { Stack, Text } from '@mantine/core';
import type { ReactNode } from 'react';
import { ITEMS, itemSellValue } from '../game/items';
import type { ItemInstance } from '../game/types';
import { CurrencyAmount } from './CurrencyAmount';

export function ItemSaleReview({ item, children }: { item: ItemInstance; children?: ReactNode }) {
  const definition = ITEMS[item.type];
  return <Stack gap="xs" aria-live="polite" data-item-sale-origin={item.id}>
    <Text>Sell <strong>{definition.name}</strong> for <CurrencyAmount currency="gold" value={itemSellValue(definition)} />?</Text>
    {children}
  </Stack>;
}
