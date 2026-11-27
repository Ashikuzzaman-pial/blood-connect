# Blood Connect - Frontend Spec (Day 1)

Prepared 26 Nov 2026 for Ashikuzzaman Pial. Save this in the repo as `docs/frontend-spec.md`. It is the single source of truth for the Gemini prototype and for converting it into the real app.

## 1. Scope and build tiers

| Tier | What | Treatment |
| --- | --- | --- |
| T1 | Feature 1 (request and donor matching), Feature 2 (appointments and donation), Feature 3 (lab and inventory), plus Feature 5 basics inside Feature 1 (donor profile, blood group, district/upazila, availability) | Prototype, then real backend, then tested |
| T2 | Feature 4 (hospital requisition, reduced set), blood-group verification, Reports, rest of Admin | Prototype screens only, backend only if time remains |
| Admin (real build) | Staff create, assign role, activate/deactivate, batch-size and response-window settings | Real. Deactivation-request queue and audit log come last (cut line) |

Notifications are in-app only (bell, dropdown, full page). Email is out of scope for now.

## 2. Roles and access matrix

Legend: V view, C create, U update or decide, own = own records only, - none.

| Area | Individual | Blood Bank Officer | Lab Staff | Inventory Officer | Hospital Rep | Admin |
| --- | --- | --- | --- | --- | --- | --- |
| Donor profile and availability | C/V/U own | V, U (approve blood group, T2) | - | - | - | - |
| Blood requests | C/V own, cancel while Pending | V all, U (approve, reject, complete) | - | - | - | - |
| Matching and invitations | V/U own (accept, decline) | V, U (invite next batch) | - | - | - | - |
| Donor contact details | Only after acceptance | V | - | - | - | - |
| Appointment slots | V open slots | C/U | - | - | - | - |
| Appointments | C own, request change | V, U (confirm, decide change, mark missed) | V | - | - | - |
| Donation outcome and Donation ID | V own history | U (authorized) | U (authorized) | - | - | - |
| Laboratory records | - | V | C/U | - | - | - |
| Final lab outcome (Release/Reject) | - | - | U (authorized only) | - | - | - |
| Blood units and stock | - | V | - | V/U | - | - |
| Inventory movements | - | V | - | C/V | - | - |
| Stock thresholds | - | V | - | U | - | - |
| Hospital registration and requisitions (T2) | - | V/U | - | V (prepare dispatch) | C/V own | - |
| Staff accounts and roles | - | - | - | - | - | C/U |
| Settings (batch size, response window) | - | V | - | - | - | U |
| Audit log | - | - | - | - | - | V |
| Notifications | own | own | own | own | own | own |
| Reports (T2) | own | own | own | own | own | own |

Proposals to confirm later: "authorized" means a permission flag set by Admin on a staff account (confirm on Day 6), and the Officer reviews blood-group changes.

## 3. Sitemap and routes

Tags: **\[T1\]** real build, **\[T2\]** screen only.

**Public:** `/` landing \[T1\], `/signin` \[T1\], `/register-hospital` \[T2\], `/account/pending`, `/account/rejected`, `/account/deactivated`, `/account/denied` (account-state screens) \[T1\], `/403` access denied \[T1\].

**Individual (`/app`):** `/app` dashboard \[T1\], `/app/onboarding` \[T1\], `/app/profile` \[T1\], `/app/requests` \[T1\], `/app/requests/new` \[T1\], `/app/requests/:id` \[T1\], `/app/invitations` \[T1\], `/app/invitations/:id` \[T1\], `/app/appointments` \[T1\], `/app/appointments/book/:invitationId` \[T1\], `/app/appointments/:id` \[T1\], `/app/donations` \[T1\], `/app/notifications` \[T1\], `/app/account` (deactivation request) \[T2\].

**Officer (`/officer`):** `/officer` dashboard \[T1\], `/officer/requests` \[T1\], `/officer/requests/:id` with tabs Details, Matching, History \[T1\], `/officer/appointments` with tabs Slots, Pending Confirmation, Change Requests \[T1\], `/officer/appointments/:id` \[T1\], `/officer/verifications` (blood-group changes) \[T2\], `/officer/hospitals` \[T2\], `/officer/requisitions` and `/:id` \[T2\], `/officer/reports` \[T2\], `/officer/notifications` \[T1\].

**Lab (`/lab`):** `/lab` dashboard \[T1\], `/lab/records` with tabs Incoming donations and stage filters \[T1\], `/lab/records/:id` \[T1\], `/lab/reports` \[T2\], `/lab/notifications` \[T1\].

**Inventory (`/inventory`):** `/inventory` overview with stock matrix and alerts \[T1\], `/inventory/units` \[T1\], `/inventory/units/:id` \[T1\], `/inventory/movements` with new-movement form \[T1\], `/inventory/thresholds` \[T1\], `/inventory/reports` \[T2\], `/inventory/notifications` \[T1\].

**Hospital (`/hospital`, reduced):** `/hospital` dashboard, `/hospital/requisitions`, `/hospital/requisitions/new`, `/hospital/requisitions/:id` (timeline), `/hospital/fulfilment/:id` (dispatch, receipt, discrepancy), `/hospital/reports` \[all T2\].

**Admin (`/admin`):** `/admin` dashboard \[T1\], `/admin/staff` (list, create, assign role, activate/deactivate) \[T1\], `/admin/settings` \[T1\], `/admin/deactivations` \[T1, last\], `/admin/audit` (read-only) \[T1, last\], `/admin/reports` \[T2\].

## 4. T1 page specs

Every page also has loading (skeleton), empty (with next action), error (retry banner that keeps form data) and mobile (stacked cards) states.

### Feature 1: request and matching

| Page | Shows | Actions |
| --- | --- | --- |
| `/app/requests/new` | One page in grouped sections: Patient, Blood need (group, component, units, required date, urgency), Hospital (name, address, district, upazila), Requester contact, Reason and optional document | Inline duplicate banner above Submit with "View existing" and "Continue, separate need". Submit leads to a confirmation screen with the reference number |
| `/app/requests` | Own requests: reference, patient, blood chip, date, status badge | Filter by status, open, new request |
| `/app/requests/:id` | Summary, status timeline, accepted donors against units needed, donor contact only after acceptance | Edit or cancel while Pending Review |
| `/app/invitations` and `/:id` | Cards: blood group, hospital and location, units, deadline countdown | Accept, Decline. After accepting: contact card and "Choose appointment slot" |
| `/officer/requests` | Queue table: reference, patient, group, component, urgency, status, "Possible duplicate" flag | Filter (status, urgency, group), search, oldest first |
| `/officer/requests/:id` Details | Full request, document viewer, status timeline | Approve, Reject (reason required), Mark Completed (confirm) |
| `/officer/requests/:id` Matching | Ranked donors (rank, name, group, district/upazila, delivery status, response status), batch progress, accepted against needed, countdown to next batch, No Donors Available banner | Invite next batch |
| `/app/onboarding`, `/app/profile` | Name, phone, blood group (approved value, pending-change badge), cascading searchable district then upazila, availability toggle | Save, toggle availability. The toggle also sits on the dashboard |

### Feature 2: appointments and donation

| Page | Shows | Actions |
| --- | --- | --- |
| `/app/appointments/book/:invitationId` | Slot list grouped by date, unavailable slots disabled and labelled | Pick slot, confirm. Result: Pending Confirmation |
| `/app/appointments` and `/:id` | Status timeline, slot, hospital location | Request reschedule or cancel (shows a pending-change banner) |
| `/officer/appointments` | Tabs: Slots, Pending Confirmation, Change Requests | Publish slots (simple list form), confirm appointment, approve or reject change |
| `/officer/appointments/:id` | Donor, slot, status timeline | Mark Missed, record Donated or Not Donated (after the slot time). Donated shows a confirmation with the unique Donation ID |
| `/app/donations` | Own donation history with Donation IDs | View |

### Feature 3: laboratory and inventory

| Page | Shows | Actions |
| --- | --- | --- |
| `/lab/records` | Tabs: Incoming donations (not yet received) and stage filters Received, Processing, Released, Rejected | Mark Received (creates the record) |
| `/lab/records/:id` | Stepper Received, Processing, Released or Rejected, collection details, processing and results notes, history | Advance stage, edit notes. Final outcome button appears only for authorized users, with a confirmation and reason |
| `/inventory` | 8 x 4 stock matrix (blood group by component) showing available against minimum, low cells flagged, alert list for low stock and approaching expiry | Click a cell to filter units |
| `/inventory/units` and `/:id` | Unit table (unit ID, group, component, status, expiry) with filters. Detail shows lifecycle and movement history | Change status with a reason |
| `/inventory/movements` | Movement log with filters | One manual-movement form with mandatory reason |
| `/inventory/thresholds` | Editable minimum per group and component | Save |

Rule: only Released lab outcomes create units. Rejected units never appear in stock. Threshold and alert numbers are entered by staff. The prototype labels its numbers "sample data".

## 5. Main flows

1. **Sign-in and role resolution.** Google sign-in, profile lookup, then onboarding (Individual) or the role home, or an account-state screen (pending, rejected, deactivated, denied).
2. **Request to donors.** Requester submits, Officer approves, system ranks donors, first batch is invited, donors accept or decline, further batches follow, then Completed or No Donors Available.
3. **Appointment to donation.** Donor accepts, picks a slot, Officer confirms, donor may request a change, authorized staff records the outcome, and Donated creates the Donation ID.
4. **Donation to stock.** Lab receives the donation, processes it, authorized staff releases or rejects it, a release creates a blood unit and an Addition movement, and thresholds and expiry raise alerts.
5. **Hospital requisition (T2, summary).** Hospital submits, Officer reviews against stock, units are Reserved, then Dispatched, then Received, with discrepancy handling.

## 6. Visual direction

**Look and feel: modern, calm, trustworthy.** Think Linear or Stripe dashboards, not a template.

| Token | Value |
| --- | --- |
| Primary | Teal `#0F766E`, hover `#115E59`, tint `#F0FDFA` |
| Danger and blood chips | Red `#B91C1C`, tint `#FEE2E2` |
| Success, warning, neutral status | Green `#15803D` / `#DCFCE7`, amber `#B45309` / `#FEF3C7`, slate `#475569` / `#F1F5F9` |
| Text, muted text, border, page | `#0F172A`, `#64748B`, `#E2E8F0`, `#F8FAFC` |
| Font | Inter, tabular numerals for counts |
| Radius and depth | 8px, 1px borders, flat cards, no heavy shadows |
| Motion | 150ms hover and focus transitions only, skeleton loaders, no heavy animation |

The status hex values are proposals that extend the approved palette. Modern touches: generous whitespace, tight heading tracking, sticky table headers, filter bars with chips, status pills, vertical timelines, a keyboard-visible teal focus ring.

Logo: small red rounded square with white "BC" letters, plus the wordmark "Blood Connect". Used only as the brand mark in the sidebar and landing page. Red is not a button color.

Avoid: purple gradients, emoji as icons, centered hero blobs, stock illustrations, nested cards, and decorative charts.

## 7. Approved decisions and defaults

- **DD-19 to DD-25:** DD-19 A, DD-20 A, DD-21 B, DD-22 B, DD-23 A with a small demo location set, DD-24 notifications A, reports B, admin A, DD-25 defaults accepted.
- **Defaults (DD-25):**
  1. Tables use server-side pagination, filters and search.
  2. One status badge and one history timeline everywhere, with the exact SRS status names.
  3. Blood groups appear as a chip such as "A+ PRBC".
  4. Hidden navigation for unusable items, and an access-denied page for direct URLs.
  5. No contact fields before acceptance, and short-lived links for private documents.
  6. Skeletons, empty states with a next action, and retry banners.
  7. Asia/Dhaka dates, no past required dates, whole-number quantities with no invented limits.
  8. No clarification status. Lab stages follow Decision 36 only.
  9. Invitation response: Pending, Accepted, Declined, No Response. Delivery: Sent, Failed. Shown separately.
  10. Ranking: same upazila first, then same district, then others (proposed reading of "closer").
  11. Logo as in section 6.
  12. Modern look within DD-14 and DD-16.
- **Demo locations:** my default is Dhaka, Gazipur, Narayanganj, Chattogram and Cumilla with their upazilas. You can change the list on Day 3.

## 8. Open items

1. Urgency labels are "Routine" and "Urgent" for now, with no rules attached.
2. Slot capacity defaults to 1 donor per slot.
3. Who holds the "authorized" permission, confirmed on Day 6.
4. Hospital screens stay prototype only unless time remains.
