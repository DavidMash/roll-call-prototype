import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { MantineProvider } from '@mantine/core';
import { newRun } from '../game/engine';
import { Resolver } from '../game/effects';
import type { RandomSource } from '../game/types';
import { BossEncounterScreen } from './BossEncounterScreen';

const constant = (): RandomSource => ({ next: () => .2 });

describe('Boss encounter screen', () => {
  it('presents the canonical identity, rule, round, reward, and required action', () => {
    const state = newRun('boss-encounter-screen', constant(), { rulesRevision: 12 }).state;
    state.round = 2;
    new Resolver(state, constant()).openShop();
    const intro = state.shop!.encounterIntro!;
    const html = renderToStaticMarkup(<MantineProvider><BossEncounterScreen board={state} busy={false}
      submit={() => undefined} /></MantineProvider>);
    expect(html).toContain('boss-encounter-screen');
    expect(html).toContain('MINI-BOSS');
    expect(html).toContain('Round 3');
    expect(html).toContain('+15');
    expect(html).toContain('+2');
    expect(html).toContain('Explain Gold');
    expect(html).toContain('Explain Temper');
    expect(html).toContain('CONTINUE TO CAMP');
    expect(html).toContain(`data-boss="${intro.boss}"`);
  });
  it('shows a paid Treasury when preparing for a Time Machine re-clear', () => {
    const { state } = newRun('paid-treasury-preparation');
    state.round = 2;
    new Resolver(state).openShop();
    state.chapterLifecycle[1] = { specialOfferConsumed: false, treasuryPaid: true };
    const html = renderToStaticMarkup(<MantineProvider><BossEncounterScreen board={state} busy={false}
      submit={() => undefined} /></MantineProvider>);
    expect(html).toContain('Treasury reward already collected this Chapter.');
    expect(html).not.toContain('Guaranteed · +15');
  });
});
