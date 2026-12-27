import { expect, test } from '@playwright/test';
import { visiblePipCount } from './helpers/visiblePipCount';

test('a skipped roll still settles physical artwork and reused IDs start clean', async ({page}) => {
  await page.route('**/settled-face', route => route.fulfill({contentType:'text/html',
    body:'<body><script type="module" src="/tests/settledFaceFixture.tsx"></script></body>'}));
  await page.goto('/settled-face');
  const face = () => visiblePipCount(page.locator('[data-die-id="132"]'));
  await expect.poll(face).toBe(1);
  await page.getByText('Commit without intermediate frames').click();
  await expect.poll(face).toBe(4);
  await page.getByText('Retry').click();
  await expect.poll(face).toBe(1);
});
