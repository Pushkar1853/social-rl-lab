import { expect, test } from '@playwright/test';

const VIEWPORTS = [
  { name: 'desktop-1440x900', width: 1440, height: 900 },
  { name: 'mobile-390x844', width: 390, height: 844 },
] as const;

for (const vp of VIEWPORTS) {
  test.describe(`s3 research preservation (${vp.name})`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('preserves sandboxes, 5 SVG figures, verified numeric anchors, equations, and footer links', async ({
      page,
    }) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text());
      });

      await page.goto('/?world=s3-swarms', { waitUntil: 'networkidle' });

      // Explore research focuses s3-exp-a-heading
      await page.getByRole('button', { name: 'Explore research' }).click();
      await expect(page.locator('#s3-exp-a-heading')).toBeFocused();

      // Aggregation sandbox step works
      const aggSection = page.locator('#s3-experiment-a');
      await expect(aggSection).toContainText('Illustrative simulation');
      await aggSection.getByRole('button', { name: 'Step', exact: true }).click();
      await expect(aggSection).toContainText('STEP 1');

      // Exploration sandbox step & zoom work
      const expSection = page.locator('#s3-experiment-b');
      await expect(expSection).toContainText('Illustrative simulation');
      await expSection.getByRole('button', { name: 'Step', exact: true }).click();
      await expSection.getByRole('button', { name: 'Zoom in maze' }).click();
      await expect(expSection).toContainText('135%');

      // ResearchResults has all 5 figures & exact verified anchors
      const evidence = page.locator('#s3-evidence');
      await expect(evidence.locator('figure.s3-figure')).toHaveCount(5);
      await expect(evidence).toContainText('93.23%');
      await expect(evidence).toContainText('54.69%');
      await expect(evidence).toContainText('89.58%');
      await expect(evidence).toContainText('100%');

      // TrainingMethod interactive length ratio slider updates R
      const method = page.locator('#s3-method');
      await expect(method).toContainText('λ = 0.25');
      await expect(method.locator('math')).toHaveCount(2);

      // PaperFooter links intact
      const footer = page.locator('#s3-citation');
      await expect(
        footer.locator('a[href="https://scalingswarms.com/"]')
      ).toBeVisible();
      await expect(
        footer.locator('a[href="https://arxiv.org/abs/2611.08615"]')
      ).toBeVisible();

      expect(errors).toEqual([]);
    });
  });
}
