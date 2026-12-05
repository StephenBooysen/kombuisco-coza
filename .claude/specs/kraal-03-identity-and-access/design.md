---
type: Design
title: 'Kraal K03 — Identity and access: design'
description: How the two identity editions, the factory token, the access file and the service identities fit together.
tags: [kraal, specs, kraal-03-identity-and-access]
---

# Kraal K03 — Identity and access: design

> **Status: spec written 2026-12-05.** Requirements in `requirements.md`; tasks in `tasks.md`.

## Two editions, one code base

`settings/auth.yaml` chooses the identity provider. The code already has `src/services/entra.js` (Entra), `passport-google-oauth20`
(Google) and `passport-local` (development). This phase keeps the first two, moves them onto the `/v1/auth/session` exchange,
and gates local sign-in.

| Edition | Provider | Restriction |
| --- | --- | --- |
| Standard | Google | `hd` claim in the allowed domain list |
| Corporate | Entra ID | One tenant; Entra groups mapped in `access.yaml` |

## Sign-in sequence

```mermaid
sequenceDiagram
  participant C as Client (Chrome or VS Code)
  participant P as Identity provider
  participant A as Factory API
  C->>P: Authorisation code request with PKCE
  P-->>C: Code
  C->>P: Exchange code for ID token
  C->>A: POST /v1/auth/session with ID token
  A->>A: Validate issuer, audience, signature, expiry, domain or tenant
  A->>A: Map groups to roles from access.yaml
  A-->>C: Factory access token (short-lived) and refresh token
```

The Chrome extension uses `chrome.identity.launchWebAuthFlow`; VS Code uses its authentication provider API.

## Roles and service identities

- A person's roles come from `access.yaml`. The factory token carries them.
- A teammate or integration service has an identity record under `settings/teammates/` or `settings/integrations/`, and gets a
  token with a scope list. Its roles are fixed to the non-approver set by a rule the API enforces, not by configuration a
  person could change by accident.
- Every write records the actor's identity, which is how the audit log shows a teammate's action.

## Secrets

Settings hold names such as `secret: JIRA_TOKEN`. The Secrets Vault (or environment variables in a small install) returns
the value at the moment of the call. Nothing returns a secret to a client or a model.
