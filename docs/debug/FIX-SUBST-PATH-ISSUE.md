# Fix: SUBST Drive Path Mismatch Issue

## Problem
When running Next.js apps from a SUBST drive (`X:\HI-Seas-Lures`), webpack tries to resolve modules using the original path (`D:\Dev\HI-Seas-Lures`), causing module resolution failures:

```
Module not found: Error: Can't resolve './D:/Dev/HI-Seas-Lures/backoffice/node_modules/...' in 'X:\HI-Seas-Lures\backoffice'
```

## Root Cause
- Next.js/webpack stores module paths internally using the original `D:\Dev\` path
- When running from `X:\`, there's a path mismatch
- The webpack alias fix only applied to client-side (`if (!isServer)`), but server-side also needs it

## Solution Applied

### 1. Updated webpack configs (both apps)
- Removed `if (!isServer)` condition
- Now applies path normalization to both client AND server-side webpack builds
- This ensures consistent module resolution regardless of SUBST usage

### 2. Updated start_project.ps1
- Removed SUBST drive detection logic
- Always uses the actual repo path (`D:\Dev\HI-Seas-Lures`)
- The webpack alias fix handles path casing issues without needing SUBST

## Steps to Fix Current Issue

### Step 1: Remove SUBST drive (if active)
```powershell
subst X: /D
```

### Step 2: Clear Next.js caches
```powershell
cd D:\Dev\HI-Seas-Lures

# Clear backoffice cache
Remove-Item -Recurse -Force backoffice\.next -ErrorAction SilentlyContinue

# Clear storefront cache
Remove-Item -Recurse -Force storefront\.next -ErrorAction SilentlyContinue
```

### Step 3: Stop all servers
- Close all terminal windows running Django, backoffice, and storefront
- Or use `.\stop_project.ps1` if available

### Step 4: Restart from D:\Dev\HI-Seas-Lures
```powershell
cd D:\Dev\HI-Seas-Lures
.\start_project.ps1
```

## Why This Works
- The webpack alias fix normalizes paths to lowercase drive letters (`d:\dev\`)
- This ensures consistent module resolution regardless of how the path is referenced
- No need for SUBST - the fix handles path casing at the webpack level

## Verification
After restarting, check:
1. ✅ No "Module not found" errors in Next.js terminals
2. ✅ No "ENOENT" errors for `.next/dev/fallback-build-manifest.json`
3. ✅ Both apps load without "Internal Server Error"
4. ✅ No path casing warnings in webpack output
