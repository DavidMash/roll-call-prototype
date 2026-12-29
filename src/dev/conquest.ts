import { departure } from './departure';
import { fireTrail } from '../components/fireTrail';
import { guardian, KINGDOM_IDS } from '../game/kingdoms';
import { outskirts } from '../game/worldMap';
import { HANDS } from '../game/hands';
import { BADGES_BY_KEY } from '../achievements/catalog';
import { TREASURIES, treasuryForChapter } from '../game/treasuries';

export const presets = {
  first: {
    chapter: 1,
    kingdom: 'clockwork',
    bands: '000000',
    count: 0,
    hand: 'fourKind',
    score: '216',
    gold: 42,
  },
  debut: {
    chapter: 1,
    kingdom: 'clockwork',
    bands: '000000',
    count: 1,
    hand: 'fourKind',
    score: '216',
    gold: 42,
  },
  peace: { bands: '000000' },
  light: { chapter: 3, bands: '100000' },
  middle: { bands: '122120' },
  eruption: { bands: '000233' },
  severe: { bands: '333230' },
  infernal: { bands: '333333', chapter: 16 },
  ignition: { chapter: 11, bands: '000003' },
  intact: { bands: '333330', castle: 0 },
  badges: { count: 5 },
  many: { count: 16 },
  extreme: { chapter: 100, score: '925168751994038478301817254631929340771', gold: 9834120, hand: 'ones' },
  long: { kingdom: 'vassalized', count: 3 },
  village: { edge: 'Village' },
  rocks: { edge: 'Rocky wilderness' },
  woods: { edge: 'Woodland' },
  r5c5: { chapter: 5, seed: 'roll-1ch0wml-yoi6c9', kingdom: 'feudal', bands: '333333' },
  r5c16: { chapter: 16, seed: 'roll-1ch0wml-yoi6c9', kingdom: 'draconian', bands: '333333' },
};
export const publicBadges = [...BADGES_BY_KEY.values()].filter(
  (b) => !b.secret && !['dailyWins', 'dailyPercentile', 'scenarios'].includes(b.metric),
);
export const beats = {
  King: 0,
  Map: 1150,
  Resolution: 1700,
  Raise: 2100,
  Unfurl: 2530,
  Reflection: 3100,
  Dim: 3910,
  Title: 4280,
  Kingdom: 4610,
  Highlights: 4920,
  Ready: 5350,
};
export const pacing = { Quick: 0.76, Standard: 1, Atmospheric: 1.29 };
export function progress(t: number, start: number, length: number) {
  const x = Math.max(0, Math.min(1, (t - start) / length));
  return x * x * (3 - 2 * x);
}
export function fixture(q: URLSearchParams) {
  const preset = Object.keys(presets).find((k) => k === q.get('preset')) as keyof typeof presets | undefined;
  const key = preset ?? 'middle';
  const base: Record<string, string | number> = presets[key];
  const historical = key.startsWith('r5');
  const get = (k: string, def = '') =>
    String(
      (historical && ['chapter', 'kingdom', 'seed', 'bands', 'edge', 'castle', 'guardian'].includes(k)
        ? null
        : q.get(k)) ??
        base[k] ??
        def,
    );
  const num = (k: string, d: number, max: number) =>
    Math.max(0, Math.min(max, Math.floor(Number(get(k, String(d))) || 0)));
  const chapter = num('chapter', 8, 10000) || 1,
    seed = get('seed', 'lantern-8');
  const id = KINGDOM_IDS.find((k) => k === get('kingdom')) ?? 'clockwork';
  const edge = outskirts.find((k) => k === get('edge'));
  const view = departure(seed, chapter, id, edge);
  const bank = TREASURIES[treasuryForChapter(seed, chapter, 30)];
  const pattern = get('bands', '122120');
  const bands = view.map.path.map((_, i) =>
    i && chapter > 1 && /[0-3]/.test(pattern[i - 1]) ? Number(pattern[i - 1]) : 0,
  );
  if (chapter > 1 && get('guardian')) bands[6] = num('guardian', 0, 3);
  const initial = fireTrail(view.map, bands, 6, 'B', false);
  const final = fireTrail(view.map, bands, 6, 'B', true);
  if (chapter > 1 && get('castle')) final.castle = num('castle', 0, 3);
  const hand =
    Object.values(HANDS).find((h) => h === HANDS[get('hand', 'largeStraight') as keyof typeof HANDS]) ??
    HANDS.largeStraight;
  const choice = get('badges').split(',');
  const priority = [...choice, 'chapter-' + chapter, 'hand-25', 'score-1m', 'its-alive', 'five-bonfires'];
  const badges = [...publicBadges]
    .sort(
      (a, b) =>
        (priority.includes(a.key) ? priority.indexOf(a.key) : 99) -
        (priority.includes(b.key) ? priority.indexOf(b.key) : 99),
    )
    .slice(0, num('count', 2, publicBadges.length));
  const exact = (k: string, d: string) => BigInt(get(k, d).match(/^\d{1,512}$/)?.[0] ?? d);
  return {
    view,
    bank,
    id,
    g: guardian(id),
    chapter,
    seed,
    bands,
    initial,
    final,
    hand: hand.name,
    score: exact('score', '18400000'),
    gold: exact('gold', '347'),
    badges,
    key,
    historical,
  };
}
export type Scene = Omit<ReturnType<typeof fixture>, 'gold' | 'historical' | 'key'> & { gold?: bigint; wanderer?: boolean };

export function reviewOverlay(key: string): Partial<Scene> | undefined {
  const count = Number(key.match(/^badges(\d+)$/)?.[1] ?? 0);
  if (key === 'guardian' || key === 'acknowledged')
    return { badges: publicBadges.filter((b) => b.key === 'chapter-1') };
  if (count || key === 'extreme') return { badges: publicBadges.slice(0, count || 16) };
}
