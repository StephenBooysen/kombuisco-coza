---
type: Requirements
title: 'KombuisCo K03 — Identity and access: requirements'
description: The requirements for Google or Entra sign-in, the access roles in access.yaml, and service identities for teammates and integration services.
tags: [kombuisco, specs, kombuisco-03-identity-and-access]
---

# KombuisCo K03 — Identity and access: requirements

> **Status: built 2026-12-06, waiting for the owner's review.** Roadmap item K03 in `../kombuisco-roadmap.md`. Depends on D4. Sources:
> `../../steering/kombuisco-application-architecture.md` ("Authentication and access", APP-4); `../../steering/kombuisco-architecture.md`
> ("Identity and Access", "Secrets Vault").

Goal: a person signs in with Google (standard) or Entra ID (corporate); a teammate or service never signs in as a person and
can never approve or administer.

## R1 — Standard edition: Google

1. SIGN-IN SHALL use OAuth 2.0 with OpenID Connect, and the authorisation code flow with PKCE.
2. ONLY Google Workspace domains listed in `settings/auth.yaml` SHALL be admitted (the `hd` claim is checked).
3. A person outside the allowed domains SHALL be refused, with the reason on the sign-in page.

## R2 — Corporate edition: Entra ID

1. SIGN-IN SHALL use Microsoft Entra ID OpenID Connect for one tenant.
2. ACCESS SHALL come from Entra groups or app roles mapped in `access.yaml`. Conditional access and MFA stay with Entra.

## R3 — The session

1. `POST /v1/auth/session` SHALL validate the identity provider's ID token (issuer, audience, signature, expiry, domain or tenant).
2. THE response SHALL carry a short-lived factory access token and a refresh token. The factory token SHALL carry the person's
   roles, so no call checks the identity provider again.

## R4 — Roles

1. ROLES SHALL be Product Owner, Architect, Engineer, Tester, DevOps, Approver, Security Lead and Admin, mapped in `settings/access.yaml`.
2. EVERY API call SHALL be checked against those roles server-side.
3. THE work role of a person (what their home shows) SHALL NOT grant any permission.

## R5 — Service identities

1. EACH teammate and each integration service SHALL have its own identity, with scoped, short-lived credentials issued by the factory.
2. A TEAMMATE SHALL NEVER hold the Approver or Admin role. A refused attempt SHALL be in the audit log.
3. THE audit log SHALL show which teammate or service acted, on every write.

## R6 — Secrets

1. CLIENT secrets and tracker credentials SHALL never be stored in `settings/`. Settings SHALL name them, and the values SHALL come
   from the Secrets Vault or environment variables.
2. NO secret value SHALL appear in a prompt, a log or an API response.

## R7 — Local sign-in

1. LOCAL sign-in SHALL be kept at first, alongside Google, as D4 decides; its removal is a later decision.
