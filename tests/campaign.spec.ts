import { test, expect } from '@playwright/test';
test.use({ video: 'on', hasTouch: true });
for (const name of ['fresh', 'review', 'preEscape'])
  test('routed journey ' + name, async ({ page }) => {
    test.setTimeout(180000);
    await page.setViewportSize(
      name === 'review' ? { width: 1280, height: 800 } : { width: 390, height: 844 },
    );
    const id = (v: string) => page.getByTestId(v);
    const btn = (name: string | RegExp) => page.getByRole('button', { name });
    const step = id('route-step');
    await page.goto('/battle-integration?case=' + name + '&speed=Instant');
    const stages = new Set<string>();
    for (let i = 0; i < 180; i++) {
      const splash = id('chapter-splash'),
        map = id('run-map-transition');
      const begin = btn('Begin Round');
      await step.or(map).or(splash).or(begin).first().waitFor({ timeout: 10000 });
      if (await begin.isVisible()) {
        await expect(id('encounter-details')).toContainText('Treasury');
        await begin.tap();
        continue;
      }
      if (await splash.isVisible()) {
        await splash.click({ timeout: 4000 });
        await splash.waitFor({ state: 'hidden', timeout: 4000 });
        continue;
      }
      if (await map.isVisible()) {
        await map.locator('.map-continue-button').click({ timeout: 4000 });
        await map.waitFor({ state: 'hidden' });
        continue;
      }
      const [n, r, phase, count, stage, label] = await step.evaluate((e) => [
        e.dataset.id,
        e.dataset.round,
        e.dataset.phase,
        e.dataset.count,
        e.dataset.stage,
        e.textContent,
      ]);
      stages.add(r + '-' + phase + '-' + (stage ?? ''));
      if (
        Number(r) === (name === 'fresh' ? 7 : name === 'review' ? 13 : 1) &&
        (name !== 'preEscape' || (count === '1' && phase === 'round' && label?.startsWith('Step')))
      ) {
        expect(Number(count)).toBe(name === 'review' ? 4 : 1);
        if (name === 'review') {
          expect([...stages]).toContain('10-merchant-active');
          expect([...stages].some((s) => s.startsWith('12-specialOffer'))).toBe(true);
        }
        return;
      }

      if (name === 'review' && r === '9' && label === 'Enter battle') {
        await page.reload();
        await expect(step).toHaveAttribute('data-id', n!);
      }
      await step.tap({ timeout: 10000 });
      if (label === 'Enter battle') {
        if (name === 'preEscape') {
          await btn(/^Open item inventory/).click();
          await btn('Escape Rope').click();
        } else {
          await page.locator('.human [data-testid=scorecard-row-chance]').click({ timeout: 5000 });
          await page.locator('.human .go').click({ timeout: 5000 });
        }
        await page.locator('.outcome-continue').click({ timeout: 15000 });
      } else await expect(page.locator('[data-testid=route-step][data-id="' + n + '"]')).toHaveCount(0);
    }
    throw Error('Did not reach destination');
  });
