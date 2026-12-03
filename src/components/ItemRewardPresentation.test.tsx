import { MantineProvider } from '@mantine/core';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { dispatch, newRun } from '../game/engine';
import { Resolver } from '../game/effects';
import { availableHandIds } from '../game/hands';
import { grantItem } from '../game/items';
import type { RandomSource } from '../game/types';
import { BustScreen } from './BustScreen';
import { RoundSummaryScreen } from './RoundSummaryScreen';

const constant = (value = .1): RandomSource => ({ next: () => value });

describe('item reward presentation', () => {
  it('renders one consolidated named Hot Iron Temper row', () => {
    let state = newRun('hot-iron-summary-ui', constant()).state;
    state.target = 1n; state.stats.rounds.at(-1)!.target = 1n; state.dice[0].value = 1;
    for (let index = 0; index < 2; index++) {
      const item = grantItem(state, 'hotIron');
      state = dispatch(state, { type: 'ACTIVATE_ITEM', itemId: item.id }, constant()).state;
    }
    state = dispatch(state, { type: 'PLAY', hand: 'ones', dieIds: [0] }, constant()).state;
    const html = renderToStaticMarkup(<MantineProvider><RoundSummaryScreen board={state}
      busy={false} submit={() => undefined} /></MantineProvider>);
    expect(html).toContain('Hot Iron ×2');
    expect(html).toContain('data-testid="summary-temper-earned"');
    expect((html.match(/Hot Iron/g) ?? [])).toHaveLength(1);
  });

  it('renders the restored Bust with a named Life Insurance Gold row and Hand count', () => {
    let state = newRun('life-insurance-bust-ui', constant()).state;
    const item = grantItem(state, 'lifeInsurance');
    state = dispatch(state, { type: 'ACTIVATE_ITEM', itemId: item.id }, constant()).state;
    state.roundPlayCount = 7;
    state.consumed = [...availableHandIds(state)];
    state.scorecardCycleConsumed = [...state.consumed];
    state.manualRerollsRemaining = 0;
    new Resolver(state, constant(.99)).evaluate();
    const html = renderToStaticMarkup(<MantineProvider><BustScreen board={state} /></MantineProvider>);
    expect(html).toContain('data-testid="bust-life-insurance"');
    expect(html).toContain('Life Insurance');
    expect(html).toContain('7 committed Hands');
    expect(html).toContain('70');
  });
});
