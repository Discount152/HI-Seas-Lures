# Quick Test Guide - Router Error Diagnosis

## Most Critical Test: Path-Casing A/B (Test 3)

This test will prove if path casing is the root cause.

### Step 1: Terminal A (Capital D)

Open a **NEW** PowerShell window and run:

```powershell
cd /d D:\Dev\HI-Seas-Lures\backoffice
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue
pnpm dev
```

**Check browser console (F12):**
- [ ] Do you see casing warnings? (Look for messages about "multiple modules with names that only differ in casing")
- [ ] Does the router invariant error occur?
- [ ] When does it occur? (first load / navigation / after HMR save)

### Step 2: Terminal B (Lowercase d)

Open **ANOTHER NEW** PowerShell window and run:

```powershell
cd /d D:\dev\HI-Seas-Lures\backoffice
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue
pnpm dev
```

**Check browser console (F12):**
- [ ] Do you see casing warnings?
- [ ] Does the router invariant error occur?
- [ ] When does it occur?

### Step 3: Compare Results

**If Terminal A works but Terminal B crashes:**
- ✅ **Path-casing confirmed as root cause**
- Proceed to Test 4 (SUBST workaround)

**If both crash the same way:**
- Different root cause - check other factors

---

## Test 4: SUBST Workaround (If Test 3 Confirms Casing)

### Setup SUBST Drive

```powershell
subst X: D:\Dev
```

### Test Backoffice

```powershell
cd /d X:\HI-Seas-Lures\backoffice
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue
pnpm dev
```

**Check browser console:**
- [ ] Do casing warnings disappear?
- [ ] Does router invariant disappear?

**If SUBST fixes it:**
- ✅ **Path-casing confirmed, SUBST is the solution**
- Use `X:\HI-Seas-Lures` for all operations going forward

---

## Recording Results

Update `docs/debug/test-results.md` with your findings, or just note them here:

**Test 3 Results:**
- Terminal A (D:\Dev\): Warnings: ___ Error: ___ Timing: ___
- Terminal B (D:\dev\): Warnings: ___ Error: ___ Timing: ___

**Test 4 Results:**
- SUBST (X:\): Warnings: ___ Error: ___ Timing: ___

---

## Next Steps

1. If Test 3 confirms casing → Run Test 4 (SUBST)
2. If SUBST fixes it → Implement permanent fix (see `router-error-fix-implementation.md`)
3. If SUBST doesn't fix it → Try webpack alias approach (see `router-error-fix-implementation.md`)
