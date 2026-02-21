# Router Error Testing Checklist

Based on ChatGPT's practical analysis - test in this order for highest signal.

## ✅ Already Verified

- [x] Both apps use `--webpack` (already avoiding Turbopack)
- [x] No parallel/intercepting routes (`@modal`, `@auth`, etc.)
- [x] Route groups are normal (`(bo)`, `(public)`)
- [x] Module resolution paths checked:
  - Next.js: `D:\Dev\HI-Seas-Lures\backoffice\node_modules\.pnpm\next@16.1.6_...`
  - Next.js: `D:\Dev\HI-Seas-Lures\storefront\node_modules\.pnpm\next@16.1.6_...`
  - React: Both point to pnpm store (normal for monorepo)

## 🔍 High-Priority Tests

### Test 1: Production Build Test ⭐ MOST IMPORTANT

**Goal:** Prove if error is dev-only (HMR/bundler) or real (layout structure)

```bash
# Storefront
cd storefront
pnpm build
pnpm start
# Navigate to pages that trigger error

# Backoffice
cd backoffice  
pnpm build
pnpm start
# Navigate to pages that trigger error
```

**Expected Results:**
- ✅ **Error disappears in prod** → Dev/HMR issue, not layout tree
- ❌ **Error persists in prod** → Real context mismatch, investigate further

**Status:** ⏳ Not tested yet

---

### Test 2: Windows Drive/Path Test

**Goal:** Check if D:\ drive is causing path resolution issues

**Your current setup:**
- Repo location: `D:\Dev\HI-Seas-Lures` (non-system drive)

**Test steps:**
1. Copy repo to `C:\dev\HI-Seas-Lures`
2. Run `pnpm install` in new location
3. Run `pnpm -C backoffice dev` and `pnpm -C storefront dev`
4. Test if error still occurs

**Why:** Windows + Next.js + pnpm can have issues with non-system drives (D:\, F:\, OneDrive-synced, etc.)

**Status:** ⏳ Not tested yet

---

### Test 3: Error Boundary Test ✅ IMPLEMENTED

**Goal:** Capture exactly when/where error occurs (first load vs navigation vs HMR)

**Status:** ✅ **COMPLETED**

**What was done:**
1. Created `RouterErrorBoundary.tsx` component with comprehensive logging
2. Wrapped `Sidebar` and `Topbar` in `Shell.tsx` with error boundaries
3. Error boundaries log:
   - Error message and stack
   - Component stack trace
   - Navigation trigger type (navigate, reload, etc.)
   - Timestamp and URL
   - Debug logs sent to logging endpoint

**Next:** When error occurs, check browser console for `[RouterErrorBoundary:Sidebar]` or `[RouterErrorBoundary:Topbar]` logs to see the trigger pattern.

---

## 🛠️ Temporary Fixes (If Needed)

### Option A: ClientOnly Component (Single Tick) ✅ CREATED

**Better than AfterMount** - uses single tick instead of 300ms delay:

**Status:** ✅ **CREATED** at `backoffice/src/components/ClientOnly.tsx`

**Usage (if needed):** Wrap only Sidebar/Topbar, not entire Shell:
```tsx
import { ClientOnly } from "@/components/ClientOnly";

<ClientOnly>
  <Sidebar ... />
</ClientOnly>
```

**Note:** Not yet applied - waiting to see if error boundaries reveal the issue first. Can be quickly enabled if needed.

---

## 📊 Test Results Log

| Test | Date | Result | Notes |
|------|------|--------|-------|
| Production Build (Storefront) | | ⏳ | |
| Production Build (Backoffice) | | ⏳ | |
| C:\ Drive Test | | ⏳ | |
| Error Boundary Implementation | | ⏳ | |

---

## Next Steps After Testing

1. **If prod works, dev fails:**
   - Focus on HMR/webpack configuration
   - Check for Fast Refresh issues
   - Consider disabling HMR temporarily

2. **If prod fails too:**
   - Investigate layout tree structure
   - Check for context provider issues
   - Verify route group mounting order

3. **If C:\ drive fixes it:**
   - Document Windows drive limitation
   - Consider moving repo permanently
   - Or investigate pnpm/Next.js path handling

4. **If error boundaries show pattern:**
   - First load → hydration issue
   - Navigation → route group timing
   - HMR save → Fast Refresh issue
