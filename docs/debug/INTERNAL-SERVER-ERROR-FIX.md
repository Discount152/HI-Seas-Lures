# Internal Server Error - Troubleshooting

## Issue
After running restore script and startup script, both apps show "Internal Server Error".

## Root Causes

### 1. Router Fix Was Lost ✅ FIXED
The restore script overwrote `next.config.ts` files, removing the webpack resolve alias fix.

**Status:** ✅ Fixed - Router fix restored in both config files

### 2. Database Migrations Needed
The restored code includes new migrations that need to run:
- `bo/migrations/0001_initial.py` - Creates BackofficePermission and AuditLog models
- `bo/migrations/0002_create_staff_groups.py` - Creates staff groups
- `bo/migrations/0003_add_product_tags_permissions.py` - Adds product tag permissions

**Fix:**
```powershell
cd D:\Dev\HI-Seas-Lures
poetry run python manage.py migrate
```

### 3. Check Server Logs
The "Internal Server Error" message doesn't tell us what's wrong. Check:

**Django logs:**
- Look at the terminal where Django is running
- Check for Python import errors, database errors, etc.

**Next.js logs:**
- Look at terminal where `pnpm dev` is running
- Check for build errors, module resolution errors, etc.

**Browser console:**
- Open DevTools (F12) → Console tab
- Look for JavaScript errors

## Quick Fixes

### Step 1: Run Migrations
```powershell
cd D:\Dev\HI-Seas-Lures
poetry run python manage.py migrate
```

### Step 2: Clear Next.js Caches
```powershell
# Backoffice
cd backoffice
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue

# Storefront
cd ../storefront
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue
```

### Step 3: Restart Servers
```powershell
# Django
cd D:\Dev\HI-Seas-Lures
poetry run python manage.py runserver localhost:8000

# Backoffice (new terminal)
cd D:\Dev\HI-Seas-Lures\backoffice
pnpm dev

# Storefront (new terminal)
cd D:\Dev\HI-Seas-Lures\storefront
pnpm dev
```

## Check for Specific Errors

### Django Errors
Look for:
- Import errors (missing modules)
- Database errors (migrations not run)
- Permission errors

### Next.js Errors
Look for:
- Module not found errors
- Build errors
- Router errors (should be fixed now)

## If Errors Persist

Share the exact error messages from:
1. Django terminal output
2. Next.js terminal output  
3. Browser console (F12)

This will help identify the specific issue.
