import { expect, test } from '@playwright/test';
import { rewindCamp } from '../src/dev/inferno/rewind';
import { installRunState, enterRun, readRunState } from './uiHelpers';

const record = !!process.env.RECORD_REWIND;
test.use({ video: record ? 'on' : 'off' });
test('Camp Item restores Chapter one once across reload', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const s = rewindCamp();
  await installRunState(page, s);
  await enterRun(page);
  await page.getByTestId('item-inventory-mobile').click();
  await expect(page.getByText(/All progress made during this Chapter/).first()).toBeVisible();
  if (record) await page.waitForTimeout(1200);
  await page.getByRole('button', { name: 'Use Time Machine' }).click();
  await expect.poll(async () => (await readRunState(page))?.chapterOpening?.rewinds).toBe(1);
  if (record) await page.waitForTimeout(1000);
  await page.reload();
  await enterRun(page);
  const copy = (await readRunState(page))!;
  expect(copy.gold).toBe(s.gold - 100);
  expect(copy.itemInventory.slots.filter(Boolean)).toHaveLength(0);
  expect(copy.chapterOpening?.rewinds).toBe(1);
});
test('lesson is offered again', async ({ page }) => {
  await page.goto('/inferno-lab?scene=unlearn');
  await expect(page.getByText(/Pair learned/i).first()).toBeVisible();
  if (record) await page.waitForTimeout(1000);
  await page.getByText('Use Time Machine', { exact: true }).click();
  await expect(page.getByText(/Pair unknown/)).toBeVisible();
  await expect(page.getByText(/headed for the castle/i)).toBeVisible();
  if (record) await page.waitForTimeout(1500);
});
test('Inferno preface leads into the natural introduction', async ({ page }) => {
  await page.goto('/inferno-lab?scene=travel');
  if (record) await page.waitForTimeout(1000);
  await page.getByText('Use Time Machine', { exact: true }).click();
  await page.getByText('Review Chapter ending').click();
  await expect(page.getByText(/Messing with time/)).toBeVisible();
  if (record) await page.waitForTimeout(1400);
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByText(/powerful those flames/)).toBeVisible();
  if (record) await page.waitForTimeout(1400);
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByText(/powerful those flames/)).toHaveCount(0);
});
