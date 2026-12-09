// Portfolios and products, in a real browser. The board filters by portfolio, then value stream, then product, and files
// a new idea by pressing the catalogue's labels (it reads the catalogue until K10). Kombuis K09's portfolio layer: the
// Portfolios page and its tabs (the catalogue imported once at the start), a portfolio, a product's gate approvers, a
// portfolio epic through the four-step wizard into the Funnel, and the Strategy page with a new goal. With axe and phone
// width. test/kombuisco/portfolio.test.js covers the rules through /v1; the Product section's catalogue tests the labels.
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const content = (page) => page.locator('#noobly-content');

async function signIn(page, personId) {
  await page.goto('/login');
  await page.locator(`button[name="personId"][value="${personId}"]`).click();
  await expect(content(page).locator('h1')).toBeVisible();
}
async function expectNoAxeViolations(page, label) {
  const result = await new AxeBuilder({ page }).include('#noobly-content').withTags(AA).analyze();
  const summary = result.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')})`);
  expect(summary, `axe on ${label}`).toEqual([]);
}

test('the board filters by portfolio, then by value stream and product within it', async ({ page }) => {
  await signIn(page, 'lerato-m');
  await page.goto('/product/board');
  const filters = content(page).getByRole('navigation', { name: 'Filter the board' });
  await expect(filters.getByRole('link', { name: /Digital/ })).toContainText('13');
  await expect(filters.getByRole('link', { name: /Buying/ })).toContainText('0');
  await filters.getByRole('link', { name: /Digital/ }).click();
  const streams = content(page).getByRole('navigation', { name: 'Value streams in Digital' });
  await expect(streams.getByRole('link', { name: /Rewards/ })).toContainText('2');
  await streams.getByRole('link', { name: /Digital Commerce/ }).click();
  await expect(page).toHaveURL(/valueStream=Digital%20Commerce/);
  const products = content(page).getByRole('navigation', { name: 'Products in Digital Commerce' });
  await expect(products.getByRole('link', { name: /Delivery/ })).toContainText('5');
  await products.getByRole('link', { name: /Delivery/ }).click();
  await expect(page).toHaveURL(/product=Delivery/);
  await expect(content(page).locator('.kanban__card')).toHaveCount(5);
  await expectNoAxeViolations(page, 'Board filtered to a product');
});

const csrf = async (page) => ({ 'x-csrf-token': (await page.context().cookies()).find((c) => c.name === 'noobly.csrf')?.value ?? '' });
async function phoneWidth(page) {
  await page.setViewportSize({ width: 375, height: 800 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
  await page.setViewportSize({ width: 1280, height: 720 });
}

test('the board files a new idea by pressing the catalogue\'s labels (until K10)', async ({ page }) => {
  await signIn(page, 'priya-s');
  // The catalogue's labels, through its API: the old Portfolios page that typed them is retired (K09).
  for (const [path, data] of [['portfolios', { name: 'Pharmacy' }], ['products', { name: 'Prescriptions', portfolio: 'Pharmacy' }]]) {
    const res = await page.request.post(`/product/api/v1/catalogue/${path}`, { data, headers: await csrf(page) });
    expect(res.status()).toBe(201);
  }
  await page.goto('/product/board');
  await content(page).getByRole('button', { name: 'New idea' }).click();
  const form = content(page).locator('[data-form="new-idea"]');
  await expect(form.locator('select')).toHaveCount(0);
  await form.getByLabel('Title').fill('Repeat prescriptions');
  await form.getByRole('button', { name: 'Pharmacy', exact: true }).click();
  await expect(form.getByRole('button', { name: 'Prescriptions', exact: true })).toBeVisible();
  await expect(form.getByRole('button', { name: 'Delivery', exact: true })).toBeHidden();
  await form.getByRole('button', { name: 'Prescriptions', exact: true }).click();
  await expect(form.getByRole('button', { name: 'Prescriptions', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expectNoAxeViolations(page, 'New idea with label pickers');
  await form.getByRole('button', { name: 'Create idea' }).click();
  await expect(content(page).getByRole('status')).toContainText('was added to Ideas, in Prescriptions (Pharmacy).');
  await expect(content(page).getByRole('navigation', { name: 'Filter the board' }).getByRole('link', { name: /Pharmacy/ })).toContainText('1');
});

test('K09: the Portfolios page and its tabs show the imported catalogue; a portfolio\'s page; an old address opens what it became', async ({ page }) => {
  await signIn(page, 'lerato-m');
  await page.goto('/product/portfolios');
  await expect(content(page).locator('h1')).toHaveText('Portfolios');
  const tabs = content(page).getByRole('navigation', { name: 'The portfolio layer' });
  await expect(tabs.getByRole('link')).toHaveText(['Portfolios', 'Strategic themes', 'Value streams', 'Epics', 'Products']);
  await expect(content(page).locator('.pl-card__title a')).toHaveText(['Digital', 'Buying', 'Banking']);
  await expectNoAxeViolations(page, 'Portfolios');
  await phoneWidth(page);

  await content(page).getByRole('link', { name: 'Digital', exact: true }).click();
  await expect(content(page).locator('h1')).toHaveText('Digital');
  await expect(content(page).getByRole('heading', { name: 'Products and the value streams they deliver' })).toBeVisible();
  await expect(content(page).locator('.pl-stream h3')).toContainText(['Digital Commerce']);
  await expectNoAxeViolations(page, 'A portfolio');
  await phoneWidth(page);

  await page.goto('/product/portfolios/pfl_digital');
  await expect(content(page).locator('h1')).toHaveText('Digital');
  await expect(page).toHaveURL(/\/product\/portfolios\/PF-\d+$/);

  await tabsTo(page, 'Strategic themes');
  await expect(content(page).locator('h1')).toHaveText('Strategic themes');
  await expect(content(page).getByRole('link', { name: 'Solve the every day', exact: true })).toBeVisible();
  await expectNoAxeViolations(page, 'Strategic themes');
  await tabsTo(page, 'Value streams');
  await expect(content(page).getByRole('link', { name: 'Digital Commerce', exact: true })).toBeVisible();
  await expectNoAxeViolations(page, 'Value streams');
});

async function tabsTo(page, name) {
  await content(page).getByRole('navigation', { name: 'The portfolio layer' }).getByRole('link', { name, exact: true }).click();
}

test('K09: a product\'s gate approvers hold the Approver role; a Contributor\'s choice of a non-Approver is refused with the reason', async ({ page }) => {
  await signIn(page, 'lerato-m');
  await page.goto('/product/products');
  await expect(content(page).locator('h1')).toHaveText('Products');
  await expect(content(page).getByRole('link', { name: 'Delivery', exact: true })).toBeVisible();
  await expectNoAxeViolations(page, 'Products');
  await page.goto('/product/products/delivery');
  await expect(content(page).locator('h1')).toHaveText('Delivery');
  const build = content(page).getByLabel('Build package');
  await build.fill('priya-s');
  await content(page).getByRole('button', { name: 'Save', exact: true }).click();
  await expect(content(page).locator('[data-say][data-tone="error"]').first()).toContainText('Approver role');
  await build.fill('thabo-n');
  await content(page).getByLabel('Jira project key').fill('DLV');
  await content(page).getByRole('button', { name: 'Save', exact: true }).click();
  await expect(content(page).locator('[data-say]').first()).toHaveText('Saved.');
  await expect(content(page).getByLabel('Build package')).toHaveValue('thabo-n');
  await expectNoAxeViolations(page, 'A product');
  await phoneWidth(page);
});

test('K09: a portfolio epic through the four steps into the Funnel, on the board with its WSJF', async ({ page }) => {
  await signIn(page, 'lerato-m');
  await page.goto('/product/portfolio-epics');
  await expect(content(page).locator('h1')).toHaveText('Portfolio epics');
  await content(page).getByRole('link', { name: 'New portfolio epic' }).click();
  await expect(content(page).locator('h1')).toHaveText('New portfolio epic');
  const form = content(page).locator('[data-form="epic"]');
  await form.getByLabel('Title').fill('Same-day delivery everywhere');
  await form.getByLabel('Portfolio').selectOption({ label: 'Digital' });
  await form.getByLabel('Solve the every day').check();
  await expectNoAxeViolations(page, 'Epic create: basics');
  await form.getByRole('button', { name: 'Next' }).click();
  await form.getByLabel(/^For/).fill('shoppers');
  await form.getByRole('button', { name: 'Next' }).click();
  await form.getByLabel('Delivery').check();
  await form.getByLabel('MVP').fill('One store, orders under 30 lines.');
  await form.getByRole('button', { name: 'Next' }).click();
  await form.getByLabel('Size').selectOption('L');
  await form.getByLabel('Business value').selectOption('8');
  await form.getByLabel('Time criticality').selectOption('13');
  await form.getByLabel('Risk reduction and opportunity').selectOption('5');
  await expect(form.locator('[data-wsjf]')).toHaveText('WSJF 8.7');
  await expectNoAxeViolations(page, 'Epic create: size');
  await form.getByRole('button', { name: 'Submit to the Funnel' }).click();
  await expect(content(page).locator('h1')).toHaveText('Same-day delivery everywhere');
  await expect(content(page).locator('.pl-props')).toContainText('8.7');
  await expectNoAxeViolations(page, 'A portfolio epic');
  await phoneWidth(page);
  await page.goto('/product/portfolio-epics');
  await expect(content(page).getByRole('link', { name: 'Same-day delivery everywhere', exact: true })).toBeVisible();
  await expectNoAxeViolations(page, 'The portfolio epics board');
});

test('K09: the Strategy page of a portfolio, with a new goal and its key result', async ({ page }) => {
  await signIn(page, 'lerato-m');
  await page.goto('/product/strategy');
  await expect(content(page).locator('h1')).toHaveText('Strategy');
  await content(page).getByLabel('Show the strategy of').selectOption({ label: 'Portfolio: Digital' });
  await expect(content(page).locator('h1')).toHaveText('Strategy: Digital');
  await content(page).getByRole('button', { name: 'New goal' }).click();
  const form = content(page).locator('[data-form="goal"]');
  await form.getByLabel('Title').fill('More same-day orders');
  await form.getByLabel('Measure 1').fill('Same-day share (%)');
  await form.getByLabel('Baseline 1').fill('60');
  await form.getByLabel('Target 1').fill('90');
  await form.getByLabel('Now 1').fill('75');
  await form.getByRole('button', { name: 'Add the goal' }).click();
  const goal = content(page).locator('.pl-goal', { hasText: 'More same-day orders' });
  await expect(goal.getByRole('meter', { name: 'Same-day share (%)' })).toHaveAttribute('aria-valuenow', '50');
  await expectNoAxeViolations(page, 'Strategy');
  await phoneWidth(page);
});
