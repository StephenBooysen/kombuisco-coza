# The seed

The seed is the set of files that KombuisCo writes into its data folder: the **system files** it needs to run at all (roles,
work roles, budgets, guardrails, model routes, approval rules) and each app's **default files** (templates, standards,
policies, the NFR catalogue, the skills library). That is all it writes.

**KombuisCo writes no sample content (CHG-019).** No people, teams, teammates, items, findings, designs, repositories,
activity, spend or metrics history: those come from the people using it. The Acme Retail story "PRD-031 Same-day
delivery slots" is a **test fixture** (see [The sample story](#the-sample-story-tests-only) below), and only a test run
writes it.

## The seed source

The seed source is `src/seed/data/`. It has the same layout as the data folder (`DATA_DIR`), so each file in the source
is copied to the same relative path under `DATA_DIR`:

```
src/seed/data/
├── system/                 copied to DATA_DIR/system/
│   ├── access/             roles.yaml, job-title-roles.yaml
│   ├── chat/               scripts.yaml (blank: scripted answers are for test runs only, CHG-007)
│   ├── config/             hosted-apps.yaml, organisation.yaml, settings.yaml, work-roles.yaml
│   └── platform/           budgets, guardrails, model routes; pools, environments, secrets and base images (blank)
└── teams/                  copied to DATA_DIR/teams/
    ├── links.yaml          the Teams conversation links (none)
    └── scripts.yaml        the Teams bot's scripted answers (blank)
```

The work roles' onboarding copy names example agent teammates (Ada Quill, Rhea Voss and others); KombuisCo shows the
teammate actually hired in their place, or "your agent teammate" when nobody is (`withTeammate()` in
`src/services/work-roles.js`). Their first-week tasks are empty.

## The data folder the seed writes

`DATA_DIR` holds seven folders, one per capability. The host's seed writes only into `system/` and `teams/`; the other
five are written by the hosted apps, each in its own folder, with its own default files:

| Folder | Holds | Its default files (written by) |
| --- | --- | --- |
| `product/` | objectives, specs, ideas, signals, drafts, value streams, portfolios | standards, accessibility, templates, budget, an empty catalogue (Product) |
| `design/` | design items, NFR catalogue | the NFR catalogue (Design) |
| `build/` | repositories, engineering, testing, quality, scripts (the Software Factory) | the test policy in `build/quality/` (the Factory's Test section) |
| `operations/` | releases and deployments; `operations/infrastructure/` for environments and designs | policies (Operations); apply rules, blueprints, policies, empty promotion paths, budget, agent (Infrastructure) |
| `security/` | findings, scans, policies | policies, with no owners and no security teammates named (Security) |
| `teams/` | the teams, `people/`, `teammates/` (AI teammates) | settings, models and the skills library in `teams/teammates/` (Teammates); nobody is hired |
| `system/` | access, audit, chat, config, core (sign-in), events, kombuisco, logs, metrics, platform, workflows | the system files above; approval rules and readiness in `system/workflows/` (the lifecycle engine); the factory's settings in `system/kombuisco/` (the factory core) |

Each app's defaults are in `src/apps/<app>/src/seed/data/` (the Teammates app's in `src/config/seed-data.js`, the
factory core's in `src/kombuisco/seed.js`). An app never writes into `system/` or another app's folder.

## How seeding works

The seed is in `src/seed/index.js`. It is safe to run again: **an existing file is never overwritten**.

1. **First start on a new `DATA_DIR`.** A data folder is new when none of its seven capability folders has anything in
   it (`isFreshDataDir()`). Anything else at its top is not data, so a data folder that is also a git repository (its
   `.git`, README and setup scripts) starts fresh again once its data is deleted (BUG-004). `prepareData()` in
   `src/noobly.js` calls `seedFiles()`, which copies every file of the source whose path is not yet in `DATA_DIR`.
2. **Every start.** `ensureCapabilityFolders()` makes any of the seven folders that is missing.
3. **Later starts on a folder that already has content.** `seedMissing()` writes any system file that is missing
   (`seedDefaults()`: deleted, or added by a later phase; never over a file) and adds permissions added to
   `system/access/roles.yaml` since (existing permissions are never changed).
4. **Each app's folder.** The lifecycle engine, the factory core and each hosted app then look after their own folders:
   an empty folder gets the app's default files (`seed({ reset: false })`), and any other gets back the default files
   it lost (`restoreDefaults()`: templates, standards, policies, approval rules), never over a file that is there.
5. **Renamed data.** `renameOpportunitiesToIdeas()` brings an older folder up to date when Opportunities became Ideas
   (`src/seed/ideas.js`). It runs at every start, on `system/workflows/`, `system/devtools/` and `system/config/`.

A data folder seeded by an earlier version of KombuisCo keeps whatever sample content it has: KombuisCo never deletes data. To
start it clean, move it aside (`npm run seed:blank -- --reset`) or delete it (`npm run seed:clear`).

## Commands

| Command | What it does |
| --- | --- |
| `npm run seed` | Writes the system files that are missing from `DATA_DIR`. Existing files are kept. |
| `npm run seed -- --reset` | Moves `DATA_DIR`'s contents aside (never deleted), then writes the system files. |
| `npm run seed:blank` | The same as `npm run seed`, into an empty `DATA_DIR` (refused if it has something in it). |
| `npm run seed:blank -- --owner you@example.com --name "Your Name"` | The same, and the first Owner's person record in `teams/people/`. |
| `npm run seed:clear -- --owner you@example.com` | **Deletes** everything in `DATA_DIR`, then writes the system files. |

Stop KombuisCo before running these. Sign-in accounts are created the next time it starts. Each app writes its own default
files into its folder the first time KombuisCo starts.

## The sample story (tests only)

The tests run on the Acme Retail story, "PRD-031 Same-day delivery slots". It is a test fixture, in two parts:

- `test/fixtures/sample-story/`: the host's part (the people and teams, the platform repositories, the chat and Teams
  scripts, the work roles with their first-week tasks, the Activity events, this month's spend, the metrics history),
  the lifecycle engine's items and approvals (`workflows/`), and the factory core's EP-031 and teammates (`kombuisco.js`).
  Its `index.js` exports `writeHostStory()` and `sampleStory`, every part's writer by name.
- `src/apps/<app>/test/fixtures/sample-story/`: each app's part (Product's PRD-031 specs, ideas and portfolios; Design's
  PRD-027 design; Security's findings; Infrastructure's INF-031; the Factory's demo repository, scripted agents and
  sample runs; the Test section's analysis; the Teammates roster, timesheets, invoices and board). Each app's own tests
  use it through their stand-in host.

A test writes the host's part before KombuisCo starts and hands the rest to `createApp({ sampleStory })` (`test/helpers.js`
`startApp()`). The host passes each part to its owner (`host.sampleStory.<name>`), which writes it after its default
files when its folder is new. `createApp` refuses a sample story outside a test run (`NODE_ENV=test` or `node --test`),
and `test/no-sample-story.test.js` fails if shipped code imports a story or a seed folder holds one.

## Where the seed code lives

| File | What it seeds |
| --- | --- |
| `src/seed/index.js` | The system files, the walker, the fresh-folder check, the capability folders, the access permissions |
| `src/seed/ideas.js` | The Opportunities-to-Ideas rename |
| `src/lifecycle/seed/index.js` | The lifecycle engine's approval rules and readiness checks |
| `src/kombuisco/seed.js` | The factory core's settings |
| `src/apps/<app>/src/seed/index.js` | Each app's default files (`seed()`, `restoreDefaults()`) |
| `scripts/seed.js` | The `npm run seed` commands above |
| `src/noobly.js` (`prepareData`) | Runs the seed on start |

## Rules to keep

- Seed paths are relative to `DATA_DIR`. A new file goes under the folder that owns it: `system/`, `teams/`, or one of
  the five app folders. Do not add a folder at the top level of `DATA_DIR`.
- A default file is something KombuisCo needs to run, with no person, team, item or history in it. Sample content goes in a
  test fixture (`test/fixtures/sample-story/` or the app's own), never in a seed folder.
- Placeholders for unknown company facts are written as `[PLACEHOLDER]`, never invented.
- Never run `seed -- --reset` or `seed:clear` against a folder you use for real work. Back it up first (`npm run backup`).
