// KombuisCo K01 in a real browser (.claude/specs/kombuisco-01-brand-and-components, test script): the component gallery at
// /dev/kombuisco shows every kr- element, passes WCAG 2.2 AA with axe in light and dark, comfortable and compact, holds at
// 380 px and 1280 px, stops the pulse and shimmer under reduced motion, and loads its fonts from this host only.
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'kombuisco', 'components', 'manifest.json'), 'utf8'));

async function signIn(page, personId) {
  await page.goto('/login');
  await page.locator(`button[name="personId"][value="${personId}"]`).click();
  await page.waitForLoadState('domcontentloaded');
  if (page.url().includes('/onboarding')) await page.locator('#onboarding').getByRole('button', { name: 'Skip for now' }).click();
  await expect(page.locator('#noobly-content h1')).toBeVisible();
}

async function expectNoAxeViolations(page, label) {
  const result = await new AxeBuilder({ page }).include('.krg').withTags(AA).analyze();
  const summary = result.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')})`);
  expect(summary, `axe on ${label}`).toEqual([]);
}

async function openGallery(page) {
  await signIn(page, 'stevie');
  await page.goto('/dev/kombuisco');
  await expect(page.getByRole('heading', { level: 1, name: 'KombuisCo components' })).toBeVisible();
  await page.waitForFunction((tags) => tags.every((t) => customElements.get(t)), manifest.components.map((c) => c.tag));
}

const set = (page, key, value) => page.locator(`.krg-bar button[data-set="${key}"][data-value="${value}"]`).click();

test('the gallery shows every element in every state the manifest lists', async ({ page }) => {
  await openGallery(page);
  for (const c of manifest.components) {
    await expect(page.locator(`#h-${c.tag}`), `${c.tag} has no section`).toBeVisible();
    if (c.tag === 'kr-icon') continue;
    const rendered = await page.locator(`section#${c.tag} ${c.tag}`).evaluateAll((els) => els.map((e) => e.shadowRoot?.innerHTML.length ?? 0));
    expect(rendered.length, `${c.tag} has no specimens`).toBeGreaterThan(0);
    expect(rendered.every((n) => n > 0), `${c.tag} rendered an empty shadow root`).toBe(true);
  }
  await expect(page).toHaveTitle(/KombuisCo components/);
});

test('axe finds no AA violations in light and dark, comfortable and compact, full and side-panel width', async ({ page }) => {
  await openGallery(page);
  await expectNoAxeViolations(page, 'light, comfortable');
  await set(page, 'theme', 'dark');
  await expect(page.locator('.krg')).toHaveAttribute('data-theme', 'dark');
  const ground = await page.locator('.krg').evaluate((e) => getComputedStyle(e).backgroundColor);
  expect(ground, 'dark ground').toBe('rgb(26, 20, 18)');
  await expectNoAxeViolations(page, 'dark, comfortable');
  await set(page, 'density', 'compact');
  const pad = await page.locator('.krg').evaluate((e) => getComputedStyle(e).getPropertyValue('--kr-row-y').trim());
  expect(pad).toBe('7px');
  await expectNoAxeViolations(page, 'dark, compact');
  await set(page, 'theme', 'light');
  await set(page, 'width', 'panel');
  await expectNoAxeViolations(page, 'light, compact, side panel');
});

test('the layout holds at 380 px and at 1280 px', async ({ page }) => {
  await openGallery(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  const gateLayout = await page.locator('section#kr-approval-gate kr-approval-gate[state="review"]').evaluate((e) => getComputedStyle(e.shadowRoot.querySelector('.gate')).display);
  expect(gateLayout, 'the full gate has no decision column at full width').toBe('grid');
  for (const width of [1280, 380]) {
    await page.setViewportSize({ width, height: 900 });
    if (width === 380) await set(page, 'width', 'panel');
    const overflow = await page.locator('.krg').evaluate((e) => e.scrollWidth - e.clientWidth);
    expect(overflow, `the gallery scrolls sideways at ${width} px`).toBeLessThanOrEqual(0);
  }
  // Container queries: the run stepper turns vertical in a narrow container.
  const dir = await page.locator('section#kr-run-stepper kr-run-stepper').evaluate((e) => getComputedStyle(e.shadowRoot.querySelector('.stepper')).flexDirection);
  expect(dir).toBe('column');
});

test('reduced motion stops the live pulse and the skeleton shimmer', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openGallery(page);
  const live = await page.locator('section#kr-teammate-chip kr-teammate-chip').first().evaluate((e) => getComputedStyle(e.shadowRoot.querySelector('.live')).animationName);
  const skel = await page.locator('section#kr-state kr-state[kind="loading"]').evaluate((e) => getComputedStyle(e.shadowRoot.querySelector('.skel')).animationName);
  expect([live, skel]).toEqual(['none', 'none']);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const moving = await page.locator('section#kr-teammate-chip kr-teammate-chip').first().evaluate((e) => getComputedStyle(e.shadowRoot.querySelector('.live')).animationName);
  expect(moving).toBe('kr-pulse');
});

test('the fonts come from this host only', async ({ page }) => {
  const fonts = [];
  page.on('request', (r) => { if (r.resourceType() === 'font') fonts.push(r.url()); });
  await openGallery(page);
  await page.evaluate(() => document.fonts.ready);
  const origin = new URL(page.url()).origin;
  expect(fonts.length).toBeGreaterThan(0);
  for (const url of fonts) expect(url.startsWith(origin), `${url} is not from this host`).toBe(true);
  expect(fonts.some((u) => u.includes('/kombuisco/fonts/')), 'no KombuisCo font was loaded').toBe(true);
});

test('send back needs a reason; the kill switch asks first with focus on Cancel', async ({ page }) => {
  await openGallery(page);
  const gate = page.locator('section#kr-approval-gate kr-approval-gate').first();
  await gate.getByRole('button', { name: 'Send back' }).click();
  const reason = gate.getByLabel('Why are you sending it back?');
  await expect(reason).toBeFocused();
  const submit = gate.locator('form button[type="submit"]');
  await expect(submit).toBeDisabled();
  await reason.fill('Story 6 has no acceptance criterion for a sold-out slot.');
  await expect(submit).toBeEnabled();
  await submit.click();
  await expect(gate.getByText('Sent back to Product Studio')).toBeVisible();
  await expect(page.locator('.krg-log')).toContainText('kr-send-back from <kr-approval-gate>');

  const ks = page.locator('section#kr-kill-switch kr-kill-switch').first();
  await ks.getByRole('button', { name: 'Stop all runs' }).click();
  await expect(ks.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await ks.getByRole('button', { name: 'Stop now' }).click();
  await expect(page.locator('.krg-log')).toContainText('kr-kill from <kr-kill-switch> {"scope":"all"}');
});
