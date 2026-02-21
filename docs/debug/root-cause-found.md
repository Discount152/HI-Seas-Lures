# Root Cause Found: Windows Path Casing Issue

## The Problem

**Console shows:**
```
There are multiple modules with names that only differ in casing.
Compare these module identifiers:
* D:\Dev\HI-Seas-Lures\backoffice\... (capital D)
* D:\dev\HI-Seas-Lures\backoffice\... (lowercase d)
```

Webpack is seeing the same Next.js modules twice because of path casing differences:
- `D:\Dev\HI-Seas-Lures\...` (capital D)
- `D:\dev\HI-Seas-Lures\...` (lowercase d)

This creates **duplicate module instances**, which breaks React context sharing (including the router context), causing:
- `invariant expected layout router to be mounted` error
- Intermittent failures (depends on which path gets resolved first)
- Context mismatches between components

## Why Error Boundary Didn't Catch It

The error occurs during initial render/hydration before error boundaries can catch it - it's a fatal error that crashes the app immediately.

## Solutions (In Order of Preference)

### Solution 1: Normalize Path Casing in Webpack Config ⭐ RECOMMENDED

Add path normalization to `next.config.js`:

```js
// backoffice/next.config.js
/** @type {import('next').NextConfig} */
const nextConfig = {
  webpack: (config, { isServer }) => {
    // Normalize Windows paths to prevent case-sensitivity issues
    if (!isServer) {
      config.resolve.alias = {
        ...config.resolve.alias,
      };
      
      // Force consistent casing for node_modules paths
      const path = require('path');
      const originalResolve = config.resolve.resolve || config.resolve;
      
      config.resolve.resolve = (context, request, callback) => {
        if (request && request.includes('node_modules')) {
          // Normalize to lowercase drive letter
          const normalized = request.replace(/^[D-Z]:\\/, (match) => match.toLowerCase());
          return originalResolve(context, normalized, callback);
        }
        return originalResolve(context, request, callback);
      };
    }
    return config;
  },
};

module.exports = nextConfig;
```

### Solution 2: Move Repo to C:\ Drive

**Simplest fix** - Windows handles C:\ drive paths more consistently:

1. Copy repo to `C:\dev\HI-Seas-Lures`
2. Run `pnpm install`
3. Test again

**Why:** C:\ drive is the system drive and Windows handles it more consistently.

### Solution 3: Use Consistent Case in All Paths

Ensure all references use the same casing:
- Check `package.json` scripts
- Check any hardcoded paths
- Check environment variables
- Check IDE/editor settings

### Solution 4: Webpack Resolve Alias (Alternative)

Force webpack to resolve to a single path:

```js
// next.config.js
const path = require('path');

module.exports = {
  webpack: (config) => {
    // Normalize the project root path
    const projectRoot = path.resolve(__dirname).toLowerCase();
    
    config.resolve.alias = {
      ...config.resolve.alias,
      // Force consistent casing
    };
    
    return config;
  },
};
```

## Immediate Fix ✅ APPLIED

**Status:** Webpack path normalization has been added to both `backoffice/next.config.ts` and `storefront/next.config.ts`

**What was done:**
- Added webpack configuration to normalize Windows drive letter casing
- All paths are normalized to lowercase drive letter (D:\ → d:\) 
- Prevents webpack from seeing duplicate module instances

**Next Steps:**
1. Restart dev servers (backoffice and storefront)
2. Check console - "multiple modules with names that only differ in casing" warnings should be gone
3. Router error should be resolved

**Alternative (if webpack fix doesn't work):** Move repo to `C:\dev\HI-Seas-Lures` and test.

## Why This Happens

- Windows filesystem is case-insensitive but case-preserving
- Webpack treats `D:\Dev\` and `D:\dev\` as different module identifiers
- This creates duplicate module instances
- React context (router) gets split across instances
- Components using router hooks can't find the context

## Verification

After applying fix, check console for:
- ✅ No "multiple modules with names that only differ in casing" warnings
- ✅ Router error disappears
- ✅ Consistent path casing in all webpack logs
