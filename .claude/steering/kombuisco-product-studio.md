---
inclusion: manual
type: Steering
title: 'KombuisCo: Product Studio requirements'
description: 'Product management requirements modelled on Aha! and Productboard: strategy, feedback, ideas, prioritisation, roadmaps, releases and the handover package.'
tags: [kombuisco, steering, target]
---

# KombuisCo: Product Studio requirements

> **Status:** Draft v1 · 2026-12-05. **Target design for KombuisCo, not yet built.** Moved from its claude.ai doc
> (https://claude.ai/artifact/GiPrWfNv8VeX9eo4ANvzNc) on 2026-12-05; **this file is now the master** and the claude.ai doc is a frozen
> snapshot. Where this differs from what is built, the code is today and this file is the target; the gaps are the phases
> of `.claude/specs/kombuisco-roadmap.md`. What people see says KombuisCo; code identifiers keep their `nooblyjs` names until K17.
> Loaded on demand (`inclusion: manual`): pull it in with `#kombuisco-product-studio` when the work touches it.

---

## Purpose and benchmark

Product Studio is the factory's product management workspace for product owners and product managers. Its process and design follow the two market leaders: **Aha!** for strategy-led planning and roadmaps, and **Productboard** for customer insight and evidence-based prioritisation. On top of both, it adds what neither offers: AI teammates that take an approved idea all the way to a handover-ready package, and markdown files as the system of record (architecture decision A3).

| Leader | What it is best known for | What Product Studio adopts |
| --- | --- | --- |
| [Aha! Roadmaps](https://support.aha.io/aha-software/overview/aha-product-overview) | Strategy first: vision, goals and initiatives, then releases, epics, features and requirements; scorecards; many roadmap views; ideas portals; capacity planning | The strategy layer and the record hierarchy; custom scorecards; Now/Next/Later, timeline, strategy and portfolio roadmaps; ideas portals with voting and promotion to the roadmap; release planning with capacity |
| [Aha! Discovery and Ideas](https://support.aha.io/aha-software/overview/aha-product-overview) | Customer research hub (interviews, transcripts, AI summaries) and branded ideas portals | A research repository linked to initiatives and features; public, private and submit-only feedback portals that notify subscribers when an idea ships |
| [Productboard](https://www.productboard.com/blog/introducing-spark-agentic-product-system/) | One inbox for all customer feedback; insights linked to features; prioritisation against objectives; roadmaps for stakeholders | The feedback inbox and highlight-to-feature linking; evidence counts on every feature; prioritisation against objectives; shareable roadmaps |
| [Productboard Spark](https://www.productboard.com/blog/introducing-spark-agentic-product-system/) (June 2026) | AI agents for feedback analysis, spec writing, competitive research and codebase understanding, with every insight traced to its source | Traceable AI insights; evidence-ranked opportunities; codebase-grounded specs; shared, schedulable skills; post-launch evaluation. In the factory these are AI teammates, not a separate agent |

Where the two leaders differ, Product Studio takes the stricter option: every feature must trace up to a goal (Aha!) and down to customer evidence (Productboard).

## Product management process

> *Diagram in the original doc: Product Studio process · 6 steps, 1 approval, 1 feedback loop.*

Feedback and ideas are captured continuously, explored in discovery, ranked against goals, placed on the roadmap and defined in detail. During definition, the UI/UX component designs the flows, prototypes and design-system changes alongside the stories. The assigned approver signs off one combined package (requirements and UX) before Architecture and Design starts. After launch, a review against success metrics feeds new evidence back into capture.

**UI/UX is a component of Product Studio** (confirmed by Stevie, 5 Dec 2026). Product managers, product owners and UX designers work as one product trio on each epic, in one Commons channel, behind one approval gate. The UI/UX component has its own requirements, decisions and teammates, described in [Product Studio: UI/UX Component](kombuisco-product-studio-ux.md).

## Product object model

> *Diagram in the original doc: product record model · 7-level hierarchy, 5 linked records.*

The centre column follows the Aha! hierarchy from portfolio down to user story. The right side adds Productboard's evidence model: customer feedback highlights attach to features, so every feature shows how many customers asked for it and how much they are worth.

## Functional requirements

Fifty requirements in twelve capabilities. Priorities use MoSCoW (Must, Should, Could) for the first release of Product Studio; the Benchmark column names where the pattern comes from.

### Strategy

| ID | Requirement | Priority | Benchmark |
| --- | --- | --- | --- |
| PM-STR-01 | Each product has a vision, positioning statement and target market | Must | Aha! |
| PM-STR-02 | Personas and competitors are records that features and ideas can link to | Should | Aha! |
| PM-STR-03 | Goals with measurable key results, set per product and per portfolio for a time period | Must | Aha!, Productboard objectives |
| PM-STR-04 | Initiatives link to goals; their progress rolls up from linked epics and features | Must | Aha! |
| PM-STR-05 | A strategy view shows goals, their initiatives and progress on one page | Should | Aha! |

### Portfolio and record hierarchy

| ID | Requirement | Priority | Benchmark |
| --- | --- | --- | --- |
| PM-HIE-01 | Workspace hierarchy of portfolio, product line, product and component | Must | Aha! portfolio, Productboard components |
| PM-HIE-02 | Record hierarchy of initiative, epic, feature and requirement (user story) | Must | Aha! |
| PM-HIE-03 | Every feature traces up to an initiative or goal; orphans are flagged | Must | Both |
| PM-HIE-04 | Custom fields, statuses and workflows per record type and product | Should | Aha! |

### Feedback and insights

| ID | Requirement | Priority | Benchmark |
| --- | --- | --- | --- |
| PM-FBK-01 | One inbox for feedback from portals, email, Slack or Teams, support and CRM tools, sales notes and interviews | Must | Productboard |
| PM-FBK-02 | Highlight part of a note and link it to an idea or feature as evidence, with customer, account and importance | Must | Productboard |
| PM-FBK-03 | An AI teammate tags, de-duplicates and suggests links for new feedback; a person confirms | Must | Productboard Spark |
| PM-FBK-04 | Customer and account records with segment and value, used to weight evidence | Should | Productboard |
| PM-FBK-05 | Voice-of-customer reports where every insight links to its source | Should | Productboard Spark |

### Ideas portal

| ID | Requirement | Priority | Benchmark |
| --- | --- | --- | --- |
| PM-IDE-01 | Public, private and submit-only portals with the organisation's branding | Must | Aha! Ideas |
| PM-IDE-02 | Voting, comments, statuses and merging of duplicate ideas | Must | Aha! Ideas |
| PM-IDE-03 | Promote an idea to a feature or epic, keep the link, and notify subscribers as its status changes and when it ships | Must | Aha! Ideas |
| PM-IDE-04 | Idea scoring with the same scorecards used for features | Should | Aha! Ideas |

### Discovery and research

| ID | Requirement | Priority | Benchmark |
| --- | --- | --- | --- |
| PM-DIS-01 | Research repository for interviews, recordings, transcripts and notes, with AI summaries | Should | Aha! Discovery |
| PM-DIS-02 | Opportunity (problem) records ranked by the evidence linked to them | Should | Productboard Spark |
| PM-DIS-03 | Hypotheses and experiments with success metrics and results | Could | Common practice |
| PM-DIS-04 | Competitive research briefs produced by an AI teammate, with sources | Could | Productboard Spark |

### Prioritisation

| ID | Requirement | Priority | Benchmark |
| --- | --- | --- | --- |
| PM-PRI-01 | Configurable scorecards with formulas, plus templates for RICE, WSJF, value versus effort and Kano | Must | Aha! scorecards |
| PM-PRI-02 | Score each feature against each objective, and rank by contribution to objectives | Must | Productboard |
| PM-PRI-03 | A value-versus-effort matrix and a ranked list with drag-to-rank | Must | Both |
| PM-PRI-04 | Evidence count and customer value show beside every score | Must | Productboard |
| PM-PRI-05 | An AI teammate recommends a ranking with its reasons; it never changes the ranking itself | Should | Factory |

### Roadmaps

| ID | Requirement | Priority | Benchmark |
| --- | --- | --- | --- |
| PM-RDM-01 | Roadmap views: Now/Next/Later, timeline by release, strategy (goals and initiatives), portfolio across products, and a feature board | Must | Aha! |
| PM-RDM-02 | Dependencies between epics and features, across products, shown on the roadmap | Should | Aha! |
| PM-RDM-03 | Saved, filtered views shared read-only by link, exported as PDF or image, or embedded | Must | Both |
| PM-RDM-04 | Roadmap status updates live from Architecture and Design, Build and Ops through the Delivery Flow Engine | Must | Factory |

### Release planning

| ID | Requirement | Priority | Benchmark |
| --- | --- | --- | --- |
| PM-REL-01 | Releases with dates, phases, themes and a go-live checklist | Must | Aha! |
| PM-REL-02 | Capacity planning per team, counting both people and AI teammates (including teammate cost) | Should | Aha! capacity planning |
| PM-REL-03 | Release notes drafted from shipped features by an AI teammate | Should | Factory |

### Requirements definition

| ID | Requirement | Priority | Benchmark |
| --- | --- | --- | --- |
| PM-DEF-01 | PRD template per epic or feature: problem, goals, users, scope, non-goals, success metrics, risks | Must | Common practice |
| PM-DEF-02 | User stories with Given/When/Then acceptance criteria; an AI teammate drafts and splits them | Must | Factory |
| PM-DEF-03 | Specs grounded in the existing code: the writer teammate reads the relevant repositories before drafting | Should | Productboard Spark |
| PM-DEF-04 | Inline comments, mentions and review on every requirement | Must | Both |
| PM-DEF-05 | A definition-of-ready checklist must pass before the package can go for approval | Must | Factory |

### Collaboration and stakeholders

| ID | Requirement | Priority | Benchmark |
| --- | --- | --- | --- |
| PM-COL-01 | Followers, notifications and activity feed on every record | Must | Both |
| PM-COL-02 | Whiteboards for discovery sessions, linked to records | Could | Aha! Whiteboards |
| PM-COL-03 | A user story map view (activities across, stories down, releases as slices) | Should | Common practice |
| PM-COL-04 | A stakeholder portal with chosen roadmaps and updates, without edit rights | Should | Both |
| PM-COL-05 | Scheduled updates, such as a weekly product status, produced by a shared skill | Should | Productboard Spark |

### Analytics and learning

| ID | Requirement | Priority | Benchmark |
| --- | --- | --- | --- |
| PM-ANL-01 | Dashboards for goal and initiative progress, feedback trends and idea-to-release cycle time | Should | Both |
| PM-ANL-02 | Post-launch review of each feature against its success metrics, using product analytics connectors | Should | Productboard Spark |

### Integration and handover

| ID | Requirement | Priority | Benchmark |
| --- | --- | --- | --- |
| PM-INT-01 | Two-way sync of product records with Target Process and Jira, with intelligent merge (A3) | Must | Factory |
| PM-INT-02 | Handover package (requirements and UX) to Architecture and Design, approved by the work item's assigned approver | Must | Factory |
| PM-INT-03 | Import from Aha!, Productboard, Jira and CSV | Should | Both |
| PM-INT-04 | Public API and webhooks for every record type | Must | Both |

## AI teammates in Product Studio

Product Studio runs as a mixed team. Product owners and product managers set direction and make every decision that changes priorities, plans or what customers see. Five AI teammates, built on the [AI Teammates design](kombuisco-teammates.md), do the reading, drafting, checking and record-keeping, and run without stopping until a person's decision is needed (A5).

### Teammate roster

| Teammate | Role | Model (suggested) | Skills | Knowledge packs | What its memory builds up | Human owner |
| --- | --- | --- | --- | --- | --- | --- |
| Feedback Analyst | Reads every feedback item; tags, de-duplicates and links highlights to ideas and features; spots trends | Haiku 5.5 (high volume) | Feedback taxonomy; duplicate detection; trend alerting | Product pack; customer and account pack | Which tags PMs correct; key accounts and their recurring asks | Product operations lead or a PM |
| Discovery Researcher | Summarises interviews and research, ranks opportunities by evidence, writes competitive briefs | Sonnet 5.5 | Interview synthesis; opportunity sizing; competitor brief | Product pack; domain pack (for example warehouse systems) | Findings already established; which competitors matter | Lead PM |
| Product Strategist | Keeps every feature traced to goals; proposes rankings with reasons; flags roadmap risks, dependencies and capacity problems | Opus 5.5 | Scorecards (RICE, WSJF, custom); objective scoring; roadmap review | Product pack; strategy (vision, goals, initiatives) | Past ranking decisions and the reasons people gave | Head of product |
| Product Writer | Drafts PRDs, epics and stories with acceptance criteria, grounded in the code; runs the definition-of-ready check; answers downstream questions on requirements | Sonnet 5.5, escalating to Opus 5.5 for complex epics | PRD standard; story writing and splitting; Given/When/Then; definition of ready | Product pack; system packs for the products it writes for | PO preferences on scope and wording; recurring review comments | Product owner |
| Release Narrator | Writes release notes, stakeholder updates, the weekly product status and the post-launch review draft | Haiku 5.5 | Release-note standard; status update; post-launch review | Product pack | Audience preferences; terms to avoid | Product marketing or a PM |

Shared knowledge packs, curated by people: the **product pack** (vision, personas, glossary, standards), the **customer and account pack** (segments, key accounts, contracts that matter) and each **domain or system pack**.

### Who does what at each step

| Process step | Lead teammate | Supporting teammates | What people do | Output |
| --- | --- | --- | --- | --- |
| Capture | Feedback Analyst | Discovery Researcher (research notes) | PM reviews low-confidence links and trend alerts | Tagged feedback, linked to ideas and features with evidence counts |
| Discover | Discovery Researcher | Feedback Analyst, Product Strategist | PM runs interviews and confirms which opportunities are real | Opportunity briefs ranked by evidence; competitive briefs |
| Prioritise | Product Strategist | Feedback Analyst (evidence), solution architect teammate in Architecture and Design (rough effort) | PO or PM decides the ranking | Recommended ranking with reasons; the decided ranking |
| Plan | Product Strategist | Release Narrator | PM sets roadmap, releases and dates | Roadmap views; risk and dependency notes |
| Define | Product Writer | Discovery Researcher (evidence), Product Strategist (goal trace), UX Lead and UX teammates (flows, prototype, accessibility, alongside the stories), solution architect teammate (early look through the Commons) | PO reviews and edits drafts inline | PRD, epics, stories, acceptance criteria |
| Approve | Product Writer (definition-of-ready check, package assembly) | Product Strategist (final trace check) | Assigned approver approves the handover package | Approved package (requirements and UX) to Architecture and Design |
| Learn | Release Narrator | Discovery Researcher, Feedback Analyst | PM decides follow-up work | Release notes; post-launch review against success metrics |

### How people work with the teammates

- **Assign.** From any record (idea, epic, feature), a person assigns a teammate with a short brief. The teammate posts Working on in the item's Commons channel.
- **Ask in context.** Every record has a side panel to ask a teammate about that record, for example "what evidence supports this feature?" Answers cite their sources.
- **Review drafts.** Teammate output arrives as a draft with sources. People accept, edit or reject it; their edits and reasons go into the teammate's memory.
- **Schedule.** Recurring work runs as scheduled skills, for example the weekly product status on Friday and a monthly voice-of-customer report.
- **Talk in the Commons.** Questions, advice and blockers go to channels, not private chats, so the reasoning stays with the work.

### Product Studio in the Commons

| Moment | Post | Channel | Who is involved |
| --- | --- | --- | --- |
| A spike in feedback on one topic | Advice, with the evidence | #product | PM and Product Strategist |
| A feature has no goal or initiative | Question | Feature's work-item channel | The PM who owns it |
| Ranking inputs conflict (two goals pull opposite ways) | Question, needed-by time set | #product | Product owner decides |
| Writing starts on an epic PRD | Working on | Epic's work-item channel | Router pulls in the UX Lead to design alongside the stories, and the solution architect teammate for an early look |
| Architecture and Design or Build asks what a story means | Question | Work-item channel | Product Writer answers; if the requirement must change, it becomes a change request to the PO |
| Package passes definition of ready | Handover | Work-item channel | Assigned approver |
| A release ships | Decision and release notes | #product, plus a stakeholder digest | Release Narrator posts; PMs and stakeholders read |

### What teammates may do alone

| Action | Teammate alone | Needs a person |
| --- | --- | --- |
| Tag and link feedback | Yes, above a confidence threshold; below it, queued for a PM |  |
| Create ideas and opportunity records | Yes, in draft status | Promotion to the roadmap |
| Draft and edit PRDs and stories | Yes, while in draft | Changes after approval go through a change request |
| Change rankings, roadmap or release dates | No: recommends only | PO or PM |
| Publish to the ideas portal or notify customers | No: drafts the message | PM sends it |
| Hand over to Architecture and Design | No: assembles the package | Assigned approver |

### Example: the wave-picking epic

1. The Feedback Analyst links 40 feedback items from three key accounts to an idea, "faster wave picking", and posts Advice in #product.
2. The Discovery Researcher writes an opportunity brief from the feedback and two interview notes; the PM confirms it.
3. The Product Strategist scores it against the goal "cut pick time by 20%" and recommends it for next quarter; the PO agrees and the PM places it on the roadmap.
4. The Product Writer posts Working on for epic EP-042 and drafts the PRD and stories, while the UX Lead drafts the flows and prototype in the same channel. Both take early advice from the solution architect teammate.
5. The PO edits two stories; the edits are saved to the Writer's memory. The definition-of-ready check passes.
6. The assigned approver approves the combined package (requirements and UX), and Architecture and Design starts.

The figures in this example are illustrative.

## Artifacts and the handover package

Every Product Studio record is a markdown file with front matter in the factory folder (A3), synced both ways with Target Process and Jira (PM-INT-01). A proposed layout:

```text
products/
  picking/
    product.md            # vision, positioning, target market
    goals/                # one file per goal, with key results
    initiatives/
    personas/
    epics/
      EP-042-wave-picking/
        epic.md           # PRD for the epic
        features/
          FT-118-wave-builder.md   # feature + user stories + acceptance criteria
    releases/
    ideas/                # promoted ideas keep their portal link
feedback/
  2026-12/                # one file per feedback item, with highlights and links
research/
  interviews/
```

The **handover package** to Architecture and Design for an epic contains: the epic PRD, its features and user stories with acceptance criteria, linked goals and initiatives, the evidence behind it (feedback highlights, research), success metrics, and the target release. It also holds the UX artifacts from the UI/UX component: user flows, the HTML prototype, design-system changes, the accessibility review and usability findings. It goes for approval only when the definition-of-ready check passes (PM-DEF-05) and the UX review is complete. Once the assigned approver approves it, the Architecture and Design teammates start.

## Non-functional requirements

| ID | Requirement |
| --- | --- |
| PM-NFR-01 | Self-hosted with the rest of the factory; the ideas portal can be exposed to the internet separately from the internal workspace |
| PM-NFR-02 | Used through the Chrome extension (and VS Code extension) over the Factory API, built with web components, no React (A4, A6); the customer-facing ideas portal is an open question in the Application Architecture doc |
| PM-NFR-03 | Roadmap and list views open in under 2 seconds for a portfolio of 5,000 features (target, to be confirmed) |
| PM-NFR-04 | Changes made in Target Process or Jira appear in Product Studio within 1 minute of the webhook (target, to be confirmed) |
| PM-NFR-05 | Role-based access per portfolio and product; portal users see only what is published to them |
| PM-NFR-06 | Every AI-generated insight, ranking or draft shows its sources and the teammate that produced it |
| PM-NFR-07 | Accessibility to WCAG 2.2 AA for the workspace and the portals |

## Open questions

1. **Which tool is the master for each record type?** Product Studio is the system of record, but do teams keep using Target Process for epics and Jira for stories, or move fully into Product Studio?
2. **Is the ideas portal public?** Customer-facing portals need internet exposure and separate sign-in.
3. **Which feedback sources come first?** For example email, Teams or Slack, Zendesk, Salesforce.
4. **Which prioritisation method is the default?** RICE, WSJF or a custom scorecard.
5. **Which product analytics tool is in use** for post-launch reviews?
6. **Are performance targets PM-NFR-03 and 04 right** for your expected portfolio size?

## Sources

Opened on 5 December 2026:

- [Aha! product overview](https://support.aha.io/aha-software/overview/aha-product-overview)
- [Introducing Productboard Spark](https://www.productboard.com/blog/introducing-spark-agentic-product-system/) (22 June 2026)


## Decisions of 2026-12-08 (gap review)

The owner answered the design gap review on 2026-12-08 (`.claude/steering/design/gap.md` §16). These decisions are the target for this document; where an earlier section above says otherwise, this section wins. The phase that builds each part is in `.claude/specs/kombuisco-roadmap.md` (K06 to K20).

- **Strategy, portfolios and the value layer are in scope** (decided, K09): strategic themes (with measures, horizon and executive owner), value streams (steps and the products that deliver each step, with target and actual flow time), portfolios, a products register (stage, owner, budget, gate approvers, integrations, environments, teammates), and portfolio epics.
- **Lean portfolio management** (decided, K09): portfolio epics go through Captured, Reviewing, Analysing, Ready, Implementing and Done. A go/no-go decision sits between Analysing and Ready, and between Ready and Implementing. A portfolio's WIP limit caps the epics in Implementing.
- **Default prioritisation method:** [PLACEHOLDER: the owner confirms the default method]. The design shows RICE for ideas and WSJF for portfolio epics.
- **The public ideas portal is in scope** (decided, K10): public, no sign-in, with voting and comments; promotion to an epic keeps the link.
- **Product vision and positioning belong to the product** (CHG-017), entered in the product's Strategy screen.
