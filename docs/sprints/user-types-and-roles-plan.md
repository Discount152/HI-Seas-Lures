# User Types and Roles — Planning Doc

Plan for user types (Staff vs Customer) and staff roles in HI Seas Lures.

---

## 1. Current Model

### 1.1 Two User Types

| Type        | Where              | How identified           | Purpose                    |
|-------------|--------------------|--------------------------|----------------------------|
| **Staff**   | Backoffice (Next.js) | `User.is_staff == True` | Manage orders, products, etc. |
| **Customer**| Storefront (Next.js) | `User.is_staff == False` | Browse, order, account    |

- Both use the same Django `User` model.
- Staff users can also log in to the storefront as customers (same account).

### 1.2 Staff Roles (Django Groups)

Five predefined groups; each maps to a set of backoffice permissions:

| Role                  | Permissions (summary) |
|-----------------------|------------------------|
| **Store Manager**     | Full access: all view + manage |
| **Customer Service Rep** | Dashboard, orders (view+manage), customers (view+manage), discounts (view) |
| **Warehouse Staff**   | Dashboard, orders (view), products (view), inventory (view+manage) |
| **Marketing Editor**  | Dashboard, products (view+manage), customers (view), discounts (view) |
| **Analytics Viewer**  | View-only for dashboard, orders, products, inventory, customers, discounts |

Permissions live on `BackofficePermission` (proxy model) and are assigned to groups via migration `bo.0002_create_staff_groups`.

### 1.3 Customer Subtypes (Storefront)

| Subtype    | Field         | Meaning                      |
|------------|---------------|------------------------------|
| **Member** | `Profile.is_member` | Eligible for membership discount |

- No other customer segments yet (e.g. Guest, VIP, Wholesale).

### 1.4 Superuser

- `User.is_superuser == True`
- Bypasses all permission checks
- Can manage staff (invite, change role, deactivate) — others cannot

---

## 2. What’s Implemented

- [x] Staff vs customer distinction (`is_staff`)
- [x] Five staff groups + permissions
- [x] API enforcement via `@require_bo_perm("bo.view_orders")` etc.
- [x] `/bo/api/me/` returns `permissions`, `groups`
- [x] `usePermissions()` hook in backoffice
- [x] Staff management: list, invite, change role, deactivate (superuser-only)
- [x] Audit logging for staff actions
- [x] `Profile.is_member` for storefront members
- [x] Storefront login/signup via JSON API
- [x] Customer filters in backoffice (e.g. `is_member`)
- [x] **Phase 1:** Permission-based sidebar — nav items hidden when user lacks the required permission.
- [x] **Phase 2:** Settings scope defined; `manage_settings` enforced (nav + layout guard).
- [x] **Phase 3:** Staff invite UX: temp password + “Require password change on first login” (default on); first-login flow with change-password page and gate.

---

## 3. Gaps / Next Steps

### 3.1 Permission-Based UI (Backoffice) — Done

- **Done:** Sidebar hides nav items when user lacks the required permission (`routes.ts` + `Sidebar` + `usePermissions()`).
- **Routes gated:** Dashboard, Orders, Products, Inventory, Customers, Discounts, Settings (each has `permission` in `NAV`; Settings uses `bo.manage_settings`).

### 3.2 Settings / Manage Permissions — Done

- **Settings scope:** Settings includes (1) **Staff management** (superuser-only), (2) **Activity log** (audit of staff actions), (3) **Product tags** (shop filter tags; requires `view_product_tags`). Future: config, integrations as needed.
- **Enforcement:** `bo.manage_settings` required to see Settings in the sidebar and to access any `/settings/*` route; `settings/layout.tsx` wraps content in `PermissionGuard(bo.manage_settings)` with an access-denied fallback.

### 3.3 Staff Invite UX — Done

- **Done:** Invite uses temp password. Invite modal has checkbox "Require password change on first login" (default on). When set, new staff are redirected to `/change-password` on first login and must set a new password before using the backoffice. API: `POST /bo/api/staff/change-password/` for changing own password; `StaffRequirePasswordChange` model stores the flag; `/bo/api/me/` returns `must_change_password`.

### 3.4 Customer Segments — Deferred

- **Current:** Only `is_member`.
- **Status:** Phase 4 (customer segments beyond `is_member`) is set aside for now. Scope and options (e.g. guest checkout, VIP/wholesale, loyalty tiers) need to be refined before implementation.

### 3.5 Superuser Assignment — Done

- **Done:** Superusers can promote a staff member to superuser from Settings → Staff: "Promote to superuser" button opens a confirmation modal; on confirm, PATCH with `is_superuser: true`. Logged as `staff.promote_superuser`. Demotion remains CLI-only.

---

## 4. File Reference

| Purpose              | Path |
|----------------------|------|
| Staff groups migration | `bo/migrations/0002_create_staff_groups.py` |
| Permissions model    | `bo/models.py` (BackofficePermission) |
| Permission decorator | `bo/permissions.py` (require_bo_perm) |
| Staff management API | `bo/views_staff.py` |
| Me endpoint          | `bo/views.py` (GET /bo/api/me/) |
| Backoffice me client | `backoffice/src/lib/me.ts` |
| usePermissions hook  | `backoffice/src/hooks/usePermissions.ts` |
| PermissionGuard      | `backoffice/src/components/bo/PermissionGuard.tsx` |
| NAV + permissions    | `backoffice/src/lib/routes.ts` (permission per nav item) |
| Settings layout      | `backoffice/src/app/(bo)/settings/layout.tsx` (manage_settings guard) |
| Staff management UI  | `backoffice/src/app/(bo)/settings/staff/page.tsx` |
| StaffRequirePasswordChange | `bo/models.py`; migration `bo/migrations/0005_staff_require_password_change.py` |
| Staff change-password API | `bo/views_staff.py` (staff_change_own_password); POST `/bo/api/staff/change-password/` |
| Change-password page | `backoffice/src/app/(bo)/change-password/page.tsx` |
| ForcePasswordChangeGate | `backoffice/src/components/bo/ForcePasswordChangeGate.tsx` |
| Profile (is_member)  | `store/models.py` (Profile) |

---

## 5. Suggested Phases

| Phase | Scope |
|-------|-------|
| **Phase 1** | Permission-based sidebar: hide nav items user can’t access |
| **Phase 2** | Settings page scope + `manage_settings` enforcement |
| **Phase 3** | Staff invite UX improvements (temp password, first-login flow) |
| **Phase 4** | *(Deferred)* Customer segments beyond `is_member` — on hold; scope needs refinement before implementation. |
