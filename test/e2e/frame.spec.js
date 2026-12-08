// K08 in a real browser: Ctrl K finds a record by its id and by its title and opens it on the record page; a gate opens
// on the gate page; a person on theirs; the side panel's width (400 px) folds the rail to a strip of icons with search;
// light and dark themes and the density setting; the notification centre; keyboard and axe (WCAG 2.2 AA) throughout.
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function signIn(page, personId) {
  await page.goto('/login');
  await page.locator(`button[name="personId"][value="${personId}"]`).click();
  await page.waitForLoadState('domcontentloaded');
  if (page.url().includes('/onboarding')) await page.locator('#onboarding').getByRole('button', { name: 'Skip for now' }).click();
  await expect(page.locator('#noobly-content h1')).toBeVisible();
}

async function expectNoAxeViolations(page, label) {
  const result = await new AxeBuilder({ page }).withTags(AA).analyze();
  const summary = result.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')})`);
  expect(summary, `axe on ${label}`).toEqual([]);
}

const search = (page) => page.locator('#kf-search');
const input = (page) => search(page).getByRole('combobox');

test('Ctrl K finds a record by its id and by its title, and Enter opens it on the record page', async ({ page }) => {
  await signIn(page, 'lerato-m');
  // The rail carries the brand's mark and name (CHG-001), from the host, not the kit.
  await expect(page.locator('#noobly-rail .kf-rail__logo')).toHaveAttribute('aria-label', 'Kombuis');
  await expect(page.locator('#noobly-rail .kf-rail__logo img')).toHaveAttribute('src', '/kombuisco/brand/kombuisco-mark-dark.svg');
  await page.keyboard.press('Control+k');
  await expect(search(page)).toBeVisible();
  await expect(input(page)).toBeFocused();
  await input(page).fill('EP-031');
  const first = search(page).getByRole('option').first();
  await expect(first).toContainText('EP-031');
  await expect(first).toContainText('Same-day delivery slots');
  await expectNoAxeViolations(page, 'the search');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/home\/records\/EP-031$/);
  await expect(page.locator('#noobly-content h1')).toHaveText('Same-day delivery slots');
  await expect(search(page)).toBeHidden();

  await page.keyboard.press('Control+k');
  await input(page).fill('same-day delivery slots');
  await expect(search(page).getByRole('option', { name: /EP-031 Same-day delivery slots/ }).first()).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(search(page)).toBeHidden();
});

test('the record page: properties, the markdown body, the delivery flow, and the Activity, Commons and Links tabs', async ({ page }) => {
  await signIn(page, 'lerato-m');
  await page.goto('/home/records/EP-031');
  const content = page.locator('#noobly-content');
  await expect(content.locator('h1')).toHaveText('Same-day delivery slots');
  await expect(content.getByRole('navigation', { name: 'Delivery flow' })).toBeVisible();
  await expect(content.getByRole('heading', { name: 'Properties' })).toBeVisible();
  await expect(content.getByRole('heading', { name: 'Description' })).toBeVisible();
  const tabs = content.getByRole('tab');
  await expect(tabs).toHaveText(['Activity', 'Commons', 'Links']);
  await expect(tabs.first()).toHaveAttribute('aria-selected', 'true');
  await tabs.first().focus();
  await page.keyboard.press('ArrowRight');
  await expect(tabs.nth(1)).toBeFocused();
  await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
  await expect(content.getByRole('tabpanel')).toContainText(/Working on|Question|Decision/);
  await tabs.nth(2).click();
  await expect(content.getByRole('tabpanel').getByRole('link', { name: 'ID-077' })).toBeVisible();
  await expectNoAxeViolations(page, 'the record page');
  await page.goto('/home/records/NOPE-1');
  await expect(content).toContainText('There is no record NOPE-1.');
});

test('a gate opens on the gate page with the K05 card; a person from the search on their page', async ({ page }) => {
  await signIn(page, 'stevie');
  await page.goto('/home/records/PP-031');
  await expect(page).toHaveURL(/\/home\/gates\/PP-031$/);
  await expect(page.locator('#noobly-content kr-approval-gate')).toBeVisible();
  await expect(page.locator('#noobly-content').getByRole('navigation', { name: 'Delivery flow' })).toBeVisible();
  await expectNoAxeViolations(page, 'the gate page');
  await page.keyboard.press('Control+k');
  await input(page).fill('lerato');
  const person = search(page).getByRole('option').first();
  await expect(person).toBeVisible();
  await person.click();
  await expect(page).toHaveURL(/\/home\/people\/lerato-m$/);
  await expect(page.locator('#noobly-content')).toContainText('Access role');
  await expectNoAxeViolations(page, 'a person');
});

test('the side panel (400 px): the rail is a strip of icons with search, nothing scrolls sideways, targets stay 44 px', async ({ page }) => {
  await page.setViewportSize({ width: 400, height: 800 });
  await signIn(page, 'stevie');
  for (const path of ['/', '/product', '/home/records/EP-031', '/home/approvals', '/commons']) {
    await page.goto(path);
    await expect(page.locator('#noobly-content h1')).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `${path} scrolls sideways`).toBeLessThanOrEqual(0);
    const small = await page.locator('.kf-rail__item, .kf-rail__search, .kf-top button, .kf-top a').evaluateAll((els) => els
      .filter((e) => e.offsetParent !== null).map((e) => ({ what: e.className, h: e.getBoundingClientRect().height })).filter((r) => r.h < 44));
    expect(small, `${path}: targets under 44px`).toEqual([]);
  }
  const railBox = await page.locator('#noobly-rail').boundingBox();
  expect(railBox.height).toBeLessThan(80);
  await page.locator('#noobly-rail .kf-rail__search').click();
  await expect(search(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expectNoAxeViolations(page, 'the side panel');
});

test('the portfolio switcher: a portfolio holds the products, so choosing one is announced, says what it holds, and stays across studios and a reload', async ({ page }) => {
  await signIn(page, 'lerato-m');
  await page.goto('/product');
  const pick = page.locator('#noobly-sidebar').getByLabel('Portfolio');
  // The test run's sample catalogue: Product Studio's portfolios, in its order.
  await expect(pick.locator('option')).toHaveText(['All portfolios', 'Digital', 'Buying', 'Banking']);
  await pick.focus(); // as a keyboard user's would be: the redrawn sidebar gives the focus back to the switcher
  await pick.selectOption({ label: 'Digital' });
  await expect(page.locator('#noobly-announce')).toHaveText('Showing Digital in every studio.');
  await expect(page.locator('#noobly-sidebar .kf-portfolio__hint')).toHaveText('Products 8 · Value streams 4');
  await expect(page.locator('#noobly-sidebar').getByLabel('Portfolio')).toBeFocused();
  await expectNoAxeViolations(page, 'the portfolio switcher');

  await page.locator('#noobly-rail [data-group="design"]').click();
  await expect(page.locator('#noobly-sidebar').getByLabel('Portfolio')).toHaveValue('pfl_digital');
  await page.reload();
  await expect(page.locator('#noobly-sidebar').getByLabel('Portfolio')).toHaveValue('pfl_digital');
  await page.locator('#noobly-sidebar').getByLabel('Portfolio').selectOption({ label: 'All portfolios' });
  await expect(page.locator('#noobly-announce')).toHaveText('All portfolios');
  await expect(page.locator('#noobly-sidebar .kf-portfolio__hint')).toHaveCount(0);
});

test('the user menu switches to the dark theme and compact density; the choice stays after a reload, and dark passes axe', async ({ page }) => {
  await signIn(page, 'priya-s');
  await page.goto('/home/records/EP-031');
  await page.locator('#noobly-sidebar [data-action="user-menu"]').click();
  const menu = page.locator('#kf-user-menu');
  await expect(menu).toBeVisible();
  await menu.getByRole('radio', { name: 'Dark' }).check();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await menu.getByRole('radio', { name: 'Compact' }).check();
  await expect(page.locator('html')).toHaveAttribute('data-density', 'compact');
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await page.reload();
  await expect(page.locator('#noobly-content h1')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('html')).toHaveAttribute('data-density', 'compact');
  await expectNoAxeViolations(page, 'the record page, dark');
  await page.goto('/');
  await expect(page.locator('#noobly-content h1')).toBeVisible();
  await expectNoAxeViolations(page, 'For you, dark');
});

test('the notification centre opens from the bell, closes with Escape, and gives focus back', async ({ page }) => {
  // Not Naledi: her first sign-in and onboarding belong to people.spec.js, which runs later on the same data.
  await signIn(page, 'lerato-m');
  const bell = page.locator('#noobly-topbar [data-action="notices"]');
  await bell.click();
  const panel = page.locator('#kf-notices');
  await expect(panel).toBeVisible();
  await expect(panel.getByRole('heading', { level: 2 })).toBeVisible();
  await expectNoAxeViolations(page, 'the notification centre');
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(bell).toBeFocused();
});

test('the list layout over the factory\'s work items: filters with counts, search, a saved view, list, board and timeline, the empty state', async ({ page }) => {
  await signIn(page, 'stevie');
  await page.goto('/dev/layouts');
  const content = page.locator('#noobly-content');
  await expect(content.locator('h1')).toHaveText('Kombuis layouts');
  const toolbar = content.locator('kr-list-toolbar');
  const table = content.locator('kr-data-table');
  await expect(table).toBeVisible();
  await expect(table.getByRole('link', { name: 'Same-day delivery slots' })).toBeVisible();
  // One filter: only stories; the search narrows it again.
  await toolbar.getByRole('button', { name: /^Story/ }).click();
  await expect(table.getByRole('row')).not.toHaveCount(1);
  for (const id of await table.locator('tbody th').allTextContents()) expect(id).toMatch(/^ST-/);
  // Save the view, clear it, and choose it again.
  await content.getByRole('button', { name: 'Save view' }).click();
  await content.getByLabel('Name this view').fill('Stories');
  await content.getByLabel('Name this view').press('Enter');
  await expect(content.locator('.kl__said')).toHaveText('Saved the view “Stories”.');
  await toolbar.getByRole('combobox').selectOption({ label: 'All' });
  await expect(table.locator('tbody th').first()).not.toHaveText(/^ST-/);
  await toolbar.getByRole('combobox').selectOption({ label: 'Stories' });
  await expect(table.locator('tbody th').first()).toHaveText(/^ST-/);
  // The board and the timeline.
  await toolbar.getByRole('button', { name: 'Board' }).click();
  await expect(content.locator('kr-kanban')).toBeVisible();
  await toolbar.getByRole('button', { name: 'Timeline' }).click();
  await expect(content.locator('.kl-tl')).toBeVisible();
  await expectNoAxeViolations(page, 'the list layout');
  // A search that matches nothing shows the filtered empty state, through kr-state.
  await toolbar.getByRole('searchbox').fill('nothing will match this');
  await expect(content.locator('kr-state[kind="empty"]')).toHaveAttribute('heading', 'Nothing matches these filters');
});
