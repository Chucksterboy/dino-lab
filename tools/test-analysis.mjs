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
  const chart = page.locator('.growth-chart').first();
  await expect(chart.locator('.chart-legend')).toContainText('Leave sanctuary · first sting 52.42% · 60 kg');
  await expect(chart.locator('.chart-legend')).toContainText('Full swarm 55.91% · 65 kg');
  for (const width of [1840, 860]) {
    await page.setViewportSize({width, height: 950});
    const plot = chart.locator(':scope > svg');
    await plot.scrollIntoViewIfNeeded();
    const top = await plot.locator('.chart-gridline').first().boundingBox();
    const bottom = await plot.locator('.chart-gridline').last().boundingBox();
    const y = (top.y + bottom.y) / 2;
    for (const fraction of [0.017, 0.523, 0.981]) {
      const x = Math.round(top.x + fraction * top.width);
      await page.mouse.move(x, y);
      await expect.poll(async () => {
        const dot = await plot.locator('.chart-crosshair circle').boundingBox();
        return dot ? Math.abs(dot.x + dot.width / 2 - x) : Infinity;
      }).toBeLessThan(1);
    }
    // Dispatch a click at a new location without a preceding move (e.g. touch).
    const clickX = Math.round(top.x + 0.32 * top.width);
    await plot.dispatchEvent('click', { clientX: clickX, clientY: y });
    await expect(page.getByLabel('Oviraptor growth', {exact: true})).toHaveValue('32');
    await page.mouse.move(top.x - 5, y);
    await expect(chart.locator('.chart-live')).toContainText('Selected growth · 32%');
  }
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
  await page.getByLabel('Fractured in comparison slot 1').check();
  await checkSourceControls();
  await page.reload();
  await page.getByRole('button', { name: 'Compare species', exact: true }).click();
  await expect(first).toHaveValue('oviraptor');
  await expect(page.getByLabel('Fractured in comparison slot 1')).toBeChecked();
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
  await page.getByLabel('Your starting health percentage').fill('10');
  await page.getByLabel('Your fractured').check();
  await expect(page.getByLabel('Your bite force')).toHaveText('4.25');

  // Both sets of mutation controls share the species selector's left and right insets.
  await page.getByLabel('Your species', {exact: true}).selectOption('allosaurus');
  for (const summary of await page.locator('.arena-conditions summary').all()) await summary.click();
  for (const width of [1452, 1100, 740]) {
    await page.setViewportSize({width, height: 950});
    for (const card of await page.locator('.arena-combatant').all()) {
      const aligned = await card.evaluate(element => {
        const guide = element.querySelector('.arena-species-select select').getBoundingClientRect();
        return [...element.querySelectorAll('.arena-condition-row')].every(row => {
          const label = row.firstElementChild.getBoundingClientRect();
          const control = row.lastElementChild.getBoundingClientRect();
          return Math.abs(label.left - guide.left) < 1 && Math.abs(control.right - guide.right) < 1 && label.right < control.left;
        });
      });
      expect(aligned).toBe(true);
    }
  }
  await checkSourceControls();
  await page.getByLabel('Your Hypermetabolic Inanition').selectOption('1');
  await page.getByLabel('Your hunger').focus();
  await page.getByLabel('Your hunger').press('Home');
  await page.getByLabel('Your hunger').press('ArrowRight');
  await expect(page.getByText('+14.85% attack damage', {exact: true})).toBeVisible();
  await page.getByLabel('Target Congenital Hypoalgesia').selectOption('2');
  await expect(page.locator('.arena-weight-reduction')).toHaveText('Congenital reduces incoming damage by 0% at these weights.');
  await page.getByRole('button', { name: 'Mutations', exact: true }).click();
  const mutationSearch = page.getByRole('textbox', { name: /search mutations/i });
  await mutationSearch.fill('Hemomania');
  await expect(page.getByRole('heading', { name: 'Hemomania', exact: true })).toBeVisible();
  await mutationSearch.fill('Hypermetabolic');
  const foodTable = page.getByRole('table', {name: 'Extra damage at each food level'});
  await expect(foodTable.getByRole('row').filter({has: page.getByRole('rowheader', {name: '50%', exact: true})}).getByRole('cell')).toHaveText(['7.5%', '10%', '12.5%']);
  await mutationSearch.fill('Congenital');
  const weights = page.getByRole('table', {name: 'Damage reduction against a 1,000 kg attacker'});
  await expect(weights.getByRole('row').filter({has: page.getByRole('rowheader', {name: '600 kg'})}).getByRole('cell')).toHaveText(['15%', '20%', '20%']);
  await mutationSearch.fill('95%');
  await expect(page.getByRole('heading', {name: 'Gastronomic Regeneration'})).toBeVisible();
  await checkSourceControls();
  if (errors.length) throw new Error(errors.join('\n'));
  console.log('All five tabs passed. Saved selections, growth controls, wildlife, Combat Arena and mutation search passed.');
} finally {
  await browser.close();
}
