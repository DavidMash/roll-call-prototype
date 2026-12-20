// Recompute the table from accepted journals and observed DOM transitions.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const base = 'artifacts/phase-5b5b3/simulations/';
for (const scene of ['police', 'hunter', 'formation', 'pressure', 'long']) {
  let expected;
  for (const speed of ['Standard', 'Accelerated', 'Instant']) {
    const { log, commands, final, score, npc } = JSON.parse(
      await readFile(base + scene + '-' + speed + '.json', 'utf8'),
    );
    const match = { commands, final, score };
    expected ??= match;
    assert.deepEqual(match, expected);
    const enemy = commands.filter((c) => c.participantId === 'opponent');
    assert.equal(npc.length, enemy.length);
    let opening = 0,
      banner = 0,
      slide = 0,
      select = 0,
      scoring = 0,
      other = 0;
    for (const [i, [t, stage, , seq, act, busy, moving, , , event]] of log.entries()) {
      const duration = (log[i + 1]?.[0] ?? t) - t;
      if (stage === 'dialogue') continue;
      if (stage === 'banner') banner += duration;
      else if (!['live', 'dialogue'].includes(stage)) opening += duration;
      else if (act) select += duration;
      else if (event || (busy === 'true' && moving === 'false')) {
        if (commands[Number(seq) - 1]?.action.type === 'PLAY') scoring += duration;
        else other += duration;
      }
      if (moving === 'true') slide += duration;
    }
    const total = log.at(-1)[0] - log[0][0];
    console.log(
      '| ' +
        [
          scene,
          speed,
          commands.length,
          new Set(enemy.map((x) => x.turn)).size,
          Math.round(npc.reduce((s, d) => s + d.latencyMs, 0)),
          opening,
          banner,
          slide,
          select,
          scoring,
          other,
          total,
        ].join(' | ') +
        ' |',
    );
  }
}
