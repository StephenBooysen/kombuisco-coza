// Kombuis's frame in a real browser (Phase 1, steps 2–7; K08): every studio on the rail and every item of its sidebar,
// current states, no reload between studios, deep links, the error card, phone width, keyboard focus, and WCAG 2.2 AA
// with axe. The K08 additions (search, themes, the side panel, the layouts) are in frame.spec.js.
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function signIn(page, personId) {
  await page.goto('/login');
  await page.locator(`button[name="personId"][value="${personId}"]`).click();
  // A person with no profile yet (Naledi, when this file runs on its own) is sent to onboarding: skip it.
  await page.waitForLoadState('domcontentloaded');
  if (page.url().includes('/onboarding')) await page.locator('#onboarding').getByRole('button', { name: 'Skip for now' }).click();
  await expect(page.locator('#noobly-content h1')).toBeVisible();
}

async function expectNoAxeViolations(page, label) {
  const result = await new AxeBuilder({ page }).withTags(AA).analyze();
  const summary = result.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')})`);
  expect(summary, `axe on ${label}`).toEqual([]);
}

test('the sign-in page has no AA violations', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Who are you today?');
  await expectNoAxeViolations(page, '/login');
});

test('every studio on the rail and every item of its sidebar goes somewhere, shows its current state, and passes axe (K08)', async ({ page }) => {
  test.setTimeout(420_000); // some 60 pages; axe scans each studio's first page
  await signIn(page, 'stevie');
  const groups = await page.locator('#noobly-rail .kf-rail__item').evaluateAll((els) => els.map((e) => e.dataset.group));
  // shell.yaml's order (K08); a studio none of whose apps is hosted here is left off (Security in this run).
  const ORDER = ['home', 'product', 'design', 'build', 'ops', 'security', 'commons', 'teammates', 'console'];
  expect(groups.filter((g) => ORDER.includes(g))).toEqual(groups);
  expect(groups).toEqual(ORDER.filter((g) => groups.includes(g)));
  for (const g of ['home', 'product', 'design', 'build', 'commons', 'teammates', 'console']) expect(groups).toContain(g);

  const visited = [];
  for (const group of groups) {
    await page.locator(`#noobly-rail [data-group="${group}"]`).click();
    await expect(page.locator(`#noobly-rail [data-group="${group}"]`)).toHaveAttribute('aria-current', 'page');
    await expect(page.locator('#noobly-content h1')).toBeVisible();
    await expectNoAxeViolations(page, group);
    const items = await page.locator('#noobly-sidebar [data-item]').evaluateAll((els) => els.map((e) => e.dataset.item));
    expect(items.length, `${group} has items`).toBeGreaterThan(0);
    for (const key of items) {
      await page.locator(`#noobly-sidebar [data-item="${key}"]`).click();
      await expect(page.locator(`#noobly-sidebar [data-item="${key}"]`)).toHaveAttribute('aria-current', 'page');
      await expect(page.locator('#noobly-content h1')).toBeVisible();
      await expect(page.locator('#noobly-content')).not.toContainText('Page not found');
      await expect(page.locator(`#noobly-rail [data-group="${group}"]`)).toHaveAttribute('aria-current', 'page');
      visited.push(`${group}/${key}`);
    }
  }
  expect(visited.length).toBeGreaterThan(40);
});

test('Home has four items on its sidebar; Overview, Lifecycle and Teams & roles open from links, off the rail (K08)', async ({ page }) => {
  await signIn(page, 'lerato-m');
  await page.locator('#noobly-rail [data-group="home"]').click();
  await expect(page.locator('#noobly-sidebar [data-item]')).toHaveText(['For you', 'Approvals inbox', 'Activity', 'Metrics'].map((t) => new RegExp(t)));
  for (const [path, title] of [['/home/overview', 'From idea to merged code'], ['/home/lifecycle', 'Lifecycle'], ['/home/teams', 'Teams & roles']]) {
    await page.goto(path);
    await expect(page.locator('#noobly-content h1')).toHaveText(title);
    await expect(page.locator('#noobly-rail [data-group="home"]')).toHaveAttribute('aria-current', 'page');
  }
});

test('every Home screen is built: Metrics, the last placeholder, is a real page', async ({ page }) => {
  await signIn(page, 'lerato-m');
  await page.locator('#noobly-rail [data-group="home"]').click();
  await page.locator('#noobly-sidebar [data-nav="metrics"]').click();
  await expect(page.locator('#noobly-content h1')).toHaveText('Metrics');
  await expect(page.locator('#noobly-content')).not.toContainText('Not built yet');
  await expect(page).toHaveTitle('Metrics · Home · Kombuis');
});

test('switching studios never reloads the page, and the sidebar follows', async ({ page }) => {
  await signIn(page, 'thabo-n');
  await page.evaluate(() => { window.__nooblyNoReload = 'still here'; });
  for (const group of ['product', 'design', 'commons', 'home']) {
    await page.locator(`#noobly-rail [data-group="${group}"]`).click();
    await expect(page.locator(`#noobly-rail [data-group="${group}"]`)).toHaveAttribute('aria-current', 'page');
  }
  await expect(page.locator('#noobly-sidebar .kf-side__tag')).toHaveText('Home');
  expect(await page.evaluate(() => window.__nooblyNoReload)).toBe('still here');
  expect(await page.evaluate(() => performance.getEntriesByType('navigation').length)).toBe(1);
  await page.goBack();
  await expect(page.locator('#noobly-rail [data-group="commons"]')).toHaveAttribute('aria-current', 'page');
});

test('a deep link loads the same screen after a refresh, with the chat slot for an item', async ({ page }) => {
  await signIn(page, 'lerato-m');
  await page.goto('/product/specs/PRD-031');
  // The Spec page (the Factory's Product section) is titled with the spec's name, as in its mockup.
  await expect(page.locator('#noobly-content h1')).toHaveText('Same-day delivery slots');
  await expect(page.locator('#noobly-chat')).toBeVisible();
  await expect(page.locator('#noobly-chat')).toContainText('Team chat');
  await page.reload();
  // The Spec page (the Factory's Product section) is titled with the spec's name, as in its mockup.
  await expect(page.locator('#noobly-content h1')).toHaveText('Same-day delivery slots');
  await expect(page.locator('#noobly-sidebar [data-nav="specs"]')).toHaveAttribute('aria-current', 'page');
  // K08: Architecture is the Design studio's now; leaving the item for the Product board closes its chat.
  await page.locator('#noobly-sidebar').getByRole('link', { name: 'Product board' }).click();
  await expect(page.locator('#noobly-chat')).toBeHidden();
});

test('the hosted stub app renders inside the frame', async ({ page }) => {
  await signIn(page, 'priya-s');
  await page.goto('/hello/');
  await expect(page.locator('#noobly-content h1')).toHaveText('Hello, Priya S.');
  await expect(page.locator('#noobly-content')).toHaveAttribute('data-module', 'hello-app');
  // On no studio's sidebar: it opens from its link, and its own navigation fills the sidebar.
  await expect(page.locator('#noobly-rail [aria-current="page"]')).toHaveCount(0);
});

test('a module that fails shows an error card, and the rest of NooblyJS keeps working', async ({ page }) => {
  page.on('pageerror', () => {}); // the import failure is expected
  await signIn(page, 'stevie');
  await page.goto('/throwing');
  await expect(page.getByRole('alert')).toContainText("Throwing couldn't load this page");
  await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible();
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await page.locator('#noobly-rail [data-group="product"]').click();
  await expect(page.locator('#noobly-content h1')).toHaveText('Product Factory');
  await expectNoAxeViolations(page, 'after the error');
});

test('at phone width there is no horizontal scroll and controls stay at least 44px', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await signIn(page, 'stevie');
  for (const path of ['/', '/home/lifecycle', '/product/specs/PRD-031', '/product/architecture/PRD-031', '/product/ux/PRD-031', '/product/ui/PRD-031', '/platform/settings', '/dev/styleguide', '/factory']) {
    await page.goto(path);
    await expect(page.locator('#noobly-content h1')).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `${path} scrolls sideways`).toBeLessThanOrEqual(0);
    const small = await page.locator('.kf-rail__item, .kf-rail__search, .nav__item, .btn, .kf-top button, .kf-top a').evaluateAll((els) => els
      .filter((e) => e.offsetParent !== null)
      .map((e) => ({ text: e.textContent.trim().slice(0, 20), h: e.getBoundingClientRect().height }))
      .filter((r) => r.h < 44));
    expect(small, `${path}: controls under 44px`).toEqual([]);
  }
});

test('keyboard: the skip link comes first and jumps to the content; focus is visible', async ({ page }) => {
  await signIn(page, 'stevie');
  await page.goto('/home/overview');
  await expect(page.locator('#noobly-content h1')).toBeVisible();
  await page.keyboard.press('Tab');
  const skip = page.locator('.skip-link');
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press('Enter');
  await expect(page.locator('#noobly-content')).toBeFocused();
  await page.locator('#noobly-sidebar [data-nav="approvals"]').focus();
  const outline = await page.locator('#noobly-sidebar [data-nav="approvals"]').evaluate((e) => getComputedStyle(e).outlineStyle);
  expect(outline).not.toBe('none');
});

test('the styleguide shows every component and passes axe', async ({ page }) => {
  await signIn(page, 'stevie');
  await page.goto('/dev/styleguide');
  for (const heading of ['Colour', 'Type', 'Buttons', 'Status pills', 'Stat cards', 'List rows', 'Data table', 'Kanban columns',
    'Timeline', 'Meters', 'Process chevrons', 'Stage strip', 'Swimlane', 'Checklist', 'Notices', 'Icons']) {
    await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
  }
  await expectNoAxeViolations(page, '/dev/styleguide');
});

// ---- nooblyjs-ai-teammate in the frame: the pattern for every hosted app (roadmap hosted-app checklist) ----

test('Teammates loads into the frame: roster to profile and back with no reload, in NooblyJS type', async ({ page }) => {
  await signIn(page, 'lerato-m');
  await page.evaluate(() => { window.__nooblyNoReload = 'still here'; });
  await page.locator('#noobly-rail [data-group="teammates"]').click();
  await expect(page).toHaveURL(/\/teammates\/team$/);
  await expect(page.locator('#noobly-content')).toHaveAttribute('data-module', 'teammates');
  await expect(page.locator('#noobly-sidebar [data-nav="team"]')).toHaveAttribute('aria-current', 'page');
  const card = page.locator('#noobly-content a.tmk-card').first();
  await expect(card).toBeVisible();
  // The roster is built from the kit's components, so it is in NooblyJS type.
  expect(await page.locator('#noobly-content h1').evaluate((e) => getComputedStyle(e).fontFamily)).toMatch(/Bricolage Grotesque/);
  await card.click();
  await expect(page).toHaveURL(/\/teammates\/team\/[a-z0-9-]+$/);
  await expect(page.locator('#noobly-sidebar [data-nav="profiles"]')).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('#noobly-content h1')).toBeVisible();
  await page.goBack();
  await expect(page.locator('#noobly-content a.tmk-card').first()).toBeVisible();
  await page.locator('#noobly-rail [data-group="product"]').click();
  await expect(page.locator('#noobly-content h1')).toHaveText('Product Factory');
  expect(await page.evaluate(() => window.__nooblyNoReload)).toBe('still here');
  expect(await page.evaluate(() => performance.getEntriesByType('navigation').length)).toBe(1);
});

test('Teammates pages follow the NooblyJS matrix: a Viewer gets "Not for your role" on Owner pages', async ({ page }) => {
  await signIn(page, 'naledi-k');
  await page.goto('/teammates/settings');
  await expect(page.locator('#noobly-content h1')).toHaveText('Not for your role');
  await expect(page.locator('#noobly-sidebar [data-nav="settings"]')).toHaveCount(0);
  await page.goto('/teammates/team');
  await expect(page.locator('#noobly-content a.tmk-card').first()).toBeVisible();
  // Manager-only controls are hidden for a Viewer (the API refuses them too).
  await expect(page.locator('#noobly-content .tm-kit')).not.toHaveClass(/can-manage/);
});

test('Teammates at phone width: no sideways scroll', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await signIn(page, 'stevie');
  for (const path of ['/teammates/team', '/teammates/billing', '/teammates/timeline']) {
    await page.goto(path);
    await expect(page.locator('#noobly-content h1')).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `${path} scrolls sideways`).toBeLessThanOrEqual(0);
  }
});
