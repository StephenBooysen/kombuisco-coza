---
type: Design
title: 'KombuisCo K03 — Identity and access: design'
description: How the two identity editions, the factory token, the access file and the service identities fit together.
tags: [kombuisco, specs, kombuisco-03-identity-and-access]
---

# KombuisCo K03 — Identity and access: design

> **Status: built 2026-12-06, waiting for the owner's review.** Requirements in `requirements.md`; tasks in `tasks.md`; what
> was built in `../../phases/kombuisco-03-summary.md`. The decisions taken to build it are K03-1 to K03-13 at the end.

## Two editions, one code base

`settings/auth.yaml` chooses the identity provider. The code already has `src/services/entra.js` (Entra), `passport-google-oauth20`
(Google) and `passport-local` (development). This phase adds the `/v1/auth/session` exchange beside them for the API's
clients and gates local sign-in; the web portal keeps its own sign-in pages and session for now (K03-7).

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

## Decisions taken to build it (2026-12-06, for the owner's review)

| # | Point | Decision | Why |
| --- | --- | --- | --- |
| K03-1 | Who talks to the provider | The client runs the authorisation code flow with PKCE and sends `POST /v1/auth/session` either the ID token (`{ provider, id_token }`) or the code with its verifier and redirect URI (`{ provider, code, code_verifier, redirect_uri }`), which the API exchanges itself with the client secret it reads by name. A code without its verifier is refused (422). `auth.yaml` can list the allowed `redirect_uris` | An extension cannot keep a client secret; the API can. Both shapes cover Chrome and VS Code |
| K03-2 | Checking an ID token | Done with `node:crypto`, no new dependency (`src/kombuisco/identity/jwt.js`, `providers.js`). RS256 only (`alg: none` and HS256 are refused), keys from the provider's JWKS (cached, fetched again for an unknown key id), the issuer, the audience (and `azp` when there are several), and the times with 60 seconds' skew. Google: `email_verified`, and `hd` must be one of `google.allowed_domains` (an empty list admits nobody; a personal Gmail account has no `hd`). Entra: `tid` must be the configured tenant | R3.1. The minimal-dependencies rule |
| K03-3 | The factory token | An HS256 JWT signed with `KOMBUISCO_TOKEN_SECRET` (required in production, at least 32 characters; one per process in development, so tokens die with it). It lasts `auth.yaml` `token_minutes` (15; 1 to 60) and carries who (`sub`, `kind`, `name`), their roles (a service: its scopes) and the session id. A person's tokens stop at once when they sign out (the session is checked on each call, one small file read) | R3.2: the roles are in the token, so a role taken away in `access.yaml` stops at the next refresh, within 15 minutes |
| K03-4 | The refresh token | Opaque (`<session id>.<32 random bytes>`), kept only as a SHA-256 hash in `.kombuisco/sessions/<id>.yaml` (the store's hidden folder, never indexed or served). Each use gives a new one; using a spent one again ends the whole session. It lasts `refresh_days` (7; 1 to 30). A refresh works out the roles from `access.yaml` again (with the Entra groups the ID token gave); a person switched off, or left with no role, has their session ended | Rotation with reuse detection notices a stolen token (OAuth 2.0 security best practice) |
| K03-5 | Roles and permissions | The eight roles of R4.1 are assigned in `access.yaml`: `people` (by person id or email), `groups` (Entra group ids), and an Entra app role named like a role. What each role may do is fixed in code (`roles.js`), so a settings edit cannot widen it: Product Owner, Architect, Engineer and Tester read and write; DevOps also deploys (K11); Approver reads and approves (K05); Security Lead reads, writes and sees security findings and the security channel (K12); Admin reads, writes, hires and administers. Each `/v1` route names one permission. A person with no role is refused at sign-in, with what to do (until CHG-020, 2026-12-07: a person with no role signs in for the Commons, which every person may read and post in through the `commons` permission; everything else answers 403) | R4. Seven permissions are enough for every route K02 serves and for the gates, go-live and Security to come |
| K03-6 | Teammates and services never approve or administer | A teammate or service never holds Approver or Admin and never gets `approve`, `admin`, `hire` or `deploy`, enforced in code at three places: the API refuses to write them (a teammate's `roles`; an `access.yaml` line for a teammate; `never_for_teammates` must keep both); a token leaves them out, so a hand edit (D6) gives nothing and is audited as `identity.role_refused`; and an agent's permission set has them taken away. A teammate with no `roles` is an Engineer. `deploy` stays out until the Ops Studio (K11) decides what a teammate may run | R5.2, D10: agents propose, people decide, from any client |
| K03-7 | The web portal's session | The host's signed-in person still calls `/v1` with the session cookie (and the CSRF header on writes), but their roles come from `access.yaml`, as with a token. The host's access role (Owner, Approver, Contributor, Viewer) and the work role give nothing in `/v1`. A blank install makes the host's Owners the factory's first Admins (BUG-006: and so does any start or new Owner while the factory has no Admin, as when it was made before anyone signed in). The host's own sign-in pages (local, Entra, Google through passport) are unchanged: they move onto `/v1/auth/session` with the portal (K08 to K11). In the sample, Naledi is a Viewer in the host and a Product Owner in the factory | R4.3, and one source of roles for `/v1` from the first day. The portal's old routes keep their old roles until they move onto `/v1` |
| K03-8 | Approving is checked first | `PATCH /v1/approvals/{id}` needs `write`, and a change to `votes` or `status` also needs `approve`: without it the answer is 403 (and audited) before the gate's own rule, that votes are cast through the gate's actions (422 until K05) | Test script 2: a teammate is refused for want of the permission, not by an accident of the gate's rules |
| K03-9 | Service identities | An integration service is `settings/integrations/<name>.yaml`, with `client_secret_ref` and `scopes` (`read`, `write` only). It gets a token from `POST /v1/auth/token` with client credentials (RFC 6749, 4.4), compared in constant time; the token lasts as long as a person's access token, has no refresh token and names it `service:<name>`. Disabling or removing the integration stops its tokens. A teammate's token is issued inside the factory by the orchestrator (`identity.teammateToken(id)`), not over HTTP, until the teammate runtime (K07) uses it; pausing or retiring the teammate stops its tokens | R5.1. Client credentials is the standard grant for a service with no person behind it |
| K03-10 | Who acted, everywhere | Every `/v1` request writes `actor`, `actor_kind` (person, teammate or service) and `via` (token or session) into the host's audit log, and every event in the factory's event log carries `actor_kind`. Refusals are audited (`access.refused`, `auth.sign_in_refused`, `auth.token_refused`, `identity.role_refused`) with their reason, never with a token, a password or a secret | R5.3, and the governance rule that every write is audited |
| K03-11 | CSRF and rate limits | The host's CSRF check is skipped for the sign-in routes and for any request with `Authorization: Bearer`: neither uses the session cookie (a Bearer request never falls back to it), so there is nothing for a forged request to ride on. `POST /v1/auth/session` and `/v1/auth/token` share the host's sign-in rate limit | Tokens are sent by code, never by the browser on its own |
| K03-12 | Secrets by name | A settings key ending `_ref` holds the name of an environment variable (capitals, digits and `_`); a key that looks like a secret (`secret`, `password`, `token`, `api_key`, `client_secret` and the like) holding a value is refused by `PATCH /v1/settings`. Values are read at the moment of use and never written to a file, event, log or answer. Until there is a Secrets Vault the values come from environment variables. The seed's Entra secret is `AZURE_AD_SECRET`, the name the host already uses | R6 |
| K03-13 | Local sign-in (D4) | `{ provider: local, email, password }` checks the host's local accounts (nooblyjs-core's authservice) and the person record, while `auth.yaml` has `local_sign_in: true`; switching it off refuses local sign-in at once | R7 |
