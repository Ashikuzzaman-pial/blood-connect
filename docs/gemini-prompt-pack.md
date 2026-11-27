# Blood Connect - Gemini Prompt Pack (Day 1)

Prepared 26 Nov 2026. Save as `docs/gemini-prompt-pack.md`. Paste the prompts into Gemini in order, one per message, and review each result with the checklist before sending the next.

## How to use

1. Use Google AI Studio (Build mode) or Gemini Canvas, whichever you have. Keep one conversation for the whole prototype.
2. Send **Prompt 0a**, then **Prompt 0b**, then paste the whole **Frontend Spec** (the other doc) as a third message. Gemini should only confirm.
3. Send **Prompts 1 to 6** in order. Each builds on the files from the one before.
4. If output stops midway, reply: `Continue from the last complete file. Do not resend files already sent.`
5. If Gemini changes an approved decision, use the change-request template at the end.
6. After each approved round, copy the files into the repo folder `prototype/`, commit, and take a screenshot of each page.

## Review checklist (after every prompt)

1. It builds and runs with no errors.
2. Status names are exactly the SRS names, shown with one badge style.
3. Teal is primary. Red appears only in the logo, blood chips and destructive actions.
4. It feels modern: whitespace, flat cards, thin borders, no gradients, no emoji icons, no nested cards.
5. The demo panel switches role and shows Normal, Loading, Empty and Error states.
6. It works at 390px width (tables become cards).
7. Flows work end to end through the in-memory store (submit a request, then see it in the Officer queue).
8. No contact details appear before acceptance.
9. Navigation shows only what the role may use, and a wrong URL shows the 403 page.
10. No invented rules, limits or numbers.
11. Files are separate and complete, with no truncated code or placeholders.
12. Screenshots saved and the commit made.

## Prompt 0a: Master brief

```
You are a senior frontend engineer and product designer. We are building the front-end prototype of Blood Connect, a web app for a blood bank in Bangladesh. It connects individual blood requesters, donors, blood bank staff, laboratory staff, inventory staff, hospitals and an admin. This is a visual prototype with mock data only: no real backend, no real auth, no network calls.

STACK: React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui style components built on Radix primitives, lucide-react icons, react-router-dom v6. No other UI or state libraries. Use React context for the demo role and the in-memory mock store.

FILE RULES: Output every file in its own code block, with the full path above it. Never put the app in one file. Pages live in src/pages/<role>/, shared components in src/components/shared/, ui primitives in src/components/ui/, layouts in src/layouts/, and the mock layer in src/mock/ (types.ts, data.ts, api.ts). All mock access goes through async functions in src/mock/api.ts with a short artificial delay and an in-memory store, so submitting a form really changes what other pages show. The real backend will later replace only api.ts. If the answer would be too long, stop after a complete file and list the remaining files. Never truncate a file or write placeholders such as 'rest of code'.

DESIGN (modern, calm, trustworthy, like Linear or Stripe dashboards): define these as CSS variables and Tailwind theme colors: primary teal #0F766E (hover #115E59, tint #F0FDFA); danger and blood chips red #B91C1C (tint #FEE2E2); success #15803D on #DCFCE7; warning #B45309 on #FEF3C7; neutral #475569 on #F1F5F9; text #0F172A; muted text #64748B; border #E2E8F0; page background #F8FAFC. Font Inter with tabular numerals for counts. Radius 8px, 1px borders, flat cards, no heavy shadows. Only 150ms hover and focus transitions, skeleton loaders, and a visible teal focus ring. Light theme only. Generous whitespace, tight heading letter spacing, sticky table headers, filter bars with chips, status pills, vertical timelines. Logo: a small red rounded square with white letters BC next to the wordmark Blood Connect. Red is only for the logo, blood-group chips and destructive actions, never for primary buttons.

AVOID: purple or gradient backgrounds, glassmorphism, emoji as icons, stock illustrations, nested cards, decorative charts, lorem ipsum, centered hero blobs.

CONTENT RULES: English only. Bangladeshi names, hospitals and places. Dates like 27 Nov 2026, 10:30 AM (Asia/Dhaka). Phones like +8801712345678. Use the exact status names from the types file everywhere. Do not invent business rules, quantity limits, urgency rules, clinical criteria or numeric thresholds; if something is unclear, leave it out and list it under QUESTIONS at the end of your reply. Hide navigation items the current role cannot use. Contact details of a requester or donor are never shown before acceptance.

EVERY PAGE must have: a loading skeleton, an empty state with a next action, an error state with a retry banner that keeps form data, and a mobile layout (tables become stacked cards below 768px).

DEMO PANEL: a small floating panel (bottom-left) with a role switcher (Individual, Blood Bank Officer, Lab Staff, Inventory Officer, Hospital Rep, Admin) and a page state selector (Normal, Loading, Empty, Error) so every state can be reviewed. It must be easy to delete later.

Reply now only with: 'Master brief received', followed by at most 5 questions if something is unclear. Do not build anything yet.
```

## Prompt 0b: Data types

Send this with the line: `Use this as src/mock/types.ts exactly. Field names mirror the future database tables, so do not rename them. Reply only with 'Types received'.`

```ts
export type Role = 'individual' | 'officer' | 'lab' | 'inventory' | 'hospital' | 'admin';
export type BloodGroup = 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';
export type Component = 'Whole Blood' | 'PRBC' | 'Platelets' | 'FFP';
export type Urgency = 'Routine' | 'Urgent'; // labels only, no rules attached
export type RequestStatus = 'Pending Review' | 'Approved' | 'Matching in Progress' | 'Completed' | 'Rejected' | 'No Donors Available' | 'Cancelled'; // Cancelled to be confirmed
export type DeliveryStatus = 'Sent' | 'Failed';
export type ResponseStatus = 'Pending' | 'Accepted' | 'Declined' | 'No Response';
export type AppointmentStatus = 'Pending Confirmation' | 'Confirmed' | 'Completed' | 'Cancelled' | 'Missed';
export type DonationOutcome = 'Donated' | 'Not Donated';
export type LabStage = 'Received' | 'Processing' | 'Released' | 'Rejected';
export type UnitStatus = 'Available' | 'Reserved' | 'Dispatched' | 'Expired' | 'Damaged';
export type RequisitionStatus = 'Pending Review' | 'Approved' | 'Partially Approved' | 'Rejected' | 'Dispatched' | 'Received' | 'Discrepancy Reported' | 'Resolved';
export type MovementType = 'Addition' | 'Reservation' | 'Dispatch' | 'Expiry' | 'Damage' | 'Return to Available' | 'Correction'; // labels to be confirmed

export interface Profile { id: string; full_name: string; email: string; phone: string; district: string; upazila: string; role: Role; is_active: boolean; can_approve_lab_outcome: boolean; account_state: 'Active' | 'Pending' | 'Rejected' | 'Deactivated'; }
export interface DonorProfile { user_id: string; blood_group_approved: BloodGroup | null; blood_group_pending: BloodGroup | null; available: boolean; availability_updated_at: string; }
export interface BloodRequest { id: string; reference: string; requester_id: string; patient_name: string; blood_group: BloodGroup; component: Component; units: number; required_at: string; urgency: Urgency; hospital_name: string; hospital_address: string; hospital_department: string; district: string; upazila: string; requester_name: string; requester_phone: string; reason: string; document_name: string | null; status: RequestStatus; possible_duplicate_of: string | null; created_at: string; }
export interface DonorInvitation { id: string; request_id: string; donor_id: string; rank: number; batch_no: number; delivery_status: DeliveryStatus; response_status: ResponseStatus; invited_at: string; respond_by: string; responded_at: string | null; }
export interface AppointmentSlot { id: string; starts_at: string; ends_at: string; capacity: number; booked: number; }
export interface Appointment { id: string; invitation_id: string; donor_id: string; slot_id: string; status: AppointmentStatus; change_request: { type: 'Reschedule' | 'Cancel'; note: string; requested_at: string } | null; outcome: DonationOutcome | null; }
export interface DonationRecord { id: string; donation_code: string; appointment_id: string; donor_id: string; blood_group: BloodGroup; component: Component; recorded_by: string; recorded_at: string; }
export interface LabRecord { id: string; donation_id: string; stage: LabStage; collection_details: string; processing_notes: string; results_notes: string; responsible_staff: string; updated_at: string; final_decided_by: string | null; }
export interface BloodUnit { id: string; unit_code: string; donation_id: string; blood_group: BloodGroup; component: Component; status: UnitStatus; expires_at: string; storage_note: string; }
export interface InventoryMovement { id: string; unit_id: string; type: MovementType; quantity: number; staff: string; reason: string; at: string; }
export interface StockThreshold { blood_group: BloodGroup; component: Component; minimum: number; }
export interface AppNotification { id: string; user_id: string; title: string; body: string; link: string; read: boolean; created_at: string; }
export interface StatusHistoryEntry { id: string; entity_type: string; entity_id: string; status: string; by: string; at: string; note: string | null; }
export interface Settings { batch_size: number; response_window_hours: number; }
export interface Hospital { id: string; name: string; address: string; contact: string; state: 'Pending' | 'Approved' | 'Rejected'; }
export interface Requisition { id: string; reference: string; hospital_id: string; blood_group: BloodGroup; component: Component; quantity: number; required_at: string; urgency: Urgency; department: string; status: RequisitionStatus; }
export interface AuditEntry { id: string; actor: string; action: string; target: string; at: string; }
```

## Prompt 1: Foundation, shared components, shell

```
Build the foundation. Output complete files in this order: tailwind config and index.css with the tokens; src/mock/types.ts (exactly as given); src/mock/data.ts; src/mock/api.ts; ui primitives (Button, Input, Select, Textarea, Badge, Card, Tabs, Dialog, Toast, Skeleton, Switch, Table, Popover, Tooltip); shared components (StatusBadge covering every status in the types, BloodChip, StatusTimeline, DataTable with filter bar, search and pagination, EmptyState, ErrorBanner, PageHeader, StatCard, ConfirmDialog, LocationSelect with cascading searchable district then upazila, NotificationBell with dropdown); layouts (AppShell with sidebar, topbar, user menu and mobile drawer, driven by one role-to-navigation config that follows the sitemap in the spec); routes.tsx; pages: landing, sign-in (a mock Google button), the four account-state pages, and 403; and the DemoPanel.

MOCK DATA: districts Dhaka, Gazipur, Narayanganj, Chattogram and Cumilla with five real upazilas each (a sample list that may change). 16 donors with Bangladeshi names across all 8 blood groups, some unavailable. 10 requests so that every request status appears at least once, including one possible duplicate pair. Invitations in 3 batches for one Matching in Progress request, with every delivery and response status represented. 3 days of slots, some full. Appointments in every status, one with a pending reschedule request. 6 donation records. 8 lab records across all stages. 30 blood units across all unit statuses, two expiring within 3 days, with movements for them. Thresholds for all 32 group and component cells, with at least one stock cell below its minimum. 14 notifications, 3 hospitals, 4 requisitions, 8 audit entries, 6 staff accounts, and settings with batch_size 5 and response_window_hours 12. Label stock and threshold numbers as 'sample data' in the UI.

After the files, give a short QUESTIONS list if any, and nothing else.
```

## Prompt 2: Individual role (Features 1, 2, 5)

```
Build every Individual role page from section 4 of the spec (Feature 1 requester pages, Feature 2 donor pages, Feature 5 basics), plus the dashboard and the notifications page. Routes are under /app as in the spec. Use the shared components and api.ts from Prompt 1 and add functions to api.ts when needed.

Make these work end to end with the in-memory store:
- New request form: one page with grouped sections. Required date cannot be in the past. Units are whole numbers with no maximum. Validate on submit and on blur. A possible-duplicate check (same patient name, group and hospital) shows the inline banner above Submit. After submit, show a confirmation screen with the reference number. The request then appears in My Requests as Pending Review and later in the Officer queue.
- Request tracking page: summary, status timeline, accepted donors against units needed (contact details only after Accepted). Edit and Cancel only while Pending Review, otherwise a note to contact the blood bank.
- Invitations: Accept or Decline updates the store. After Accept show the contact card and a Choose appointment slot button.
- Booking: slot list grouped by date, full slots disabled and labelled. Confirming creates an appointment as Pending Confirmation.
- Appointment detail: status timeline, and Request reschedule or Cancel (then show a pending-change banner).
- Donations page: history with Donation IDs.
- Onboarding and profile: blood group (approved value plus a Pending verification badge when changed), cascading district and upazila, availability switch (also on the dashboard).
- Dashboard: next appointment, open invitations, my active requests, availability switch.

Output only new or changed files. Finish with QUESTIONS if any.
```

## Prompt 3: Blood Bank Officer (Features 1, 2)

```
Build the Blood Bank Officer pages for Features 1 and 2 from section 4 of the spec, plus the dashboard and notifications.

- Requests queue: table with filters (status, urgency, blood group), search, oldest first, and a Possible duplicate flag.
- Request detail with tabs Details, Matching and History. Details: full request, document viewer placeholder, Approve and Reject (reason required), and Mark Completed with a confirmation. Matching: only donors who are Available and whose approved blood group equals the request's group (exact match, no compatibility logic), ranked same upazila first, then same district, then others. Show rank, name, group, district and upazila, delivery status and response status as separate columns, batch progress (batch number, invited, accepted against units needed), a countdown to the next batch based on the settings, an Invite next batch button that adds the next batch of invitations to the store, and a No Donors Available banner when no eligible donors remain.
- Appointments page with tabs Slots (a simple list form to publish a slot, capacity 1 by default), Pending Confirmation and Change Requests. Appointment detail: confirm, approve or reject a change, Mark Missed, and after the slot time record Donated or Not Donated. Donated shows a confirmation with a unique Donation ID like DON-2026-0007 and creates a donation record that appears in the Lab incoming list.
- Dashboard: pending reviews, active matching, appointments to confirm, stock alerts count.

Output only new or changed files. Finish with QUESTIONS if any.
```

## Prompt 4: Lab Staff and Inventory Officer (Feature 3)

```
Build the Lab Staff and Inventory Officer pages for Feature 3 from section 4 of the spec, plus both dashboards and notifications.

Lab: records page with tabs Incoming donations (donation records with no lab record, with a Mark Received button) and stage filters. Record detail with a stepper Received, Processing, Released or Rejected, collection details, processing notes, results notes (free text only, no clinical criteria), history, and advance-stage actions. The final Released or Rejected action is visible only when the current profile has can_approve_lab_outcome, and uses a confirmation dialog with a required reason. Releasing creates a blood unit with a unique unit code and an Addition movement. Rejecting creates nothing and shows the record as excluded from stock.

Inventory: overview with an 8 by 4 stock matrix (blood group rows, component columns). Each cell shows available count against minimum, low cells are flagged with text and an icon (not colour alone), and there is a list of low-stock and approaching-expiry alerts plus a sample data note. Clicking a cell filters the unit table. Units page with filters and a table. Unit detail with lifecycle and movement history. Status change with a required reason (permitted transitions: Available to Reserved to Dispatched, plus Expired and Damaged). A movements log with one manual-movement form (reason required). A thresholds page with an editable grid of minimums.

Output only new or changed files. Finish with QUESTIONS if any.
```

## Prompt 5: Hospital, Admin, Reports (screens only)

```
Build the remaining screens. These are visual only, so keep logic light.

Hospital Representative (reduced set): dashboard, requisitions list, new requisition form (blood group, component, quantity, required date, urgency, department, notes), requisition detail with a vertical timeline that keeps Approved, Reserved, Dispatched and Received distinct, and one fulfilment page for dispatch details, receipt confirmation and a discrepancy report with a side-by-side Sent versus Received comparison. Add the public register-hospital page and a pending approval screen. Add Officer pages for hospital verification, requisition review (approve, partially approve, reject, with eligible stock shown) and the blood-group verification queue.

Admin: dashboard; staff list with create, assign role, activate and deactivate; deactivation requests queue; settings page (batch size and response window); read-only audit log with filters. Also the Individual account page with a deactivation request.

Reports (one page per role with date and status filters, summary figures and a table, no charts): Officer, Lab, Inventory, Admin, Hospital.

Output only new or changed files. Finish with QUESTIONS if any.
```

## Prompt 6: Audit and polish

```
Now audit the whole prototype against the spec and the master brief. Do these in order and report each as a short list:
1. Routes: list every route in the spec and whether it exists.
2. States: for every page confirm loading, empty, error and mobile states exist, and fix any that are missing.
3. Consistency: one StatusBadge and one timeline everywhere; exact status names; blood group chips everywhere; the same page header and spacing; no hard-coded colours outside the tokens.
4. Access: navigation hidden for unusable items; every route guarded by role with the 403 page; no contact details before acceptance.
5. Accessibility: labels on all inputs, a visible keyboard focus ring, colour never the only signal, tap targets of at least 40px.
6. Modern polish: tighten spacing and typography, add subtle row hover and focus transitions, and make sure every empty state has one clear action.
Then output only the files you changed, and finally a file tree of src/.
```

## Change-request template

```
CHANGE REQUEST
Page or component:
Currently:
I want:
Keep everything else unchanged and output only the changed files.
```
