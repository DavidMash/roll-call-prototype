import { MantineProvider } from '@mantine/core';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { newRun } from '../game/engine';
import { grantItem, increaseItemCapacity, ITEMS, ITEM_TYPES } from '../game/items';
import type { ItemActiveState, ItemType } from '../game/types';
import { ItemIcon, ITEM_ICON_COMPONENTS } from './ItemIcon';
import { activeItemStatus, ItemInventory } from './ItemInventory';

describe('player-facing item inventory', () => {
  it('has one centralized hardcoded vector icon for every item and no emoji fallback', () => {
    expect(Object.keys(ITEM_ICON_COMPONENTS).sort()).toEqual([...ITEM_TYPES, 'pelt', 'hexerLure', 'infernoLure'].sort());
    const html = renderToStaticMarkup(<>{ITEM_TYPES.map(type => <ItemIcon key={type} type={type} />)}</>);
    expect(html.match(/<svg/g)).toHaveLength(20);
    expect(renderToStaticMarkup(<ItemIcon type="pelt"/>)).toContain('data-item-icon="pelt"');
    expect(html).not.toMatch(/[🔥💣💀🪵🔋]/u);
  });

  it('renders fixed empty, held, and active header slots at capacities three through five', () => {
    const state = newRun('item-header-unit').state;
    const held = grantItem(state, 'batteryPack');
    const active = grantItem(state, 'lifeInsurance');
    active.state = 'active'; active.active = { kind: 'lifeInsurance' };
    for (const capacity of [3, 4, 5]) {
      while (state.itemInventory.capacity < capacity) increaseItemCapacity(state);
      const html = renderToStaticMarkup(<MantineProvider><ItemInventory board={state} state={state}
        busy={false} submit={() => true} /></MantineProvider>);
      expect(html.match(/data-testid="item-slot-/g)).toHaveLength(capacity);
      expect(html).toContain(`Item slot 1: ${ITEMS[held.type].name}`);
      expect(html).toContain('data-item-state="active"');
      expect(html).toContain('data-item-state="empty"');
      expect(html).toContain('data-testid="item-inventory-mobile"');
      expect(html).not.toContain('mobile-item-indicator overflow');
    }
    grantItem(state, 'cherryBomb');
    grantItem(state, 'growthHormone');
    const overflowHtml = renderToStaticMarkup(<MantineProvider><ItemInventory board={state} state={state}
      busy={false} submit={() => true} /></MantineProvider>);
    expect(overflowHtml).toContain('mobile-item-indicator overflow');
  });

  it('provides contextual, non-probability active status for every continuing item', () => {
    const state = newRun('item-active-copy').state;
    state.roundPlayCount = 9;
    const cases: Array<[ItemType, ItemActiveState, RegExp]> = [
      ['littleInferno', { kind: 'littleInferno', hand: 'pair', factor: 5 }, /Pair.*×5 XMULT/],
      ['lifeInsurance', { kind: 'lifeInsurance' }, /90 Gold/],
      ['hotIron', { kind: 'hotIron' }, /Next Hand · \+25 Temper if it wins the Round/],
      ['discountCard', { kind: 'discountCard', shopVisitId: 1 }, /50% less/],
      ['andresHammer', { kind: 'andresHammer' }, /next successful Forge/],
      ['infernoLure', { kind: 'infernoLure', factor: 1.65 }, /perceived power ×1.65/],
      ['hexerLure', { kind: 'hexerLure', simulatedRounds: 5 }, /5 Rounds/],
    ];
    for (const [type, active, expected] of cases) {
      const item = { id: 1, type, state: 'active' as const, active };
      const status = activeItemStatus(state, item);
      expect(status, type).toMatch(expected);
      if (type === 'hexerLure') expect(status).not.toMatch(/%|probability|basis/i);
    }
  });
});
