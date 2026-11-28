import { expect, test } from '@playwright/test';
import { startZircon } from './helpers';

for (const [width, height] of [
  [1280, 800],
  [1440, 900],
] as const) {
  for (const length of [104, 217]) {
    test(`GrainAtlas ${length}-character filename fits ${width} x ${height}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await startZircon(page);
      const prefix = 'SYNTHETIC_';
      const suffix = '_DISTINCT_END.csv';
      const filler = 'x'.repeat(length - prefix.length - suffix.length);
      const name = prefix + filler + suffix;
      expect(name).toHaveLength(length);
      const chooser = page.waitForEvent('filechooser');
      await page
        .getByRole('button', { name: 'Load GrainAtlas spots…', exact: true })
        .click();
      await (
        await chooser
      ).setFiles({
        name,
        mimeType: 'text/csv',
        buffer: Buffer.from(
          'name,x_stage,y_stage,kind,grain,sample\nSYN_1,0,0,spot,1,SYN\n',
        ),
      });
      const row = page.locator('.grainatlas-import');
      const filename = row.locator('.grainatlas-file');
      await expect(filename).toHaveText(`GrainAtlas: 1 spot from ${name}`);
      await expect(filename).toHaveAttribute('title', name);
      const remove = row.getByRole('button', { name: 'Remove', exact: true });
      await expect(remove).toBeInViewport({ ratio: 1 });
      const fit = await filename.evaluate((el) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        const bounds = el.getBoundingClientRect();
        return {
          fits: [...range.getClientRects()].every(
            (r) => r.left >= bounds.left - 1 && r.right <= bounds.right + 1,
          ),
          height: bounds.height,
          lineHeight: parseFloat(getComputedStyle(el).lineHeight),
        };
      });
      expect(fit.fits).toBe(true);
      if (length === 104)
        expect(fit.height).toBeLessThanOrEqual(fit.lineHeight * 2 + 1);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      const [a, b] = await Promise.all([
        filename.boundingBox(),
        remove.boundingBox(),
      ]);
      expect(a!.x + a!.width).toBeLessThanOrEqual(b!.x);
      await remove.click();
      await expect(row).toHaveCount(0);
    });
  }
}
