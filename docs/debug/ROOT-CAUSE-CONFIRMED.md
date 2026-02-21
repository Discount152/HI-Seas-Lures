# Root Cause Confirmed ✅

**Date:** 2026-02-19  
**Status:** **CONFIRMED**  
**Root Cause:** Windows path casing inconsistency causing duplicate module instances

---

## Test 3 Results - Path-Casing A/B Test

### Terminal A (D:\Dev\) - ✅ WORKS
- **Path:** `D:\Dev\HI-Seas-Lures\backoffice`
- **Result:** No router errors, app works correctly
- **Browser Console:** No casing warnings (or minimal)

### Terminal B (D:\dev\) - ❌ FAILS
- **Path:** `D:\dev\HI-Seas-Lures\backoffice`
- **Result:** Router invariant error occurs
- **Browser Console:** Multiple casing warnings about `D:\Dev\` vs `D:\dev\`

---

## Root Cause Explanation

**The Problem:**
- Windows filesystem is case-insensitive (`D:\Dev\` = `D:\dev\`)
- Webpack's module resolution is case-sensitive
- Different processes reference the path with different casing:
  - Terminal A: `D:\Dev\` (capital D)
  - Terminal B: `D:\dev\` (lowercase d)
  - IDE workspace: May use either casing
  - HMR websocket: May inherit different casing
- Webpack treats `D:\Dev\` and `D:\dev\` as **different module identities**
- This creates **duplicate React/Next.js instances**
- React context breaks because components use different React instances
- Next.js layout router fails because it expects a single router context

**Why Terminal A Works:**
- Consistent casing (`D:\Dev\`) prevents webpack from seeing multiple path variants
- Single module instance = single React context = router works correctly

**Why Terminal B Fails:**
- Lowercase casing (`D:\dev\`) conflicts with other processes using `D:\Dev\`
- Webpack sees both casings and creates duplicate instances
- Multiple React contexts = router invariant error

---

## Next Steps

### 1. Test 4: Verify SUBST Fix (Recommended)

Test if canonical path via SUBST resolves the issue:

```powershell
# Create SUBST drive
subst X: D:\Dev

# Test backoffice
cd /d X:\HI-Seas-Lures\backoffice
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue
pnpm dev
```

**Expected:** Casing warnings disappear, router error disappears

If SUBST fixes it → Implement Option 1 (canonical path) as permanent solution

### 2. Implement Permanent Fix

**Option 1: SUBST Canonical Path (Preferred)**
- Use `X:\HI-Seas-Lures` for all operations
- Update `start_project.ps1` (already done)
- Open Cursor/VSCode from `X:\HI-Seas-Lures`
- Run all commands from `X:\` paths

**Option 2: Webpack Resolve Alias (Fallback)**
- If SUBST doesn't work or isn't feasible
- See `router-error-fix-implementation.md`

### 3. Cleanup Workarounds

After fix is verified and stable:
- Remove `ClientOnly` wrappers
- Remove `AfterMount` components
- Remove router error boundaries
- Remove debug logging

---

## Summary

✅ **Root cause confirmed:** Windows path casing inconsistency  
✅ **Test 3 proves:** Different casing = different behavior  
⏳ **Next:** Test 4 to verify SUBST fix, then implement permanent solution
