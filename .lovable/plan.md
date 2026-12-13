# Phase 1 — Entry, profile, joining, and marketplace

## Goal
Implement the uploaded Phase 1 journey using existing SociyoHub flows where they fit, without redesigning resident, Society Admin, or Super Admin dashboards.

The reported `src/App.tsx` TypeScript error is not present in this checkout (`src/App.tsx` does not exist); do not guess at a fix in an unrelated file.

## Preserve
- Existing Firebase/Supabase sign-in, session handling, and Google configuration.
- The Society Creation wizard, its saved drafts, hierarchy setup, and server-side validation.
- The current 30-day Pro trial and server-quoted plan/payment rules unless the owner chooses immediate plan selection.
- Existing Society Admin join approvals and Guard enrollment access.
- Existing resident-to-resident Community Marketplace listings; the requested priced catalog is a separate shopping surface.
- Existing role-based dashboards and their navigation.
- No checkout, payment confirmation, order placement, or fulfillment claims for the new cart.

## Work
1. Strengthen the existing global account-completion gate using only required profile fields already defined by the product. Make load failures retryable and blocking rather than allowing protected onboarding to continue; add a required personal-information step only for fields the current schema requires.
2. Reduce the unaffiliated user's Home to Create Society and Join Society. Add a fixed two-item Marketplace/Profile navigation for onboarding; keep Guard enrollment available outside those two primary actions and keep the existing member Profile route.
3. Make joining code-first. Restore the user's existing pending or rejected request on direct entry and after returning Home, prevent silent replacement/resubmission of pending requests, show the society/unit, server submission time, elapsed time, and rejection reason, and route approved users using their assigned role.
4. Add Super Admin join-request review without creating a parallel membership writer. The approval-state design and any migration wait for the owner’s answer: a second required approval versus the existing shared reviewer decision.
5. Add a distinct product catalog, category browsing, and persistent user-owned cart with quantity changes/removal and totals. Restrict catalog/category management to the existing step-verified Super Admin boundary; reuse private image storage where safe; leave Community Marketplace permissions unchanged; add no checkout.
6. Preserve Profile and Settings behavior while exposing the existing account, help, legal, sign-out, and role-appropriate plan options from onboarding. Keep the current trial unless the owner chooses immediate plan selection.
7. Check the Phase 1 screens at 360, 390, 430, and desktop widths. Keep the Society Creation step order unchanged and do not redesign role dashboards.

## Code budget and technical details
- Reuse `LoginScreen`, `AuthContext`, `AccountCompletionGate`, the onboarding routes, `WizardRunner`, current pricing functions, join-request RPCs, `Settings`, existing Profile, and existing marketplace image/storage patterns.
- Expected scope: roughly 10–16 related app/test files plus additive database migration(s) for catalog/cart and, only if selected, approval stages. No new dependencies.
- Store catalog/cart data separately from `community_listings` because the existing marketplace is a tenant-scoped resident/community listing system, not a product/order catalog. Apply explicit grants, RLS, authenticated RPC checks, step-up Super Admin authorization, audit records, and owner-only cart access. Do not weaken existing policies.
- Keep the requested approval and plan-selection state changes on hold until the two open owner questions are answered.

## Verification
- Add focused tests for profile gating, pending/rejected request recovery, idempotent cart actions, authorization boundaries, and any selected approval transition.
- Run database security checks on the disposable synthetic database; never use the protected production society.
- Verify changed journeys in the browser at the listed widths. Any writes use only the demo account after confirming its session identity and a synthetic society.
- Read the preview build diagnostics and test results before claiming completion. Sign-in-provider and hosted approval journeys remain unverified if their required credentials or test identities are unavailable.