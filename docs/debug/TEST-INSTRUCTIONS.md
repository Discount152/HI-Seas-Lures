# Router Error Testing Instructions

## Quick Start

Run the interactive test script:
```powershell
cd D:\Dev\HI-Seas-Lures
.\docs\debug\run-tests.ps1 -AllTests
```

Or run tests individually:
```powershell
.\docs\debug\run-tests.ps1 -SkipTest2 -SkipTest3 -SkipTest4  # Only Test 1
```

---

## Manual Test Execution (Alternative)

If you prefer to run tests manually, follow these steps:

### Test 1: Production Build Verification

**Purpose:** Determine if error occurs in production mode (not just dev).

**Backoffice:**
```powershell
cd D:\Dev\HI-Seas-Lures\backoffice
pnpm build
pnpm start
```
- Open http://localhost:3000
- Check browser console (F12)
- Note: Casing warnings? Router error? When does it occur?

**Storefront:**
```powershell
cd D:\Dev\HI-Seas-Lures\storefront
pnpm build
pnpm start
```
- Open http://localhost:3001
- Check browser console (F12)
- Note: Casing warnings? Router error? When does it occur?

---

### Test 2: Bundler Comparison

**Purpose:** Compare Turbopack (default) vs Webpack behavior.

**Step 1: Test Turbopack (Default)**
```powershell
cd D:\Dev\HI-Seas-Lures\backoffice

# Temporarily remove --webpack flag
# Edit package.json: change "dev": "next dev --webpack" to "dev": "next dev"

Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue
pnpm dev
```
- Check browser console
- Note results

**Step 2: Test Webpack**
```powershell
# Restore --webpack flag in package.json
# Change "dev": "next dev" back to "dev": "next dev --webpack"

Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue
pnpm dev
```
- Check browser console
- Note results

**Repeat for storefront.**

---

### Test 3: Path-Casing A/B Test (CRITICAL)

**Purpose:** Prove that path casing causes the issue.

**Terminal A (Capital D):**
```powershell
# Open NEW PowerShell window
cd /d D:\Dev\HI-Seas-Lures\backoffice
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue
pnpm dev
```
- Open browser, check console
- Note: Exact casing warnings? Router error?

**Terminal B (Lowercase d):**
```powershell
# Open ANOTHER NEW PowerShell window
cd /d D:\dev\HI-Seas-Lures\backoffice
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue
pnpm dev
```
- Open browser, check console
- Note: Exact casing warnings? Router error?

**Compare results between Terminal A and B.**

---

### Test 4: SUBST Drive Workaround

**Purpose:** Test if canonical path via SUBST fixes the issue.

**Setup:**
```powershell
# Create SUBST drive
subst X: D:\Dev

# Verify
subst
```

**Test Backoffice:**
```powershell
cd /d X:\HI-Seas-Lures\backoffice
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue
pnpm dev
```
- Check browser console
- Do casing warnings disappear?
- Does router error disappear?

**Test Storefront:**
```powershell
cd /d X:\HI-Seas-Lures\storefront
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue
pnpm dev
```
- Check browser console
- Do casing warnings disappear?
- Does router error disappear?

---

## Recording Results

Update `docs/debug/test-results.md` with your findings, or use the interactive script which saves results automatically.

---

## What to Look For

### Browser Console Warnings (Casing Issue)
```
There are multiple modules with names that only differ in casing.
This can lead to unexpected behavior when compiling on a filesystem with other case-semantic.
Use equal casing. Compare these module identifiers:
* javascript/auto|D:\Dev\HI-Seas-Lures\backoffice\node_modules\...
* javascript/auto|D:\dev\HI-Seas-Lures\backoffice\node_modules\...
```

### Router Error
```
Error: invariant expected layout router to be mounted
```

### Error Timing
- **First load:** Error appears immediately when page loads
- **Navigation:** Error appears when clicking links/navigating
- **After HMR save:** Error appears after saving a file (Hot Module Replacement)
- **Never:** No error occurs

---

## Next Steps After Testing

1. Review results in `docs/debug/test-results.md`
2. Compare Test 3 results (Terminal A vs B) - this is the smoking gun
3. If SUBST fixes it, implement Option 1 (canonical path)
4. If SUBST doesn't fix it, try Option 2 (webpack alias)
5. Update `docs/debug/router-error-final-report.md` with conclusions
