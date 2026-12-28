import fs from 'node:fs';
import { expect, it } from 'vitest';
import { adjustedFavor } from '../../game/relationships';
import { chapterCharacters, type ChapterCharacter } from '../../game/characters';
import { questRandom, questRarityWeights, liveQuestRegistry } from '../../game/quests';
import { addressedRng } from '../../game/rng';
// Eligibility envelope. Keep teaching and all other unlocked assignments available.
it('estimates first retaliation on matched road schedules', () => {
  const counts: Record<string, number> = {};
  const presenters = Object.keys(liveQuestRegistry(29)) as ChapterCharacter[];
  expect(presenters).toHaveLength(6);
  const n = process.env.HEX ? 2000 : 24;
  for (let i = 0; i < n; i++) {
    const seed = 'road-ash-' + i;
    let previous: ChapterCharacter | undefined;
    const paths = [0, 0.25, 0.5, 1].map((p) => ({ p, f: 0, seen: false }));
    for (let ch = 3; ch <= 20; ch++) {
      const pool = presenters.filter((id) => chapterCharacters[id].chapter <= ch);
      const w = (id: ChapterCharacter) => questRarityWeights[chapterCharacters[id].rarity];
      function pick(u: number) {
        let ticket = u * pool.reduce((s, id) => s + w(id), 0);
        return pool.find((id) => (ticket -= w(id)) < 0)!;
      }
      let id: ChapterCharacter = pick(questRandom(seed, ch, 'character').next());
      if (id === previous) {
        pool.splice(pool.indexOf(id), 1);
        id = pick(questRandom(seed, ch, 'reserve', 1).next());
      }
      previous = id;
      const leg =
        [0.6, 0.75, 1].findIndex((p, k) => addressedRng(seed, 'study.arrival', ch, k + 1).next() < p) + 1;
      const inc = (key: string) => (counts[key] = (counts[key] ?? 0) + 1);
      inc('leg' + leg);
      inc(id);
      for (const s of paths) {
        if (id === 'hexer') {
          const fail = questRandom(seed, ch, 'remove').next() < s.p;
          s.f = adjustedFavor(s.f, fail ? -1 : 1);
          if (fail && questRandom(seed, ch, 'revenge').next() < (s.f === -3 ? 0.5 : s.f === -2 ? 0.25 : 0))
            s.seen = true;
        }
        if (s.seen) inc(s.p + '@' + ch);
      }
    }
  }
  expect(counts['1@4']).toBeUndefined();
  expect(counts['0@20']).toBeUndefined();
  if (process.env.HEX)
    fs.writeFileSync('artifacts/phase-7d3e3a/favor.json', JSON.stringify({ n, counts }, null, 2));
}, 60000);
