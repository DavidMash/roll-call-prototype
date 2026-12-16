import { SimpleGrid, Paper, Stack, Text, Button } from '@mantine/core';
import { ITEMS, itemSellValue } from '../game/items';
import { diceRarityClassName } from '../game/rarity';
import type { Board } from '../game/types';
import { CurrencyAmount } from './CurrencyAmount';
import { ItemIcon } from './ItemIcon';

export function ItemSaleOptions({board, selling, busy, replacementItemId, setReplacementItemId}: {
  board: Board; selling: boolean; busy: boolean; replacementItemId: number | null; setReplacementItemId: (id: number) => void;
}) {
  return <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="sm">
          {board.itemInventory.slots.map((item, index) => item && <Paper key={item.id} withBorder p="sm"
            className={`${diceRarityClassName(ITEMS[item.type].rarity)} ${replacementItemId === item.id ? 'selected' : ''}`}>
            <Stack gap="xs" className={selling ? 'item-sale-option' : undefined}>
              <Text fw={800}><ItemIcon type={item.type} size={18} className="item-offer-inline-icon" /> {index + 1}. {ITEMS[item.type].name}</Text>
              <Text size="xs" c="dimmed">{item.state === 'active' ? 'ACTIVE · protected' : selling
                ? <>Sell value · <CurrencyAmount currency="gold" value={itemSellValue(ITEMS[item.type])} /></>
                : 'Held · will be permanently lost'}</Text>
              <Button size="xs" variant={replacementItemId === item.id ? 'filled' : 'light'}
                aria-pressed={replacementItemId === item.id} disabled={busy || item.state === 'active'} onClick={() => setReplacementItemId(item.id)}>
                {item.state === 'active' ? 'ACTIVE' : replacementItemId === item.id ? 'SELECTED' : selling ? 'SELECT TO SELL' : 'SELECT TO REPLACE'}
              </Button>
            </Stack>
          </Paper>)}
        </SimpleGrid>;
}
