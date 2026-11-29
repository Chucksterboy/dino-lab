import { chromium, expect } from '@playwright/test';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', error => errors.push(error.message));
async function checkSourceControls() {
  await expect(page.getByRole('button', { name: /^Source [12]/i })).toHaveCount(0);
  await expect(page.getByRole('combobox', { name: /data source|table source|exact keyframe/i })).toHaveCount(0);
}
try {
  await page.goto(process.env.DINO_LAB_PREVIEW_URL || 'http://127.0.0.1:1420');
  await page.getByRole('button', { name: 'Open Oviraptor', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Oviraptor', exact: true })).toBeVisible();
  await expect(page.getByLabel('Oviraptor growth', { exact: true })).toHaveValue('75');
  await checkSourceControls();
  for (const name of ['Movement', 'Survival', 'Overview']) {
    await page.getByRole('tab', { name, exact: true }).click();
    await checkSourceControls();
  }

  await page.getByRole('button', { name: 'Compare species', exact: true }).click();
  const first = page.getByLabel('Species in comparison slot 1');
  await first.selectOption('oviraptor');
  const growth = page.getByLabel('Oviraptor growth percentage', { exact: true });
  await growth.fill('0');
  await growth.press('Tab');
  await expect(page.getByLabel('Oviraptor growth', { exact: true })).toHaveValue('0');
  await page.getByLabel('Oviraptor condition').selectOption('Frail');
  await checkSourceControls();
  await page.reload();
  await page.getByRole('button', { name: 'Compare species', exact: true }).click();
  await expect(first).toHaveValue('oviraptor');
  await expect(page.getByLabel('Oviraptor condition')).toHaveValue('Frail');
  await expect(growth).toHaveValue('0');

  await page.getByRole('button', { name: 'Data table', exact: true }).click();
  await expect(page.locator('.species-data-table tbody tr')).toHaveCount(23);
  await page.getByLabel('Oviraptor table condition').selectOption('Frail');
  await page.getByRole('button', { name: 'Wildlife', exact: true }).click();
  await expect(page.locator('.species-data-table tbody tr')).toHaveCount(8);
  await page.getByRole('button', { name: 'Explore scatter plot', exact: true }).click();
  await expect(page.getByRole('img', { name: /scatter plot/i })).toBeVisible();
  await checkSourceControls();

  await page.getByRole('button', { name: 'Combat Arena', exact: true }).click();
  await page.locator('#your-species').selectOption('oviraptor');
  await expect(page.getByLabel('Your bite force')).toHaveText('17');
  await checkSourceControls();
  await page.getByRole('button', { name: 'Mutations', exact: true }).click();
  await page.getByRole('textbox', { name: /search mutations/i }).fill('Hemomania');
  await expect(page.getByRole('heading', { name: 'Hemomania', exact: true })).toBeVisible();
  await checkSourceControls();
  if (errors.length) throw new Error(errors.join('\n'));
  console.log('All five tabs passed. Saved selections, growth controls, wildlife, Combat Arena and mutation search passed.');
} finally {
  await browser.close();
}
