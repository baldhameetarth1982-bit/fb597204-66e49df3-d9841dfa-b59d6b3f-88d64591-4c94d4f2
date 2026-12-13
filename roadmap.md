# SociyoHub launch-gap roadmap (Oct 2026 tester + owner feedback)

Stage 3C/3D runtime verification paused by owner.

- [x] Selected scan dependency finding: DOMPurify patched to 3.4.17, obsolete npm lockfile removed; two regression tests, browser attack reproduction and dependency rescan verified. Public plan catalog finding left visible; no database or permission changes.
- [x] Role-aware shells: resident/guard never see society-admin sidebar (settings, legal, pricing pages)
- [x] Resident/guard: no plans, pricing or subscription anywhere
- [x] Dark mode persists on login/public pages
- [x] Replace Neon with one premium Indian-palette theme (Pro plan), Standard stays default
- [x] Pill-style (horizontal, rounded) tabs app-wide
- [x] Accounting Center: 4 section buttons (Income & Expense, Ledger, Maintenance & Billing, Events)
- [x] Society admin desktop: Feature Directory + all main sections reachable from sidebar
- [x] Super Admin: grouped control-center navigation (guide modules), keep all features
- [x] Super Admin: hide test/QA/demo records by default with a switch
- [x] Replace browser prompt() dialogs with in-app reason dialog
- [x] Duplicate legal footer removed; subtle scrollbars
- [x] Auto billing off by default; 5-day cycle bills only verified-paid homes, reminds due homes
- [x] Default common income/expense heads
- [x] Event money (income/expense per event) in Accounting Center
- [x] Single-bill maker (Bill one home) using the existing printable bill layout
- [x] New launch labels translated in all 23 languages
- [x] Owner confirmed the 4 launch choices (recommended defaults; Mayur theme applies app-wide to every eligible account)
- [x] Native-quality review of Marathi, Sanskrit, Telugu, Urdu launch text (Gemini, key rotation)
- [x] Manipuri: full second review of all 5,404 lines by a second AI reviewer (1,436 corrected); native-speaker check still recommended
- [x] Reviewed bill-cycle safety: reminders run once per 5-day cycle; event tagging never changes amounts or categories and is audited
- [x] Bill one home rebuilt to match owner's Generate New Bill sample (month grid, extra charges, discount, final total card)
- [x] Default printable bill matching the owner's sample (Print on any bill)

## Full re-check (tester report, owner notes, Admin Panel Guide) — Oct 10
- [x] Share on bills shares or copies, never downloads
- [x] Printed bill shows Property No, UGVCL No, Share Cert No when the resident has them
- [x] Plan checkout shows base + GST (from the platform GST setting); prices say "incl. GST" when tax applies
- [x] Clear "Flat limit reached" and "already billed this month" messages
- [x] Generate bills skips homes already billed for that month; links to Bill one home and Bill from a cycle
- [x] Bill-from-cycle page carries the billing tabs
- [x] Dashboard chart counts confirmed payments by paid date (matches the Collected card)
- [x] Bill design page can no longer spin forever (15s limit, then retry)
- [x] Super Admin auto sign-out after 30 idle minutes
- [x] Signed-in committee check as the demo account (desktop + phone): dashboard, billing, Bill one home (test bill B-00001 made in QA Demo Society), print layout, residents, settings
- [x] Fixed: Bill one home highlighted the wrong Accounting button; months already billed elsewhere now show as Billed
- [ ] Signed-in resident, guard and Super Admin screens — blocked: demo account is committee-only and not a Super Admin
- [x] No second approver for refunds (owner: only one real Super Admin); Super Admin reasons optional, audit kept
- [x] Platform staff roles (Operations/Finance/Marketing/Support), view-limited, refunds stay Super Admin
- [x] Maintenance mode, scheduled announcements (hourly), Backups & exports page
- [x] Partner programme moved from Profile to Society hub

## Owner follow-up — Oct 12 (switches, real settings, master prompt re-check)
- [x] Phase A: on/off switches look stretched — fix size everywhere
- [x] Phase A: Alerts settings saved to the account (all devices) and really obeyed by every in-app notification
- [x] Phase A: Privacy settings tell the truth (no fake "show phone/flat" switches); marketing consent stored with time
- [x] Phase A: Weekly email digest — honest "email not connected yet" state (no email sending exists)
- [x] Phase B: replace every native browser confirm() with the in-app confirm dialog
- [x] Phase C: re-check tester items 11 (notification tabs), 15 (legal page edges), 3 (resident bottom menu), 13 (share)
- [ ] Phase D: custom-plan chat → email copy — blocked: email sending isn't connected (needs workspace admin email setup)

- [ ] Before Play Store release: run an authorised Strix (AI penetration test) scan against a staging copy only — never the live site or protected society; fix findings, then re-scan.

- [ ] Reverse OTP by SMS for phone sign-in — blocked: needs an inbound SMS number provider and its keys.

## Owner follow-up — Oct 13 (plans, trial, phone, guard shifts)
- [x] Mid-period upgrade: pay only the remaining days' price difference (server-quoted)
- [x] Downgrade applies from next period only, no refund
- [x] Renewals (same or other plan) start after the current paid period ends, never overlap
- [x] Plan-ending banner 5/4/3/2 days, 24-hour countdown on last day (dashboard)
- [x] New societies: 30-day Pro trial, skip plan choice, go straight to setup (existing trials unchanged)
- [x] Block duplicate society: same name + same address, or one phone creating a second society
- [x] Phone required for every role (resident, admin, block admin, guard); age chosen at sign-up
- [x] Society admin "Switch to resident" option
- [x] Post-login choice: Create society / Join as resident / Join as guard (by code, admin approves)
- [x] Guard shifts: admin sets weekdays + hours; guard panel blocked outside them by server time; SOS still works
- [ ] Guard join + shift flow signed in end-to-end — blocked: needs a separate test guard account with its own phone

## Owner attachment — Nov 28: four plans and app changes
- [ ] Four-plan pricing, management add-on, accounting tiers and access matrix — approved; blocked by paused Cloud and isolated hosted-rollout strategy. Owner confirmed management fees count toward the ₹1,500/month device threshold (75 Advanced flats with management; 150 without; tax excluded).
- [ ] Read-only bill details and on-demand downloads in every plan; Bill Studio in paid plans — download controls implemented for existing committee/resident bill pages using the approved paper layout and stored number; 41 isolated checks passed and preview build OK. Signed-in/rendered PDF verification unavailable while Cloud is paused; Free-plan access and paid Studio rollout still blocked. No live data/schema changes.
- [ ] Five-button role-aware navigation, white/light-blue theme, Profile settings and page/button map — approved; waits for pricing/billing closure under the approved implementation order.
- [ ] SociyoHub marketplace categories, vendor registration and configurable commissions — approved; waits for preceding closure and active Cloud; real fulfilment/payment terms must be configured, not invented.
- [ ] QR self-service visitors, official invitation delivery, device eligibility and one-hour guard visibility — approved; waits for preceding closure, active Cloud, messaging provider/device provisioning.
- [ ] Paid resident privacy controls and Advanced/Premium admin display controls — approved; waits for preceding closure and active Cloud; preserve mandatory security protections on Free.

## Owner master file — Dec 5: page structure
- [x] Shared grouped circular-icon layout (3 per row) — committee More page and resident Services page use it
- [ ] Move remaining module landing pages (Accounting Center, Operations, Community, Profile) to the same layout — waiting on owner OK
- [x] Colours: owner chose white + light blue; applied app-wide
- [ ] Visitor device price (₹2,000 every paid plan vs free-device rule) — current rule kept, owner not yet answered

## Owner follow-up — Dec 5 (first screen, circle layout, clean-up)
- [x] First screen for signed-out visitors is the Login / Sign up screen (no landing page before it); Google button uses Google's colours
- [x] Circle layout on Accounting Center, Operations and resident Profile
- [x] Theme check: one theme-color tag, no duplicate colour variables
- [ ] Signed-in phone checks of Accounting Center, Operations, Profile — blocked: Lovable Cloud paused (no Cloud credits)
- [x] Closure pass: single signed-out first screen, safe sign-in return path (re-checked in LoginScreen), Operations labels translated, full test suite + build
- [ ] Signed-in checks of Google/email/OTP sign-in, session restore, role routing and private-data access — blocked: Lovable Cloud paused

## Current request — Phase 1 entry and marketplace
- [x] Strengthen account-completion protection and onboarding Home/profile navigation; completion lookup failures now block protected entry and offer retry.
- [x] Make society joining code-first and restore pending/rejected request status without replacing a pending request; available homes reflect the selected owner/tenant relationship.
- [x] Add a separate Super Admin-managed product catalog and persistent cart; no checkout. Product-photo writes verify Super Admin access before privileged storage work.
- [ ] Add Super Admin join-request review after the approval-stage choice is answered.
- [x] Preserve the current 30-day Pro trial; no plan-selection behavior was changed.
- [ ] Responsive sign-in check passed at 360, 390, 430 and 1280 px; focused tests passed. Signed-in end-to-end and disposable-database authorization tests remain blocked because no demo session or isolated local database is available.
- [x] Confirmed the reported `src/App.tsx` error path is absent from this TanStack Start checkout; no matching source file can be changed here.
