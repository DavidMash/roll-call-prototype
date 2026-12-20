import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const dir = process.env.OUTPUT || 'artifacts/phase-5b5b3b';
for (const folder of ['recordings', 'screenshots', 'simulations'])
  await mkdir(dir + '/' + folder, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const cases = {
  flames: 'character=Police&build=flames&level=1&zone=10',
  police: 'character=Police&level=1&zone=10',
  hunter: 'character=Hunter&zone=1',
  formation: 'character=Enforcer&first=opponent&seed=lab86&zone=25',
  pressure: 'preset=Counterattack&npc=Hunter&zone=4',
  long: 'character=Hunter&level=1&zone=100000',
};
async function journey(name, query, speed, film) {
  const viewport =
    name === 'formation' || name === 'long' ? { width: 1280, height: 800 } : { width: 390, height: 844 };
  const id = name + '-' + speed;
  const c = await browser.newContext({
    viewport,
    recordVideo: film ? { dir: dir + '/recordings', size: viewport } : undefined,
  });
  const p = await c.newPage();
  p.setDefaultTimeout(120000);
  await p.addInitScript(() => {
    let last = '';
    window.trace = [];
    new MutationObserver(() => {
      const u = document.querySelector('.duel');
      if (!u) return;
      const state = [
        u.dataset.stage,
        u.dataset.turn,
        u.dataset.sequence,
        u.dataset.action || '',
        u.getAttribute('aria-busy'),
        u.dataset.moving,
        u.querySelector('.duel-status b')?.textContent,
        u.querySelector('.battle-difference')?.textContent,
        u.dataset.frame || '',
        !!document.querySelector('.currency-particle'),
        !!document.querySelector('.score-flight'),
        u.querySelector('.turn-band')?.textContent || '',
        u.querySelector('.turn-band')?.dataset.mood || '',
        !!u.querySelector('.opponent .scorecard-row.selected'),
        !!u.querySelector('.human .scorecard-row.selected'),
      ];
      if (String(state) !== last) {
        window.trace.push([Math.round(performance.now()), ...state]);
        last = String(state);
      }
    }).observe(document, {
      attributes: true,
      childList: true,
      subtree: true,
      characterData: true,
      attributeFilter: [
        'data-frame',
        'data-stage',
        'data-turn',
        'data-action',
        'aria-busy',
        'data-sequence',
        'data-moving',
        'data-mood',
      ],
    });
  });
  try {
    await p.goto(
      (process.env.REVIEW_URL || 'http://127.0.0.1:4008') +
        '/battle-preview?intro=1&clean&' +
        query +
        '&speed=' +
        speed,
    );
    await p.waitForSelector('.duel');
    if (speed !== 'Instant') {
      if (film) await p.waitForTimeout(1600);
      await p.keyboard.press('Enter');
    }
    for (let i = 0; i < 45; i++) {
      await p.waitForFunction(
        () =>
          document.querySelector('.duel[aria-busy=false][data-turn=human]') ||
          document.querySelector('.human .duel-foot strong'),
      );
      const human = p.locator('.duel-board.human');
      if (await human.locator('.duel-foot strong').count()) break;
      const hand = human.locator('.scorecard-row.playable:enabled').last();
      if (!(await hand.count())) break;
      await hand.click();
      if (film) await p.waitForTimeout(420);
      if (!(await human.locator('.go.play-action:enabled').count())) break;
      await human.locator('.go').click();
    }
    const data = await p.evaluate(() => ({
      log: window.trace,
      commands: JSON.parse(sessionStorage['roll-call.dev.battle-preview.v1']).snapshot.commands,
      npc: JSON.parse(
        Object.entries(sessionStorage).find(([k]) => k.startsWith('roll-call.dev.npc.preview:'))?.[1] || '[]',
      ).map((x) => JSON.parse(x.json)),
      final: document.querySelector('.duel-status b').textContent,
      score: document.querySelector('.battle-difference').textContent,
    }));
    await writeFile(dir + '/simulations/' + id + '.json', JSON.stringify(data));
    const { log, commands, npc, final, score } = data;
    const sum = { banner: 0, travel: 0, select: 0, events: 0, opening: 0 };
    for (const [i, [t, stage, side, seq, act, busy, moving, title, diff, event]] of log.entries()) {
      const ms = (log[i + 1]?.[0] ?? t) - t;
      if (stage === 'dialogue') continue;
      if (stage === 'banner') sum.banner += ms;
      else if (!['live', 'dialogue'].includes(stage)) sum.opening += ms;
      else if (act) sum.select += ms;
      else if (event || (busy === 'true' && moving === 'false')) sum.events += ms;
      if (moving === 'true') sum.travel += ms;
    }
    const enemy = commands.filter((x) => x.participantId === 'opponent');
    if (!/VICTORY|DEFEAT|ESCAPE/.test(final)) throw Error('Battle did not settle: ' + final);
    console.log(
      id,
      final,
      score,
      commands.length,
      new Set(enemy.map((x) => x.turn)).size,
      enemy.map((x) => x.action.hand || x.action.type + '-' + (x.action.dieIds?.length || 1)).join(','),
      createHash('sha256').update(JSON.stringify(commands)).digest('hex').slice(0, 9),
      Math.round(npc.reduce((s, d) => s + d.latencyMs, 0)),
      JSON.stringify(sum),
      log.at(-1)[0] - log[0][0],
    );
    if (film) await p.waitForTimeout(850);
  } catch (e) {
    process.exitCode = 1;
    console.log(id, e.message.slice(0, 230));
    await p.screenshot({ path: dir + '/' + id + '.png' });
  } finally {
    await c.close();
    if (film) await p.video().saveAs(dir + '/recordings/' + id + '.webm');
  }
}
try {
  for (const speed of (process.env.SPEEDS || 'Instant,Accelerated,Standard').split(','))
    for (const [name, q] of Object.entries(cases)) {
      if (process.env.ONLY && !process.env.ONLY.split(',').includes(name)) continue;
      await journey(name, q, speed, !!process.env.FILM && speed === 'Standard' && name !== 'long');
    }
} finally {
  await browser.close();
}
