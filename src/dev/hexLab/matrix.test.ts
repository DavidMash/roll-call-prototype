import { it, expect } from 'vitest';
import fs from 'node:fs';
import { SPECIAL_DIE_TYPES, CURSED_EFFECT_TYPES, SPECIAL_DICE } from '../../game/specialDice';
import { dieSummary } from '../../game/effectDescriptions';
import { forgeCompatibilityError, previewForge } from '../../game/forge';
import { availableRanks } from '../../game/dice';
import { participantLoadout } from '../participantFixture';
import { cards, type Parts } from './catalog';
const make = (...parts: Parts[]) => participantLoadout(parts).inventory.instances;
// Editorial assessment separate from measured legality, price and physical pool.
const ratings: Record<string, string[]> = {
  jealous: [
    'bonus workout golden mirror loneWolf conjoined doubleTime basic furnace teamPlayer',
    'brittle fragileCargo diminished',
    'magic freePlay magnetic chameleon tank jumpingBean greedy pandora missingLink sustainable jackpot kingpin',
  ],
  brittle: [
    'bonus tank basic kingpin furnace doubleTime',
    'workout sustainable vintage golden jealous',
    'loneWolf hitchhiker greedy freePlay jumpingBean conjoined jackpot',
  ],
  greedy: [
    'furnace vintage golden',
    'hitchhiker jealous jumpingBean freePlay',
    'jackpot brittle sustainable',
  ],
  hollow: [
    'bonus furnace tank teamPlayer kingpin',
    'weighted pandora',
    'basic brittle golden magic mirror conjoined workout magnetic jackpot',
  ],
  pandora: [
    'diminished basic weighted tank magnetic',
    'hollow',
    'conjoined jealous magic clockwork chameleon missingLink loneWolf',
  ],
  diminished: [
    'pandora conjoined magnetic',
    'basic weighted magic clockwork brittle',
    'jumpingBean mirror missingLink jealous loneWolf tank chameleon freePlay',
  ],
};
it('enumerates the permanent component catalog and capped Fusions', () => {
  const rows = CURSED_EFFECT_TYPES.flatMap((c) =>
    SPECIAL_DIE_TYPES.map((t) => {
      const trials = [1, 2].map((n) => {
        const d = make([[c, n]], [[t, n]]);
        const error = forgeCompatibilityError(d[0], d[1]);
        if (error) return { n, error };
        const p = previewForge(d[0], d[1], 29);
        return { n, kind: p.kind, cost: String(p.cost), sale: p.sellValue, ranks: availableRanks(p.result) };
      });
      expect(trials[0].error).toBeUndefined();
      const i = ratings[c].findIndex((x) => x.split(' ').includes(t));
      const card = Object.keys(cards).find(
        (k) => c !== t && [c, t].every((v) => cards[k].parts.some(([u]) => v === u)),
      );
      return {
        curse: c,
        component: t,
        description: dieSummary(c, 1, 29),
        partner: dieSummary(t, 1, 29),
        trials,
        assessment: c === t ? 'fusion' : (['positive', 'negative', 'conditional'][i] ?? 'neutral'),
        access: SPECIAL_DICE[t].cursed
          ? 'repeat assignments'
          : t.endsWith('Cargo')
            ? 'Caravan overlap required'
            : ['blackMarket', 'bootleg','kingpin'].includes(t)
              ? 'Cartel overlap required'
              : 'shop or reward + curse',
        npc: ['vintage', 'blackMarket', 'bootleg'].includes(t)
          ? 'no resale plan'
          : i === 1
            ? 'risk'
            : card
              ? 'candidate'
              : 'situational',
        theme: card ?? 'support',
        watch:
          c === 'diminished' && t !== 'pandora'
            ? 'low pool despite short copy'
            : c === 'greedy'
              ? 'owner reserve'
              : c === 'brittle'
                ? 'one use'
                : c === 'jealous'
                  ? 'formation lock'
                  : c === 'hollow'
                    ? 'base zero'
                    : 'high ranks',
      };
    }),
  );
  expect(rows).toHaveLength(216);
  expect(rows.filter((r) => r.trials[1].error).map((r) => r.component)).toEqual(['pandora']);
  if (process.env.HEX) fs.writeFileSync('artifacts/phase-7d3e3a/matrix.json', JSON.stringify(rows, null, 2));
});
it('checks rank filtering in both Forge orders and each shortlist assembly', () => {
  for (const { parts } of Object.values(cards)) {
    const d = make(...parts.map((p) => [p]));
    const built = Object.values(d).reduce((a, b) => {
      expect(forgeCompatibilityError(a, b)).toBeNull();
      return previewForge(a, b, 29).result;
    });
    expect(availableRanks(built)).toEqual(availableRanks(make(parts)[0]));
  }
  for (const p of [cards.crown.parts, [...cards.crown.parts].reverse()])
    expect(availableRanks(make(p)[0])).toEqual([9]);
  expect(availableRanks(make(cards.twins.parts)[0])).toEqual([1]);
});
