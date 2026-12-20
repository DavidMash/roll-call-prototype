import { createServer } from 'vite';
import { chromium } from 'playwright';
import { mkdir, writeFile, rename } from 'node:fs/promises';
const root = 'artifacts/phase-5b5b4/';
for (const d of ['recordings', 'screenshots', 'simulations']) await mkdir(root + d, { recursive: true });
const cases = {
  huge: 'finish=huge&details&character=Hunter',
  victory: 'finish=win&character=Wanderer&line=on',
  defeat: 'finish=loss&character=Police&line=on',
  tie: 'finish=tie&character=Hunter&line=off',
  escape: 'finish=escape&character=Hunter',
  knockout: 'finish=knockout&character=Enforcer&line=on',
  recovery: 'finish=recover&character=Hunter&line=on',
  chain: 'finish=chain&character=Enforcer&line=off',
  formation: 'intro=1&character=Enforcer&first=opponent&seed=lab86&zone=25&line=on',
  hunter: 'intro=1&character=Hunter&zone=1&line=on',
  group: 'finish=win&character=Police&line=on',
  accelerated: 'finish=knockout&character=Enforcer&speed=Accelerated',
  reduced: 'finish=knockout&character=Enforcer&intro=1',
};
const server = process.env.REVIEW_URL
  ? null
  : await createServer({
      cacheDir: 'node_modules/.vite-climax-review',
      server: { host: '127.0.0.1', port: 4009, strictPort: true, hmr: false, watch: null },
    });
await server?.listen();
const browser = await chromium.launch({ channel: 'chrome' });
try {
  if (process.env.MATCHED) {
    process.env.OUTPUT = root.slice(0, -1);
    process.env.REVIEW_URL ||= 'http://127.0.0.1:4009';
    await import('../phase-5b5b3b/review.mjs');
    await import('../phase-5b5b3b/measure.mjs');
  } else
    for (const [name, q] of Object.entries(cases)) {
      if (process.env.ONLY && !process.env.ONLY.split(',').includes(name)) continue;
      const viewport = ['defeat', 'chain', 'formation', 'group'].includes(name)
        ? { width: 1280, height: 800 }
        : { width: 390, height: 844 };
      const c = await browser.newContext({
        viewport,
        reducedMotion: name === 'reduced' ? 'reduce' : 'no-preference',
        recordVideo: { dir: root + 'recordings', size: viewport },
      });
      const p = await c.newPage();
      p.setDefaultTimeout(45000);
      await p.addInitScript(() => {
        window.beats = [];
        let last = '';
        new MutationObserver(() => {
          const d = document.querySelector('.duel');
          if (!d) return;
          const state = [
            d.dataset.stage,
            d.dataset.turn,
            document.querySelector('.turn-band')?.textContent,
            document.querySelector('.zone-sparks')?.dataset.side,
            document.querySelector('.recovery-note')?.textContent,
            document.querySelector('dialog.battle-finish')?.dataset.stage,
            d.querySelector('.battle-difference')?.textContent,
            d.dataset.sequence,
          ];
          if (String(state) !== last) {
            window.beats.push([Math.round(performance.now()), ...state]);
            last = String(state);
          }
        }).observe(document, { attributes: true, childList: true, characterData: true, subtree: true });
      });
      try {
        await p.goto((process.env.REVIEW_URL || 'http://127.0.0.1:4009') + '/battle-preview?clean&' + q);
        await p.waitForSelector('.duel');
        if (q.includes('intro=1')) {
          await p.waitForTimeout(1500);
          await p.keyboard.press('Enter');
        }
        const snap = (label) => p.screenshot({ path: root + 'screenshots/' + name + '-' + label + '.png' });
        const reaction =
          name === 'reduced'
            ? null
            : p
                .waitForSelector('.finish-eyes', { timeout: 150000 })
                .then(async () => {
                  await p.waitForTimeout(name === 'accelerated' ? 160 : 520);
                  await snap('eyes');
                })
                .catch((error) => {
                  console.error(name, error.message);
                  process.exitCode = 1;
                });
        const moves = ['chance', 'sixes', 'fives', 'fours'];
        for (let i = 0; i < 40; i++) {
          await p.waitForSelector(
            '.duel[data-turn=human][aria-busy=false] .human .scorecard-row.playable:enabled,.battle-finish',
          );
          if (await p.locator('.battle-finish').count()) break;
          if (name === 'escape') {
            await p.locator('[data-testid=header-item-inventory] button:visible').first().click();
            await p.getByRole('button', { name: /^Escape Rope/ }).click();
            break;
          }
          await (
            name === 'chain'
              ? p.locator('.human [data-testid=scorecard-row-' + moves[i] + ']')
              : p.locator('.human .scorecard-row.playable:enabled').last()
          ).click();
          await p.waitForTimeout(420);
          await p.locator('.human .go').click();
        }
        await p.waitForSelector('.battle-finish[data-stage=results]');
        await p.waitForTimeout(830);
        await snap('results');
        const beats = await p.evaluate(() => window.beats);
        await writeFile(root + 'simulations/' + name + '.json', JSON.stringify(beats));
        console.log(
          name,
          beats.at(-1)[0] - beats[0][0],
          beats.filter((x) => x[6]).map((x) => x[6]),
          await p.locator('.outcome-margin').innerText(),
        );
        if (reaction) await reaction;
      } catch (e) {
        console.log(name, e.message.slice(0, 350));
        process.exitCode = 1;
        await p.screenshot({ path: root + name + '-failure.png' });
      } finally {
        await c.close();
        await rename(await p.video().path(), root + 'recordings/' + name + '.webm');
      }
    }
} finally {
  await browser.close();
  await server?.close();
}
