# SUBST Module Resolution Issue

## Problem

When using SUBST drive (`X:\`), Next.js/webpack is still trying to resolve modules using the original `D:\Dev\` path, causing:

```
Module not found: Error: Can't resolve './D:/Dev/HI-Seas-Lures/backoffice/node_modules/...'
```

## Root Cause

Webpack/Next.js may have cached module paths or be resolving paths before SUBST is applied. The module resolution system sees both:
- Current working directory: `X:\HI-Seas-Lures\backoffice`
- Module paths: `D:\Dev\HI-Seas-Lures\backoffice\node_modules\...`

This creates a path mismatch.

## Solutions

### Option 1: Clear All Caches and Restart

```powershell
# Stop the dev server (Ctrl+C)

# Clear Next.js cache
cd X:\HI-Seas-Lures\backoffice
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue

# Clear node_modules/.cache if it exists
Remove-Item -Recurse -Force node_modules\.cache -ErrorAction SilentlyContinue

# Clear pnpm store cache (optional)
# pnpm store prune

# Restart dev server
pnpm dev
```

### Option 2: Use Webpack Resolve Alias (More Reliable)

If SUBST doesn't work due to module resolution issues, use webpack resolve aliases instead. See `router-error-fix-implementation.md` for Option 2.

### Option 3: Ensure SUBST is Created Before Any Node Operations

Make sure SUBST drive exists BEFORE:
- Opening the project in Cursor/VSCode
- Running any pnpm/node commands
- Starting the dev server

---

## Test Results

**SUBST Test:** ⚠️ Partial - Path casing fixed, but module resolution issues

**Next Steps:**
1. Try Option 1 (clear caches)
2. If that doesn't work, implement Option 2 (webpack alias)
3. Option 2 is more reliable as it doesn't depend on drive mapping
