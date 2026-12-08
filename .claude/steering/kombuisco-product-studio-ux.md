---
inclusion: manual
type: Steering
title: 'KombuisCo: Product Studio UI/UX component'
description: 'UI/UX inside Product Studio: journeys, flows, HTML prototypes from design-system web components, UX decisions UX-D1 to UX-D10 and UX teammates.'
tags: [kombuisco, steering, target]
---

# KombuisCo: Product Studio UI/UX component

> **Status:** Draft v1 · 2026-12-05. **Target design for KombuisCo, not yet built.** Moved from its claude.ai doc
> (https://claude.ai/artifact/4Roe31y2sb9hzot8txCYRB) on 2026-12-05; **this file is now the master** and the claude.ai doc is a frozen
> snapshot. Where this differs from what is built, the code is today and this file is the target; the gaps are the phases
> of `.claude/specs/kombuisco-roadmap.md`. What people see says KombuisCo; code identifiers keep their `nooblyjs` names until K17.
> Loaded on demand (`inclusion: manual`): pull it in with `#kombuisco-product-studio-ux` when the work touches it.

---

## Purpose and place in the flow

UI/UX is a component of Product Studio, confirmed by Stevie on 5 December 2026. UI/UX designers work alongside product owners and managers on every epic, turning requirements into journeys, flows, screens, prototypes and specs. Product management and UI/UX hand Architecture and Design one approved package containing both the requirements and the user experience.

> *Diagram in the original doc: UI/UX inside Product Studio · 2 lanes, 1 approval, 1 feedback loop.*

Inside Product Studio, UX starts as soon as an epic enters definition, and questions flow both ways in the epic's Commons channel. Architecture and Design gives early feasibility advice while the work is under way, then receives the approved package. Users are UI/UX designers, supported by six AI teammates.

## Capability decisions

Ten decisions shape the UI/UX capability. Each has a recommendation and is marked Proposed until Stevie confirms it.

| # | Decision | Recommendation | Why | Status |
| --- | --- | --- | --- | --- |
| UX-D1 | Where does UI/UX sit? | Inside Product Studio, as a component alongside product management, with no handover between them | Product and design decide together what to build and how it should feel, as in a product trio; one package goes to Architecture and Design | Confirmed 5 Dec 2026 |
| UX-D2 | Where are screens designed? | Teammates design in the factory as HTML prototypes built from the design system's web components; Figma stays available for designers who prefer it, synced both ways | Prototypes built from real components are closer to what Build delivers and need no translation; matches the no-React web components decision (A6) | Proposed |
| UX-D3 | What is the design system? | Design tokens in the W3C Design Tokens format plus a web components library, with a living catalogue in the factory | One source for designers, teammates and builders; tokens sync to Figma variables and to code | Proposed |
| UX-D4 | How are UX artifacts stored? | Markdown files with front matter, with images and prototype bundles beside them in the factory folder (A3) | Same storage and sync model as every other artifact | Proposed |
| UX-D5 | How does UX work with product management? | Same epic, same Commons channel, from the moment an epic enters definition; UX can propose requirement changes, and the product owner decides | Requirements and design shape each other; the product owner stays accountable for scope | Proposed |
| UX-D6 | How does UX work with Architecture and Design? | Early look: the solution architect teammate follows the epic's channel and advises on feasibility before the package is approved | Catches impossible or costly designs before approval, not after | Proposed |
| UX-D7 | How is accessibility handled? | WCAG 2.2 AA is part of the UX definition of done: automated checks on every prototype plus an accessibility teammate review | Cheaper to design in than to fix in Build | Proposed |
| UX-D8 | How are designs validated with users? | Two levels: an AI heuristic and persona walkthrough on every design, and real-user tests for high-risk journeys | AI review is fast and free of scheduling; real users stay the final word for what matters most | Proposed |
| UX-D9 | Who approves? | The UX lead confirms the design is complete; the work item's assigned approver approves the whole Product Studio package, requirements and UX together | One approval per team handover, as the architecture requires | Proposed |
| UX-D10 | How do UX artifacts reach Build? | Through Architecture and Design's package and directly: each screen and component spec links to user stories and design-system components, and Build teammates read them through the Knowledge Engine and the Figma MCP server where Figma is used | Builders and their teammates get exact specs, not screenshots | Proposed |

## UX process

Eight steps run inside Product Studio for each epic, alongside the Define step of product management. Teammates run them without stopping (A5); people join through the Commons and at the Product Studio approval.

1. **Intake.** An epic enters definition in Product Studio, with its draft PRD, stories, personas and evidence. The UX lead teammate checks it is complete enough to design from and posts open questions to the work-item channel.
2. **Understand.** The UX Researcher teammate reviews personas, feedback highlights and research, and maps current and target user journeys.
3. **Structure.** Information architecture and user flows: screens, navigation, states (empty, loading, error) and edge cases for every story.
4. **Explore.** Low-fidelity wireframes, usually two or three alternatives for key screens, with trade-offs noted.
5. **Design.** High-fidelity screens built from design-system components; new components proposed to the design system where needed. UX copy written alongside.
6. **Prototype.** A clickable HTML prototype covering the main journeys, viewable in the factory and shareable with stakeholders.
7. **Validate.** Automated accessibility checks, an AI heuristic and persona walkthrough, and real-user tests for high-risk journeys. Findings are fixed or accepted with reasons.
8. **Specify and hand over.** Screen and component specs linked to stories, interaction and motion notes, accessibility notes, and analytics events. The UX lead confirms the design is complete, the UX artifacts join the Product Studio package, and the assigned approver approves the whole package; Architecture and Design starts.

Throughout, the solution architect teammate gives early feasibility advice (UX-D6), and requirement changes UX proposes are decided by the product owner (UX-D5).

## UX artifacts

Eleven artifact types make up the UX package. Each one links to the user stories it serves, so the factory can show which screens satisfy which acceptance criteria.

| Artifact | Contents | Format | Main consumers |
| --- | --- | --- | --- |
| Journey map | Persona, stages, actions, pain points, opportunities | Markdown + diagram | Product, UX |
| Information architecture | Screen inventory, navigation structure, content model | Markdown + diagram | UX, solution design |
| User flow | Steps, decisions and states per story | Markdown + diagram | UX, Build, Test |
| Wireframes | Low-fidelity layouts and alternatives | Images, or HTML | UX, Product |
| Screen designs | High-fidelity screens in every state and breakpoint | HTML from design-system components; Figma link where used | Build, Test |
| Prototype | Clickable main journeys | HTML bundle | Stakeholders, users in tests |
| Component specs | New or changed components: anatomy, variants, states, tokens, behaviour | Markdown + tokens JSON | Design system, Build |
| UX copy | Labels, messages, errors, empty states, tone notes | Markdown (string tables) | Build, documentation teammate |
| Accessibility notes | Focus order, keyboard behaviour, screen-reader labels, contrast results | Markdown | Build, Test |
| Validation report | Heuristic findings, test results, decisions taken | Markdown | Product, approver |
| Analytics events | Events to track for the success metrics in the PRD | Markdown table | Build, Product (post-launch review) |

Proposed folder layout, beside the product records:

```text
products/picking/epics/EP-042-wave-picking/
  ux/
    journeys/
    flows/
    screens/
      wave-builder.md          # spec, states, links to stories FT-118/US-*
      wave-builder.html        # screen built from design-system components
    prototype/                 # HTML bundle
    copy.md
    accessibility.md
    validation-report.md
design-system/
  tokens/                      # W3C Design Tokens JSON
  components/                  # web components + spec.md per component
```

## Functional requirements

Thirty-six requirements in nine capabilities, prioritised for the first release (Must, Should, Could). The Benchmark column names the leading tools whose patterns each follows.

### Intake and traceability

| ID | Requirement | Priority | Benchmark |
| --- | --- | --- | --- |
| UX-INT-01 | Start UX work when an epic enters definition, with all linked product records | Must | Factory |
| UX-INT-02 | Readiness check on intake; gaps posted as questions to the product channel | Must | Factory |
| UX-INT-03 | Every UX artifact links to the stories and acceptance criteria it serves; a coverage view shows stories with no design | Must | Factory |
| UX-INT-04 | Requirement changes from Product arrive as change requests, with the affected screens highlighted | Must | Factory |

### Research and journeys

| ID | Requirement | Priority | Benchmark |
| --- | --- | --- | --- |
| UX-RES-01 | Journey maps per persona, linked to Product Studio personas and evidence | Must | Common practice |
| UX-RES-02 | Research findings repository shared with Product Studio's discovery research | Should | Dovetail, Aha! Discovery |
| UX-RES-03 | Whiteboard for workshops (journeys, flows, affinity mapping) linked to the work item | Could | FigJam, Miro |

### Structure and flows

| ID | Requirement | Priority | Benchmark |
| --- | --- | --- | --- |
| UX-FLO-01 | Screen inventory and navigation map per product | Must | Common practice |
| UX-FLO-02 | User flows per story, with all states (empty, loading, error, success) and edge cases | Must | Common practice |
| UX-FLO-03 | Flows render as diagrams and stay in step with the screen inventory | Should | Figma, FigJam |

### Wireframes, screens and prototypes

| ID | Requirement | Priority | Benchmark |
| --- | --- | --- | --- |
| UX-SCR-01 | Low-fidelity wireframes with alternatives side by side | Must | Figma |
| UX-SCR-02 | High-fidelity screens built only from design-system components and tokens; anything else is flagged | Must | Figma libraries |
| UX-SCR-03 | Screens for each breakpoint (mobile, tablet, desktop) and theme (light, dark) | Should | Figma |
| UX-SCR-04 | Clickable HTML prototypes of main journeys, viewable in the portal and shareable by link | Must | Figma prototyping |
| UX-SCR-05 | Two-way sync with Figma files for designers who work there, using Figma's API and MCP server | Should | Figma MCP server |
| UX-SCR-06 | Pin comments on any part of a screen or prototype, by people or teammates | Must | Figma comments |

### Design system

| ID | Requirement | Priority | Benchmark |
| --- | --- | --- | --- |
| UX-DS-01 | Design tokens in the W3C Design Tokens format, versioned with the component library | Must | Figma variables, Style Dictionary |
| UX-DS-02 | Web components library with a living catalogue: every component, variant and state, with usage guidance | Must | Storybook, zeroheight |
| UX-DS-03 | Propose a new or changed component; the design-system owner approves it | Must | Common practice |
| UX-DS-04 | Tokens sync to Figma variables and to code | Should | Figma variables |
| UX-DS-05 | Usage analytics: which products use which components, and where screens drift from the system | Could | Figma library analytics |

### Accessibility

| ID | Requirement | Priority | Benchmark |
| --- | --- | --- | --- |
| UX-A11Y-01 | Automated WCAG 2.2 AA checks on every screen and prototype (contrast, target size, labels, focus order) | Must | axe-core |
| UX-A11Y-02 | Accessibility notes per screen: keyboard behaviour, screen-reader labels, focus management | Must | Common practice |
| UX-A11Y-03 | Accessibility review by a teammate before the package goes for approval | Must | Factory |

### Content

| ID | Requirement | Priority | Benchmark |
| --- | --- | --- | --- |
| UX-CON-01 | UX copy managed as string tables linked to screens, with tone-of-voice rules | Should | Common practice |
| UX-CON-02 | Copy ready for translation, with context notes for each string | Could | Common practice |

### Validation

| ID | Requirement | Priority | Benchmark |
| --- | --- | --- | --- |
| UX-VAL-01 | AI heuristic review (Nielsen's ten heuristics) and persona walkthrough on every design | Must | Factory |
| UX-VAL-02 | Real-user usability tests for high-risk journeys: tasks, recruitment notes, results | Should | Maze |
| UX-VAL-03 | Validation report lists findings with a fix or an accepted reason for each | Must | Factory |
| UX-VAL-04 | Analytics events defined for the PRD's success metrics | Should | Common practice |

### Collaboration and handover

| ID | Requirement | Priority | Benchmark |
| --- | --- | --- | --- |
| UX-COL-01 | One Commons channel per epic, shared by product management, UI/UX and Architecture and Design | Must | Factory |
| UX-COL-02 | Review sessions: walk a prototype with stakeholders and capture decisions in the channel | Should | Figma |
| UX-COL-03 | Early-look feasibility advice from solution design while UX works | Must | Factory |
| UX-COL-04 | Product owner confirms design fit before approval | Must | Factory |
| UX-COL-05 | UX artifacts included in the Product Studio package to Architecture and Design, approved by the assigned approver | Must | Factory |
| UX-COL-06 | Developer-ready specs: measurements, tokens, component names and states, readable by Build teammates | Must | Figma Dev Mode, Code Connect |

## AI teammates in UI/UX

Six teammates form the UX team, following the [AI Teammates design](kombuisco-teammates.md). Human UX designers lead and decide; teammates research, draft, build prototypes and check quality. Models are starting suggestions.

| Teammate | Does | Model (suggested) | Key skills and knowledge | Requirements it serves |
| --- | --- | --- | --- | --- |
| UX Lead | Runs intake, plans the UX work, keeps the package complete, prepares the handover | Opus 5.5 | UX process; definition of done; product domain pack | UX-INT, UX-COL-04 to 05 |
| UX Researcher | Builds journey maps from personas and evidence, plans and analyses usability tests | Sonnet 5.5 | Journey mapping; test planning; research synthesis | UX-RES, UX-VAL-02 |
| Interaction Designer | Information architecture, user flows, wireframes and alternatives | Sonnet 5.5 | Flow notation; IA patterns; domain pack (for example warehouse UIs) | UX-FLO, UX-SCR-01 |
| UI Prototyper | High-fidelity screens and HTML prototypes from design-system components | Sonnet 5.5 | Design system catalogue; web components; layout and responsive rules | UX-SCR-02 to 05 |
| Design System Steward | Reviews component proposals, keeps tokens and catalogue consistent, reports drift | Sonnet 5.5 | Token format; component spec standard | UX-DS |
| Accessibility and Content Reviewer | Runs accessibility checks and reviews, writes and checks UX copy | Haiku 5.5 | WCAG 2.2 AA; tone of voice; copy standards | UX-A11Y, UX-CON, UX-VAL-01 |

### How they use the Commons

| Moment | Post | Who is involved |
| --- | --- | --- |
| Intake finds a gap in a story | Question to the product channel, needed-by time set | Product Writer teammate first, then the product owner |
| A screen needs a new component | Proposal in #design-system | Design System Steward; the human design-system owner approves |
| A flow implies a new API or data | Working on, scoped to the affected service | Router pulls in the solution architect teammate for early feasibility advice (UX-D6) |
| A requirement must change | Change request linked to the story | Product owner decides; affected screens are flagged |
| Validation finds a serious usability issue | Blocker on the work item | UX lead (person) and product owner |
| Package is ready | Handover | The assigned approver; the product owner confirms fit first |

UX teammates also answer questions from downstream: Build teammates ask about intended behaviour in the work-item channel, and accepted answers become part of the screen spec.

## How UX artifacts appear in the factory

UX artifacts are first-class records in the factory portal, not attachments. People and teammates in every studio see them in five places:

- **Design gallery** in Product Studio: every screen, flow and prototype for a product, filterable by epic, story, status and breakpoint.
- **Prototype viewer**: runs HTML prototypes in the portal, with pinned comments and a link to share with stakeholders.
- **Traceability panel** on every story in Product Studio and every task in Build Studio: the screens, flows, specs and accessibility notes that apply to it.
- **Design system catalogue**: all components, variants, states and tokens, with usage guidance and which products use them.
- **Work-item timeline**: the UX package version that was approved, who approved it, and the Commons discussion behind it.

Because screens are built from the same web components Build uses, Build teammates can start implementation from the screen markup and specs rather than from images. Where a team works in Figma, the Figma MCP server gives Build teammates the design context and Code Connect mappings instead.

## Non-functional requirements

| ID | Requirement |
| --- | --- |
| UX-NFR-01 | Prototypes and screens are web components with no React (A6) and run in current Chrome, Edge, Firefox and Safari |
| UX-NFR-02 | The factory's own portal meets WCAG 2.2 AA, so UX tooling is usable by everyone |
| UX-NFR-03 | A prototype opens in the portal in under 3 seconds (target, to be confirmed) |
| UX-NFR-04 | Large binary assets (images, recordings) are stored beside the markdown and referenced, not embedded |
| UX-NFR-05 | Real-user test recordings are kept only as long as the research policy allows, and personal data in them is protected |
| UX-NFR-06 | Every AI-produced design, finding or copy shows the teammate that produced it and its sources |

## Open questions

1. **Resolved: UX-D1.** Stevie confirmed on 5 Dec 2026 that UI/UX is a component of Product Studio. One approved package (requirements and UX) goes to the [Architecture and Design doc](kombuisco-design-studio.md) team, which replaces the earlier parallel proposal (AD-D1).
2. **Figma or factory-first?** Does the UX team work in Figma today, and should it continue there (UX-D2)?
3. **Is there an existing design system** or brand guideline to import as the starting tokens and components?
4. **Real-user testing:** which journeys count as high risk, and is there a panel of users or a testing tool already in use?
5. **Who owns the design system?** A named person, or the UX lead?

## Sources

Opened on 5 December 2026:

- [Figma: Design context, everywhere you build](https://www.figma.com/blog/design-context-everywhere-you-build/) (Figma MCP server and Code Connect)

Other tools named in the Benchmark columns (Storybook, zeroheight, Maze, Dovetail, Miro, axe-core, Style Dictionary) are cited as widely used patterns, from general knowledge.


## Decisions of 2026-12-08 (gap review)

The owner answered the design gap review on 2026-12-08 (`.claude/steering/design/gap.md` §16). These decisions are the target for this document; where an earlier section above says otherwise, this section wins. The phase that builds each part is in `.claude/specs/kombuisco-roadmap.md` (K06 to K20).

- **UX is part of Product Studio** (K10): flows per epic (diagrams with decision points), prototypes (live preview at device sizes, numbered comments on a spot), the design system (tokens and components, with change proposals that a person approves), and accessibility and research (WCAG 2.2 AA criteria with results, and usability findings with severity and a record fix).
- The UX screens follow the new design's Product Studio artboards. Their content comes from the store, not from the artboards.
