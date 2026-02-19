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

---

## 3. Gaps / Next Steps

### 3.1 Permission-Based UI (Backoffice)

- **Current:** Sidebar shows all nav items; API returns 403 if no permission.
- **Planned:** Hide or disable nav items based on `usePermissions()` so users don’t see pages they can’t use.
- **Routes to gate:** Dashboard, Orders, Products, Inventory, Customers, Discounts, Settings.

### 3.2 Settings / Manage Permissions

- **Current:** `manage_settings` exists but Settings page scope is unclear.
- **Planned:** Decide what Settings includes (config, staff management visibility, integrations) and enforce `manage_settings` there.

### 3.3 Staff Invite UX

- **Current:** Superuser can invite via API; backoffice Settings > Staff page supports it.
- **Planned:** Consider “invite link” vs “set temp password”; optional “force password change on first login”.

### 3.4 Customer Segments (Future)

- **Current:** Only `is_member`.
- **Options:** Guest checkout (no account), VIP/wholesale tiers, loyalty tiers. Requires product/design decisions.

### 3.5 Superuser Assignment

- **Current:** Superuser is created via `createsuperuser` CLI only.
- **Options:** Keep CLI-only for security; or add “promote to superuser” in staff management (superuser-only, with confirmation).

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
| Staff management UI  | `backoffice/src/app/(bo)/settings/staff/page.tsx` |
| Profile (is_member)  | `store/models.py` (Profile) |

---

## 5. Suggested Phases

| Phase | Scope |
|-------|-------|
| **Phase 1** | Permission-based sidebar: hide nav items user can’t access |
| **Phase 2** | Settings page scope + `manage_settings` enforcement |
| **Phase 3** | Staff invite UX improvements (temp password, first-login flow) |
| **Phase 4** | (Optional) Customer segments beyond `is_member` |
