import { expect, test } from '@playwright/test';

const VIEWPORTS = [
  { name: 'desktop-1440x900', width: 1440, height: 900, dpr: 1 },
  { name: 'mobile-390x844', width: 390, height: 844, dpr: 2 },
] as const;

for (const vp of VIEWPORTS) {
  test.describe(`s3 flight canvas (${vp.name})`, () => {
    test.use({
      viewport: { width: vp.width, height: vp.height },
      deviceScaleFactor: vp.dpr,
    });

    test('renders non-blank animated bird flock, handles signal wave, comms toggle, and size switch with zero errors', async ({
      page,
    }) => {
      const consoleErrors: string[] = [];
      const pageErrors: string[] = [];

      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });
      page.on('pageerror', (err) => {
        pageErrors.push(err.message);
      });

      await page.goto('/?world=s3-swarms', { waitUntil: 'networkidle' });
      const canvas = page.locator('canvas.s3-flight-canvas');
      await expect(canvas).toBeVisible();

      // Verify zero horizontal overflow
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1
      );
      expect(hasOverflow).toBe(false);

      // Verify non-blank canvas (alpha > 0 pixels) and frame-to-frame motion
      const snap1 = await page.evaluate(() => {
        const c = document.querySelector<HTMLCanvasElement>('canvas.s3-flight-canvas')!;
        const ctx = c.getContext('2d')!;
        const data = ctx.getImageData(0, 0, c.width, c.height).data;
        let nonTransparent = 0;
        let checksum = 0;
        for (let i = 3; i < data.length; i += 16) {
          if (data[i] > 0) {
            nonTransparent++;
            checksum = (checksum + data[i] + data[i - 1]) % 1_000_000;
          }
        }
        return { nonTransparent, checksum };
      });
      expect(snap1.nonTransparent).toBeGreaterThan(50);

      await page.waitForTimeout(350);

      const snap2 = await page.evaluate(() => {
        const c = document.querySelector<HTMLCanvasElement>('canvas.s3-flight-canvas')!;
        const ctx = c.getContext('2d')!;
        const data = ctx.getImageData(0, 0, c.width, c.height).data;
        let checksum = 0;
        for (let i = 3; i < data.length; i += 16) {
          if (data[i] > 0) {
            checksum = (checksum + data[i] + data[i - 1]) % 1_000_000;
          }
        }
        return checksum;
      });
      expect(snap2).not.toBe(snap1.checksum);

      // Verify initial live readout
      await expect(page.getByTestId('s3-readout-focal')).toHaveText('001');
      await expect(page.getByTestId('s3-readout-reached')).toHaveText('—');
      await expect(page.getByTestId('s3-readout-hops')).toHaveText('—');

      // Send signal with Comms ON
      await page.getByRole('button', { name: 'Send signal' }).click();
      await page.waitForTimeout(650);
      const reachedOn = await page.getByTestId('s3-readout-reached').textContent();
      expect(reachedOn).toMatch(/^\d+\/128$/);
      const reachedNum = parseInt(reachedOn!.split('/')[0], 10);
      expect(reachedNum).toBeGreaterThan(1);

      // Toggle Comms OFF and verify readout clears, then send again -> 1/128
      await page.getByRole('button', { name: 'Comms' }).click();
      await expect(page.getByTestId('s3-readout-reached')).toHaveText('—');
      await page.getByRole('button', { name: 'Send signal' }).click();
      await page.waitForTimeout(300);
      await expect(page.getByTestId('s3-readout-reached')).toHaveText('1/128');
      await expect(page.getByTestId('s3-readout-hops')).toHaveText('00');

      // Switch flock size to 16 and re-enable Comms
      await page.getByRole('radio', { name: '16 birds' }).click({ force: true });
      await page.getByRole('button', { name: 'Comms' }).click();
      await page.getByRole('button', { name: 'Send signal' }).click();
      await page.waitForTimeout(450);
      const reached16 = await page.getByTestId('s3-readout-reached').textContent();
      expect(reached16).toMatch(/^\d+\/16$/);

      // Toggle Follow and Pause
      const followBtn = page.getByRole('button', { name: 'Follow focal bird' });
      await followBtn.click();
      await expect(followBtn).toHaveAttribute('aria-pressed', 'true');

      const pauseBtn = page.getByRole('button', { name: 'Pause motion' });
      await pauseBtn.click();
      await expect(
        page.getByRole('button', { name: 'Resume motion' })
      ).toBeVisible();

      expect(consoleErrors).toEqual([]);
      expect(pageErrors).toEqual([]);
    });
  });
}

test('reduced-motion mode starts paused and computes static hop wave', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/?world=s3-swarms', { waitUntil: 'networkidle' });

  await expect(
    page.getByRole('button', { name: 'Resume motion' })
  ).toBeVisible();
  await page.getByRole('button', { name: 'Send signal' }).click();
  const reached = await page.getByTestId('s3-readout-reached').textContent();
  expect(reached).toMatch(/^\d+\/128$/);
  expect(parseInt(reached!.split('/')[0], 10)).toBeGreaterThan(1);
});
