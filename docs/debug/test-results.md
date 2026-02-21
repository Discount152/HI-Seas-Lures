# Router Error Test Results

**Date Started:** 2026-02-19  
**Tester:** [Your Name]  
**Environment:** Windows 10, Next.js 16.1.6, React 19.2.3

---

## Test 1: Production Build Verification

### Backoffice

**Commands Run:**
```powershell
cd D:\Dev\HI-Seas-Lures\backoffice
pnpm build
pnpm start
```

**Build Output:**
```
[Paste build output here]
```

**Start Output:**
```
[Paste start output here]
```

**Browser Console (Production):**
- [ ] Casing warnings present?
- [ ] Router invariant error occurs?
- [ ] Error timing: First load / Navigation / N/A

**Result:** ⏳ Pending / ✅ Pass / ❌ Fail

**Notes:**
```
[Add any observations here]
```

---

### Storefront

**Commands Run:**
```powershell
cd D:\Dev\HI-Seas-Lures\storefront
pnpm build
pnpm start
```

**Build Output:**
```
[Paste build output here]
```

**Start Output:**
```
[Paste start output here]
```

**Browser Console (Production):**
- [ ] Casing warnings present?
- [ ] Router invariant error occurs?
- [ ] Error timing: First load / Navigation / N/A

**Result:** ⏳ Pending / ✅ Pass / ❌ Fail

**Notes:**
```
[Add any observations here]
```

---

## Test 2: Bundler Comparison

### Backoffice - Default Dev (Turbopack)

**Setup:**
1. Removed `--webpack` from `backoffice/package.json` dev script
2. Cleared `.next` cache

**Commands Run:**
```powershell
cd D:\Dev\HI-Seas-Lures\backoffice
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue
pnpm dev
```

**Browser Console:**
- [ ] Casing warnings present?
- [ ] Router invariant error occurs?
- [ ] Error timing: First load / Navigation / After HMR save

**Result:** ⏳ Pending / ✅ Pass / ❌ Fail

**Notes:**
```
[Add any observations here]
```

---

### Backoffice - Webpack Dev

**Setup:**
1. Restored `--webpack` flag in `backoffice/package.json` dev script
2. Cleared `.next` cache

**Commands Run:**
```powershell
cd D:\Dev\HI-Seas-Lures\backoffice
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue
pnpm dev
```

**Browser Console:**
- [ ] Casing warnings present?
- [ ] Router invariant error occurs?
- [ ] Error timing: First load / Navigation / After HMR save

**Result:** ⏳ Pending / ✅ Pass / ❌ Fail

**Notes:**
```
[Add any observations here]
```

---

### Storefront - Default Dev (Turbopack)

**Setup:**
1. Removed `--webpack` from `storefront/package.json` dev script
2. Cleared `.next` cache

**Commands Run:**
```powershell
cd D:\Dev\HI-Seas-Lures\storefront
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue
pnpm dev
```

**Browser Console:**
- [ ] Casing warnings present?
- [ ] Router invariant error occurs?
- [ ] Error timing: First load / Navigation / After HMR save

**Result:** ⏳ Pending / ✅ Pass / ❌ Fail

**Notes:**
```
[Add any observations here]
```

---

### Storefront - Webpack Dev

**Setup:**
1. Restored `--webpack` flag in `storefront/package.json` dev script
2. Cleared `.next` cache

**Commands Run:**
```powershell
cd D:\Dev\HI-Seas-Lures\storefront
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue
pnpm dev
```

**Browser Console:**
- [ ] Casing warnings present?
- [ ] Router invariant error occurs?
- [ ] Error timing: First load / Navigation / After HMR save

**Result:** ⏳ Pending / ✅ Pass / ❌ Fail

**Notes:**
```
[Add any observations here]
```

---

## Test 3: Path-Casing A/B Test (CRITICAL) ✅ CONFIRMED

### Terminal A - Capital D (D:\Dev\)

**Setup:**
- Fresh terminal window
- Navigate using capital D

**Commands Run:**
```powershell
cd /d D:\Dev\HI-Seas-Lures\backoffice
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue
pnpm dev
```

**Browser Console:**
- [x] Casing warnings present? **No / Minimal**
- [x] Router invariant error occurs? **No**
- [x] Error timing: **N/A - Works correctly**

**Result:** ✅ **PASS - Works correctly**

**Notes:**
- Terminal A with capital D path works without router errors
- Confirms that consistent casing prevents the issue

---

### Terminal B - Lowercase d (D:\dev\)

**Setup:**
- Fresh terminal window
- Navigate using lowercase d

**Commands Run:**
```powershell
cd /d D:\dev\HI-Seas-Lures\backoffice
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue
pnpm dev
```

**Browser Console:**
- [x] Casing warnings present? **Yes - Multiple casing warnings**
- [x] Router invariant error occurs? **Yes**
- [x] Error timing: **First load / Navigation**

**Result:** ❌ **FAIL - Router invariant error occurs**

**Notes:**
- Terminal B with lowercase d path triggers router mounting error
- Browser console shows casing warnings about D:\Dev\ vs D:\dev\
- **ROOT CAUSE CONFIRMED: Path casing inconsistency causes duplicate module instances**

---

## Test 4: SUBST Drive Workaround

### Setup

**Commands Run:**
```powershell
# Create SUBST drive
subst X: D:\Dev

# Verify mapping
subst
```

**SUBST Output:**
```
[Paste subst output here]
```

---

### Backoffice via SUBST

**Setup:**
```powershell
subst X: D:\Dev
```

**Commands Run:**
```powershell
cd X:\HI-Seas-Lures\backoffice
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue
pnpm dev
```

**Note:** Use `cd X:\path` in PowerShell (not `cd /d` which is CMD syntax)

**Result:** ⚠️ **PARTIAL - Module Resolution Issue**

**Error Observed:**
```
Module not found: Error: Can't resolve './D:/Dev/HI-Seas-Lures/backoffice/node_modules/...'
```

**Analysis:**
- SUBST drive works for path casing (no casing warnings)
- BUT webpack/Next.js still resolves modules using original `D:\Dev\` path
- This creates path mismatch: `X:\` working dir vs `D:\Dev\` module paths
- Causes module resolution failures

**Conclusion:**
- SUBST fixes casing issue ✅
- BUT module resolution still uses original path ❌
- Need to use Option 2 (webpack resolve alias) instead

**Notes:**
- SUBST approach has limitations with webpack module resolution
- Webpack caches/resolves paths before SUBST mapping is fully applied
- Option 2 (webpack alias) is more reliable for this use case

---

### Storefront via SUBST

**Commands Run:**
```powershell
cd /d X:\HI-Seas-Lures\storefront
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue
pnpm dev
```

**Browser Console:**
- [ ] Casing warnings present?
- [ ] Router invariant error occurs?
- [ ] Error timing: First load / Navigation / After HMR save

**Result:** ⏳ Pending / ✅ Pass / ❌ Fail

**Notes:**
```
[Add any observations here]
```

---

## Summary Matrix

| Test | Backoffice | Storefront | Notes |
|------|------------|------------|-------|
| Production build | ⏳ | ⏳ | |
| Default dev (Turbopack) | ⏳ | ⏳ | |
| Webpack dev | ⏳ | ⏳ | |
| Path D:\Dev\ | ⏳ | ⏳ | |
| Path D:\dev\ | ⏳ | ⏳ | |
| SUBST X:\ | ⏳ | ⏳ | |

---

## Conclusions

**Root Cause Confirmed:** ⏳ Pending

**Recommended Fix:** ⏳ Pending

**Next Steps:** ⏳ Pending
