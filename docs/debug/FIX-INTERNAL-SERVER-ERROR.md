# Fix Internal Server Error

## What Happened

The restore script overwrote the router fix files. I've now restored:
1. ✅ Router fix in `backoffice/next.config.ts`
2. ✅ Router fix in `storefront/next.config.ts`
3. ✅ Hooks order fix in `KpiRevenueAnalytics.tsx`

## Next Steps to Fix Internal Server Error

### 1. Run Database Migrations (CRITICAL)

The restored code includes new migrations that MUST run:

```powershell
cd D:\Dev\HI-Seas-Lures
poetry run python manage.py migrate
```

This will create:
- BackofficePermission model
- AuditLog model
- Staff groups (Store Manager, Customer Service Rep, etc.)
- Product tag permissions

### 2. Clear Next.js Caches

```powershell
# Backoffice
cd D:\Dev\HI-Seas-Lures\backoffice
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue

# Storefront
cd D:\Dev\HI-Seas-Lures\storefront
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue
```

### 3. Check Server Logs for Exact Errors

**Django Terminal:**
- Look for Python errors (import errors, database errors, etc.)
- Copy the full error traceback

**Next.js Terminal:**
- Look for build errors
- Look for module resolution errors
- Copy the full error message

**Browser Console (F12):**
- Look for JavaScript errors
- Look for network errors

### 4. Common Issues After Restore

**Issue: Missing Python imports**
- Solution: Check if `bo/permissions.py`, `bo/audit.py` exist
- Run: `poetry install` to ensure dependencies

**Issue: Database migration errors**
- Solution: Check migration files exist in `bo/migrations/`
- Run: `poetry run python manage.py migrate --plan` to see what will run

**Issue: Next.js build errors**
- Solution: Clear `.next` cache and restart
- Check: `pnpm install` to ensure dependencies are installed

---

## Quick Diagnostic Commands

```powershell
# Check if migrations exist
Test-Path bo/migrations/0001_initial.py
Test-Path bo/migrations/0002_create_staff_groups.py
Test-Path bo/migrations/0003_add_product_tags_permissions.py

# Check if restored files exist
Test-Path bo/permissions.py
Test-Path bo/audit.py
Test-Path bo/views_staff.py
Test-Path bo/views_tags.py

# Check router fix is in place
Select-String "webpack" backoffice/next.config.ts
Select-String "webpack" storefront/next.config.ts
```

---

## If Still Getting Errors

Please share:
1. **Exact error message** from Django terminal
2. **Exact error message** from Next.js terminal
3. **Browser console errors** (F12 → Console)

This will help identify the specific issue.
