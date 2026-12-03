// Current-build capture; no server, lab files or persistent browser profile.
// Run: make web && node scripts/docs_screenshots.mjs
// Requires the local Playwright Chromium build and python3 with Pillow.
import { chromium, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdir, rm, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const browser = await chromium.launch({ headless: true });
const contexts = [];
async function open(theme) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    colorScheme: theme,
  });
  contexts.push(context);
  await context.setOffline(true);
  const page = await context.newPage();
  await page.addInitScript(
    (mode) => localStorage.setItem('bracketeer.theme', mode),
    theme,
  );
  await page.goto(pathToFileURL(resolve('dist/bracketeer.html')).href);
  return page;
}
async function webp(page, name, theme) {
  const stem = `docs/images/${name}-1440x900-${theme}`;
  await page.screenshot({ path: `${stem}.png` });
  execFileSync(process.env.DOCS_PYTHON || 'python3', [
    '-c',
    "from PIL import Image; import sys; Image.open(sys.argv[1]).convert('RGB').save(sys.argv[2], lossless=True)",
    `${stem}.png`,
    `${stem}.webp`,
  ]);
  await rm(`${stem}.png`);
}
try {
  await mkdir('docs/images', { recursive: true });
  for (const theme of ['light', 'dark']) {
    const page = await open(theme);
    await page.getByRole('radio', { name: 'Zircon', exact: true }).click();
    await webp(page, 'mineral', theme);
    if (theme === 'light') {
      await page
        .getByRole('combobox', {
          name: 'Another mineral in this run',
          exact: true,
        })
        .selectOption('apatite');
      await page
        .locator('.another-mineral')
        .getByRole('button', { name: 'Add', exact: true })
        .click();
      await page.locator('.another-mineral').scrollIntoViewIfNeeded();
      await page.screenshot({
        path: 'docs/screenshots/wizard-1440-1-two-minerals.png',
      });
    }
    await page
      .getByRole('button', { name: 'Open example', exact: true })
      .click();
    await page.getByRole('button', { name: '2 Unknowns', exact: true }).click();
    await webp(page, 'unknowns', theme);
    await page
      .getByRole('button', { name: 'Next: bracketing', exact: true })
      .click();
    await webp(page, 'bracketing', theme);
    await page
      .getByRole('button', { name: 'Generate and review', exact: true })
      .click();
    await expect(page.getByTestId('counts')).toContainText('332 rows');
    await expect(page.getByTestId('warnings')).toHaveText('No warnings');
    await webp(page, 'review', theme);
  }
  const page = await open('light');
  await page.getByRole('radio', { name: 'Zircon', exact: true }).click();
  await page
    .getByRole('button', { name: 'Next: unknowns', exact: true })
    .click();
  for (let row = 1; row <= 3; row += 1) {
    await page.getByRole('button', { name: 'Add sample', exact: true }).click();
    const name = page.getByRole('textbox', {
      name: `Unknown ${row} name`,
      exact: true,
    });
    await name.fill(`SYN-${row}`);
    await name.press('Tab');
    const count = page.getByRole('spinbutton', {
      name: `Unknown ${row} count`,
      exact: true,
    });
    await count.fill('30');
    await count.press('Tab');
  }
  await page
    .getByRole('button', { name: 'Next: bracketing', exact: true })
    .click();
  await page
    .getByRole('heading', { name: 'Live summary', exact: true })
    .click();
  await page.screenshot({ path: 'docs/screenshots/wizard-1440-3-design.png' });
  for (const file of ['README.md', 'site/index.html', 'site/workflow.html']) {
    const contents = await readFile(file, 'utf8');
    await writeFile(
      file,
      contents.replace(
        /Illustrations show an earlier wizard build;\s*the instructions follow 0\.1\.4\./g,
        '',
      ),
    );
  }
  console.log('Captured current app: synthetic example and invented design.');
} finally {
  for (const context of contexts) await context.close();
  await browser.close();
}
