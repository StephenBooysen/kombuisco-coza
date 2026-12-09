---
type: Requirements
title: 'Kombuis K10: Product Studio, discovery and delivery, and the public ideas portal: requirements'
description: Feedback, ideas with a scorecard, the public ideas portal, prioritisation, the roadmap, releases, the epic page, UX and the product package gate.
tags: [kombuisco, specs, kombuisco-10-product-discovery-and-delivery]
---

# Kombuis K10: Product Studio, discovery and delivery: requirements

> **Status: spec written 2026-12-08, not started.** Roadmap K10. Sources: `../../steering/kombuisco-product-studio.md` (Feedback, Ideas portal, Prioritisation, Roadmaps, Release planning, Requirements); `../../steering/kombuisco-product-studio-ux.md`; `../../steering/design-gap.md` §5 (P-02 to P-13); design artboards `P-Feedback`, `P-Ideas`, `P-Prioritise`, `P-Roadmap`, `P-Releases`, `Epic`, `P-UXFlows`, `P-UXPrototypes`, `P-UXDesignSystem`, `P-UXAccessibility`, `GateProduct`. Decisions G10 (public portal in scope) and D8.

## R1. Feedback

1. THE feedback inbox SHALL take feedback from every channel (portal, email, Teams or Slack, support, sales notes), with source, customer, importance (Nice to have, Important, Critical customer) and status (New, Triaged, Linked).
2. A person SHALL highlight a passage of a feedback item and link the highlight to an idea, an epic or a story.
3. Untriaged feedback and critical-customer feedback SHALL show as counts in the filters.

## R2. Ideas

1. AN IDEA SHALL carry votes, a score, a status (Under review, Promoted, Planned, Possible duplicate) and a next step.
2. THE score SHALL be a scorecard whose drivers are fields (RICE by default for ideas; the default is confirmed by the owner, see §R8).
3. A duplicate SHALL be merged into another idea; the merged idea keeps both sets of votes and feedback links.
4. An idea SHALL be promoted to an epic or a feature; the link is kept and subscribers are notified as the status changes and when it ships.

## R3. Public ideas portal (G10)

1. THE portal SHALL be public: a customer sees ideas, votes and comments with no sign-in (D8).
2. THE portal SHALL be styled with the Kombuis design and read its content from the store. The portal's own pages SHALL NOT hold sample content.
3. THE portal SHALL support public, private and submit-only portals with the organisation's branding (PM-IDE-01), chosen in the product's settings.
4. A customer comment or idea SHALL enter the feedback inbox as feedback, linked to the idea. Nothing published on the portal is sent without a person's decision.
5. The portal SHALL be exposed to the internet separately from the internal workspace (PM-NFR-01). Its route and token scheme are part of the design.

## R4. Prioritisation

1. FEATURES SHALL be ranked by the scorecard against this year's goals. Drivers SHALL be columns: goal fit, impact, reach, effort, confidence.
2. A drag to override a rank SHALL ask why. The "Why first" panel SHALL show the formula and the inputs.
3. Compare-two SHALL show two features side by side.

## R5. Roadmap

1. THE roadmap SHALL offer Now, Next and Later, a timeline, a strategy view and swimlanes by initiative.
2. A person SHALL drag an epic or idea between lanes to re-plan. A read-only share link SHALL show the same view without sign-in, under the same rules as R3.

## R6. Releases

1. A release SHALL have a name, dates, a status (Draft, Upcoming, In progress, Waiting for approval, Shipped) and its contents.
2. A release SHALL show capacity as a meter in points. Over capacity SHALL say how far over.
3. A person SHALL move scope between releases. A move that exceeds capacity SHALL be allowed with a warning.

## R7. Epic page

1. THE epic page SHALL show the PRD (problem, goals, non-goals), the stories with acceptance criteria, the UX linked to the stories, risks, and "where it came from and where it goes".
2. THE definition-of-ready panel SHALL run six checks: every story has acceptance criteria; linked to a goal; a UX flow attached; the prototype passes accessibility review; no open questions; fits release capacity. Each check SHALL show pass or fail with a reason.
3. THE traceability chain SHALL show Story > technical design > task > pull request > test case > run > release, each a link with its status (from K12 and K13 once built).
4. The Commons thread and the teammates drafting the epic SHALL show on the page.
5. Editing SHALL be done with teammates; a teammate's saved change SHALL appear without a reload.

## R8. Scorecard default

1. THE default scorecard for ideas SHALL be RICE. [PLACEHOLDER: the owner confirms the default method for ideas and for epics.]

## R9. UX

1. FLOWS: user journeys per epic, drawn as diagrams with decision points; comments on a screen; links to stories.
2. PROTOTYPES: HTML prototypes built from the design-system components; live preview at phone, tablet and desktop sizes; numbered comments on a spot; links to stories.
3. DESIGN SYSTEM: tokens and components with their state and usage; change proposals that a person approves (for example "floor header 22px to 28px").
4. ACCESSIBILITY AND RESEARCH: WCAG 2.2 AA criteria with pass, fail and notes, and usability findings with severity (High, Medium) and a record fix linked to a story.

## R10. Product package gate

1. THE product package gate SHALL use the K05 approval gate. Its readiness checks are the definition-of-ready checks (R7.2), with the evidence pack (PRD revision, stories, flows, prototype, accessibility, feedback highlights) and cost so far.
2. After approval the Design Studio's teammates SHALL start on intake, and the screen SHALL show that handover.
