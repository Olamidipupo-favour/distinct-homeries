# Product Requirements Document — Distinct Homeries

## 1. Product Overview
- **Name:** Distinct Homeries
- **Type:** Quick-service restaurant management system
- **Environment:** University campus, multi-location chain
- **Cuisine:** Nigerian dishes (Jollof Rice, Fried Rice, Stir-fry Spaghetti, and similar quick-service meals)
- **Target:** Students and staff; high throughput; price-sensitive

Distinct Homeries runs ordering, kitchen operations, inventory, and payments for a fast campus restaurant. Customers order by scanning a QR code at the table. Staff work from a role-based dashboard. The system keeps working offline for one hour and syncs when the connection returns.

## 2. User Personas

| Role | Goals | Pain Points | Access Level |
|------|-------|-------------|--------------|
| Customer | Browse the menu, place an order, pay, track status, and pick up food. | Long queues, unclear wait times, no way to see order status. | Public ordering (QR); optional account for history. |
| Cashier | Take payments, confirm pickup, record cash sales that happen outside the QR flow. | Switching between payment methods, reconciling cash, verifying the right pickup. | Dashboard: orders, payments, pickup verification, manual cash sales. |
| Kitchen | See incoming orders, work them in order, mark them ready. | Noisy order flow, missed tickets, unclear priorities. | Dashboard: kitchen order queue and status updates only. |
| Manager | Keep the menu accurate, control stock, review reports, manage staff time and promos. | Stockouts discovered too late, menu changes are slow, manual adjustments are hard to track. | Dashboard: menu, inventory, reports, staff time, tax/promo config for assigned location. |
| Owner | See how every location performs, manage users and settings across the chain. | No single view across locations, inconsistent settings. | Full access: all Manager permissions plus multi-location, user management, analytics, per-location tax config. |

## 3. Must-Haves (ship in v1)
1. QR code ordering (anonymous + optional account)
2. Order lifecycle (placed → accepted → in_prep → ready → picked_up)
3. Inventory (item counts + BOM/recipe)
4. Payments (cash, card, mobile money)
5. Pickup verification (order # + name)
6. Manual entry parity
7. RBAC (5 roles)
8. Offline-first (1hr TTL, CRDT sync)

## 4. Nice-to-Haves (v2)
1. ML wait-time prediction
2. Multi-location management
3. Promo codes + tax engine
4. Thermal receipts
5. PWA push notifications
6. Admin analytics dashboard

## 5. Functional Requirements

### 5.1 Customer
1. Scan a table QR code to open the menu for that location.
2. Browse menu categories and items with price, description, and availability.
3. Add items to a cart and change quantities before checkout.
4. Place an order without creating an account (anonymous) or while signed in (optional account).
5. Receive an order number and the name attached to the order after placing it.
6. Track order status through placed → accepted → in_prep → ready → picked_up.
7. Pay by cash, card terminal, or mobile money (Paystack/Flutterwave) as offered at the location.
8. View order history when signed in.

### 5.2 Cashier
1. View incoming and active orders for their location.
2. Process payment for an order by cash, card terminal, or mobile money.
3. Record a split payment across supported methods for a single order.
4. Issue a refund when the user has Manager or Owner role.
5. Verify pickup by checking the order number and customer name.
6. Create a manual cash sale entry for orders taken outside the QR flow. The sale must update orders and inventory the same way a QR order does.

### 5.3 Kitchen
1. View incoming orders in a queue filtered to their location.
2. Accept an order (moves it to accepted).
3. Mark an order as in preparation and then ready.
4. Cancel an order with a required reason.
5. Filter the queue by station when stations are configured.

### 5.4 Manager
1. Create, edit, and archive menu categories and items (name, price, description, availability, image).
2. Record inventory adjustments with a reason (restock, waste, correction).
3. Record staff time entries manually.
4. View reports for sales, orders, and inventory for their location.
5. Configure tax rate and promo codes for their location (tax defaults to 0%).

### 5.5 Owner
1. Do everything a Manager can do.
2. Switch between locations and view per-location data.
3. Create and manage user accounts and assign roles (Owner, Manager, Cashier, Kitchen).
4. View analytics across locations (sales, order volume, top items).
5. Configure tax per location.

## 6. Non-Functional Requirements
- **Offline:** The app works fully offline for 1 hour. Changes made offline sync on reconnect using CRDT merge (last-write-wins where appropriate) with a 1-hour TTL for offline mutations.
- **Performance:** Page load under 2 seconds on 3G. Order placement completes in under 500 ms (server acknowledgement).
- **Security:** Row Level Security (RLS) on all tables. Role-based route guards in the app. No PII in logs.
- **PWA:** Installable. Push notifications. Service worker for offline support and caching.
- **Accessibility:** WCAG 2.1 AA: sufficient contrast, keyboard navigation, screen reader labels.

## 7. Colour Suggestions
Use the brand palette from BRAIN.MD exactly. No alternatives.

| Token | Hex | Use |
|-------|-----|-----|
| `--background` | `#000000` | Page background |
| `--card` | `#0A0A0A` | Card/surface background |
| `--muted` | `#171717` | Muted surface |
| `--border` | `#262626` | Borders and dividers |
| `--foreground` | `#F5F5F5` | Primary text on dark |
| `--muted-foreground` | `#A3A3A3` | Secondary text |
| `--brand` | `#F7941D` | Primary brand orange (CTAs, highlights) |
| `--brand-hover` | `#FFB732` | Brand hover state |
| `--brand-active` | `#B85D00` | Brand active/pressed state |
| `--accent` | `#FFB732` | Accent (same as hover; use sparingly) |

## 8. Design Direction
- Warm and earthy feel, grounded in the terracotta/orange brand on dark surfaces.
- Fonts: Aspekta for headings, DM Sans for body. Cap font weight at medium; titles regular.
- Icons: Hugeicons (rounded), with radius matching the button radius.
- Two brand colours max in gradients (brand orange and its lighter hover). Gradients stay soft.
- Layout: centred hero, image peeking, two-line headings max.
- Buttons: fully rounded or sharp (pick one per context), icon inside, animate on hover, no hover shadow.
- Build the `design.md` token page first. Use named CSS variables everywhere; no raw hex in components.
