# Path Casing Issue - Workaround Applied

## Problem
Webpack sees duplicate modules due to path casing differences:
- `D:\Dev\HI-Seas-Lures\...` (capital D)
- `D:\dev\HI-Seas-Lures\...` (lowercase d)

This breaks React context (router context), causing `invariant expected layout router to be mounted` error.

## Workaround Applied ✅

**Status:** Applied `ClientOnly` wrapper to `Sidebar` and `Topbar` components in `Shell.tsx`

**What it does:**
- Prevents components from rendering until after mount (single tick delay)
- Allows router context to be fully initialized before components using `usePathname()` render
- Prevents the crash while we work on a permanent fix

**Files modified:**
- `backoffice/src/components/bo/Shell.tsx` - Wrapped Sidebar and Topbar with ClientOnly

## Why This Works

The `ClientOnly` component uses `useEffect` to delay rendering until after the first render cycle. This gives Next.js time to:
1. Complete hydration
2. Mount the layout router context
3. Make router hooks available

By the time `Sidebar` and `Topbar` render, the router context is ready.

## Permanent Fix Needed

The root cause is still the path casing issue. To fix permanently:

### Option 1: Ensure Consistent Working Directory
Make sure you always start the dev server from the same directory with consistent casing:
```powershell
# Always use this exact path
cd D:\Dev\HI-Seas-Lures\backoffice
pnpm dev
```

### Option 2: Use Environment Variable
Set a consistent path in your dev scripts:
```json
{
  "scripts": {
    "dev": "set NEXT_PROJECT_ROOT=d:\\Dev\\HI-Seas-Lures\\backoffice && next dev --webpack"
  }
}
```

### Option 3: Check Terminal/PowerShell Settings
Some terminals normalize paths differently. Try:
- Using Command Prompt instead of PowerShell
- Checking PowerShell's `$PWD` casing
- Using `cd` with exact casing

### Option 4: Webpack Configuration (Future)
Once we can test safely, we can add webpack configuration to normalize paths, but this requires careful testing to avoid breaking the build.

## Testing

After restarting dev servers:
1. ✅ Apps should load without crashing
2. ✅ Router error should be gone (workaround prevents crash)
3. ⚠️ Console may still show casing warnings (but won't crash)
4. ✅ Navigation should work normally

## Next Steps

1. **Verify workaround works** - Apps should load now
2. **Investigate path casing source** - Check where `D:\dev\` vs `D:\Dev\` comes from
3. **Find permanent fix** - Once stable, work on webpack config or path normalization
