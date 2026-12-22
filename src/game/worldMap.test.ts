import { it, expect } from 'vitest';
import { distance, geography, route, terrainFits, validRoute } from './worldMap';
import { KINGDOM_IDS } from './kingdoms';
import { newRun, dispatch } from './engine';
import { Resolver } from './effects';
import { chapterDamage } from './engulfment';
import { savePersistedRun, loadPersistedRun } from './persistence';
import { currentQuest, questCommand, liveQuestRegistry, selectChapterCharacter } from './quests';
import { fixtureAction } from '../dev/characters/questFixtures';
import { openEncounter } from './battlePersistence';
import { guardianLaunch } from '../dev/king';
import { isChapterMapTransition } from './playback';
import { grantItem } from './items';

it('bounded routes, clear corridors and disjoint successive outskirts', () => {
  const layouts = new Set<string>(),
    edges = new Set<string>();
  let defaults = 0,
    preferred = 0,
    detours = 0;
  for (const id of KINGDOM_IDS)
    for (let i = 0; i < 40; i++) {
      const seed = 'road-' + i,
        chapter = i + 1;
      const m = geography(seed, chapter, id);
      const next = geography(seed, chapter + 1, id);
      const fallback = route(seed, chapter, id, 0);
      expect(validRoute(fallback)).toBe(true);
      if (JSON.stringify(m.path) === JSON.stringify(fallback)) defaults++;
      expect(m).toEqual(geography(seed, chapter, id));
      expect(validRoute(m.path)).toBe(true);
      expect(m.path[0]).toEqual([0, 0]);
      expect(m.path[5]).toEqual([8, 8]);
      expect(m.path).not.toEqual(next.path);
      expect(m.edge).not.toBe(next.edge);
      expect(m.scenery.every((l) => terrainFits(m.path, l.at))).toBe(true);
      expect(new Set(m.path.map(String)).size).toBe(6);
      layouts.add(JSON.stringify(m.path));
      edges.add(m.edge);
      preferred += m.path.slice(1).filter((p, i) => distance(p, m.path[i]) <= 4).length;
      if (m.path.slice(1).some(([x, y], i) => x < m.path[i][0] || y < m.path[i][1])) detours++;
    }
  console.log({ layouts: layouts.size, edges: edges.size, defaults, preferred, detours });
  expect(layouts.size).toBeGreaterThan(240);
  expect(edges.size).toBe(7);
  expect(preferred).toBeGreaterThan(1050);
  expect(
    validRoute([
      [0, 0],
      [3, 3],
      [0, 3],
      [3, 0],
      [6, 4],
      [8, 8],
    ]),
  ).toBe(false);
  expect(
    validRoute([
      [0, 0],
      [4, 0],
      [2, 0],
      [4, 3],
      [6, 6],
      [8, 8],
    ]),
  ).toBe(false);
});

it('only v20 removes the empty opportunity while preserving eligible selections and RNG', () => {
  const s = newRun('availability', undefined, { rulesRevision: 20 }).state;
  const registry = liveQuestRegistry(20);
  expect(selectChapterCharacter(s, 1, registry)).toBeUndefined();
  expect(selectChapterCharacter(s, 2, {})).toBeUndefined();
  let empty = 0;
  for (let i = 0; i < 45; i++) {
    const run = { ...s, round: 7, seed: 'favor-' + i, quests: undefined };
    const rng = structuredClone(run.randomState);
    const old = selectChapterCharacter({ ...run, rulesRevision: 19 }, 2, registry);
    const chosen = selectChapterCharacter(run, 2, registry);
    expect(chosen).toBeTruthy();
    if (old) expect(chosen).toBe(old);
    else empty++;
    expect(selectChapterCharacter(run, 2, registry)).toBeUndefined();
    expect(run.randomState).toEqual(rng);
  }
  expect(empty).toBeGreaterThan(0);
});

it('fresh campaign visits six stops, no Camp transitions, no RNG drift, same geography on rewind', () => {
  let r = newRun('clock-22', undefined, { rulesRevision: 20 });
  let prior = newRun('clock-22', undefined, { rulesRevision: 19 });
  const travel: string[] = [];
  const map = () => geography(r.state.seed, 1, r.state.chapterPlans[1]!.kingdom!);
  const first = map();
  for (let i = 0; i < 125; i++) {
    travel.push(...r.events.filter(isChapterMapTransition).map((e) => e.toNode!));
    expect(map()).toEqual(first);
    expect(r.state.randomState).toEqual(prior.state.randomState);
    expect(r.state.dice).toEqual(prior.state.dice);
    expect(r.state.score).toBe(prior.state.score);
    const a = fixtureAction(r.state)!;
    if (r.state.round === 5 && a.type === 'NEXT_ROUND') break;
    r = dispatch(r.state, a);
    prior = dispatch(prior.state, a);
    expect(r.error ?? prior.error).toBeFalsy();
  }
  const s = r.state;
  const item = grantItem(s, 'timeMachine');
  const rewound = dispatch(s, { type: 'ACTIVATE_ITEM', itemId: item.id });
  expect(rewound.error).toBeFalsy();
  expect(rewound.state.round).toBe(1);
  expect(geography(s.seed, 1, rewound.state.chapterPlans[1]!.kingdom!)).toEqual(first);
  const battle = openEncounter(s, guardianLaunch(s)).battle;
  travel.push(
    ...battle.events
      .flatMap((r) => r.events)
      .filter(isChapterMapTransition)
      .map((e) => e.toNode!),
  );
  expect(travel).toEqual(['round:1', 'round:2', 'boss:3', 'round:4', 'round:5', 'boss:6']);
});

it('decline consumes contact, real Inferno scoring marks one site, reload retains it and rewind undoes it', () => {
  const s = newRun('road-10', undefined, { rulesRevision: 20 }).state;
  s.round = 7;
  s.infernoMultiplier = 20n;
  const device = grantItem(s, 'timeMachine');
  const resolver = new Resolver(s);
  resolver.startChapterRound();
  const original = geography(s.seed, 2, s.chapterPlans[2]!.kingdom!);
  const q = currentQuest(s)!;
  expect(q.stage).toBe('encounter');
  expect(resolver.events.some(isChapterMapTransition)).toBe(false);
  const offer = dispatch(s, questCommand(q, 'SHOW_QUEST_OFFER'));
  let r = dispatch(offer.state, questCommand(offer.state.quests!.contracts.at(-1)!, 'DECLINE_QUEST'));
  expect(r.error).toBeFalsy();
  expect(r.events.filter(isChapterMapTransition)).toHaveLength(1);
  expect(selectChapterCharacter(r.state, 2, liveQuestRegistry(20))).toBeUndefined();
  for (let i = 0; i < 25 && r.state.phase !== 'shop'; i++) {
    r = dispatch(r.state, fixtureAction(r.state)!);
    expect(r.error).toBeFalsy();
    expect(r.events.filter(isChapterMapTransition)).toHaveLength(0);
  }
  expect(r.state.phase).toBe('shop');
  expect(chapterDamage(r.state, 2)).toEqual([3, 0, 0, 0, 0, 0]);
  let data = '';
  const storage = {
    getItem: () => data,
    setItem: (_: string, v: string) => {
      data = v;
    },
  };
  expect(savePersistedRun(storage, r.state)).toBe(true);
  const restored = loadPersistedRun(storage, s.seed)!;
  expect(chapterDamage(restored, 2)).toEqual([3, 0, 0, 0, 0, 0]);
  const back = dispatch(restored, { type: 'ACTIVATE_ITEM', itemId: device.id });
  expect(back.error).toBeFalsy();
  expect(chapterDamage(back.state, 2)).toEqual([0, 0, 0, 0, 0, 0]);
  expect(currentQuest(back.state)?.character).toEqual(q.character);
  expect(geography(back.state.seed, 2, back.state.chapterPlans[2]!.kingdom!)).toEqual(original);
});
