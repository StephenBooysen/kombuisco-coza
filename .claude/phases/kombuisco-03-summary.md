---
type: Phase Summary
title: 'KombuisCo K03 — Identity and access: summary'
description: 'The summary of KombuisCo K03: Google and Entra ID sign-in with PKCE, the factory token and its rotating refresh token, roles from access.yaml, service identities for teammates and integration services that can never approve or administer, secrets by name, local sign-in kept, the tests and the open points.'
tags: [kombuisco, phases, kombuisco-03-identity-and-access]
---

# KombuisCo K03 — Identity and access: summary

> **Built 2026-12-06, waiting for the owner's review.** Spec: `.claude/specs/kombuisco-03-identity-and-access/` (decisions
> K03-1 to K03-13 in its design). Roadmap: `.claude/specs/kombuisco-roadmap.md` K03.

## What was built

All in `src/kombuisco/identity/` and `src/kombuisco/api/auth-routes.js`, with no new dependency (`node:crypto` checks every token).

- **Sign-in** (`POST /v1/auth/session`, R1 to R3): a person sends the identity provider's ID token, or the code with its
  PKCE verifier for the API to exchange with the client secret it reads by name (K03-1). The token's signature (RS256
  against the provider's published keys), issuer, audience and times are checked. For Google, the account must be
  verified and its Workspace domain (`hd`) one of `auth.yaml` `google.allowed_domains`. For Entra ID, it must belong to
  the configured tenant. A refusal says why, for the sign-in page: "mallory@evil.example is not in an allowed Google
  Workspace domain (evil.example is not one of them). Allowed: acme.example."
- **Factory tokens** (`tokens.js`, K03-3, K03-4): a 15-minute HS256 token carrying who is calling and their roles, signed
  with `KOMBUISCO_TOKEN_SECRET` (required in production), and a refresh token kept only as a hash in
  `.kombuisco/sessions/<id>.yaml`. Each refresh gives a new one; using a spent one ends the session. Signing out
  (`DELETE /v1/auth/session`) stops the session's tokens at once.
- **Roles** (`roles.js`, K03-5): the eight roles in `settings/access.yaml`, by person id, email, Entra group or Entra app
  role. What each role may do is fixed in code, as seven permissions (read, write, approve, deploy, security, hire,
  admin), and each `/v1` route names the one it needs. `GET /v1/auth/me` says who is calling and what they may do.
- **The web portal's session** (K03-7): a person signed in to the host still uses `/v1` with the cookie, but their roles
  come from `access.yaml` too. The host's access role and the work role give nothing in `/v1`. A blank install makes the
  host's Owners the factory's first Admins.
- **Teammates and services** (K03-6, K03-9): each teammate has `roles` in its definition (the seed: Product Owner for Ada
  and Juno, Architect for Rafa and Mira, Engineer for Bo, Tester for Tess, DevOps for Otto, Security Lead for Sable) and
  gets its token from the orchestrator. An integration service signs in with client credentials at `/v1/auth/token`,
  with the scopes its `settings/integrations/<name>.yaml` gives (read, write). Neither can ever hold Approver or Admin or
  get approve, admin, hire or deploy: the API refuses to write it, a hand edit is ignored and audited, and the permission
  set leaves it out. A paused or retired teammate, or a disabled integration, has its tokens stop.
- **Who acted** (K03-10): every `/v1` request names `actor`, `actor_kind` and `via` in the host's audit log; every event
  in the factory's log carries `actor_kind`. Refusals are audited with their reason and never with a secret.
- **Secrets by name** (`secrets.js`, K03-12): settings hold `*_ref: ENV_NAME`; `PATCH /v1/settings` refuses a value where
  a name belongs. Values are read when used, and never written anywhere.
- **Local sign-in** (K03-13, D4): `{ provider: local, email, password }` checks the host's local accounts while
  `auth.yaml` has `local_sign_in: true`.
- **In the host** (`src/noobly.js`, `src/config.js`, `app.js`): the identity is wired to the host's people and local
  accounts; the CSRF check skips Bearer requests and the sign-in routes (K03-11); the sign-in routes share the host's
  sign-in rate limit; `.env.example` documents `KOMBUISCO_TOKEN_SECRET` and the service secrets.
- **The contract**: `openapi.yaml` has the five `/auth` operations, the bearer scheme, the roles and permissions, and
  teammates' `roles`.

## Tests

| Test | Covers | Result |
| --- | --- | --- |
| `test/kombuisco/identity.test.js` (15, new) | the four test script steps; ID token checks (another key, issuer, application, expired, unknown key, HS256 with the public key, `alg: none`); the code flow with PKCE and the secret kept on the server; refresh rotation and reuse; sign-out; forged, tampered and expired tokens; local sign-in on and off; teammates refused Approver and Admin by API and by hand edit; Otto without deploy; service sign-in and its event; the portal session's roles; Entra tenant, groups and app roles, kept across a refresh; the Security Lead and the security channel; secrets refused in settings; valid session ids | pass |
| `test/kombuisco/host.test.js` (4) | in the host: roles from `access.yaml`, not the host's role; audited refusal; local sign-in with a real account; a Bearer write without CSRF | pass |
| `test/kombuisco/contract.test.js` (6) | the `/auth` routes are in the contract, and their answers fit it | pass |
| `test/kombuisco/api.test.js` (13) | approving needs the approve permission, before the gate's own rule | pass |
| `test/config.test.js` | production refuses to start without a strong `KOMBUISCO_TOKEN_SECRET` | pass |

Run them with `node --test --test-force-exit test/kombuisco/*.test.js` (75 tests, about 25 seconds).

**Root `npm run test:host`.** 522 tests: 516 passed and 6 failed on the first run. Five were the production start-up
tests, which now also need `KOMBUISCO_TOKEN_SECRET`: given one, they pass. The sixth is `test/strategy.test.js` step 3 (a
budget by value stream), which failed the same way before K01 and is not about K03.

A bug was found and fixed while building: a session id was base64url, so about one in 32 started with `-` or `_`, which
the store refuses as a file name, and that sign-in failed with 422. Session ids are now hex, with a test that starts 300
sessions.

## Test script (spec)

1. Sign in with a Google ID token for `mallory@evil.example` (`hd: evil.example`): 403, and the detail names the domain
   and the allowed ones. The refusal is audited as `auth.sign_in_refused`.
2. `PATCH /v1/approvals/PP-031` with `status: approved` and Ada's token: 403 "needs the approve permission, which a
   teammate never has", and `access.refused` with `actor: ada`, `actor_kind: teammate` in the audit log.
3. Bitbucket's service token changes ST-311: the event log has `actor: service:bitbucket`, `actor_kind: service`.
4. With known values for the Google client secret, a service secret and the token key, every answer, log line, audit
   entry and file in the factory folder (sessions included) is searched: none is found.

## Open, for the owner

1. **The decisions K03-1 to K03-13** in the design, in particular:
   - roles live in the token, so a role taken away stops at the next refresh, within 15 minutes, not at once (K03-3)
   - what each role may do is fixed in code, not set in `access.yaml` (K03-5)
   - the host's access roles no longer count in `/v1`, and the portal keeps its own sign-in pages until it moves onto
     `/v1` (K03-7); in the sample, Naledi is a host Viewer but a factory Product Owner
   - no teammate deploys until K11 decides (K03-6)
2. **The Security Lead** (D11) is still `[PLACEHOLDER]` in `access.yaml`. Anyone given the Security Lead role sees the
   security channel.
3. **The Secrets Vault** is not chosen: the values come from environment variables, as the spec allows for a small
   install.
