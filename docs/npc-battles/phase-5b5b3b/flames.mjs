// Browser coverage of owned badges, actual submissions and visible reaction types.
// A mounted badge alone is not classified as an activation.
import { chromium } from 'playwright';
import { writeFile, mkdir } from 'node:fs/promises';
const root = 'artifacts/phase-5b5b3b/simulations/';
await mkdir(root, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const p = await browser.newPage({
  baseURL: process.env.REVIEW_URL || 'http://127.0.0.1:4008',
  viewport: { width: 390, height: 844 },
});
p.setDefaultTimeout(18000);
try {
  await p.goto('/battle-preview?clean');
  const configs = await p.evaluate(async () => {
    const { authoredBattle, configuredBattle } = await import('/src/dev/battleFixtures.ts');
    const { CompetitiveBattle } = await import('/src/game/battle.ts');
    const { FLAME_IDS } = await import('/src/game/flames.ts');
    const { HAND_FAMILY_FLAMES } = await import('/src/game/flameScaling.ts');
    return FLAME_IDS.filter((id) => !['allIn', 'doubleOrNothing'].includes(id)).map((id) => {
      const s = authoredBattle('Hunter', 10, 'standard');
      s.flames = [{ type: id, investment: 50 }];
      s.quickDecision = id === 'speedDemon';
      s.previousCampPurchase = id === 'punchCard';
      s.baseAP.human = 8;
      s.zone = '1000000';
      const h = s.human;
      h.ranks = [6, 6, 6, 6, 6];
      let plays = ['chance'];
      const family = HAND_FAMILY_FLAMES[id];
      if (family) {
        plays = [family.setup, family.payoff];
        if (id === 'doubleDown') h.hands.push('twoPair');
        if (id === 'straightShooter') h.ranks = [1, 2, 3, 4, 5];
        else if (id === 'doubleDown' || id === 'threesCompany') h.ranks = [6, 6, 6, 5, 5];
      }
      if (id === 'ultimate' || id === 'casual' || id === 'powerSurge' || id === 'dareDevil')
        h.training.chance = 5;
      if (id === 'lowball') h.ranks = [1, 1, 1, 1, 1];
      if (id === 'topDown') plays = ['fiveKind'];
      if (id === 'countDown') plays = ['sixes'];
      if (id === 'oneShort') plays = ['fourKind'];
      if (id === 'missingPair' || id === 'hotStreak') plays = ['pair'];
      if (id === 'potentialEnergy') h.training.fiveKind = 4;
      if (id === 'epinephrine') s.lives = 1;
      if (id === 'blackHole') {
        h.dice = [[], [], []];
        h.ranks = [6, 6, 6];
      }
      if (id === 'benchWarmer') for (const hand of h.hands) if (hand !== 'chance') h.training[hand] = 2;
      if (['fullOfGrace', 'cleanSweep'].includes(id)) h.used = h.hands.filter((x) => x !== 'chance');
      if (['fullOfGrace', 'hailMary'].includes(id)) h.rerolls = 0;
      if (id === 'burnItDown') h.score = '75';
      if (id === 'thirdRail') h.ranks = [3, 3, 3, 3, 3];
      const effect = {
        fatCat: 'golden',
        vineyard: 'vintage',
        assemblyLine: 'clockwork',
        heavyHitters: 'basic',
        gymBros: 'workout',
        freeRealEstate: 'freePlay',
        fluxCapacitor: 'magnetic',
      }[id];
      if (effect) h.dice[0] = [[effect, 2]];
      if (id === 'frankenstein')
        h.dice = h.dice.map(() => [
          ['basic', 3],
          ['golden', 1],
          ['vintage', 1],
        ]);
      if (id === 'fetch') {
        for (let i = 0; i < 100; i++) {
          s.seed = 'fetch-review' + i;
          const b = new CompetitiveBattle(configuredBattle(s)).inspect('human').board;
          if (
            b.fetchTarget &&
            b.dice.some((d) => d.id === b.fetchTarget.dieId && d.value === b.fetchTarget.physicalFace)
          )
            break;
        }
      }
      if (id === 'hotPotatoClock') h.ranks = [1, 2, 3, 4, 5];
      if (id === 'targetPractice' || id === 'hotPotatoClock') {
        const board = new CompetitiveBattle(configuredBattle(s)).inspect('human').board;
        if (board.targetPracticeHand) {
          plays = [board.targetPracticeHand];
          if (['smallStraight', 'largeStraight'].includes(plays[0])) h.ranks = [1, 2, 3, 4, 5];
          if (plays[0] === 'fullHouse') h.ranks = [6, 6, 6, 5, 5];
        }
        if (id === 'hotPotatoClock') plays = [board.interactiveFlames.hotPotatoDieId === 0 ? 'twos' : 'ones'];
      }
      return { s, id, plays };
    });
  });
  const results = {};
  for (const { s, id, plays } of configs) {
    if (process.env.ONLY && !process.env.ONLY.split(',').includes(id)) continue;
    try {
      await p.goto('/battle-preview?speed=Accelerated&clean&config=' + encodeURIComponent(JSON.stringify(s)));
      await p.locator('.bonfire-strip .flame-detail-trigger').first().waitFor();
      await p.evaluate(() => {
        window.evidence = new Set();
        const sample = () => {
          for (const sel of [
            '.charge-zap path[d]',
            '.flame-resolution-pop',
            '.currency-particle',
            '.score-box-xmult',
            '.score-flight i',
            '.charge-meter',
          ]) {
            const el = document.querySelector(sel);
            if (el && el.getBoundingClientRect().width) window.evidence.add(sel);
          }
          requestAnimationFrame(sample);
        };
        sample();
      });
      const settled = () => p.waitForSelector('.duel[aria-busy=false]');
      const command = {
        bribery: 'Bribe',
        greaseTheEngine: 'Grease the Engine',
        dareDevil: 'Dare Devil',
        burnItDown: 'Burn It Down',
      }[id];
      if (command) {
        await p.getByText(command, { exact: true }).first().click();
        await settled();
      }
      if (id === 'freeRealEstate') {
        await p.locator('.human .die-selection-target').first().click();
        await p.locator('.human .reroll-action').click();
        await settled();
      }
      if (['jumpStart', 'thirdRail', 'lightningStrike', 'fluxCapacitor'].includes(id)) {
        await p.locator('.human .die-selection-target').last().click();
        if (id === 'lightningStrike') {
          await p.getByText('Lightning Strike', { exact: true }).click();
          await p.getByTestId('confirm-lightning-strike').click();
        } else await p.locator('.human .reroll-action').click();
        await settled();
      }
      for (const hand of plays) {
        const row = p.locator('.human [data-testid=scorecard-row-' + hand + ']');
        await (
          (await row.count()) && (await row.isEnabled())
            ? row
            : p.locator('.human [data-testid=scorecard-row-chance]')
        ).click();
        await p.locator('.human .go.play-action').click();
        await settled();
      }
      const result = await p.evaluate(() => ({
        observed: [...window.evidence],
        commands: JSON.parse(sessionStorage['roll-call.dev.battle-preview.v1']).snapshot.commands.map(
          (c) => c.action.hand || c.action.type,
        ),
      }));
      results[id] = result;
      console.log(id, result.commands.join(','), result.observed.join(' '));
    } catch (e) {
      console.log(id, e.message.slice(0, 150));
      process.exitCode = 1;
    }
    await writeFile(root + (process.env.ONLY ? 'subset' : 'flames') + '.json', JSON.stringify(results));
  }
} finally {
  await browser.close();
}
