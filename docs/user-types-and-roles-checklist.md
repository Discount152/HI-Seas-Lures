# User Types and Roles — Implementation Checklist

Use this to verify the full implementation is present after a restore or new clone.

## Backend (Django)

| Item | Path | Notes |
|------|------|--------|
| BackofficePermission model | `bo/models.py` | Proxy model with permissions list (view_*, manage_*) |
| AuditLog model | `bo/models.py` | Staff action audit trail |
| require_bo_perm decorator | `bo/permissions.py` | Enforces is_staff + optional perms |
| log_action | `bo/audit.py` | Writes to AuditLog |
| GET /bo/api/me/ | `bo/views.py` (me) | Returns permissions[], groups[] for staff |
| Staff list/invite/update | `bo/views_staff.py` | Superuser-only staff CRUD |
| Staff URL routes | `bo/api_urls.py` | staff/, staff/invite/, staff/<id>/ |
| Migration 0001_initial | `bo/migrations/0001_initial.py` | AuditLog + BackofficePermission (managed=False) |
| Migration 0002_create_staff_groups | `bo/migrations/0002_create_staff_groups.py` | Creates ContentType, Permissions, 5 Groups with perms |
| Views use @require_bo_perm | `bo/views.py`, `bo/views_products.py`, etc. | All BO endpoints gated by permission |
| Permission tests | `bo/tests/test_permissions.py` | Role-based access tests |

## Frontend (Backoffice)

| Item | Path | Notes |
|------|------|--------|
| Me response type | `backoffice/src/lib/me.ts` | permissions, groups in MeResponse |
| MeProvider / useMe | `backoffice/src/components/bo/me-context.tsx` | Context for current user |
| MeGate | `backoffice/src/components/bo/MeGate.tsx` | Auth gate, provides MeProvider |
| usePermissions | `backoffice/src/hooks/usePermissions.ts` | can(), canAny(), canAll() |
| Settings landing | `backoffice/src/app/(bo)/settings/page.tsx` | Links to Staff, Activity, Tags |
| Settings layout | `backoffice/src/app/(bo)/settings/layout.tsx` | PermissionGuard(bo.manage_settings); access-denied fallback |
| Staff Management page | `backoffice/src/app/(bo)/settings/staff/page.tsx` | List, Invite, Edit role/active |
| NAV permissions | `backoffice/src/lib/routes.ts` | Each nav item has optional `permission`; Sidebar filters by usePermissions() |
| ForcePasswordChangeGate | `backoffice/src/components/bo/ForcePasswordChangeGate.tsx` | Redirects to /change-password when me.must_change_password |
| Change-password page | `backoffice/src/app/(bo)/change-password/page.tsx` | Set new password; POST /bo/api/staff/change-password/ |
| StaffRequirePasswordChange | `bo/models.py` + migration 0005 | Flag for “must change password on first login” |
| (bo) layout | `backoffice/src/app/(bo)/layout.tsx` | Wraps with MeGate → ForcePasswordChangeGate → Shell |

## Apply in environment

1. **Run migrations**  
   `poetry run python manage.py migrate`  
   (Ensures 0002_create_staff_groups has run so groups exist.)

2. **Create a superuser** (if needed)  
   `poetry run python manage.py createsuperuser`

3. **Log in to backoffice** as superuser → Settings → Staff to invite and assign roles.

## Optional: run permission tests

```bash
poetry run pytest bo/tests/test_permissions.py -v
```
