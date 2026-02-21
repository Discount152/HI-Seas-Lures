# Router Error Fix Implementation Guide

## Fix Strategy: Canonical Path via SUBST (Option 1 - Preferred)

### Step 1: Create SUBST Drive Mapping

Create a PowerShell script to set up the canonical drive:

```powershell
# setup-canonical-path.ps1
# Run this once per Windows session (or add to startup)

$RepoPath = "D:\Dev"
$CanonicalDrive = "X:"

# Remove existing mapping if it exists
subst $CanonicalDrive /D 2>$null

# Create new mapping
subst $CanonicalDrive $RepoPath

Write-Host "Canonical path created: $CanonicalDrive -> $RepoPath" -ForegroundColor Green
Write-Host "Use $CanonicalDrive\HI-Seas-Lures for all operations" -ForegroundColor Yellow
```

### Step 2: Update start_project.ps1

Modify `start_project.ps1` to detect and use canonical path:

```powershell
# At the top of start_project.ps1, after $RepoRoot definition:

# Check for canonical SUBST drive
$CanonicalDrive = "X:"
$CanonicalPath = "$CanonicalDrive\HI-Seas-Lures"

if (Test-Path $CanonicalPath) {
    Write-Log "Using canonical path: $CanonicalPath" STEP
    $RepoRoot = $CanonicalPath
} else {
    # Fallback to original path, but normalize casing
    $RepoRoot = (Resolve-Path $RepoRoot).Path
    Write-Log "Canonical path not found, using: $RepoRoot" STEP
    Write-Log "Consider running: subst X: D:\Dev" STEP
}
```

### Step 3: Update Cursor/VSCode Workspace

1. Close Cursor/VSCode
2. Open workspace from `X:\HI-Seas-Lures` instead of `D:\Dev\HI-Seas-Lures`
3. Update workspace settings if needed

### Step 4: Clear Build Caches

After switching to canonical path:

```powershell
# Clear Next.js caches
Remove-Item -Recurse -Force D:\Dev\HI-Seas-Lures\backoffice\.next -ErrorAction SilentlyContinue
Remove-Item -Recurse -Force D:\Dev\HI-Seas-Lures\storefront\.next -ErrorAction SilentlyContinue

# Clear pnpm store cache (optional, but recommended)
pnpm store prune
```

---

## Fix Strategy: Webpack Resolve Alias (Option 2 - Fallback)

If SUBST doesn't work or isn't feasible, use webpack resolve aliases to force single module instances.

### Implementation

Update `next.config.ts` for both apps:

```typescript
import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  // ... existing config ...
  
  webpack: (config, { isServer }) => {
    if (!isServer) {
      // Force single React/Next instance via absolute path resolution
      // This prevents webpack from creating duplicate instances due to path casing
      try {
        const reactPath = require.resolve('react/package.json');
        const reactDomPath = require.resolve('react-dom/package.json');
        const nextPath = require.resolve('next/package.json');
        
        // Normalize paths to lowercase drive letter to ensure consistency
        const normalizePath = (p: string) => {
          return p.replace(/^([A-Z]):/, (_, drive) => drive.toLowerCase() + ':');
        };
        
        config.resolve.alias = {
          ...config.resolve.alias,
          'react': path.dirname(normalizePath(reactPath)),
          'react-dom': path.dirname(normalizePath(reactDomPath)),
          'next': path.dirname(normalizePath(nextPath)),
        };
      } catch (err) {
        console.warn('Failed to set webpack aliases:', err);
      }
    }
    return config;
  },
};

export default nextConfig;
```

**⚠️ Important:** Test thoroughly with React Server Components. This approach is safer than path rewriting but may still interfere with Next.js internals.

---

## Verification Steps

After implementing either fix:

1. **Clear caches:**
   ```powershell
   Remove-Item -Recurse -Force backoffice\.next,storefront\.next -ErrorAction SilentlyContinue
   ```

2. **Start dev servers:**
   ```powershell
   # Using canonical path
   cd X:\HI-Seas-Lures\backoffice
   pnpm dev
   ```

3. **Check browser console:**
   - No casing warnings should appear
   - Router invariant should not occur

4. **Test navigation:**
   - Navigate between pages
   - Trigger HMR by saving a file
   - Verify router hooks work correctly

---

## Rollback Plan

If the fix causes issues:

1. **SUBST approach:**
   ```powershell
   subst X: /D
   # Revert start_project.ps1 changes
   ```

2. **Webpack alias approach:**
   - Remove `webpack` function from `next.config.ts`
   - Restore original config

---

## Long-term Solution

Consider one of these permanent fixes:

1. **Move repository to C:\ drive** (if space becomes available)
2. **Use WSL2** for development (Linux paths are case-sensitive, avoiding the issue)
3. **Enable per-directory case sensitivity** on the repo folder:
   ```powershell
   fsutil file setCaseSensitiveInfo D:\Dev\HI-Seas-Lures enable
   ```
   ⚠️ Test thoroughly - some tools may break
