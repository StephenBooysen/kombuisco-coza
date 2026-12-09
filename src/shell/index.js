// Kombuis's frame, server side (K08). The host owns the frame (the hosted-app contract): nooblyjs-core's createShell() still keeps the
// list of apps, each person's view of them and their status cards, and this module serves the frame Kombuis draws over
// them: the page itself with the brand (src/brand.js), the rail and each studio's sidebar from
// system/config/shell.yaml, the words from system/config/copy.yaml, and what the top bar and the sidebar's foot show
// (Needs you, notices, the factory's spend and its Stop all runs). Both files are read on each request, so a change to
// one shows at the next page load, without a restart.
import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';
import { parseShell, checkRail, railFor } from './rail.js';
import { SEED_DIR } from '../seed/index.js';

const require = createRequire(import.meta.url);
const { createShell } = require('nooblyjs-core/src/shell');

const FRAME_FILE = fileURLToPath(new URL('./frame.html', import.meta.url));
export const SHELL_FILE = ['system', 'config', 'shell.yaml'];
export const COPY_FILE = ['system', 'config', 'copy.yaml'];

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
const isObject = (v) => v && typeof v === 'object' && !Array.isArray(v);

/** `over` laid on `base`, key by key: a line missing from the data folder's file keeps the seed file's words. */
export function mergeCopy(base, over) {
  if (!isObject(over)) return base;
  const out = { ...base };
  for (const [k, v] of Object.entries(over)) out[k] = isObject(v) && isObject(base?.[k]) ? mergeCopy(base[k], v) : v;
  return out;
}

async function readYaml(file) {
  const text = await fs.readFile(file, 'utf8').catch((err) => (err.code === 'ENOENT' ? null : Promise.reject(err)));
  return text === null ? null : yaml.load(text);
}

/**
 * @param {object} o
 * @param {typeof import('express')} o.express
 * @param {Function} o.auth                 signed-in only (req.person), as for every page
 * @param {Function} o.can                  (accessRole, permission) => Promise<boolean>
 * @param {Function} [o.permissionsFor]
 * @param {object} [o.features]
 * @param {{ name: string, logo: string, favicon: string }} o.brand
 * @param {string} o.dataDir                DATA_DIR: shell.yaml and copy.yaml are in system/config/
 * @param {(name: string) => any} [o.service]   the host's services (workflows, factory)
 * @param {Function} [o.notices]            (personId) => the person's notices, newest first (the host's notify)
 * @param {object} [o.log]
 */
export function createKombuisShell({ express, auth, can, permissionsFor = async () => [], features = {}, brand, dataDir, service = () => null, notices = async () => [], workRoleName = async () => null, log = console } = {}) {
  const core = createShell({ express, auth, can, permissionsFor, features, log });
  const framePage = fs.readFile(FRAME_FILE, 'utf8').then((html) => html
    .replaceAll('{{name}}', esc(brand.name)).replaceAll('{{favicon}}', esc(brand.favicon)));

  /** shell.yaml as groups, or the seed's when the data folder's can't be read (so the rail always draws). */
  async function shellConfig() {
    let doc = null;
    try {
      doc = await readYaml(path.join(dataDir, ...SHELL_FILE));
    } catch (err) {
      log.warn(`shell.yaml can't be read (${err.message}); the rail uses the default file`);
    }
    if (!doc) doc = await readYaml(path.join(SEED_DIR, ...SHELL_FILE));
    return parseShell(doc);
  }

  async function copy() {
    const seed = (await readYaml(path.join(SEED_DIR, ...COPY_FILE))) ?? {};
    try {
      return mergeCopy(seed, await readYaml(path.join(dataDir, ...COPY_FILE)));
    } catch (err) {
      log.warn(`copy.yaml can't be read (${err.message}); the frame uses the default words`);
      return seed;
    }
  }

  /** The rail checked against the apps (R1.5): logged once the apps are loaded, and for the tests. */
  async function check() {
    const { groups, problems } = await shellConfig();
    const { missing, unlisted } = checkRail(groups, core.list());
    return { problems, missing, unlisted };
  }

  async function logCheck() {
    const { problems, missing, unlisted } = await check();
    for (const p of problems) log.warn(`shell.yaml: ${p}`);
    for (const m of missing) log.warn(`shell.yaml: ${m.route} (in ${m.group}) is left off the rail: ${m.why}`);
    if (unlisted.length) log.info(`shell.yaml: ${unlisted.length} app page${unlisted.length === 1 ? ' is' : 's are'} on no studio's sidebar (${unlisted.map((u) => u.route).join(', ')}); they open from links`);
  }

  /** What the sidebar's foot and the top bar show: the factory's state and spend, and what waits on this person. */
  async function frameStatus(req) {
    const person = req.person;
    const factoryApp = core.list().find((a) => a.name === 'factory' && a.state === 'ready');
    const [factory, counts, mayStop] = await Promise.all([
      factoryApp ? service('factory')?.status?.().catch(() => null) : null,
      service('workflows')?.counts?.(person)?.catch?.(() => null) ?? null,
      can(person.accessRole, 'approve').catch(() => false),
    ]);
    const base = factoryApp ? `${factoryApp.mountPath}/api/v1` : null;
    return {
      factory: factory ? {
        state: factory.stopped ? 'paused' : 'accepting',
        spent: Number(factory.spentToday ?? 0),
        budget: Number(factory.dailyBudgetUsd ?? 0) || null,
        canStop: Boolean(mayStop),
        stop: `${base}/stop-all`,
        resume: `${base}/resume-all`,
      } : null,
      waitingOnYou: Number(counts?.waitingOnYou ?? 0),
    };
  }

  const router = express.Router();
  router.get('/api/v1/shell', auth, async (req, res, next) => {
    try {
      const { id, name, accessRole, workRole, teams } = req.person;
      const [apps, allApps, permissions, config, words, roleName] = await Promise.all([core.appsFor(req.person), Promise.resolve(core.list()), permissionsFor(accessRole), shellConfig(), copy(), workRoleName(workRole).catch(() => null)]);
      res.json({
        // The work role's name is work-roles.yaml's (the sidebar shows it); the key stays for the pages.
        person: { id, name, accessRole, workRole, workRoleName: roleName ?? null, teams },
        permissions,
        features,
        brand,
        apps,
        rail: railFor(config.groups, { apps, allApps, accessRole }),
        copy: words,
      });
    } catch (err) {
      next(err);
    }
  });
  router.get('/api/v1/shell/status', auth, async (req, res, next) => {
    try {
      res.json(await core.statusFor(req));
    } catch (err) {
      next(err);
    }
  });
  router.get('/api/v1/shell/frame', auth, async (req, res, next) => {
    try {
      res.json(await frameStatus(req));
    } catch (err) {
      next(err);
    }
  });
  // The portfolio switcher (R2.3; a portfolio holds the products, objectives and epics, owner decision 2026-12-08): the
  // portfolio layer's portfolios (K09, R4.3), from the factory core. Before it has any there are none to choose.
  router.get('/api/v1/shell/portfolios', auth, async (req, res, next) => {
    try {
      const list = (await Promise.resolve(service('portfolios')?.list?.()).catch((err) => { log.warn(`portfolios for the switcher: ${err.message}`); return null; })) ?? [];
      res.json({ items: list.map((p) => ({ id: p.id, name: p.name, products: p.products ?? [], valueStreams: p.valueStreams ?? [], goals: p.goals ?? 0, epics: p.epics ?? 0 })) });
    } catch (err) {
      next(err);
    }
  });
  router.get('/api/v1/shell/notices', auth, async (req, res, next) => {
    try {
      const list = (await Promise.resolve().then(() => notices(req.person.id)).catch(() => [])) ?? [];
      res.json({ items: Array.isArray(list) ? list : (list.items ?? []) });
    } catch (err) {
      next(err);
    }
  });

  /** The frame page for every UI route. Signed-in only: `auth` sends anyone else to /login. */
  const frame = (req, res, next) => auth(req, res, async (err) => {
    if (err) return next(err);
    try {
      res.set('Cache-Control', 'no-store');
      res.type('html').send(await framePage);
    } catch (e) {
      next(e);
    }
  });

  return { ...core, router, frame, check, logCheck, shellConfig, copy };
}
