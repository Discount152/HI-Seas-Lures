# Product Deletion and Mark-for-Deletion — Roadmap

This roadmap implements permanent product deletion and "mark for deletion" (soft delete) in the back office. Products must be archived before deletion. Marked-for-deletion products are removed from the storefront immediately and deleted permanently once all orders containing them are fulfilled or shipped.

**Source of truth:** Product deletion and mark-for-deletion plan (Cursor plans).

---

## 1. Overview

Phases deliver:

- **P0:** Schema (`marked_for_deletion`), role helper (Superuser or Store Manager), mark-for-deletion and delete API, can-delete endpoint, order-status cleanup when fulfilled/shipped.
- **P1:** BO UI (ProductCrudPanel modals, buttons, role restriction), storefront exclusion of marked products, cart/checkout block, Pending deletion badge on products list.
- **P2:** Notifications table, create notifications when marking product for deletion (wishlist users), storefront profile notifications UI.

---

## 2. Phase summary

| Phase | Focus | Key deliverables |
|-------|--------|-------------------|
| **P0** | Backend foundation | `marked_for_deletion` on product; `requireSuperuserOrStoreManager`; POST mark-for-deletion; DELETE product; GET can-delete; order bulk status allows fulfilled/shipped; cleanup on transition |
| **P1** | BO UI and storefront | ProductCrudPanel modals and buttons; role restriction; all storefront product handlers exclude marked; cart/checkout block; Pending deletion badge |
| **P2** | Wishlist notifications | `store_usernotification` table; create notifications when marking; GET/PATCH notifications API; storefront profile notifications section |

---

## 3. Dependencies

- **P1** depends on **P0:** BO and storefront use new field and endpoints.
- **P2** depends on **P1:** notifications table and creation when marking for deletion; storefront notification API and UI.

Implement in order: P0 → P1 → P2.

---

## 4. Migrations

- **0001_add_marked_for_deletion.sql:** Adds `marked_for_deletion` boolean to `store_product`.
- **0002_add_usernotification.sql:** Creates `store_usernotification` table.

Run `pnpm db:push` in `packages/api` to apply schema changes (or run migrations manually if using a migration runner).
