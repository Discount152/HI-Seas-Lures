# Router Mounting Error - Root Cause Analysis & Fix Strategy

## Problem Statement

**Error:** `invariant expected layout router to be mounted`

**Affected:** Both Next.js 16 apps (backoffice + storefront)

**Environment:**
- Windows 10
- Next.js 16.1.6
- React 19.2.3
- pnpm monorepo
- Repository: `D:\Dev\HI-Seas-Lures` (non-C drive, cannot be moved)

---

## Test Results Summary

### Test 0: Current Working Directory ✅

**Results:**
- `process.cwd()`: `D:\Dev\HI-Seas-Lures`
- `realpathSync.native`: `D:\Dev\HI-Seas-Lures`
- `INIT_CWD`: (empty, not set)

**Analysis:** Path is consistently `D:\Dev\` (capital D, capital Dev) at Node.js level.

---

### Test 5: Module Resolution Paths ✅

**Backoffice:**
- `next`: `D:\Dev\HI-Seas-Lures\backoffice\node_modules\.pnpm\next@16.1.6_...\node_modules\next\package.json`
- `react`: `D:\Dev\HI-Seas-Lures\backoffice\node_modules\.pnpm\react@19.2.3\node_modules\react\package.json`
- `react-dom`: `D:\Dev\HI-Seas-Lures\backoffice\node_modules\.pnpm\react-dom@19.2.3_react@19.2.3\node_modules\react-dom\package.json`

**Storefront:**
- `next`: `D:\Dev\HI-Seas-Lures\storefront\node_modules\.pnpm\next@16.1.6_...\node_modules\next\package.json`
- `react`: `D:\Dev\HI-Seas-Lures\storefront\node_modules\.pnpm\react@19.2.3\node_modules\react\package.json`
- `react-dom`: `D:\Dev\HI-Seas-Lures\storefront\node_modules\.pnpm\react-dom@19.2.3_react@19.2.3\node_modules\react-dom\package.json`

**Analysis:** 
- All paths use consistent `D:\Dev\` casing at require.resolve level
- Both apps have identical versions (next@16.1.6, react@19.2.3)
- Each app has its own `node_modules` (no shared hoisting causing cross-contamination)

**⚠️ Critical Finding:** While Node.js `require.resolve` shows consistent casing, **webpack may still see different casing** during bundling if:
1. Different processes/scripts reference the path with different casing
2. Symlinks or junctions resolve differently
3. Windows path normalization happens at different layers

---

### Test 5b: pnpm Dependency Tree ✅

**Results:**
- Both apps: `next@16.1.6`, `react@19.2.3`, `react-dom@19.2.3`
- No version conflicts
- No workspace hoisting issues detected

---

## High-Signal Evidence (From Previous Debugging)

1. **Webpack Casing Warnings:** Browser console shows:
   ```
   There are multiple modules with names that only differ in casing.
   * javascript/auto|D:\Dev\HI-Seas-Lures\backoffice\node_modules\...
   * javascript/auto|D:\dev\HI-Seas-Lures\backoffice\node_modules\...
   ```

2. **Webpack Path Normalizer Plugin Failed:** Attempted plugin caused React Server Components bundler cross-contamination errors.

3. **ClientOnly Wrappers:** Reduced blast radius but did NOT fix root cause.

---

## Root Cause Hypothesis: **Bucket B - Duplicate Module Instances**

**Leading Theory:** Windows path-casing inconsistency causes webpack to treat `D:\Dev\` and `D:\dev\` as different module identities, creating duplicate React/Next.js instances that break context.

**Why This Happens:**
- Windows filesystem is case-insensitive, but webpack's module resolution is case-sensitive
- Different processes (dev server, HMR, browser) may reference paths with different casing
- Webpack creates separate module instances for each casing variant
- React context breaks because components use different React instances

**Why It's Hard to Detect:**
- `require.resolve()` shows consistent casing (Node.js normalizes)
- Webpack sees raw module identifiers before normalization
- Casing may differ between:
  - Dev server process (from terminal)
  - HMR websocket (from browser)
  - Build process (from npm scripts)
  - IDE workspace path (from Cursor/VSCode)

---

## Required A/B Tests (Manual Execution)

### Test 1: Production Build Verification ⏳

**Commands:**
```powershell
# Backoffice
cd D:\Dev\HI-Seas-Lures\backoffice
pnpm build
pnpm start

# Storefront
cd D:\Dev\HI-Seas-Lures\storefront
pnpm build
pnpm start
```

**Expected:**
- If error occurs in production → Not HMR-specific
- If error does NOT occur in production → Likely HMR/bundler timing issue

---

### Test 2: Bundler Comparison ⏳

**Current State:** Both apps use `--webpack` flag

**Test A (Default/Turbopack):**
1. Remove `--webpack` from `package.json` dev scripts
2. Run `pnpm dev`
3. Check for casing warnings + router invariant

**Test B (Webpack - Current):**
1. Keep `--webpack` flag
2. Run `pnpm dev`
3. Check for casing warnings + router invariant

**Expected:**
- If both crash → Path-casing issue (most likely)
- If only Turbopack crashes → Bundler-specific HMR issue

---

### Test 3: Path-Casing A/B Test ⏳ **CRITICAL**

**Terminal A (Capital D):**
```powershell
cd /d D:\Dev\HI-Seas-Lures\backoffice
pnpm dev
```

**Terminal B (Lowercase d):**
```powershell
cd /d D:\dev\HI-Seas-Lures\backoffice
pnpm dev
```

**For Each Run, Capture:**
- Browser console: Do casing warnings appear?
- Router invariant: Does it occur?
- Timing: First load / navigation / after HMR save?

**Expected:**
- If Terminal A works but B crashes → Path-casing confirmed
- If both crash → Different root cause (check other factors)

---

### Test 4: SUBST Drive Workaround ⏳

**Setup:**
```powershell
# Create canonical drive mapping (no copying)
subst X: D:\Dev

# Use mapped drive
cd /d X:\HI-Seas-Lures\backoffice
pnpm dev
```

**Check:**
- Do casing warnings disappear?
- Does router invariant disappear?

**Expected:**
- If SUBST fixes it → Path-casing confirmed, SUBST is viable workaround

---

## Recommended Fix Strategy

### Option 1: Canonical Launch Path (Preferred) ✅

**Implementation:**
1. Create SUBST drive mapping: `subst X: D:\Dev`
2. Update `start_project.ps1` to use `X:\HI-Seas-Lures` paths
3. Ensure Cursor/VSCode opens workspace via `X:\HI-Seas-Lures`
4. Update all scripts to use `X:\` paths
5. Clear `.next` caches after switching

**Pros:**
- Simple, no code changes
- Works immediately
- No webpack plugin complexity

**Cons:**
- Requires SUBST setup on each machine
- Must remember to use `X:\` paths consistently

---

### Option 2: Webpack Resolve Alias (If Option 1 Insufficient)

**Implementation:**
Add to `next.config.ts`:
```typescript
webpack: (config, { isServer }) => {
  if (!isServer) {
    // Force single React instance via absolute path resolution
    const reactPath = require.resolve('react/package.json');
    const reactDomPath = require.resolve('react-dom/package.json');
    const nextPath = require.resolve('next/package.json');
    
    config.resolve.alias = {
      ...config.resolve.alias,
      'react': path.dirname(reactPath),
      'react-dom': path.dirname(reactDomPath),
      'next': path.dirname(nextPath),
    };
  }
  return config;
}
```

**Pros:**
- Code-based solution
- Works regardless of launch path

**Cons:**
- May interfere with Next.js internals
- Requires testing with RSC bundler

---

### Option 3: Per-Directory Case Sensitivity (Advanced)

**Implementation:**
```powershell
# Enable case sensitivity on repo folder
fsutil file setCaseSensitiveInfo D:\Dev\HI-Seas-Lures enable
```

**Pros:**
- Fails fast on casing mismatches
- Prevents future issues

**Cons:**
- May break tooling that expects case-insensitive behavior
- Requires careful testing

---

## Cleanup Tasks (After Fix)

Once root cause is fixed, remove:

1. **ClientOnly Wrappers:**
   - `backoffice/src/components/ClientOnly.tsx`
   - `storefront/src/components/ClientOnly.tsx`
   - Remove `<ClientOnly>` usage from layouts

2. **Router Error Boundaries:**
   - `backoffice/src/components/bo/RouterErrorBoundary.tsx` (if exists)
   - Remove error boundary wrappers

3. **Debug Logging:**
   - Remove agent log fetch calls from components
   - Clean up console.log statements

4. **Webpack Normalizer Plugin:**
   - `backoffice/webpack-path-normalizer.js`
   - `storefront/webpack-path-normalizer.js`
   - (Keep for reference, but remove from configs)

---

## Next Steps

1. ✅ Complete Test 0, Test 5 (done)
2. ⏳ Run Test 1 (production build)
3. ⏳ Run Test 2 (bundler comparison)
4. ⏳ Run Test 3 (path-casing A/B) **CRITICAL**
5. ⏳ Run Test 4 (SUBST workaround)
6. ⏳ Implement fix based on test results
7. ⏳ Cleanup workarounds after fix verified

---

## Reproduction Matrix Template

Fill this out after completing all tests:

| Test | Backoffice | Storefront | Notes |
|------|------------|------------|-------|
| Production build | ✅/❌ | ✅/❌ | |
| Default dev (Turbopack) | ✅/❌ | ✅/❌ | |
| Webpack dev | ✅/❌ | ✅/❌ | |
| Path D:\Dev\ | ✅/❌ | ✅/❌ | |
| Path D:\dev\ | ✅/❌ | ✅/❌ | |
| SUBST X:\ | ✅/❌ | ✅/❌ | |
| Error timing | First load / Navigation / HMR | First load / Navigation / HMR | |

---

## References

- [Next.js 16 App Router Documentation](https://nextjs.org/docs/app)
- [Webpack Case Sensitivity Issues](https://webpack.js.org/configuration/resolve/#resolve)
- [Windows Path Casing and Node.js](https://nodejs.org/api/path.html#path_path_normalize_path)
- Previous debugging attempts: `docs/debug/router-error-fix-attempts.txt`
