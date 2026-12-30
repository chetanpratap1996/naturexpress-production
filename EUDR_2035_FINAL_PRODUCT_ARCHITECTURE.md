# NatureXpress EUDR — Final Product Architecture & Implementation Plan (`v2`)

> **Status:** Decision & Architecture Document — **NO CODE MODIFIED YET**  
> **Prepared:** Second-level co-founder, EUDR compliance, UX, and staff-engineering review  
> **Source of Truth:** Direct inspection of `g:\naturexpress-production` (`src/app/(app)/`, `src/components/`, `lib/`, `types/index.ts`, `supabase-migrations/`)

---

## Executive Co-Founder Verdict

ChatGPT's critique is **~80% sharp and worth adopting immediately** — especially on regulatory terminology (`Due Diligence (DDS)` instead of `"EU Clearance"`), separating **data completeness from regulatory compliance**, recognizing that **master data is non-linear**, and keeping **evidence/audit history** central to enterprise trust.

However, **~20% of ChatGPT's critique is over-engineered for your current codebase stage** (or slightly theoretical because ChatGPT couldn't read your repo). Most notably, our direct repo audit revealed **4 verified facts** that change the plan:

1. **`/farmers/upload` is NOT a duplicate upload page** — [farmers/upload/page.tsx](file:///g:/naturexpress-production/src/app/(app)/farmers/upload/page.tsx) is already a 12-line redirect to `/shipments/import`.
2. **`UserProfileExtended` has NO `role` field yet** — verified in [lib/AppContext.tsx](file:///g:/naturexpress-production/lib/AppContext.tsx#L22-L35). Building 3 role-specific mobile bottom bars right now would either be dead code or fake security.
3. **You already have serious enterprise evidence & traceability infrastructure in `lib/` and `supabase-migrations/`** (`auditLocker.ts`, `auditDossierGenerator.ts`, `canonicalPlotRegistry.ts`, `lotGenealogy.ts`, `add_eudr_polygons_and_evidence.sql`, `add_legality_and_mass_balance.sql`, `add_postgis_spatial_and_wdpa.sql`, `fix_audit_log_rls.sql`). The gap is **UX surfacing**, not greenfield database design.
4. **`FloatingActionSystem.tsx` already drives live `AppContext` alerts** — it only needs relocation out of the bottom-right corner and a shared hook/context instead of floating over content.

> **Final Readiness Verdict:** **READY FOR IMPLEMENTATION** — specifically **Phases 0–3** (shell, navigation, Action Inbox, shipment safety & corrected state engine) once the founder approves the 5 decisions in **Section J**. Role-gated UI and task assignment workflows are explicitly scoped as **future phases**, not bundled into this release.

---

## Deliverable A — Red-Team Review (Original Plan vs. ChatGPT vs. Verified Reality)

| Topic | Original v1 Plan | ChatGPT Critique | Honest Co-Founder Verdict (Verified Against Repo) |
|---|---|---|---|
| **Chronological navigation** | Rigid `1 · Check & Source → 2 · Ship & Clear → 3 · Partners` | Don't force linear flow on non-linear master data | **AGREE (with nuance).** Keep chronological **orientation** for onboarding & mental clarity, but separate **Master Data** (`Farms`, `Suppliers`, `Collection Centres`) from **Operations** (`Shipments`, `Action Inbox`) and **Compliance Outputs** (`Due Diligence (DDS)`, `Proof & Archive`). |
| **`"EU Clearance"` label** | Renamed `EU Filings (DDS)` → `EU Clearance` | Dangerous — implies customs clearance/approval | **100% AGREE.** Never imply customs clearance or guaranteed EU approval. Use **`Due Diligence`** with muted **`DDS`** pill; replace `"Create EU Paper"` with **`Prepare DDS`**. |
| **`Next-Best-Action` engine** | 5 simple states (`Add Farms` → `Fix Plots` → `Complete Batch` → `Create EU Paper` → `Share Passport`) | Too simplistic; `100% data` ≠ `EUDR compliant` | **100% AGREE.** Must be a granular, **pure, testable state machine** distinguishing supply-chain gaps, geolocation validity, satellite risk, legality docs, risk assessment/mitigation, DDS draft/submitted/reference status, and buyer sharing. Every action must display **why** it is recommended. |
| **Action Inbox** | Relocate `"1 Open"` button into sidebar footer | Expand into full task/assignment/escalation hub | **ADOPT NOW, DEFER TASK ASSIGNMENT.** Relocate live alerts into a docked **Action Inbox** via a shared hook (`useAttentionItems`) right now. Do **not** build multi-user task assignment, due-date escalation, or AI copilot backend in this phase — no DB/UI exists for it yet (over-engineering for Phase 1). |
| **Unified `Add Farms` hub** | Merge `/shipments/import` & `/farmers/upload` | Audit compatibility before redirecting | **VERIFIED.** `/farmers/upload` already redirects to `/shipments/import`. Keep `/shipments/import` (preserves `?shipment=` query param!), keep the redirect, and add clear entry cards (`Excel / CSV`, `Farmer Link / Kisan`, `Walk-the-Farm`). |
| **`Team` & `Settings` in avatar menu** | Hide inside profile popover | Enterprise users need discoverable **Administration** | **AGREE.** Keep an explicit, visible **`Administration`** row/menu (`Team`, `Company & EORI`, `Plan & Billing`) inside both the sidebar footer popover *and* mobile `More` sheet — never hide admin solely behind an anonymous avatar icon. |
| **Zero sidebar scrolling (`1366×768`)** | Hard requirement | Don't crush legibility for zero-scroll | **AGREE.** Prioritize **clear hierarchy, comfortable `>= 36px` desktop rows (`>= 44px` mobile tap targets), and zero clipped items**. If a `600px`-tall laptop scrolls 1 item gracefully, that is far better than unreadable `10px` text. |
| **Mobile 5-slot bottom bar** | Always pin `Walk Farm` in center | Make mobile shortcuts role-aware | **REFINE.** Role-aware slots **cannot** ship honestly until `role` exists on `UserProfileExtended` (`lib/AppContext.tsx`). For **Phase 1**, ship one crisp exporter-first docked bar: **`Home | Shipments | Action Inbox | Farms | More`** (Wait — see **Section J Decision #2**: owner/office default `Action Inbox` or `Walk Farm`?). Add role switching **after** RBAC role is wired from Supabase. |
| **4-step shipment tracker** | `Farms → Satellite → EU Paper → Buyer Passport` | Overly linear; distinguish Draft/Submitted/Reference | **AGREE.** Replace with a **state-aware milestone bar** supporting `completed`, `in_progress`, `action_required`, `blocked`, and `not_applicable`, clearly separating **Prepared DDS**, **Submitted DDS**, and **Valid Reference Number**. |
| **Feature flag for new shell** | Not included | Add feature flag for instant rollback | **PRAGMATIC SPLIT.** A full LaunchDarkly/Flags stack is overkill right now, **but** a simple env flag (`NEXT_PUBLIC_NEW_SHELL=true|false`) adds ~5 lines of code and lets you revert immediately in Vercel if a user reports a regression. Worth keeping **only** if you want zero-deploy rollback. |
| **Usability testing** | Technical QA matrix only | Test with 3 real personas without training | **100% AGREE.** Add structured 3-persona task-completion validation before calling the redesign finished. |

---

## Deliverable B — Revised Final Product Information Architecture

Balances **day-1 simplicity for non-technical exporters** with **non-linear reality for enterprise operations**:

```text
NATUREXPRESS EUDR — EXPORT OPERATIONS & COMPLIANCE COMMAND CENTRE
─────────────────────────────────────────────────────────────────
  Home                        (/dashboard)      ← Command Centre: what needs attention today

  OPERATIONS
  Pre-Purchase Check          (/pre-purchase)   ← Screen before buying/paying
  Shipments                   (/shipments/list) ← Ongoing consignments & batch dossiers
  Due Diligence       [DDS]   (/dds)            ← Prepare, track & store DDS + reference numbers

  TRACEABILITY & MASTER DATA
  Farms & Map                 (/farmers)        ← Shared master plot registry (Map | List | + Add Farms)
  Field Capture               (/field-capture)  ← Mobile/offline plot & evidence capture
  Suppliers & Centres         (/suppliers)      ← Shared tabs: Suppliers | Collection Centres (/aggregators)

  RECORDS & GOVERNANCE
  Document Vault              (/documents)      ← Audit-ready evidence & 5-year archive

─────────────────────────────────────────────────────────────────
  Action Inbox         (1)    ← Docked live compliance queue (replaces floating "1 Open")
  Administration ▾            ← Explicit trigger: Team · Company & EORI · Billing & Plans · Sign Out
```

**Why this IA beats both v1 and TaxoBrain:**
- **Respects non-linear workflows:** Exporters can bounce freely between `Farms & Map`, `Suppliers & Centres`, `Shipments`, and `Due Diligence` without losing context or clicking through parent domain tabs.
- **Still feels obvious on Day 1:** Top-to-bottom reads naturally: *Check → Ship → File DDS → Shared Records*.
- **Zero regulatory misrepresentation:** Every label is accurate to EUDR compliance officers, EU buyers, *and* non-technical clerks.
- **No TaxoBrain chrome bloat:** Single persistent left rail, zero duplicated global/local filters, zero horizontal top tab strip eating 150px of vertical canvas.

---

## Deliverable C — Responsive Interaction Specifications

| Breakpoint | Layout Shell | Navigation Pattern | Key Safeguards |
|---|---|---|---|
| **Desktop (`>= 1280px`)** | CSS grid / flex shell (`--nx-rail-width: 232px`, collapsible to `68px`) | Full grouped rail + `Action Inbox` + explicit `Administration ▾` menu | Persist collapse state safely after mount (no SSR hydration mismatch); `title` tooltips when collapsed |
| **Compact Laptop (`1024px–1279px`)** | Same shell, default `220px` (user-collapsible to `68px`) | Clean vertical spacing; `overflow-y: auto` fallback so nothing is ever clipped | Merge secondary `Export CSV` / `Bulk CSV Upload` into a `CSV ▾` menu if header wraps |
| **Tablet (`768px–1023px`)** | **Adaptive tablet shell** (do NOT treat iPad like a phone!) | Slim collapsible `68px` icon rail by default with tap-to-expand overlay drawer + compact topbar (title, search, Action Inbox bell) | Keeps full table/map horizontal width on iPads while maintaining 1-tap access |
| **Mobile (`< 768px`)** | Top utility bar (`56px + safe-area-inset-top`) + docked opaque bottom nav (`60px + safe-area-inset-bottom`) | 5 slots: `Home` \| `Shipments` \| *(Center CTA — see Decision #2)* \| `Farms` \| `More` | Auto-hide bottom bar when any `input`/`textarea`/`select` is focused; minimum `44×44px` tap targets; never float pills over maps/tables |

---

## Deliverable D — Verified Route-by-Route Migration Matrix

Every single route under `src/app/(app)/` and key public token routes verified on disk:

| Existing Route | Verified Status | Disposition | Notes / Compatibility Rules |
|---|---|---|---|
| `/dashboard` | Active | Keep as `Home` | Command Centre: urgent alerts, active shipments, quick CTA |
| `/pre-purchase` | Active | Keep as `Pre-Purchase Check` | Alias keywords: `screener`, `risk check` |
| `/shipments` | Active | Keep (list/redirect) | Preserve untouched |
| `/shipments/list` | Active | Keep & Harden | Safe `⋮` row menu + granular Next-Best-Action CTA |
| `/shipments/new` | Active | Keep | Linked from primary `+ New Shipment` CTA |
| `/shipments/[id]` | Active | Keep & Enhance | State-aware milestone tracker + Passport share when reference/passport exists |
| `/shipments/[id]/farmers/add` | Active | Keep | Preserve query/route params & auth |
| `/shipments/import` | Active | Keep & Enhance | Add 3 non-technical entry cards (`Excel/CSV`, `Farmer Link`, `Field Capture`); preserve `?shipment=` param |
| `/farmers` | Active | Keep as `Farms & Map` | Prominent `+ Add Farms` button routing to `/shipments/import` |
| `/farmers/[id]` | Active | Keep | Individual farm evidence & satellite history |
| `/farmers/upload` | **Already redirects** (`12 lines`) | **Preserve redirect** | Already calls `router.replace('/shipments/import')` |
| `/field-capture` | Active | Keep as `Field Capture` | Mobile/offline-first capture |
| `/dds`, `/dds/new`, `/dds/[id]` | Active | Keep as `Due Diligence (DDS)` | Preserve `?shipment_id=` param used by `Shipments` |
| `/documents` | Active | Keep as `Document Vault` | Surfaces existing audit/evidence docs |
| `/suppliers` | Active | Keep & Add Switcher | Inner tab bar: `Suppliers \| Collection Centres` |
| `/aggregators` | Active | Keep & Add Switcher | Same inner tab bar; URL stays live |
| `/team`, `/settings`, `/plans`, `/upgrade`, `/profile` | Active | Group under `Administration` | Accessible from sidebar popover, mobile `More` sheet, and `Ctrl+K` |
| `/satellite`, `/assessment`, `/results` | **Already redirect** (`12 lines` each) | **Preserve redirects** | `/satellite → /farmers`, `/assessment → /pre-purchase`, `/results → /pre-purchase` |
| `/autonomous` | **Live enterprise page** (`453 lines`) | **Surfaced in Operations** | Added to `navigation.ts` as `Autopilot & Watch` + `CommandPalette` (Autopilot pipeline, Canonical Plot Registry, Watchtower sweep) |
| `/admin` | Active (internal) | **Preserve untouched** | Internal super-admin only; never in customer navigation |
| `/kisan/[token]`, `/passport/[token]`, `/supplier-portal` | Public / Token routes | **Preserve untouched** | Surface as shareable 1-click links inside `Add Farms` & `Shipments` |

---

## Deliverable E — Corrected Shipment State Machine & Next-Best-Action Spec

**Core Rule:** **Data completeness ≠ Regulatory compliance.** Never say `"Cleared"` or `"Compliant"` simply because a form is 100% filled or a DDS draft exists.

Create a **pure, unit-testable function** in `src/lib/shipmentActions.ts`:

```ts
export type ShipmentWorkflowState =
  | 'missing_farms'           // farmer_count === 0
  | 'missing_geolocation'     // farms present, invalid/missing lat-lng or required >4ha polygon missing
  | 'satellite_pending'       // satellite_status === 'pending'
  | 'deforestation_risk'      // deforestation_detected === true OR satellite_status === 'risk'
  | 'satellite_failed'        // satellite_status === 'failed'
  | 'evidence_incomplete'     // missing legality/supporting docs or risk assessment incomplete
  | 'ready_for_dds'           // farms verified, no unresolved risk, no DDS yet
  | 'dds_draft'               // DDS created in draft/pending locally
  | 'dds_submitted'           // DDS submitted, awaiting/tracking reference
  | 'dds_reference_available' // valid DDS reference number stored
  | 'unknown_review';         // defensive fallback

export interface ShipmentNextAction {
  state: ShipmentWorkflowState;
  label: string;          // Short button label (e.g. "Investigate Risk")
  reason: string;         // Plain-English WHY this action is recommended
  nextOutcome: string;    // What happens after completion
  href: string;
  tone: 'danger' | 'warning' | 'primary' | 'success' | 'neutral';
  milestoneStatus: 'action_required' | 'in_progress' | 'blocked' | 'completed';
}
```

### Verified Data Compatibility Note
From [types/index.ts](file:///g:/naturexpress-production/types/index.ts#L300-L378) and [FloatingActionSystem.tsx](file:///g:/naturexpress-production/src/components/FloatingActionSystem.tsx#L129):
- `Shipment.status` is `'draft' | 'processing' | 'completed' | 'paid'`.
- `ShipmentFarmer.satellite_status` is `'pending' | 'compliant' | 'risk' | 'failed'`.
- `DDSSubmission.status` in `types/index.ts` is `'Pending' | 'Approved'`, while `FloatingActionSystem.tsx` checks `status.toLowerCase() === 'draft'`.
- **Action:** Normalize all status comparisons (`String(status || '').toLowerCase()`) in `shipmentActions.ts` and add Vitest unit tests covering every branch!

### State-Aware Milestone Tracker (Inside `/shipments/[id]`)
Five truthful milestones (supporting `completed`, `in_progress`, `action_required`, `blocked`, `not_applicable`):
1. **Supply Chain & Plots** (`farmers` + valid geolocation)
2. **Satellite Screening** (`pending` / `risk` / `failed` / `compliant`)
3. **Evidence & Risk Check** (legality docs + risk assessment/mitigation status)
4. **Due Diligence (DDS)** (distinguishes **Not Started** → **Draft** → **Submitted** → **Reference Available**)
5. **Buyer Handover** (digital passport / reference sharing — unlocked only when valid DDS/evidence is ready)

---

## Deliverable F — Shared Architecture & Evidence Model Alignment

### 1. Single Source of Truth (No Loose Window Events for Data)
- **Verified gap:** Currently `FloatingActionSystem.tsx` computes alerts inside the component, so `Navbar` cannot display live badge counts without duplicating logic or passing fragile events.
- **Solution:** Extract **`src/lib/useAttentionItems.ts`** returning `{ items, urgentCount, totalCount }` directly from `useApp()`. Both `Navbar` (desktop `Action Inbox` row + tablet/mobile bell badge) and the `Action Inbox` drawer consume that **one hook**.
- Keep a single minimal UI open/close state in a lightweight provider or `AppLayout` state (`inboxOpen`, `setInboxOpen`) — zero event-bus spaghetti.

### 2. SSR-Safe Collapsible Sidebar State
- Initialize `collapsed = false` during SSR and first render, then hydrate from `localStorage.getItem('nx_rail_collapsed')` inside `useEffect` (avoids React hydration warnings).
- Use CSS custom property `--nx-rail-width` on the root shell container in [src/app/(app)/layout.tsx](file:///g:/naturexpress-production/src/app/(app)/layout.tsx) instead of hardcoded `margin-left: 232px`.

### 3. Security & Authorization Boundary
- **Frontend navigation NEVER replaces security.** Supabase RLS policies (`fix_audit_log_rls.sql`, `fix_missing_rls.sql`, `harden_rls_admin_and_pricing.sql`) and server route checks (`lib/apiAuth.ts`, `lib/adminAuth.ts`) remain the authoritative boundary.
- **Do NOT invent fake `user.role` UI gating** until role assignment is confirmed from the database (`invitations` / `team` schema).

### 4. Existing Evidence Capabilities (Verified — Reuse, Don't Rebuild!)
Before creating any new evidence tables, note what **already exists** in this repo:
- `supabase-migrations/add_eudr_polygons_and_evidence.sql`
- `supabase-migrations/add_legality_and_mass_balance.sql`
- `supabase-migrations/add_postgis_spatial_and_wdpa.sql`
- `lib/auditLocker.ts` & `lib/auditDossierGenerator.ts`
- `lib/canonicalPlotRegistry.ts` & `lib/lotGenealogy.ts`
- Future Phase 5 should **surface** these existing records (source, timestamp, verification status, version history) inside Farm Detail, Shipment Detail, and Document Vault.

---

## Deliverable G — Phased Implementation Sequence & Risk Assessment

| Phase | Scope | Risk | Verification Gate |
|---|---|---|---|
| **Phase 0** | Baseline audit: `npx tsc --noEmit`, `npm run build`, grep for `#nx-tour-supplier-btn` & hardcoded `232px` margins, check `invitations` / `team` schema for RBAC roles | None (read-only) | Clean baseline build |
| **Phase 1** | Shared typed config (`src/lib/navigation.ts`), pure state engine (`src/lib/shipmentActions.ts` + Vitest tests), shared alert hook (`src/lib/useAttentionItems.ts`) | Low | Unit tests pass; zero UI regressions |
| **Phase 2** | Responsive Application Shell (`layout.tsx`, `Navbar.tsx`, `CommandPalette.tsx`): desktop rail (`232px ↔ 68px`), **tablet adaptive icon rail (`768–1023px`)**, mobile top bar + **docked 5-slot bottom bar** + explicit `Administration ▾` menu | Low–Medium | Visual check at `1920`, `1366`, `1024`, `768`, `390` + zero hydration warnings |
| **Phase 3** | Relocate `FloatingActionSystem` into docked **Action Inbox** drawer (preserve 100% of live alerts, `Escape` focus restore, severity colors, deep links) | Low | Live counts match desktop rail, tablet/mobile bell & drawer |
| **Phase 4** | Harden **`Shipments`** (`/shipments/list` & `/shipments/[id]`): remove bare red trash icon beside primary CTA, add safe `⋮` overflow menu, wire `getShipmentNextAction()` with plain-English **reason tooltip/subtitle**, add 5-milestone state-aware tracker | Medium | Unit + manual test for delete safety, `stopPropagation`, and accurate DDS states |
| **Phase 5** | Workflow continuity: inner `Suppliers \| Collection Centres` switcher on `/suppliers` & `/aggregators`; unified 3-card entry header on `/shipments/import` (preserving `?shipment=` & `/farmers/upload` redirect); prominent `+ Add Farms` on `/farmers` | Low | Deep-link & query-param preservation verified |
| **Phase 6** | **Enterprise Evidence Surfacing & Real-User UAT** (surface existing `auditLocker` / `lotGenealogy` records; run 3-persona usability test — Owner, Compliance Clerk, Field Agent — without coaching; optional `role` wiring once DB role schema is confirmed) | Low | Task-completion metrics recorded + full `npm run build` |

---

## Deliverable H — Exact File Plan (Create / Modify / Preserve)

### Create (New, Focused, Minimal)
- `src/lib/navigation.ts` — Single typed navigation config (desktop, tablet, mobile, `CommandPalette` aliases, `Administration` items)
- `src/lib/shipmentActions.ts` — Pure EUDR shipment workflow state machine + Next-Best-Action resolver
- `src/lib/useAttentionItems.ts` — Shared hook extracted from `FloatingActionSystem.tsx`
- `tests/shipmentActions.test.ts` — Unit tests for every shipment workflow state & status normalization edge case

### Modify
- `src/app/(app)/layout.tsx` — Responsive CSS-variable shell (`--nx-rail-width`) + `inboxOpen` state
- `src/components/Navbar.tsx` — Revised IA, collapsible rail, tablet adaptive icon rail, mobile docked 5-slot bottom bar, explicit `Administration ▾`, docked `Action Inbox` row
- `src/components/FloatingActionSystem.tsx` — Convert from corner floating pill into clean `Action Inbox` slide-over drawer consuming `useAttentionItems()`
- `src/components/CommandPalette.tsx` — Consume labels + legacy aliases (`dds`, `pre-purchase`, `field capture`) from `src/lib/navigation.ts`
- `src/app/(app)/shipments/list/page.tsx` — Safe `⋮` menu (delete moved inside), `getShipmentNextAction()` CTA, compact `CSV ▾` menu on narrow laptops
- `src/app/(app)/shipments/[id]/page.tsx` — 5-milestone state-aware tracker (draft vs. submitted vs. reference distinct)
- `src/app/(app)/suppliers/page.tsx` & `src/app/(app)/aggregators/page.tsx` — Shared `Suppliers | Collection Centres` tab switcher
- `src/app/(app)/farmers/page.tsx` & `src/app/(app)/shipments/import/page.tsx` — Prominent `+ Add Farms` trigger + 3-card import entry header

### Preserve Untouched
- `src/app/(app)/farmers/upload/page.tsx` (redirect works)
- `lib/AppContext.tsx` (unless Phase 6 explicitly adds DB-backed `role`)
- All Supabase migrations, RLS policies, API routes, `/admin`, `/kisan/[token]`, `/passport/[token]`, `/supplier-portal`

---

## Deliverable I — Functional Acceptance Tests & Production QA Matrix

### Technical & Accessibility QA
- [ ] `npx tsc --noEmit` exits `0`
- [ ] `vitest` passes all `shipmentActions.test.ts` state tests
- [ ] `npm run build` exits `0` with zero React hydration mismatch warnings
- [ ] Keyboard: `Ctrl+K` opens Command Palette; `Escape` closes Action Inbox, drawers, and `⋮` menus and restores focus
- [ ] Viewports: `1920×1080`, `1366×768`, `1280×720`, `1024×768` (compact desktop), `768×1024` (tablet icon rail!), `390×844` (mobile bottom bar + keyboard focus auto-hide)
- [ ] Regression: `/farmers/upload` → `/shipments/import`, `/shipments/import?shipment={id}`, `/dds/new?shipment_id={id}`, delete action requires confirmation and never triggers row navigation

### Non-Technical Usability Validation (3 Real Users, Zero Coaching)
| Task | Owner / Exporter | Compliance Executive | Field Agent |
|---|---|---|---|
| Create a new shipment | < 45 sec | < 45 sec | N/A |
| Add farms to that shipment | < 60 sec | < 60 sec | < 60 sec (mobile) |
| Identify why a shipment is blocked | < 15 sec | < 10 sec | N/A |
| Locate a DDS & check its status | < 20 sec | < 10 sec | N/A |
| Find Team / Company EORI / Billing | < 15 sec | < 15 sec | N/A |

---

## Deliverable J — 5 Founder Decisions Required Before Implementation

Please confirm these 5 choices and I will begin **Phase 0 → Phase 1**:

1. **Navigation Terminology:** Approve `Due Diligence (DDS)` + `Prepare DDS` + `Suppliers & Centres` + `Pre-Purchase Check` + `Document Vault` (replacing `"EU Clearance"` and `"Create EU Paper"`)?
2. **Mobile Center Slot (Default Before DB Roles):** Should slot #3 of the mobile bottom bar be **`Action Inbox`** (recommended for owners/desk users) or **`Field Capture`** (recommended if most mobile logins are field agents)?
3. **Rollback Flag:** Do you want a lightweight env flag (`NEXT_PUBLIC_NEW_SHELL=true`) or is standard git branch/Vercel rollback sufficient?
4. **Scope of Release 1:** Approve executing **Phases 0–5** now (shell + Action Inbox + Shipments safety & state engine + Partner switcher + Add Farms cards), keeping **Phase 6** (role-gated UI & evidence history surfacing) as the immediate follow-up?
5. **Administration Access:** Approve keeping an explicit labeled **`Administration ▾`** row in the sidebar footer (above/beside the company card) rather than hiding `Team` & `Settings` solely behind the avatar icon?

---

## Final Recommendation

**`READY FOR IMPLEMENTATION` (Phase-gated — zero code changed yet).**  
Approve the 5 decisions in **Deliverable J**, and execution can begin immediately from Phase 0 with verified safety, zero broken routes, and enterprise-grade regulatory accuracy.
