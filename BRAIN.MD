# BRAIN.MD — Distinct Homeries Restaurant System

## Overview
RBAC-based, offline-first, inventory-driven restaurant management system for **Distinct Homeries** (quick-service Nigerian dishes, university environment). Multi-location chain. Customers order via QR code at table; staff manage via role-based dashboard. Includes a tiny ML model for dynamic wait-time prediction.

## Tech Stack
- **Frontend:** Next.js (PWA, client-side TensorFlow.js for ML)
- **Backend:** Supabase (Postgres, Auth, Realtime, Edge Functions)
- **Offline:** Service workers + IndexedDB; CRDT merge on reconnect (1hr TTL)
- **Payments:** Cash, card terminal, mobile money (Paystack/Flutterwave)
- **Notifications:** PWA push
- **Icons:** Hugeicons (rounded)
- **Fonts:** Aspekta (headings) + DM Sans (body), weights capped at medium

## Brand Palette (from logo)
- Background: `#000000`
- Primary brand orange: `#F7941D` (hover: `#FFB732`, active: `#B85D00`)
- Text on dark: `#F5F5F5`
- Muted: `#A3A3A3`
- Border: `#262626`

## Design Philosophy (from Unslop guide)
- Build `design.md` token page FIRST — named CSS variables, never raw hex
- PRD + per-section copy .md files before any UI
- Two brand colours max, soft gradients only
- Icons match button radius (rounded)
- Cap font weight at medium; titles regular
- Borrow layouts from 21st.dev / React Bits, constrained to tokens
- Landing page: Hero → Trust → Problem → Solution (bento) → Pricing → FAQ (dividers) → CTA → Footer
- Buttons: fully rounded or sharp, icon inside, animate on hover, skip hover shadow

## RBAC Roles
Owner → Manager → Cashier → Kitchen → Customer

## Core Features
1. QR ordering (browse → cart → order → order number; anonymous + optional account)
2. Order lifecycle (placed → accepted → in prep → ready → picked up via order#+name)
3. Inventory (item counts + BOM/recipe tracking; manual adjustments)
4. Configurable menu (manager-managed categories/items)
5. Dynamic wait-time ML (TensorFlow.js: complexity score, time-of-day, surge, historical throughput)
6. Offline-first with CRDT sync (1hr TTL)
7. Manual entry parity (cash sales, inventory adjustments, staff time)
8. Multi-location (shared menu, per-location inventory)
9. Tax engine (configurable per location, default 0%) + promo codes
10. Thermal + digital receipts
11. Kitchen view (filtered dashboard, role-based, works on tablet/phone)
12. PWA push notifications

## Agent Workflow
- Phases → sequential within → iterative loops on design
- Skills: Impeccable, Humanizer, Emil Kowalski, Jakub Krehel, UI Skills
- First phase: design iteration loop until satisfied
- Each prompt produces a file; next prompt reads it

## Agents Folder
See `agents/` directory (gitignored). Sequential prompts 00-22.
Each prompt references required skills and reads previous outputs.
