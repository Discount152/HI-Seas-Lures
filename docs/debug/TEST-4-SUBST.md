# Test 4: SUBST Drive Workaround - Correct Commands

## PowerShell Syntax (Not CMD)

**Important:** PowerShell uses different syntax than CMD:
- ❌ CMD: `cd /d X:\path`
- ✅ PowerShell: `cd X:\path` or `Set-Location X:\path`

---

## Step-by-Step Test 4

### 1. Create SUBST Drive (if not already created)

```powershell
subst X: D:\Dev
```

Verify it exists:
```powershell
subst
```

You should see: `X:\: => D:\Dev`

---

### 2. Navigate to Backoffice via SUBST

**PowerShell:**
```powershell
cd X:\HI-Seas-Lures\backoffice
```

**Or:**
```powershell
Set-Location X:\HI-Seas-Lures\backoffice
```

**Verify you're on the SUBST drive:**
```powershell
pwd
```

Should show: `X:\HI-Seas-Lures\backoffice`

---

### 3. Clear Cache and Start Dev Server

```powershell
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue
pnpm dev
```

---

### 4. Check Browser Console

Open http://localhost:3000 and check browser console (F12):

- [ ] Do casing warnings disappear?
- [ ] Does router invariant error disappear?
- [ ] Does the app work correctly?

---

## Expected Results

**If SUBST fixes it:**
- ✅ No casing warnings in browser console
- ✅ No router invariant errors
- ✅ App works correctly
- ✅ This confirms SUBST is a viable permanent solution

**If SUBST doesn't fix it:**
- ❌ Casing warnings still appear
- ❌ Router errors still occur
- ⚠️ Need to try Option 2 (webpack resolve alias)

---

## Notes

- Make sure you're actually on the `X:\` drive (check with `pwd`)
- The SUBST drive persists until you log out or run `subst X: /D`
- All processes (dev server, HMR, browser) should use the same canonical path
