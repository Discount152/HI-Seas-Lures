# "Invariant Expected Layout Router to be Mounted" Error - Root Cause Analysis

## Error Context
This Next.js error occurs when navigation hooks (`usePathname`, `useRouter`, `useSearchParams`, `useParams`) are called **outside the App Router context** (or with a different copy of the context), not necessarily "too early".

**Key Insight:** In a normal Next App Router render, the layout router context is available before your client components run. If you see this error, it usually means the component calling the hook is being rendered **outside the App Router context** or with a **different copy of the context** (e.g., duplicate Next/React instances).

---

## Verified: NOT the Issue (Checked via Investigation)

✅ **No duplicate Next/React versions** - Both apps use identical versions:
- `next@16.1.6`
- `react@19.2.3`
- `react-dom@19.2.3`

✅ **No Pages Router remnants** - No `pages/` directory found

✅ **No manual ReactDOM.createRoot** - No manual React tree creation outside Next

✅ **No wrong imports** - All using `next/navigation` (not `next/router`)

✅ **Root layouts are correct** - Both apps have proper `<html><body>` structure

---

## Potential Root Causes (Prioritized by ChatGPT's Analysis)

### 1. **Components Rendered Outside App Router Context** ⚠️ MOST LIKELY
**Issue:** Components using router hooks (`Sidebar`, `Topbar`) are being rendered in a context where the router provider isn't established.

**Current Structure:**
```
RootLayout (server)
  └─ BackofficeLayout (server)
      └─ MeGate (client)
          └─ Shell (client) ← renders immediately
              ├─ Sidebar (client) ← calls usePathname()
              └─ Topbar (client) ← calls usePathname()
```

**Problem:** `Shell`, `Sidebar`, and `Topbar` render synchronously, but the router context may not be available yet. This could be due to:
- SSR/hydration timing where client components hydrate before router context
- Route group layout (`(bo)`) mounting timing
- `MeGate` conditional rendering causing components to mount at unexpected times

**Evidence:**
- `AfterMount.tsx` exists with comment: "Use in layout to avoid 'invariant expected layout router to be mounted'"
- `AfterMount` is NOT imported or used in `backoffice/src/app/(bo)/layout.tsx`
- `Shell` directly renders `Sidebar` and `Topbar` which both call `usePathname()` immediately
- Error occurs intermittently (suggests timing/context issue, not structural)

**ChatGPT's Take:** `AfterMount` is a band-aid. If waiting 300ms "fixes" it, that's a hint that something about the render tree is causing the hook to run where the router provider isn't established yet (possibly HMR weirdness or hydration timing).

**Fix Options:**
1. **Temporary:** Wrap `Shell` with `AfterMount` component (band-aid, but works)
2. **Better:** Investigate why router context isn't available - check hydration timing, route group mounting, or HMR issues

---

### 2. **Server Component Rendering Client Components Too Early**
**Issue:** Server components in the layout tree may be rendering client components before the router context is available.

**Current Flow:**
- `RootLayout` is a server component (no "use client")
- `BackofficeLayout` is a server component (no "use client")
- `MeGate` is a client component ("use client")
- `Shell` is a client component ("use client")

**Problem:** Even though `MeGate` and `Shell` are client components, they're being rendered during SSR/hydration before the client-side router is ready.

**Evidence:**
- Root layout is server component
- Nested layout is server component
- Client components are nested inside but may hydrate before router mounts

**Fix:** Ensure client components that use router hooks are only rendered after mount.

---

### 2. **Synchronous Router Hook Calls** ✅ (But ChatGPT says this is normal)
**Issue:** `usePathname()` is called at the top level of component render.

**Location:**
- `Sidebar.tsx:21` - `const pathname = usePathname();` (called immediately)
- `Topbar.tsx:21` - `const pathname = usePathname();` (called immediately)

**ChatGPT's Take:** Calling `usePathname()` at the top of a client component is **totally normal**. Next expects that. If that throws, it's not because it's "too synchronous" — it's because there's **no matching router provider above it** (or it's the wrong provider instance).

**Evidence:**
- Both components call `usePathname()` unconditionally at component top level
- This is standard Next.js pattern - the issue is context availability, not hook timing

**Fix:** The hook calls are fine. The problem is ensuring the router provider context is available when these components render.

---

### 4. **Race Condition During Hydration**
**Issue:** During SSR → hydration transition, client components may execute router hooks before the router context is hydrated.

**Problem:** Next.js renders server HTML first, then hydrates client components. If client components call router hooks during hydration before the router context is available, the error occurs.

**Evidence:**
- Error likely occurs intermittently or on first load
- May be more common on slower connections/devices
- Components are client components but rendered from server layout

**Fix:** Use `AfterMount` or similar pattern to ensure hooks only run after hydration completes.

---

### 5. **Nested Route Group Layout Timing**
**Issue:** The `(bo)` route group layout may be mounting at a different time than expected.

**Structure:**
- `app/layout.tsx` - Root layout
- `app/(bo)/layout.tsx` - Route group layout

**Problem:** Route group layouts can have timing differences in when they mount relative to the root layout router.

**Evidence:**
- Using route groups `(bo)` for organization
- Layout hierarchy spans multiple layout levels

**Fix:** Ensure router-dependent components wait for the correct layout router to mount.

---

### 6. **MeGate Conditional Rendering Timing**
**Issue:** `MeGate` conditionally renders children based on auth state, which may affect when `Shell` mounts.

**Flow:**
- `MeGate` checks auth state (`loading` → `ok`/`unauth`/`forbidden`)
- Only renders `Shell` when `state.kind === "ok"`
- `Shell` renders immediately when condition becomes true

**Problem:** When `MeGate` transitions from `loading` to `ok`, it immediately renders `Shell`, which may happen before the router is ready.

**Evidence:**
- `MeGate` has async `useEffect` that fetches auth
- State transitions from `loading` → `ok` triggers immediate render of `Shell`
- No delay between auth success and `Shell` render

**Fix:** Add delay or use `AfterMount` wrapper inside `MeGate` before rendering children.

---

### 3. **Multiple Router Hook Calls** ❌ (ChatGPT says this isn't a thing)
**Issue:** Both `Sidebar` and `Topbar` call `usePathname()` in the same render cycle.

**ChatGPT's Take:** That's basically not a thing. Next's router context doesn't get "overwhelmed" because two components call `usePathname()`. Multiple concurrent calls are fine.

**Evidence:**
- `Shell` renders both `Sidebar` and `Topbar` simultaneously
- Both call `usePathname()` in parallel
- This is normal and expected behavior

**Fix:** Not an issue - multiple router hook calls are fine.

---

### 8. **Next.js Version-Specific Router Context Initialization**
**Issue:** Different Next.js versions may initialize the router context at different times.

**Problem:** The timing of when the layout router becomes available may vary by Next.js version.

**Evidence:**
- Error is version-dependent in some Next.js releases
- Router context initialization timing changed in recent versions

**Fix:** Check Next.js version and ensure compatibility with current patterns.

---

### 9. **Development vs Production Behavior Differences**
**Issue:** Error may only occur in development mode due to different hydration timing.

**Problem:** Development mode has stricter checks and different timing than production builds.

**Evidence:**
- Error may only appear in `npm run dev`
- Production builds may not show the error (but still have the issue)

**Fix:** Test in both environments; ensure fix works in both.

---

### 10. **Fast Refresh / HMR Interference**
**Issue:** Hot Module Replacement (HMR) during development may cause components to re-render before router is ready.

**Problem:** During HMR, components may re-mount before the router context is re-established.

**Evidence:**
- Error may appear after code changes/saves
- More common during active development

**Fix:** Ensure components handle re-mounting gracefully.

---

## ChatGPT's Recommended Investigation Order

### 1. **Check for Duplicate Next/React Instances** (VERY COMMON with pnpm + shared packages)
**Status:** ✅ VERIFIED - No duplicates found. Both apps use identical versions.

**Commands run:**
```bash
pnpm -r list next react react-dom  # Shows single versions
pnpm why next                     # No conflicts
pnpm why react                    # No conflicts  
pnpm why react-dom                # No conflicts
```

### 2. **Verify Components Using Router Hooks**
**Status:** ✅ VERIFIED - Components are in App Router context:
- `Sidebar.tsx` - Uses `usePathname()` ✅
- `Topbar.tsx` - Uses `usePathname()` ✅
- `Navbar.tsx` - Imports but doesn't use `usePathname()` (unused import)

### 3. **Check Root Layout Integrity**
**Status:** ✅ VERIFIED - Both layouts are correct:
- `backoffice/src/app/layout.tsx` - Proper `<html><body>` structure ✅
- `storefront/src/app/layout.tsx` - Proper `<html><body>` structure ✅

### 4. **Investigate Hydration/HMR Timing** (Most Likely Remaining Cause)
**Status:** ⚠️ NEEDS INVESTIGATION

Since duplicate packages are ruled out, the issue is likely:
- **Hydration timing** - Client components hydrating before router context
- **HMR weirdness** - Hot reload causing components to re-mount before router re-established
- **Route group timing** - `(bo)` route group layout mounting timing

**Next Steps:**
1. **Temporary fix:** Use `AfterMount` wrapper (band-aid, but works)
2. **Debug:** Add logging to see exactly when router hooks are called vs when router context is available
3. **Test:** Check if error only occurs in dev (HMR) or also in production builds
4. **Investigate:** Look for any patterns - does it happen on first load? After navigation? After HMR?

---

## Recommended Fix Priority (Revised)

### High Priority
1. **#1 - Components Rendered Outside Router Context** - Most likely remaining cause
   - Use `AfterMount` as temporary fix
   - Investigate hydration/HMR timing as root cause

### Medium Priority  
2. **#4 - Race Condition During Hydration** - Hydration timing issues
3. **#5 - Route Group Layout Timing** - `(bo)` route group specific
4. **#10 - HMR Interference** - Development-only (may be the actual trigger)

### Lower Priority (Ruled Out or Not Applicable)
- ~~#2 - Server Component Rendering~~ - Normal pattern, not the issue
- ~~#3 - Synchronous Hook Calls~~ - Normal pattern, not the issue  
- ~~#7 - Multiple Hook Calls~~ - Not an issue
- ~~#8 - Next.js Version~~ - Same version in both apps
- ~~#9 - Dev vs Prod~~ - Need to test, but likely dev-only (HMR)

---

## ChatGPT's Practical Testing Plan (Recommended Order)

### ✅ Already Verified
- **Both apps use `--webpack`** - Already avoiding Turbopack in dev mode
- **No parallel/intercepting routes** - No `@modal`, `@auth`, etc. found
- **Route groups are normal** - `(bo)` and `(public)` are standard route groups, not parallel routes

### 🔍 High-Priority Tests (Do These First)

#### Test 1: Prove if it's dev-only or real
**Run production builds to see if error persists:**

```bash
# Storefront
cd storefront
pnpm build
pnpm start

# Backoffice  
cd backoffice
pnpm build
pnpm start
```

**Expected outcomes:**
- ✅ **If error disappears in prod** → Dev/HMR/bundler behavior, not layout tree issue
- ❌ **If error still happens in prod** → Real context mismatch / render outside router tree

#### Test 2: Module Resolution Paths (Re-check duplicates)
**Even with same version numbers, check physical module locations:**

```bash
# Check Next.js resolution
cd backoffice && node -p "require.resolve('next/package.json')"
cd storefront && node -p "require.resolve('next/package.json')"

# Check React resolution  
cd backoffice && node -p "require.resolve('react/package.json')"
cd storefront && node -p "require.resolve('react/package.json')"
```

**Expected:** All should point to same physical location (or pnpm's shared store). If different paths → smoking gun for duplicate instances.

#### Test 3: Windows Drive/Path Test
**Your repo is on `D:\Dev\HI-Seas-Lures` - non-system drives can cause issues:**

**Try:**
1. Copy repo to `C:\dev\HI-Seas-Lures`
2. Reinstall deps: `pnpm install`
3. Run dev again

**Why:** Windows path handling + Next.js + pnpm can have issues with non-system drives (D:\, F:\, OneDrive-synced, etc.)

### 🛠️ If Tests Don't Reveal Root Cause

#### Temporary Fix: Improved ClientOnly Component
**Don't use 300ms timeout - use single tick instead:**

```tsx
"use client";
import * as React from "react";

export function ClientOnly({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return <>{children}</>;
}
```

**Usage:** Wrap only components that call router hooks (Sidebar/Topbar), not entire Shell.

#### Better Debugging: Error Boundaries
**Add error boundaries to capture when/where it happens:**

```tsx
"use client";
import React from "react";

export class RouterErrorBoundary extends React.Component<
  { name: string; children: React.ReactNode },
  { error: Error | null }
> {
  state = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error(`[RouterErrorBoundary:${this.props.name}]`, error, info);
    // Log: first load vs navigation vs HMR save
  }

  render() {
    if (this.state.error) return null; // or fallback UI
    return this.props.children;
  }
}
```

**Usage:**
```tsx
<RouterErrorBoundary name="Sidebar">
  <Sidebar />
</RouterErrorBoundary>
<RouterErrorBoundary name="Topbar">
  <Topbar />
</RouterErrorBoundary>
```

**This will show:** First load vs navigation vs HMR save → identifies the trigger.

---

## Recommended Action Plan

1. ✅ **Test production builds** - Does error occur in prod mode?
2. ✅ **Check module resolution paths** - Are Next/React pointing to same physical location?
3. ✅ **Test on C:\ drive** - Move repo from D:\ to C:\ and retry
4. ⚠️ **If still happening:** Add error boundaries + ClientOnly wrapper (single tick, not 300ms)
5. 🔍 **If prod works but dev fails:** Focus on HMR/webpack configuration issues

---

## Key Insights from ChatGPT

1. **Don't assume "hydration timing"** - Test prod mode first to prove if it's dev-only
2. **Windows drive matters** - D:\ vs C:\ can cause path resolution issues
3. **Module resolution > version numbers** - Same version ≠ same physical instance
4. **Error boundaries > logging hooks** - Hooks throw before logging; boundaries capture context
5. **Single tick > 300ms delay** - Use `useEffect` gate, not arbitrary timeout
