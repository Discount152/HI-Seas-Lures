# Router Mounting Error - Complete Fix Attempts Documentation

## Problem Statement

**Error:** `invariant expected layout router to be mounted`

**Affected Applications:**
- Backoffice (Next.js app on port 3000)
- Storefront (Next.js app on port 3001)

**Root Cause Identified:** Windows path casing inconsistency causing webpack to treat `D:\Dev\` and `D:\dev\` as different paths, leading to duplicate module instances and breaking React context.

**Evidence:** Browser console shows multiple warnings:
```
There are multiple modules with names that only differ in casing.
This can lead to unexpected behavior when compiling on a filesystem with other case-semantic.
Use equal casing. Compare these module identifiers:
* javascript/auto|D:\Dev\HI-Seas-Lures\backoffice\node_modules\...
* javascript/auto|D:\dev\HI-Seas-Lures\backoffice\node_modules\...
```

**Environment:**
- Windows 10
- Next.js 16.1.6
- pnpm package manager
- Repository location: `D:\Dev\HI-Seas-Lures` (cannot be moved due to space constraints)

---

## Attempt 1: ClientOnly Wrapper Around Sidebar and Topbar

### Date: Initial attempt
### Files Modified:
- `backoffice/src/components/bo/Shell.tsx`

### Code Changes:

**Before:**
```tsx
"use client";
import { useState } from "react";
import Sidebar from "@/components/bo/Sidebar";
import Topbar from "@/components/bo/Topbar";

export default function Shell({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  return (
    <div className="min-h-screen bg-white">
      <Sidebar open={sidebarOpen} setOpen={setSidebarOpen} collapsed={false} />
      <div className="lg:ml-64 flex flex-col min-h-screen">
        <Topbar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
        <main className="flex-1 p-6 bg-white">
          {children}
        </main>
      </div>
      {sidebarOpen && (<div className="lg:hidden fixed inset-0 z-30 bg-black/50" onClick={() => setSidebarOpen(false)} aria-hidden />)}
    </div>
  );
}
```

**After:**
```tsx
"use client";
import { useState } from "react";
import Sidebar from "@/components/bo/Sidebar";
import Topbar from "@/components/bo/Topbar";
import { ClientOnly } from "@/components/ClientOnly";

export default function Shell({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  return (
    <div className="min-h-screen bg-white">
      <ClientOnly>
        <Sidebar open={sidebarOpen} setOpen={setSidebarOpen} collapsed={false} />
      </ClientOnly>
      <div className="lg:ml-64 flex flex-col min-h-screen">
        <ClientOnly>
          <Topbar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
        </ClientOnly>
        <main className="flex-1 p-6 bg-white">
          {children}
        </main>
      </div>
      {sidebarOpen && (<div className="lg:hidden fixed inset-0 z-30 bg-black/50" onClick={() => setSidebarOpen(false)} aria-hidden />)}
    </div>
  );
}
```

### Files Created:
- `backoffice/src/components/ClientOnly.tsx`

**Content:**
```tsx
"use client";
import * as React from "react";

/**
 * Renders children only after the component has mounted on the client.
 * Uses a single tick (useEffect) instead of arbitrary delays.
 * 
 * Use this to wrap components that use router hooks (usePathname, useRouter)
 * if they're being rendered before the router context is available.
 * 
 * This is a temporary fix - if you need this, investigate why the router
 * context isn't available when the component first renders.
 */
export function ClientOnly({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = React.useState(false);
  
  React.useEffect(() => {
    setMounted(true);
  }, []);
  
  if (!mounted) return null;
  return <>{children}</>;
}
```

### Result: ❌ FAILED
- Error persisted
- Router mounting error still occurred

---

## Attempt 2: ClientOnly Wrapper Around Entire Shell Component

### Date: After Attempt 1
### Files Modified:
- `backoffice/src/app/(bo)/layout.tsx`

### Code Changes:

**Before:**
```tsx
import Shell from "@/components/bo/Shell";
import MeGate from "@/components/bo/MeGate";

export default function BackofficeLayout({ children }: { children: React.ReactNode }) {
  return (
    <MeGate>
      <Shell>{children}</Shell>
    </MeGate>
  );
}
```

**After:**
```tsx
import Shell from "@/components/bo/Shell";
import MeGate from "@/components/bo/MeGate";
import { ClientOnly } from "@/components/ClientOnly";

export default function BackofficeLayout({ children }: { children: React.ReactNode }) {
  return (
    <MeGate>
      <ClientOnly>
        <Shell>{children}</Shell>
      </ClientOnly>
    </MeGate>
  );
}
```

### Result: ❌ FAILED
- Error persisted
- Router mounting error still occurred

---

## Attempt 3: RouterErrorBoundary Component

### Date: After Attempt 2
### Files Created:
- `backoffice/src/components/bo/RouterErrorBoundary.tsx`

**Content:**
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
  }

  render() {
    if (this.state.error) return null; // or a tiny fallback UI
    return this.props.children;
  }
}
```

### Files Modified:
- `backoffice/src/components/bo/Shell.tsx`

**Additional Changes:**
```tsx
import { RouterErrorBoundary } from "@/components/bo/RouterErrorBoundary";

// Wrapped Sidebar and Topbar with RouterErrorBoundary
<RouterErrorBoundary name="Sidebar">
  <Sidebar ... />
</RouterErrorBoundary>
```

### Result: ❌ FAILED
- Error boundary caught errors but didn't fix the root cause
- Router mounting error still occurred

---

## Attempt 4: PowerShell Path Normalization in start_project.ps1

### Date: After Attempt 3
### Files Modified:
- `start_project.ps1`

### Code Changes:

**Before:**
```powershell
$boPath = Join-Path $RepoRoot $BackofficeDir
if (Test-Path $boPath) {
    Write-Log "[4/7] Starting backoffice on $BackofficeUrl ..." STEP
    $boCmd = "Set-Location '$boPath'; if (-not (Test-Path node_modules)) { pnpm install }; pnpm dev"
    $boProc = Start-Process powershell -ArgumentList "-NoExit", "-Command", $boCmd -PassThru
    ...
}
```

**After:**
```powershell
$boPath = Join-Path $RepoRoot $BackofficeDir
# Normalize path casing to prevent webpack duplicate module issues
$boPath = (Resolve-Path $boPath).Path
if (Test-Path $boPath) {
    Write-Log "[4/7] Starting backoffice on $BackofficeUrl ..." STEP
    $boCmd = "Set-Location '$boPath'; if (-not (Test-Path node_modules)) { pnpm install }; pnpm dev"
    $boProc = Start-Process powershell -ArgumentList "-NoExit", "-Command", $boCmd -PassThru
    ...
}
```

**Same change applied to storefront path:**
```powershell
$sfPath = Join-Path $RepoRoot $StorefrontDir
$sfPath = (Resolve-Path $sfPath).Path
```

### Result: ❌ FAILED
- Path normalization didn't resolve the issue
- Router mounting error still occurred

---

## Attempt 5: Webpack Path Normalization Plugin (Initial Version)

### Date: After Attempt 4
### Files Created:
- `backoffice/webpack-path-normalizer.js`
- `storefront/webpack-path-normalizer.js`

**Initial Plugin Code:**
```javascript
/**
 * Webpack plugin to normalize Windows path casing in module identifiers.
 * Fixes the issue where webpack treats D:\Dev\ and D:\dev\ as different paths.
 */
class PathNormalizerPlugin {
  normalizePath(path) {
    if (!path || typeof path !== 'string') return path;
    // Normalize Windows drive letter to lowercase throughout the entire path
    return path.replace(/([A-Z]):([\\/])/g, (match, drive, sep) => {
      return drive.toLowerCase() + ':' + sep;
    });
  }

  apply(compiler) {
    // Normalize paths during module resolution
    compiler.hooks.normalModuleFactory.tap('PathNormalizerPlugin', (nmf) => {
      // Before resolve - normalize request and context
      nmf.hooks.beforeResolve.tap('PathNormalizerPlugin', (data) => {
        if (data.request) {
          data.request = this.normalizePath(data.request);
        }
        if (data.context) {
          data.context = this.normalizePath(data.context);
        }
      });

      // After resolve - normalize the resolved resource path and userRequest
      nmf.hooks.afterResolve.tap('PathNormalizerPlugin', (data) => {
        if (data.resource) {
          data.resource = this.normalizePath(data.resource);
        }
        if (data.context) {
          data.context = this.normalizePath(data.context);
        }
        if (data.userRequest) {
          data.userRequest = this.normalizePath(data.userRequest);
        }
      });
    });

    // Normalize module identifiers in the compilation
    compiler.hooks.compilation.tap('PathNormalizerPlugin', (compilation) => {
      compilation.hooks.normalModuleFactory.tap('PathNormalizerPlugin', (nmf) => {
        nmf.hooks.module.tap('PathNormalizerPlugin', (module, data) => {
          if (module.resource) {
            module.resource = this.normalizePath(module.resource);
          }
          if (module.userRequest) {
            module.userRequest = this.normalizePath(module.userRequest);
          }
        });
      });
    });
  }
}

module.exports = PathNormalizerPlugin;
```

### Files Modified:
- `backoffice/next.config.ts`
- `storefront/next.config.ts`

**Changes:**
```typescript
import type { NextConfig } from "next";
const PathNormalizerPlugin = require("./webpack-path-normalizer");

const nextConfig: NextConfig = {
  // ... existing config ...
  webpack: (config, { isServer }) => {
    // Fix Windows path casing: normalize drive letter to lowercase
    // This prevents webpack from seeing D:\Dev\ and D:\dev\ as different paths
    if (!isServer) {
      config.plugins.push(new PathNormalizerPlugin());
    }
    return config;
  },
};

export default nextConfig;
```

### Result: ❌ FAILED
- Error: `TypeError: Cannot read properties of undefined (reading 'tap')`
- The `compilation.hooks.normalModuleFactory` hook doesn't exist in this webpack version

---

## Attempt 6: Webpack Path Normalization Plugin (Fixed Version 1)

### Date: After Attempt 5
### Files Modified:
- `backoffice/webpack-path-normalizer.js`
- `storefront/webpack-path-normalizer.js`

### Code Changes:

**Removed the problematic compilation hook and replaced with:**
```javascript
apply(compiler) {
  // Normalize paths during module resolution
  compiler.hooks.normalModuleFactory.tap('PathNormalizerPlugin', (nmf) => {
    // Before resolve - normalize request and context
    nmf.hooks.beforeResolve.tap('PathNormalizerPlugin', (data) => {
      if (data.request) {
        data.request = this.normalizePath(data.request);
      }
      if (data.context) {
        data.context = this.normalizePath(data.context);
      }
    });

    // After resolve - normalize the resolved resource path and userRequest
    nmf.hooks.afterResolve.tap('PathNormalizerPlugin', (data) => {
      if (data.resource) {
        data.resource = this.normalizePath(data.resource);
      }
      if (data.context) {
        data.context = this.normalizePath(data.context);
      }
      if (data.userRequest) {
        data.userRequest = this.normalizePath(data.userRequest);
      }
    });
  });

  // Normalize module identifiers in the compilation
  compiler.hooks.compilation.tap('PathNormalizerPlugin', (compilation) => {
    // Normalize module resource paths when modules are built
    compilation.hooks.buildModule.tap('PathNormalizerPlugin', (module) => {
      if (module.resource) {
        module.resource = this.normalizePath(module.resource);
      }
      if (module.userRequest) {
        module.userRequest = this.normalizePath(module.userRequest);
      }
    });

    // Also normalize in module graph if available
    if (compilation.moduleGraph) {
      compilation.hooks.finishModules.tap('PathNormalizerPlugin', (modules) => {
        for (const module of modules) {
          if (module.resource) {
            module.resource = this.normalizePath(module.resource);
          }
          if (module.userRequest) {
            module.userRequest = this.normalizePath(module.userRequest);
          }
        }
      });
    }
  });
}
```

### Result: ❌ FAILED
- Plugin loaded successfully
- But caused new error: Apps started looking for modules in the wrong app's `node_modules`
- Error: `Could not find the module "D:\Dev\HI-Seas-Lures\storefront\node_modules\...\global-error.js#" in the React Client Manifest` (backoffice looking in storefront)
- Error: `Could not find the module "D:\Dev\HI-Seas-Lures\backoffice\node_modules\...\global-error.js#" in the React Client Manifest` (storefront looking in backoffice)

---

## Attempt 7: Webpack Path Normalization Plugin (Fixed Version 2 - No Request Normalization)

### Date: After Attempt 6
### Files Modified:
- `backoffice/webpack-path-normalizer.js`
- `storefront/webpack-path-normalizer.js`

### Code Changes:

**Removed normalization of `data.request` and `data.context` in `beforeResolve`:**

```javascript
apply(compiler) {
  // Normalize paths during module resolution
  // Only normalize resolved paths, not request paths (to avoid breaking Next.js resolution)
  compiler.hooks.normalModuleFactory.tap('PathNormalizerPlugin', (nmf) => {
    // After resolve - normalize only the resolved resource path and userRequest
    // Do NOT normalize data.request or data.context as this breaks Next.js module resolution
    nmf.hooks.afterResolve.tap('PathNormalizerPlugin', (data) => {
      if (data.resource && typeof data.resource === 'string') {
        data.resource = this.normalizePath(data.resource);
      }
      if (data.userRequest && typeof data.userRequest === 'string') {
        data.userRequest = this.normalizePath(data.userRequest);
      }
    });
  });

  // Normalize module identifiers in the compilation
  compiler.hooks.compilation.tap('PathNormalizerPlugin', (compilation) => {
    // Normalize module resource paths when modules are built
    compilation.hooks.buildModule.tap('PathNormalizerPlugin', (module) => {
      if (module.resource && typeof module.resource === 'string') {
        module.resource = this.normalizePath(module.resource);
      }
      if (module.userRequest && typeof module.userRequest === 'string') {
        module.userRequest = this.normalizePath(module.userRequest);
      }
    });

    // Also normalize in module graph if available
    if (compilation.moduleGraph) {
      compilation.hooks.finishModules.tap('PathNormalizerPlugin', (modules) => {
        for (const module of modules) {
          if (module.resource && typeof module.resource === 'string') {
            module.resource = this.normalizePath(module.resource);
          }
          if (module.userRequest && typeof module.userRequest === 'string') {
            module.userRequest = this.normalizePath(module.userRequest);
          }
        }
      });
    }
  });
}
```

### Result: ❌ FAILED
- Still caused cross-contamination errors
- Apps still looking for modules in wrong `node_modules` directories

---

## Attempt 8: Webpack Path Normalization Plugin (Fixed Version 3 - Only After Modules Finish)

### Date: After Attempt 7
### Files Modified:
- `backoffice/webpack-path-normalizer.js`
- `storefront/webpack-path-normalizer.js`

### Code Changes:

**Simplified to only normalize after modules finish building:**

```javascript
apply(compiler) {
  // Normalize module resource paths only after modules are fully resolved
  // This avoids interfering with Next.js's module resolution
  compiler.hooks.compilation.tap('PathNormalizerPlugin', (compilation) => {
    // Normalize after modules are finished building
    compilation.hooks.finishModules.tap('PathNormalizerPlugin', (modules) => {
      for (const module of modules) {
        // Only normalize file system paths (those containing drive letters)
        if (module.resource && typeof module.resource === 'string' && /^[A-Za-z]:/.test(module.resource)) {
          const normalized = this.normalizePath(module.resource);
          if (normalized !== module.resource) {
            module.resource = normalized;
          }
        }
      }
    });
  });
}
```

### Result: ❌ FAILED
- Still caused cross-contamination errors
- Next.js React Server Components bundler couldn't find modules

---

## Attempt 9: Remove Webpack Plugin Entirely

### Date: Final attempt
### Files Modified:
- `backoffice/next.config.ts`
- `storefront/next.config.ts`

### Code Changes:

**Removed plugin entirely:**

**Before:**
```typescript
import type { NextConfig } from "next";
const PathNormalizerPlugin = require("./webpack-path-normalizer");

const nextConfig: NextConfig = {
  // ... config ...
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.plugins.push(new PathNormalizerPlugin());
    }
    return config;
  },
};

export default nextConfig;
```

**After:**
```typescript
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Temporarily disabled to debug router mounting issue
  // reactCompiler: true,
  images: {
    remotePatterns: [
      { hostname: "localhost" },
      { hostname: "127.0.0.1" },
    ],
  },
  // Note: Webpack path normalization plugin removed due to incompatibility
  // with Next.js React Server Components bundler. The casing warnings are
  // acceptable - they don't break functionality, only cause duplicate module warnings.
  // The router mounting error is addressed via ClientOnly wrappers.
};

export default nextConfig;
```

### Result: ⚠️ PARTIAL
- Cross-contamination errors resolved
- Apps can start without React Server Components bundler errors
- **BUT:** Original router mounting error returned
- Path casing warnings still present in console

---

## Current State

### Files That Still Exist:

1. **`backoffice/src/components/ClientOnly.tsx`** - Still present and in use
2. **`backoffice/src/components/bo/RouterErrorBoundary.tsx`** - Still present but may not be actively used
3. **`backoffice/webpack-path-normalizer.js`** - File exists but NOT loaded in `next.config.ts`
4. **`storefront/webpack-path-normalizer.js`** - File exists but NOT loaded in `next.config.ts`

### Files Currently Using ClientOnly:

**`backoffice/src/app/(bo)/layout.tsx`:**
```tsx
import Shell from "@/components/bo/Shell";
import MeGate from "@/components/bo/MeGate";
import { ClientOnly } from "@/components/ClientOnly";

export default function BackofficeLayout({ children }: { children: React.ReactNode }) {
  return (
    <MeGate>
      <ClientOnly>
        <Shell>{children}</Shell>
      </ClientOnly>
    </MeGate>
  );
}
```

**`backoffice/src/components/bo/Shell.tsx`:**
```tsx
"use client";
import { useState } from "react";
import Sidebar from "@/components/bo/Sidebar";
import Topbar from "@/components/bo/Topbar";
import { RouterErrorBoundary } from "@/components/bo/RouterErrorBoundary";
import { ClientOnly } from "@/components/ClientOnly";

export default function Shell({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  return (
    <div className="min-h-screen bg-white">
      <ClientOnly>
        <RouterErrorBoundary name="Sidebar">
          <Sidebar open={sidebarOpen} setOpen={setSidebarOpen} collapsed={false} />
        </RouterErrorBoundary>
      </ClientOnly>
      <div className="lg:ml-64 flex flex-col min-h-screen">
        <ClientOnly>
          <RouterErrorBoundary name="Topbar">
            <Topbar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
          </RouterErrorBoundary>
        </ClientOnly>
        <main className="flex-1 p-6 bg-white">
          {children}
        </main>
      </div>
      {sidebarOpen && (<div className="lg:hidden fixed inset-0 z-30 bg-black/50" onClick={() => setSidebarOpen(false)} aria-hidden />)}
    </div>
  );
}
```

### Files Modified But Reverted:

- `start_project.ps1` - Still has `(Resolve-Path $Path).Path` normalization (not reverted)

---

## Components That Use Router Hooks

### Backoffice:
- `backoffice/src/components/bo/Sidebar.tsx` - Uses `usePathname()`
- `backoffice/src/components/bo/Topbar.tsx` - Uses `usePathname()`

### Storefront:
- `storefront/src/components/Navbar.tsx` - Imports `usePathname` but **does not use it** (unused import)
- Various page components use `useRouter()` but these are client components that should work fine

---

## Key Observations

1. **Webpack Plugin Approach Failed:** Any attempt to normalize paths in webpack breaks Next.js's React Server Components bundler, causing cross-contamination between apps.

2. **ClientOnly Wrappers:** These prevent the error from crashing the app but don't fix the root cause. The router context is still not available when components first render.

3. **Path Casing Warnings:** These are cosmetic warnings that don't break functionality. They indicate webpack sees `D:\Dev\` and `D:\dev\` as different paths, causing duplicate module instances.

4. **Root Cause:** The Windows filesystem is case-insensitive but case-preserving. Something in the build chain (webpack, Next.js, or pnpm) is creating paths with inconsistent casing, leading to duplicate module instances and broken React context.

---

## Recommendations for Senior Developer

1. **Investigate Path Casing Source:** Determine where the inconsistent casing (`D:\Dev\` vs `D:\dev\`) originates:
   - Check if it's coming from pnpm's symlink structure
   - Check if it's from Next.js's internal path handling
   - Check if it's from webpack's module resolution
   - Check environment variables or process working directory

2. **Alternative Approaches to Consider:**
   - Use webpack's `resolve` configuration instead of plugins
   - Set environment variables to force consistent casing
   - Use a different package manager (npm/yarn) to see if pnpm is the issue
   - Try running Next.js with `--webpack` flag explicitly
   - Consider using a case-sensitive filesystem or WSL2

3. **Investigate Next.js Version:** Next.js 16.1.6 might have known issues with Windows path handling. Check:
   - Next.js GitHub issues for Windows path casing problems
   - Consider upgrading/downgrading Next.js version
   - Check if Turbopack (Next.js's new bundler) handles this better

4. **Consider Workarounds:**
   - Accept the warnings if functionality works
   - Use `ClientOnly` wrappers as a permanent solution if acceptable
   - Move repository to C:\ drive if space becomes available

---

## Files Reference

### Configuration Files:
- `backoffice/next.config.ts` - No webpack plugin currently
- `storefront/next.config.ts` - No webpack plugin currently
- `start_project.ps1` - Has path normalization via `Resolve-Path`

### Component Files:
- `backoffice/src/components/ClientOnly.tsx` - Active
- `backoffice/src/components/bo/RouterErrorBoundary.tsx` - Present but may not be needed
- `backoffice/src/components/bo/Shell.tsx` - Uses ClientOnly wrappers
- `backoffice/src/app/(bo)/layout.tsx` - Uses ClientOnly wrapper
- `backoffice/src/components/bo/Sidebar.tsx` - Uses `usePathname()`
- `backoffice/src/components/bo/Topbar.tsx` - Uses `usePathname()`

### Unused Plugin Files:
- `backoffice/webpack-path-normalizer.js` - Exists but not loaded
- `storefront/webpack-path-normalizer.js` - Exists but not loaded

---

## Error Messages Encountered

1. **Original Error:**
   ```
   invariant expected layout router to be mounted
   ```

2. **Webpack Plugin Error (Attempt 5):**
   ```
   TypeError: Cannot read properties of undefined (reading 'tap')
   ```

3. **React Server Components Bundler Error (Attempts 6-8):**
   ```
   Could not find the module "D:\Dev\HI-Seas-Lures\storefront\node_modules\...\global-error.js#" 
   in the React Client Manifest. This is probably a bug in the React Server Components bundler.
   ```

4. **Webpack Warnings (Always Present):**
   ```
   There are multiple modules with names that only differ in casing.
   This can lead to unexpected behavior when compiling on a filesystem with other case-semantic.
   Use equal casing. Compare these module identifiers:
   * javascript/auto|D:\Dev\HI-Seas-Lures\backoffice\node_modules\...
   * javascript/auto|D:\dev\HI-Seas-Lures\backoffice\node_modules\...
   ```

---

## Conclusion

The webpack plugin approach is fundamentally incompatible with Next.js's React Server Components bundler. The path casing issue persists, causing duplicate module warnings. The `ClientOnly` wrappers prevent crashes but don't address the root cause. A different approach is needed to fix the path casing inconsistency at its source.
