// The sample story's lifecycle side: PRD-031 "Same-day delivery slots" in lifecycle v3's eight stages (rebuilt
// 2026-10-20, BUG-006). Sixteen items: fifteen in flight (three ideas in Discover; PRD-031 and three more specs in
// Product; PRD-027, PRD-025, the slot picker screens and two of PRD-027's stories in Design; its first story,
// STORY-027-1, in Engineer; a pull request in Build and one in Test) and a pull request merged this week. PRD-027's
// stories (Phase 16c) match its design in the Factory's Design section. Four approvals wait on Stevie (PRD-031's
// Product handoff, ADR-014, the slot picker's Design handoff and the Build approval of slots-api #482), two on others,
// and five were decided this week.
//
// A test fixture (CHG-019): KombuisCo itself never writes it. The files are laid out like data/system/workflows/; their
// times are written as if "now" were ANCHOR, and writing them moves every time by the same amount, so "26 h · due
// today" is true whenever they are written. Due times are then worked out from the rules, as for a new approval.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRepos } from '../../../src/lifecycle/repos.js';
import { loadRules } from '../../../src/lifecycle/config.js';
import { dueFrom } from '../../../src/lifecycle/working-days.js';
import { ANCHOR, moveTimes, filesUnder } from './times.js';

export const WORKFLOWS_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'workflows');

/** Writes the lifecycle story into the lifecycle engine's store (rooted at data/system/workflows/). */
export async function writeWorkflowsStory(store, { now = new Date().toISOString() } = {}) {
  for (const segments of await filesUnder(WORKFLOWS_DIR)) {
    await store.writeText(segments, moveTimes(await fs.readFile(path.join(WORKFLOWS_DIR, ...segments), 'utf8'), ANCHOR, now));
  }
  const repos = createRepos(store);
  const rules = await loadRules(repos);
  for (const approval of await repos.approvals.list()) {
    const due = dueFrom(approval.requestedAt, rules.get(approval.type)?.target);
    if (due && !approval.dueAt) await repos.approvals.update(approval.id, (a) => ({ ...a, dueAt: due }));
  }
}
