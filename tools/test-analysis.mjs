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
  await page.getByRole('button', { name: 'Open Baryonyx', exact: true }).click();
  await expect(page.getByRole('img', {name:'Baryonyx species artwork'})).toBeVisible();
  await expect(page.locator('.age-stages')).toContainText('1h 58m 30s');
  await page.getByRole('button',{name:'Set growth to 100%'}).click();
  await expect(page.locator('.playable-stats')).toContainText('165');
  await page.locator('.age-markers button').last().click();
  await expect(page.locator('.playable-stats')).toContainText('156.75');
  await page.getByRole('tab',{name:'Survival'}).click();
  await page.getByLabel('Blood remaining after bleeding').fill('50');
  await expect(page.locator('.blood-loss')).toContainText('300.56 HP');
  await expect(page.locator('.blood-control')).toContainText('1.5×');
  await page.getByRole('tab',{name:'Capabilities'}).click();
  await expect(page.locator('.species-attacks')).toContainText('156.75 HP per hit');
  await expect(page.locator('.species-attacks')).toContainText('Sharpen claws');
  const clawSwitch = page.getByRole('switch',{name:'Sharpened claws',exact:true});
  const underwater = page.locator('.species-attack-card').filter({has:page.getByRole('heading',{name:'Underwater strike'})});
  await expect(clawSwitch).not.toBeChecked();
  await expect(underwater).toContainText('209 HP per hit');
  await clawSwitch.check();
  await expect(underwater).toContainText('261.25 HP per hit');
  await expect(page.locator('.species-attack-card').filter({hasText:'Swimming bite'})).toContainText('209 HP per hit');
  await clawSwitch.uncheck();
  await expect(underwater).toContainText('209 HP per hit');
  await page.getByRole('button',{name:'Species library', exact:true}).first().click();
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
    await expect(chart.locator('.chart-live')).toContainText('32% growth');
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
  await expect(page.locator('.species-data-table tbody tr')).toHaveCount(24);
  await page.getByLabel('Statistics group').selectOption('aging');
  await expect(page.locator('.species-data-table tbody tr').filter({hasText:'Baryonyx'})).toContainText('4h 16m 45s');
  await page.getByLabel('Statistics group').selectOption('core');
  await page.getByLabel('Oviraptor table condition').selectOption('Frail');
  await page.getByRole('button', { name: 'Wildlife', exact: true }).click();
  await expect(page.locator('.species-data-table tbody tr')).toHaveCount(8);
  await page.getByRole('button', { name: 'Explore scatter plot', exact: true }).click();
  await expect(page.getByRole('img', { name: /scatter plot/i })).toBeVisible();
  await checkSourceControls();

  await page.getByRole('button', { name: 'Combat Arena', exact: true }).click();
  await page.locator('#your-species').selectOption('baryonyx');
  const sharp = page.getByRole('switch',{name:'Your sharpened claws'});
  const firstHit = page.locator('.combat-results strong').first();
  await expect(sharp).not.toBeChecked();
  await page.locator('#attack').selectOption('GA_DirectionalBaryonyxBiteUnderwater');
  await expect(firstHit).toHaveText('200');
  await sharp.check();
  await expect(firstHit).toHaveText('250');
  await expect(page.locator('.claw-preview')).toContainText('(+50)');
  await page.locator('#attack').selectOption('baryonyx-damage-directionalswimming');
  await expect(firstHit).toHaveText('200');
  await page.locator('#attack').selectOption('GA_DirectionalBaryonyxBiteUnderwater');
  await page.locator('#your-growth').fill('100');
  await expect(firstHit).toHaveText('275');
  await page.locator('.age-markers button').last().click();
  await expect(firstHit).toHaveText('261.25');
  await expect(page.getByLabel('Your bite force')).toHaveText('156.75');
  await page.locator('.arena-conditions summary').first().click();
  await page.getByLabel('Your additional blood loss percentage').fill('50');
  await expect(page.locator('.arena-blood-result')).toContainText('300.564 HP');
  await page.locator('.arena-conditions summary').first().click();
  await page.locator('#your-species').selectOption('oviraptor');
  await expect(sharp).toHaveCount(0);
  await page.locator('#your-growth').fill('75');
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
  await expect(page.locator('.arena-weight-reduction')).toHaveText('Congenital reduces damage by 0% at these weights.');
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
  await page.getByRole('button',{name:'Map', exact:true}).click();
  await page.locator('.gateway-spawns summary').click();
  await page.getByLabel('Spawn species').selectOption('baryonyx');
  await expect(page.locator('.gateway-spawns .spawn-link')).toHaveCount(8);
  await page.getByRole('button',{name:'Patch notes',exact:true}).click();
  const changes=page.locator('.patch-scroll tbody tr');
  await expect(changes).toHaveCount(24);
  const headings = ['Dinosaur', 'Before patch', 'After patch', 'Change (%)', 'At full decay'];
  await expect(page.locator('.patch-scroll thead th')).toHaveText(headings);
  await expect(changes.locator('td')).toHaveCount(24 * 4);
  const growthPicker = page.getByLabel('Compare at growth');
  const cells = name => changes.filter({hasText:name}).locator('td');
  const beforeColumn = () => changes.locator('td:first-of-type').allTextContents();
  await expect(growthPicker).toHaveValue('100');
  await expect(cells('Deinosuchus')).toHaveText(['13,500 kg','13,500 kg','0%','13,500 kg']);
  await expect(cells('Baryonyx')).toHaveText(['—','2,024 kg','New','2,024 kg']);
  const oldWeights = await beforeColumn();
  await growthPicker.selectOption('87.5');
  expect(await beforeColumn()).toEqual(oldWeights);
  await expect(cells('Deinosuchus')).toHaveText(['13,500 kg','10,750 kg','−20.37%','10,750 kg']);
  await expect(cells('Allosaurus').nth(2)).toHaveText('−14.69%');
  await page.getByRole('button',{name:'Bite force',exact:true}).click();
  await expect(page.locator('.patch-scroll thead th')).toHaveText(headings);
  const oldBites = await beforeColumn();
  await expect(cells('Tyrannosaurus')).toHaveText(['770','735','−4.55%','≈ 698.25']);
  await growthPicker.selectOption('100');
  expect(await beforeColumn()).toEqual(oldBites);
  await expect(cells('Tyrannosaurus')).toHaveText(['770','770','0%','731.5']);
  await expect(cells('Allosaurus')).toHaveText(['138.02','138','−0.01%','131.1']);
  await expect(cells('Austroraptor')).toHaveText(['46.003','46','−0.01%','43.7']);
  await page.getByRole('button',{name:'Frail',exact:true}).click();
  expect(await beforeColumn()).toEqual(oldBites);
  await expect(cells('Baryonyx').last()).toHaveText('135');
  await page.getByRole('button',{name:'Sprint speed',exact:true}).click();
  const oldSpeeds = await beforeColumn();
  await expect(cells('Baryonyx').last()).toHaveText('29.74 km/h');
  await growthPicker.selectOption('75');
  await expect(page.locator('.patch-scroll thead th')).toHaveText(headings);
  expect(await beforeColumn()).toEqual(oldSpeeds);
  await expect(cells('Baryonyx').last()).toHaveText('≈ 29.74 km/h');
  await page.getByRole('button',{name:'Prime',exact:true}).click();
  expect(await beforeColumn()).toEqual(oldSpeeds);
  await expect(cells('Carnotaurus')).toHaveText(['55.63 km/h','49.5 km/h','−11.03%','≈ 44.55 km/h']);
  await page.getByRole('tab',{name:'Gameplay'}).click();
  await expect(page.getByRole('heading',{name:'Blood loss'})).toBeVisible();
  await page.getByRole('tab',{name:'Gateway'}).click();
  await expect(page.getByRole('button',{name:'Open map',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Night mode',exact:true}).click();
  if (errors.length) throw new Error(errors.join('\n'));
  console.log('All eight tabs opened. Growth, aging, blood loss, saved comparisons, wildlife, mutations, Baryonyx spawns and patch comparisons passed.');
} finally {
  await browser.close();
}
