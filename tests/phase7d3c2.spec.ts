import { test, expect } from '@playwright/test';
const root = 'artifacts/phase-7d3c2/';
for (const key of [
  'caravan-depart',
  'pilgrim-depart',
  'collector-partial',
  'cartel-offer',
  'hexer-offer',
  'collector-offer',
  'hunter-offer',
  'pilgrim-offer',
  'pilgrim-active',
  'collector-full',
  'hunter-partial',
  'hunter-full',
  'hexer-full',
  'pilgrim-full',
  'caravan-partial',
]) {
  test(key, async ({ browser, baseURL }) => {
    const [id, scene] = key.split('-'),
      leg = id === 'pilgrim' ? 3 : id === 'hunter' ? 1 : 2;
    const size =
      key === 'hunter-offer'
        ? { width: 320, height: 568 }
        : key === 'collector-offer'
          ? { width: 844, height: 390 }
          : { width: 390, height: 844 };
    const movie = ['caravan-depart', 'hexer-full', 'pilgrim-full'].includes(key);
    const ctx = await browser.newContext({
      baseURL,
      viewport: size,
      ...(movie && { recordVideo: { dir: root + 'raw', size } }),
    });
    const p = await ctx.newPage(),
      errors: string[] = [];
    p.on('pageerror', (e) => {
      errors.push(e.message);
      console.log(e.message);
    });
    p.setDefaultTimeout(8500);
    const button = (name: RegExp) => p.getByRole('button', { name }).first();
    const snap = async (name = key) => {
      await p.waitForTimeout(name.endsWith('arrival') ? 100 : 500);
      await p.screenshot({ path: root + 'screenshots/' + name + '.png' });
    };
    try {
      await p.addInitScript(
        (speed) => localStorage.setItem('roll-call:game-speed', speed),
        movie || scene === 'depart' ? 'standard' : 'instant',
      );
      await p.goto('/camp-review?reset&assignment=' + id + '&leg=' + leg + '&scene=' + scene);
      await button(/^Continue Free Play/).click();
      if (scene === 'depart') {
        await p.getByTestId('shop-progression-action').click();
        await p.locator('[data-sign=quest]').waitFor();
        await snap(id === 'pilgrim' ? 'late-arrival' : 'arrival');
      }
      if (scene === 'offer' || scene === 'depart') {
        const accept = button(/accept quest|receive shipment|^continue$/i);
        await accept.waitFor();
        if (['cartel', 'hexer'].includes(id)) await expect(button(/decline/i)).toHaveCount(0);
        await snap();
        await accept.click();
        if (key === 'pilgrim-depart') {
          await expect(p.getByTestId('encounter-details')).toContainText('THE TAX OFFICE');
          await button(/^Begin Round$/i).waitFor();
          await snap('treasury');
          await button(/^Begin Round$/i).click();
          await p.locator('[title="Wanderer lesson"]').first().waitFor();
        }
      } else if (scene === 'active') {
        await p.locator('[title="Wanderer lesson"]').first().waitFor();
        await snap();
        await button(/^Quest$/).click();
        await snap('inspection');
      } else {
        if (id === 'collector') {
          await p.locator('.collection-slot[data-qualifies=true] .collection-slot-main').first().click();
          await button(/Hand Over Selected/i).click();
          await p.getByText(/entire Forged Die/i).waitFor();
        } else if (id === 'caravan') await button(/Hand over all Cargo/i).click();
        const settle = button(/Settle Quest|Confirm handover/i);
        await settle.waitFor();
        await snap();
        await settle.click();
        if (scene === 'full') {
          await button(/^TAKE$/).waitFor();
          await snap(key + '-reward');
          await button(/^TAKE$/).click();
        }
        await p.getByTestId('shop-progression-action').waitFor();
        await expect(p.getByTestId('shop-progression-action')).toBeEnabled({ timeout: 8000 });
        await snap(key + '-camp');
        if (key === 'hexer-full') {
          await p.getByTestId('shop-stage-shop').click();
          await button(/^REMOVE for 40 Gold/i).click();
          await p.getByTestId('confirm-die-disposal').waitFor();
          await snap('removal');
          await p.getByTestId('confirm-die-disposal').click();
          await expect(button(/^REMOVE for 40 Gold/i)).toHaveCount(0);
          await snap('removed');
        }
        if (key === 'pilgrim-full') {
          await p.getByTestId('shop-progression-action').click();
          await p.getByTestId('trial-arrival').waitFor({ timeout: 22000 });
          await expect(p.getByText(/THE WANDERER/i).first()).toBeVisible();
          await snap('ally');
        }
      }
      expect(errors).toEqual([]);
    } catch (e) {
      console.log('STATE', key, (await p.locator('body').innerText()).slice(-420));
      throw e;
    } finally {
      await ctx.close();
      if (movie) await p.video()!.saveAs(root + 'recordings/' + key + '.webm');
    }
  });
}

test('reload a reviewed handover, the paid Item choice and final Camp', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('roll-call:game-speed', 'instant'));
  await page.goto('/camp-review?reset&assignment=collector&leg=2&scene=full');
  const resume = () => page.getByRole('button', { name: /^Continue Free Play/ }).click();
  await resume();
  await page.locator('.collection-slot[data-qualifies=true] .collection-slot-main').first().click();
  await page.getByRole('button', { name: /Hand Over Selected/i }).click();
  await page.getByText(/entire Forged Die/i).waitFor();
  await page.reload();
  await resume();
  await page.getByRole('button', { name: /Confirm handover/i }).click();
  const take = page.getByRole('button', { name: /^TAKE$/ }).first();
  await take.waitFor();
  await page.reload();
  await resume();
  await take.click();
  const next = page.getByTestId('shop-progression-action');
  await expect(next).toBeEnabled();
  await page.reload();
  await resume();
  await expect(next).toBeEnabled();
  await expect(take).toHaveCount(0);
});
