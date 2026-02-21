# Immediate Fixes for Storefront Issues

## Issue 1: Network Error ✅ FIX THIS FIRST

**Problem:** `NetworkError when attempting to fetch resource`

**Solution:** Start Django backend

```powershell
cd D:\Dev\HI-Seas-Lures
poetry run python manage.py runserver localhost:8000
```

**Why:** Storefront home page calls `fetchHome()` which fetches from `http://localhost:8000/api/home/`. Without Django running, this fails.

---

## Issue 2: Layout Changes Missing

**Current Branch:** `react-migration`

**Problem:** Layout changes from last 12 hours are not showing.

**Possible Solutions:**

### Option A: Check if Changes Are Uncommitted

```powershell
# See uncommitted changes in storefront
git status storefront/

# See what changed
git diff storefront/src/app/layout.tsx
git diff storefront/src/app/globals.css
git diff storefront/src/components/Navbar.tsx
```

### Option B: Check Other Branches

```powershell
# See all branches
git branch -a

# Check if layout changes are on main/master
git log main --oneline --since="12 hours ago" -- storefront/
git log master --oneline --since="12 hours ago" -- storefront/
```

### Option C: Check Commit History for Storefront Files

```powershell
# See recent commits that touched storefront layout files
git log --oneline --all --since="12 hours ago" -- storefront/src/app/layout.tsx storefront/src/app/globals.css
```

---

## Quick Action Plan

1. **Start Django** (fixes network error immediately)
2. **Check git status** - See if layout changes are uncommitted
3. **Check other branches** - Layout might be on main/master
4. **If found, merge or checkout** - Get the changes back

---

## Note

The router error fix is working - both apps load without router errors. These are separate issues:
- Network error = Django backend
- Layout missing = Git branch/commit issue
