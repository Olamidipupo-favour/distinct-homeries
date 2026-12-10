# Design & Taste Rules — Distinct Homeries

Project-level rules derived from user corrections. Read before building or changing UI.

## Surfaces

- **Admin pages do not repeat the "Distinct Homeries" eyebrow.** The header already brands the app; adding it again is redundant.
  <!-- 2026-12-10: "despite having a header that identifies this software as distinct homeries, distinct homeries appears on all admin pages. Is that normal?" -->

## Spacing & layout

- **Sync status pill sits at `bottom-4 right-4`, not bottom-left.**
  <!-- 2026-12-10: "That synced pill can be, and should be somewhere else, at least on the admin dashboard." -->
- **Toasts are centered at the bottom (`bottom-4 left-1/2 -translate-x-1/2`), not top-right.**
  <!-- 2026-12-10: "toast location to be on the middle of the bottom of the page" -->

## Interaction

- **Audit and manual-entry cards render human-readable fields; never dump raw JSON.**
  <!-- 2026-12-10: "why JSON?" -->
- **Staff-time and similar forms derive role from the selected user's backend profile; never ask the user to re-enter it.**
  <!-- 2026-12-10: "why do I a user have to add user role again knowing fully well that every user already has an assigned role on the backend?" -->
- **Settings page shows known settings (incl. `pickup_override_code`) by default with a "Configured/Not set" status; never show an empty "no settings yet" state.**
  <!-- 2026-12-10: "I keep seeing not settings yet, even when we already confirmed that so many things should exist in settings" -->
- **Pages do not add their own location filter when the global location switcher exists; rely on the header context.**
  <!-- 2026-12-10: "On the admin index page, there's a location dropdown. It makes no sense since there's a global context already identifying that." -->
- **Login page shows a "Last used" badge on the previously used auth method.**
  <!-- 2026-12-10: "On the login page, I think you should add a last used badge" -->

## Copy

- **Money displays use ₦ (Naira), never `$`.**
  <!-- 2026-12-10: "remove all $ currency references/use ₦" -->

## ML

- **ML samples are stored server-side (shared) so all users benefit; never keep training data client-only.**
  Why: Mr. A's data should help Mr. B's accuracy. Privacy tradeoff accepted by user. Implementation uses Supabase `wait_time_logs` as the shared sample store.
  <!-- 2026-12-10: "mr. A's data can't help mr. B, and that's bad" -->
