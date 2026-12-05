---
type: Design
title: 'Kraal K06 — Integration services: design'
description: How each sync service works through the folder, the links and conflict files, the merge teammate and the queue.
tags: [kraal, specs, kraal-06-integration-services]
---

# Kraal K06 — Integration services: design

> **Status: spec written 2026-12-05.** Requirements in `requirements.md`; tasks in `tasks.md`.

## Shape

Three processes, one shared store library (K02). The core never calls a master system; the services never call the core's
routes. They meet only in the folder, which is why one can stop without stopping the factory.

```mermaid
flowchart LR
  J[Jira] <-->|webhook, poll fallback| JS[jira-sync]
  B[Bitbucket] <-->|webhook| BS[bitbucket-sync]
  T[Target Process] <-->|webhook or poll| TS[targetprocess-sync]
  JS <--> F[(factory folder)]
  BS <--> F
  TS <--> F
  F --> CORE[Factory core: index and events]
  JS -.-> M[Merge teammate]
  M -.-> Q[Question in Commons]
```

## Mapping file

```yaml
# settings/integrations/jira.yaml
system: jira
endpoint: { secret: JIRA_BASE_URL }
project: WOS
fields:
  title:         { record: title,        owner: factory, direction: both }
  status:        { record: status,       owner: jira,    direction: inbound }
  acceptance:    { record: acceptance,   owner: factory, direction: outbound }
  sprint:        { record: sprint,       owner: jira,    direction: inbound }
  approvals:     { record: approvals,    owner: factory, direction: outbound }
```

## Links and conflicts

`integrations/jira/links.md` maps `EP-042` to `WOS-311`, with the last revision seen on each side. A conflict is a file:

```text
integrations/jira/conflicts/EP-042-title-2026-12-05.md
```

It holds both values, the merge teammate's reason for not merging, and the Commons question id.

## Queue

A change made while a service is down has no link entry yet, so it is found on the next run by comparing revisions. Nothing is
sent twice, because the last-sent revision is recorded per record.

## Writes

Outbound writes go through the existing write gate (`src/services/devtools/writes.js`), so nothing is sent unless `DEVTOOLS_WRITES=true`,
an Owner has switched that system to Send, and a write token is set. Tests never write; they use `test/fixtures/atlassian.js`.
