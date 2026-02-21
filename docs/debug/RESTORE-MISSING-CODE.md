# Restore Missing Code from Commit 9e0bc73

## Problem

Current HEAD is **behind** commit `9e0bc73`. Many files have been deleted/reverted:
- `bo/views.py` - 179 lines deleted
- `store/api_views.py` - 174 lines deleted  
- `store/models.py` - 60 lines deleted
- `bo/api_urls.py` - 12 lines deleted
- And more...

## Solution: Restore Files from Commit 9e0bc73

### Option 1: Restore All Missing Files (Recommended)

```powershell
cd D:\Dev\HI-Seas-Lures

# Restore all files from commit 9e0bc73
git checkout 9e0bc73 -- bo/views.py
git checkout 9e0bc73 -- bo/views_staff.py
git checkout 9e0bc73 -- bo/views_tags.py
git checkout 9e0bc73 -- bo/api_urls.py
git checkout 9e0bc73 -- bo/models.py
git checkout 9e0bc73 -- bo/permissions.py
git checkout 9e0bc73 -- store/api_views.py
git checkout 9e0bc73 -- store/api_urls.py
git checkout 9e0bc73 -- store/models.py
git checkout 9e0bc73 -- backoffice/src/lib/django.ts
git checkout 9e0bc73 -- backoffice/src/lib/me.ts
git checkout 9e0bc73 -- .env.example
git checkout 9e0bc73 -- config/settings.py
```

### Option 2: Reset to Commit 9e0bc73 (CAREFUL - Loses Current Changes)

```powershell
# WARNING: This will lose your router fix commit!
# Save router fix first:
git stash push -m "Router fix - save before reset"

# Reset to 9e0bc73
git reset --hard 9e0bc73

# Reapply router fix
git stash pop
```

### Option 3: See What's Missing and Restore Selectively

```powershell
# See all files that differ
git diff --name-only 9e0bc73 HEAD

# See what was deleted
git diff --name-status 9e0bc73 HEAD | Select-String "^D"

# Restore specific files
git checkout 9e0bc73 -- <file-path>
```

---

## After Restoring

1. **Commit the restored files:**
   ```powershell
   git add .
   git commit -m "Restore: Missing code from commit 9e0bc73"
   ```

2. **Restart Django** (if backend code changed):
   ```powershell
   # Stop Django (Ctrl+C)
   # Restart
   poetry run python manage.py runserver localhost:8000
   ```

3. **Restart Next.js apps** (clear cache):
   ```powershell
   cd backoffice
   Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue
   pnpm dev
   ```

---

## Important: Keep Router Fix

The router fix we implemented is in:
- `backoffice/next.config.ts`
- `storefront/next.config.ts`
- `backoffice/src/components/bo/KpiRevenueAnalytics.tsx`

**Don't restore these files** - keep the router fix!

To restore everything EXCEPT the router fix:

```powershell
# Restore all files
git checkout 9e0bc73 -- .

# Then restore router fix files
git checkout HEAD -- backoffice/next.config.ts storefront/next.config.ts backoffice/src/components/bo/KpiRevenueAnalytics.tsx
```
