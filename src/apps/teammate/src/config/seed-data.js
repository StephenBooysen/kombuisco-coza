// The Teammates workspace's default files, written on first run: the settings, the models and the skills library.
// Nobody is hired (CHG-019): the sample roster, its timesheets, invoices, schedules and Team board are a test fixture
// (test/fixtures/sample-story/).
import { getModel } from 'nooblyjs-core/ai/models';

/** A model's list price and when it was checked, from the shared catalogue in nooblyjs-core/ai. */
const listPrice = (modelId) => {
  const { pricing, pricingReviewedAt } = getModel(modelId);
  return { pricing: { ...pricing }, pricingReviewedAt };
};

export const SETTINGS = {
  // Who the teammates report to and whom invoices are billed to, and the cost centres work is billed to: your
  // organisation's, set on the Settings screen.
  owner: { id: null, name: '[PLACEHOLDER]', title: 'Team owner' },
  budgets: { week: 2100, month: 9000, quarter: 26000 },
  costCentres: ['[PLACEHOLDER]'],
  billing: {
    currency: 'USD',
    tokensPerHour: 300000, // tokens processed that count as one billable hour
    billingIncrementHours: 0.1, // bill in 6-minute increments
    estimateHoursPerMonth: 80,
    estimateOutputTokens: 4000, // typical output used to estimate a task before it runs
    invoiceDueDay: 15,
  },
  alerts: {
    warnAtPct: 80, // warn when a cap or budget passes this share
  },
};

export const SETTINGS_BODY = `# Settings

Global settings for the Teammates workspace.

- **budgets** are the spend limits per billing period, in USD.
- **billing.tokensPerHour** converts the tokens a teammate processes into billable hours. Hours are rounded up to **billing.billingIncrementHours**, then multiplied by the teammate's hourly rate.
- **billing.estimateOutputTokens** is the typical output used to estimate a task's cost before it runs, for approval thresholds.
- **alerts.warnAtPct** raises a warning when a teammate's monthly cap or a budget passes this share. **alerts.webhookUrl** (optional) receives the alerts as JSON.

Edit these on the Settings screen.
`;

export const MODELS = {
  reflection: 'haiku',
  models: {
    haiku: {
      name: 'Claude Haiku',
      tier: 'LIGHT',
      symbol: '$',
      description: 'Fast and cheap. Routine, high-volume work.',
      provider: 'anthropic',
      modelId: 'claude-haiku-4-5',
      baseRate: 4,
      computePerHour: 2.5,
      toolsPerHour: 0.5,
      color: '#F2A27E',
      maxTokens: 16000,
      ...listPrice('claude-haiku-4-5'),
    },
    sonnet: {
      name: 'Claude Sonnet',
      tier: 'BALANCED',
      symbol: '$$',
      description: 'The everyday choice for most roles.',
      provider: 'anthropic',
      modelId: 'claude-sonnet-5-5',
      baseRate: 16,
      computePerHour: 10,
      toolsPerHour: 2,
      color: '#C2471F',
      effort: 'medium',
      fallbacks: true,
      maxTokens: 32000,
      ...listPrice('claude-sonnet-5-5'),
    },
    opus: {
      name: 'Claude Opus',
      tier: 'PREMIUM',
      symbol: '$$$',
      description: 'Deep reasoning and long, complex tasks.',
      provider: 'anthropic',
      modelId: 'claude-opus-5-5',
      baseRate: 50,
      computePerHour: 31,
      toolsPerHour: 5,
      color: '#241C1A',
      effort: 'high',
      fallbacks: true,
      maxTokens: 64000,
      ...listPrice('claude-opus-5-5'),
    },
  },
};

export const MODELS_BODY = `# Models

The model catalogue offered when hiring a teammate.

- **baseRate** is the suggested hourly billing rate for a new hire on this model.
- **computePerHour** and **toolsPerHour** make up the cost breakdown on a teammate's profile. Margin is the hourly rate minus both.
- **pricing** is the provider's list price in USD per million tokens. It is used to record the actual API cost of each task. These values are Anthropic's first-party list prices as of 2026-09-25; check them against current pricing before relying on them.
- **pricingReviewedAt** is when the prices were last checked. Edit prices on Settings → Models & pricing.
- **reflection** is the model a teammate uses to write memory after a task.
`;

const skill = (name, description, instructions, featured = false) => ({ name, description, instructions, featured });

export const SKILLS = [
  skill('Deep research', 'Multi-source investigation with a cited summary', 'Break the question into sub-questions, consult several independent sources, and finish with a summary where every claim carries a citation. Flag low-confidence findings explicitly.'),
  skill('Source checking', 'Verifies claims and flags weak or paywalled sources', 'For each claim, find the primary source. Rate it strong, weak or unverifiable, and say why. Never cite a source you could not read.'),
  skill('Market sizing', 'Top-down and bottom-up TAM estimates', 'Produce a top-down and a bottom-up estimate, show every assumption in a table, and reconcile the two numbers.'),
  skill('Spreadsheet modelling', 'Builds simple forecast models', 'Lay out inputs, calculations and outputs separately. Name every assumption and keep formulas simple enough to audit.'),
  skill('Ticket triage', 'Sorts incoming tickets by urgency and owner', 'Classify each ticket by urgency (P1–P4), product area and owner. Draft a one-line summary and the next action.', true),
  skill('Refund policy', 'Applies the refund policy consistently', 'Check the request against the refund policy, quote the clause that applies, and recommend approve, deny or escalate.'),
  skill('Tone matching', "Replies in the customer's register", "Mirror the customer's formality and length. Stay warm, never sarcastic, and avoid jargon."),
  skill('React', 'Builds and fixes React components', 'Prefer small, accessible function components. Explain state and effects, and include tests for behaviour changes.'),
  skill('Accessibility', 'WCAG 2.1 AA audits and fixes', 'Audit against WCAG 2.1 AA: semantics, labels, focus order, contrast and keyboard access. Give the failing criterion and a concrete fix for each issue.'),
  skill('Test writing', 'Unit and integration tests for changed behaviour', 'Write tests that describe behaviour, cover edge cases, and fail for the right reason.'),
  skill('CSV cleanup', 'Normalises messy CSV exports', 'Detect the delimiter, encoding and header row. Normalise dates, phone numbers and casing, and report every row you changed or dropped.'),
  skill('SQL', 'Writes and explains SQL queries', 'Write readable, ANSI-style SQL with CTEs. Explain what the query returns and note any performance concerns.'),
  skill('Deduplication', 'Finds and merges duplicate records', 'Define match rules (exact, then fuzzy), show the candidate pairs with a confidence score, and never merge low-confidence pairs without asking.'),
  skill('Brand voice', 'Writes in the house brand voice', 'Clear, confident and friendly. Short sentences, active voice, no buzzwords.'),
  skill('Email campaigns', 'Plans and drafts email campaigns', 'Draft a subject line with two variants, preview text, the body and a single clear call to action.'),
  skill('Headlines', 'Writes headline options', 'Offer five headline options of different lengths and angles, and recommend one.'),
  skill('Scheduling', 'Finds times and books meetings', 'Propose three slots that respect everyone’s working hours and time zones, and hold them in priority order.', true),
  skill('Reminders', 'Keeps follow-ups from slipping', 'Track open commitments, then send short, polite reminders with the original context.'),
  skill('Meeting notes', 'Turns meetings into decisions and actions', 'Capture decisions, actions (owner and date) and open questions. Leave out the chatter.', true),
  skill('Threat modelling', 'STRIDE threat models for new features', 'Draw the data flow, apply STRIDE to each element, and rank the threats by likelihood and impact, with mitigations.'),
  skill('Dependency audit', 'Reviews third-party dependencies for risk', 'List the direct dependencies with their version, licence, maintenance status and known CVEs. Recommend upgrade, replace or accept for each.'),
  skill('Code review', 'Reviews diffs for correctness and clarity', 'Look for correctness bugs first, then security, then clarity. Be specific and kind, and suggest the fix.', true),
  skill('Lead enrichment', 'Fills in missing firmographic data on leads', 'Add the company size, industry, region and a relevant recent event to each lead, and cite where each fact came from.'),
  skill('Account briefs', 'One-page briefs on target accounts', 'Cover what the company does, recent news, likely priorities, the key people, and a suggested opening line.'),
  skill('CRM updates', 'Keeps CRM records tidy and current', 'Update the stage, next step and notes after every interaction. Never overwrite a field without recording the old value.', true),
  skill('Email drafting', 'Clear, friendly emails ready to send', 'Lead with the point, keep it under 150 words where possible, and end with a clear ask.', true),
  skill('Research', 'Quick, well-sourced answers to questions', 'Answer the question directly, then give the supporting evidence with sources.', true),
  skill('Spreadsheet work', 'Formulas, pivots and tidy sheets', 'Explain the formulas you use, keep raw data separate from analysis, and label everything.', true),
  skill('Architecture decision records', 'Writes ADRs that capture context and trade-offs', 'Use the ADR format: context, decision, options considered, consequences. Be explicit about trade-offs.'),
  // NooblyJS Phase 26: Ines Tau's, for Infrastructure's designs.
  skill('Infrastructure as code', 'Turns an architecture into infrastructure resources and code', 'Map each container, store and quality attribute to a resource. Reuse the approved blueprints, say what each resource costs a day, and never apply anything yourself.'),
  skill('Cost estimation', 'Estimates what infrastructure costs to run', 'Give a cost per day for each environment kind, show the assumptions, and flag anything above the cloud budget.'),
  skill('Spec drafting', 'Drafts product specs from signals and research', 'Write the problem, goals, user stories and acceptance criteria. Tie each goal to a measure, list what is out of scope, and mark every assumption that still needs a person to confirm it.'),
  skill('Plain-language explanation', 'Explains complex topics clearly and warmly', 'Explain for a smart reader who is new to the topic. Use one concrete example, short paragraphs, and define each term the first time it appears.'),
];
