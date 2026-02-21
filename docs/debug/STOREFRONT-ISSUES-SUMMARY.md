# Storefront Issues Summary

## Issue 1: Network Error ✅ FIXABLE

**Error:** `NetworkError when attempting to fetch resource`

**Cause:** Django backend is not running. Storefront calls `fetchHome()` which tries to fetch from `http://localhost:8000/api/home/`.

**Fix:**
```powershell
# Start Django backend
cd D:\Dev\HI-Seas-Lures
poetry run python manage.py runserver localhost:8000
```

Or use your startup script:
```powershell
.\start_project.ps1 -NoBackoffice -NoStorefront
```

---

## Issue 2: Layout Changes Missing ⚠️ NEEDS INVESTIGATION

**Issue:** Changes from last 12 hours (commit `9e0bc73 Layout, Product, Limited V1`) are not showing.

**Possible Causes:**
1. **Wrong branch** - Changes might be on a different branch
2. **Files not committed** - Changes might be uncommitted
3. **Cache issue** - Build cache might be stale (already tried clearing)
4. **Git state issue** - Files might have been reverted

**Check Current Branch:**
```powershell
git branch --show-current
```

**Check if Changes Are in Current Branch:**
```powershell
# See what files changed in that commit
git show 9e0bc73 --stat

# Check if those files match current state
git diff 9e0bc73 -- storefront/src/app/layout.tsx
git diff 9e0bc73 -- storefront/src/app/globals.css
git diff 9e0bc73 -- storefront/src/components/Navbar.tsx
```

**If on Wrong Branch:**
```powershell
# Switch to branch with changes
git checkout <branch-name>

# Or merge changes
git merge <branch-name>
```

---

## Quick Fixes

### Fix Network Error (Do This First)
```powershell
# Start Django
cd D:\Dev\HI-Seas-Lures
poetry run python manage.py runserver localhost:8000
```

### Check Branch Status
```powershell
# See current branch
git branch --show-current

# See all branches
git branch -a

# See recent commits on current branch
git log --oneline -10
```

---

## Next Steps

1. ✅ **Start Django backend** - This will fix the network error
2. ⏳ **Check git branch** - Verify you're on the correct branch with layout changes
3. ⏳ **Compare files** - Check if layout files match the commit `9e0bc73`
4. ⏳ **If needed, switch/merge branch** - Get the layout changes back

---

## Note

The router error fix is working correctly - both apps load without router errors. The current issues are:
- Network error = Django not running (easy fix)
- Layout missing = Git branch/state issue (needs investigation)
