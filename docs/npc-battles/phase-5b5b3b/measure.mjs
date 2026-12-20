// Recompute the table from accepted journals and observed DOM transitions.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const base = (process.env.OUTPUT || 'artifacts/phase-5b5b3b') + '/simulations/';
for (const scene of ['flames', 'police', 'hunter', 'formation', 'pressure', 'long']) {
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
    let coin = 0,
      transfer = 0,
      unclassified = 0;
    const banners = [];
    let opening = 0,
      banner = 0,
      slide = 0,
      select = 0,
      scoring = 0,
      other = 0;
    for (const [i, [t, stage, , seq, act, busy, moving, , , event]] of log.entries()) {
      const duration = (log[i + 1]?.[0] ?? t) - t;
      if (log[i][10]) coin += duration;
      if (log[i][11]) transfer += duration;
      if (stage === 'banner' && log[i - 1]?.[1] !== 'banner') {
        const finish = log.slice(i).find((x) => x[1] !== 'banner');
        const stress = log.slice(i).find((x) => x[0] < finish?.[0] && x[13] === 'stressed');
        if (finish) banners.push([log[i][12], finish[0] - t, stress ? stress[0] - t : null]);
      }
      if (stage === 'dialogue') continue;
      if (
        stage === 'live' &&
        !event &&
        !act &&
        moving === 'false' &&
        busy === 'false' &&
        log[i][2] === 'opponent'
      )
        unclassified += duration;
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
    if (speed !== 'Instant')
      console.log(scene, speed, JSON.stringify({ coin, transfer, unclassified, banners }));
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
