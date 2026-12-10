# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary users are students and staff on a university campus who want to order Nigerian food quickly between classes or breaks. They scan a table QR code, choose items, place an order, pay, and pick up by order number and name. Staff (cashier, kitchen, manager, owner) use the same system to keep orders moving, take payments, and manage stock.

## Product Purpose

Distinct Homeries is a quick-service restaurant management system for a Nigerian campus restaurant chain. It handles QR ordering, order status, payments, inventory, and role-based staff operations. Success means a customer can place and collect an order with little waiting or confusion, and staff can run service from one clear queue even when the network is unreliable.

## Positioning

Fast, reliable service with smart queue management. Unlike the usual campus food-ordering experience, Distinct Homeries keeps taking orders offline, gives staff one clear order queue, and verifies pickup by order number and name.

## Operating Context

- University campus, high throughput at peak meal times, price-sensitive customers.
- Multi-location chain (shared menu, per-location inventory and settings).
- Customers order at the table via QR code; no app download required (PWA).
- Staff use a role-based dashboard on phone/tablet/desktop.
- Payments: cash, card terminal, mobile money (Paystack/Flutterwave).
- Campus network can be unreliable; the system must keep working offline for 1 hour.

## Capabilities and Constraints

- v1 must-haves: QR ordering (anonymous + optional account), order lifecycle (placed → accepted → in_prep → ready → picked_up), inventory (item counts + BOM/recipe), payments (cash/card/mobile), pickup verification (order # + name), manual entry parity, RBAC (Owner/Manager/Cashier/Kitchen/Customer), offline-first (1hr TTL, CRDT sync).
- v2 (not in v1 scope): ML wait-time prediction, multi-location management UI, promo codes + tax engine, thermal receipts, PWA push notifications, admin analytics dashboard.
- Tax configurable per location; default 0%.
- Offline mutations sync on reconnect with CRDT merge; 1-hour TTL for offline mutations.
- No PII in logs. RLS on all tables. Role-based route guards.
- Open decision: real menu data, pricing, and station configuration to be provided by the business.

## Brand Commitments

- Name: Distinct Homeries.
- Existing brand mark and palette are binding (black/orange identity from BRAIN.MD). Keep the name and brand palette consistent.
- Voice: clear, direct, friendly to students; no hype.

## Evidence on Hand

- `BRAIN.MD` contains product context, palette, roles, and feature list.
- `docs/PRD.md` contains the v1/v2 requirements.
- No logo asset files, food photos, real menu data, testimonials, or performance stats provided. Do not invent testimonials, ratings, customer counts, or benchmarks.

## Product Principles

- **Reliable over clever.** Orders and payments must not get lost, including offline.
- **Fast at the counter.** Common actions (place order, accept, mark ready, verify pickup) take as few steps as possible.
- **One source of truth.** Menu, inventory, and order state stay consistent across roles and locations.
- **Clear for every role.** Each role sees only what they need, with plain labels and obvious next actions.
- **Honest by default.** Show real status and real data; no fake urgency, no invented proof.

## Accessibility & Inclusion

- WCAG 2.1 AA: sufficient contrast, keyboard navigation, screen reader labels.
- Works on small phone screens (primary customer device) and tablet/desktop (staff).
