# SociyoHub: four plans and a clearer app

## Goal
Implement the attached requirements without replacing working systems, changing financial history, restarting translations or touching the protected production society.

**Execution mode: DEEP** — pricing, financial records, visitor permissions and vendor commissions need server-enforced rules and negative security tests.

## Current findings and limits
- The current catalog supports three paid plans, displayed as Starter/Growth/Pro. Your new names are Free/Basic/Advanced/Premium.
- Accounting, printable bills, marketplaces, guard tools and queued external messaging already exist. Extend them rather than introduce duplicate systems.
- Lovable Cloud is currently paused. Live financial changes and signed-in verification cannot proceed until it is active; no database transfer is proposed.
- The reported `src/pages/NotFound.tsx` path is not part of the current route structure. Do not invent a replacement page or attribute the login outage to that report.
- Resident/guard/Super Admin signed-in checks remain unavailable under the current demo-account restriction. Do not change roles or weaken authentication to test.
- Use the supplied reference feature list only; never inspect the real reference society.

## 1. Plans and management service

| Capability | Free | Basic ₹8 | Advanced ₹10 | Premium ₹12 |
|---|---|---|---|---|
| Price per flat/month | ₹0 forever | ₹8 | ₹10 | ₹12 |
| Core society setup, homes, residents, notices, complaints, contacts and by-laws | Yes | Yes | Yes | Yes |
| Baseline maintenance, advance payments, income/expense, cash/bank, transfers, fixed deposits, date/FY reports and Excel exports | Yes | Yes | Yes | Yes |
| Categorized/time-based reports | Baseline reports | Baseline reports | Yes | Yes |
| Formal accounting books | No | No | No | Yes |
| Bill details, generation and downloads | Yes | Yes | Yes | Yes |
| Bill Studio | No | Yes | Yes | Yes |
| Both requested AI assistants | No | Yes | Yes | Yes |
| Phone/QR self-service visitor system | No | Yes | Yes | Yes |
| Device-based guard system | No | No | At eligible monthly total ≥₹1,500 | Included |
| Resident optional personal-detail visibility | No paid controls | Yes | Yes | Yes |
| Admin optional display controls | None | None | Whole pages | Whole pages + individual information |

- Optional managed service: +₹10/flat/month on paid plans; combined prices ₹18/₹20/₹22. It never upgrades software features.
- Make Free a genuine non-expiring plan, separate from the existing temporary Premium trial. Preserve trial history and existing paid dates.
- Preserve GST, term discounts, custom pricing above 300 flats and mid-period upgrade/next-period downgrade behavior unless explicitly changed.
- Preserve unmapped existing features in their current equivalent paid tiers; publish an exhaustive entitlement comparison before rollout.
- Resolve “both AI features” against existing AI Secretary/Digest surfaces; do not silently unlock every unrelated AI tool or invent quotas.
- **Confirmed:** management fees count toward Advanced’s ₹1,500/month device threshold; tax does not. Advanced qualifies at 75 flats with management or 150 flats without it; equality qualifies.
- Device entitlement is not proof that hardware was shipped. Track requested/provisioned availability honestly.

## 2. Bills: records first, files only when requested
- Keep canonical bill number, amounts, items, dates, resident/home linkage and all literal details as structured records, not stored bill PDFs.
- Show complete text details to authorized residents and committee members.
- Download or share renders the existing bill format from the same stored record; repeated downloads never create a bill, payment, receipt, numbering event or income entry.
- Residents download only bills their existing authorization permits; committee members access bills within their authorized society.
- Preserve the current printable format. Do not redesign PDFs or delete existing financial records or evidence.
- Keep download wording straightforward without technical generation messages or misleading claims.
- Verify that advance collections count on their actual recorded transaction date, transfers are not income, and historical reports use their end date.

## 3. Navigation and visual changes
- Apply white/light-blue foundations with restrained colorful actions through the existing design system; preserve accessible contrast, script fonts and existing dark-mode support.
- Exactly five bottom positions after society setup:
  - **Committee:** Home → Accounts → circular Add → Society hub → Profile.
  - **Resident:** Home → My bills → circular home actions → Society hub → Profile.
- Committee Add opens Income / Expense / Deposit / Maintenance with existing permission checks. Resident actions remain home-scoped and never expose committee finance entry; use bill/maintenance actions rather than unauthorized posting.
- Profile contains Settings and existing account features; Home visibly links to SociyoHub Marketplace.
- Remove genuinely duplicate/useless actions only after checking their destinations; preserve access to every legitimate existing feature.
- Use vertically readable summaries and compact tables rather than page-wide horizontal scrolling; preserve details through accessible expanded views.
- Verify 360/390/414/768/1280px, text fit, keyboard focus, 44px targets, loading/error/empty/locked states and reduced motion.
- Add only new required translations; do not regenerate validated catalogs.

## 4. Marketplace and vendors
- Extend existing marketplace ownership and permission rules, keeping platform vendor listings distinct from resident listings and society financial vendors.
- Add requested categories: Sell my house, Rent my house, Plumber, Electrician, Security cameras/equipment, Car stickers and Barrier gates.
- Add **Register as vendor** to post-login choices, alongside existing create/join options; preserve the guard joining path.
- Vendor registration, profile/listing management, committee/resident enquiries and Super Admin review must be real authorized flows.
- Super Admin configures commission rules; no guessed rate, automatic charge or earnings claim. Keep commission configuration separate from canonical society accounts and the no-platform-fee maintenance rule.
- Do not advertise stock, service coverage, fulfilment or installed hardware without real configured information. Use existing approved assets; no image generation.

## 5. Visitor systems
- Phone self-service: society gate QR → bounded visit form → purpose, vehicle, party size, chosen home and private selfie → resident approval through existing visitor states.
- Do not expose a public resident directory or phone numbers. Bound uploads, attempts and link lifetimes; request photo consent and enforce retention using existing security patterns.
- Resident preregistration captures time and visitor mobile; enqueue an invitation through the existing official SMS/WhatsApp delivery system.
- Display truthful queued/not-connected/failed delivery states. A sender name or number alone is not secure entry proof: guard checks must validate the invitation/pass against the server and resident approval.
- Device mode extends existing guard sessions, shifts, complaints/incidents and parking tools.
- Guard access to upcoming preregistrations starts **one hour before scheduled time**, using database time across lists, details, searches and notifications. Retain authorized in-progress/history access and off-shift SOS.
- Preserve server-side tenant isolation, guard revocation and plan checks; hardware secrets never enter the browser.
- Real WhatsApp/SMS delivery and device testing remain blocked until approved providers and hardware are available. Never fake success.

## 6. Display privacy
- Advanced committee members hide whole pages; Premium can additionally hide individual information from their own views.
- These are personal display preferences, not a way to erase audit/financial records, hide another user's permissions or bypass authorization.
- Paid residents choose visibility of their own optional personal details, enforced wherever those details are read.
- Free retains all mandatory privacy, security, consent and data rights even though paid personalization controls are unavailable.

## Technical approach and order
1. Reuse `src/lib/plan-features.ts`, existing quote/term-change functions, bill rendering, role shells, marketplace RPCs, visitor states and message queue.
2. Keep existing internal paid-plan identifiers compatible; add an explicit Free identifier and migrate display names/access without reinterpreting old paid history.
3. Draft additive migrations in the existing disposable migration track first. Do not apply to the shared live database or touch protected data; hosted rollout needs an authorized isolation strategy.
4. Update frontend and database entitlement rules together; enforce prices, actor/society, timing and commission configuration on the server, never through hidden buttons alone.
5. Deliver pricing/bills first, navigation/privacy next, then vendor and visitor extensions only after earlier closure requirements pass. Use the established roadmap stages, not invented stages.
6. Reuse existing domain files. Start with no new dependencies; add only justified schema/server/UI files. Set a small file/test budget per approved slice rather than a repository rewrite.

## Required proof
- Tests for ₹0/₹8/₹10/₹12 prices, +₹10 service totals, no entitlement upgrade from service, non-expiring Free, paid-only Studio/AI, visitor tiers and exact ₹1,500 boundary after the decision.
- Financial tests for unchanged bill/payment/receipt counts on repeated download; own-home access, same-society committee access and cross-society denial; historical balances and no duplicated advance income.
- Guard timing tests immediately before/at the one-hour boundary, server clock enforcement, direct-access denial and SOS preserved.
- Privacy and vendor tests for owner scope, direct-access denial, tenant isolation, immutable financial history, replay protection and honest messaging failures.
- Run relevant existing unit and disposable database suites; inspect fresh preview logs and changed-screen browser evidence. Do not run against production society data.
- Report verified / statically inspected / unavailable results honestly; no release claim without authorized signed-in role checks.

## Deliverable
An exhaustive plan comparison and a clear page/button destination map alongside the implemented flows, with unavailable messaging, hardware or role checks named explicitly.