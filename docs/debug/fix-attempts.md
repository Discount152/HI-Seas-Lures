# Fix Attempts for Path Casing Issue

## Current Status
- ✅ Wrapped Shell in ClientOnly at layout level
- ✅ Added webpack config to normalize paths
- ⚠️ Still getting router error

## If Current Fix Doesn't Work

### Option 1: Clear Next.js Cache
The `.next` folder might have cached modules with wrong casing:

```powershell
# In backoffice directory
Remove-Item -Recurse -Force .next
pnpm dev

# In storefront directory  
Remove-Item -Recurse -Force .next
pnpm dev
```

### Option 2: Check How Dev Server Starts
The issue might be in `start_project.ps1` - check if it's using consistent casing:

```powershell
# Check line 304 in start_project.ps1
$boCmd = "Set-Location '$boPath'; if (-not (Test-Path node_modules)) { pnpm install }; pnpm dev"
```

Make sure `$boPath` uses consistent casing.

### Option 3: Set Environment Variable
Try setting NEXT_PROJECT_ROOT before starting:

```powershell
$env:NEXT_PROJECT_ROOT = "d:\Dev\HI-Seas-Lures\backoffice"
cd backoffice
pnpm dev
```

### Option 4: Use npm instead of pnpm temporarily
pnpm's symlink structure might be causing path resolution issues:

```powershell
# In backoffice
npm install
npm run dev
```

### Option 5: Check PowerShell Execution Policy
Some PowerShell settings might affect path resolution:

```powershell
Get-ExecutionPolicy
# If Restricted, try:
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

## Root Cause
Webpack sees:
- `D:\Dev\HI-Seas-Lures\...` (from some source)
- `D:\dev\HI-Seas-Lures\...` (from another source)

This creates duplicate module instances, breaking React context.

## Next Steps
1. Try clearing .next cache
2. Check start_project.ps1 for path casing
3. Try environment variable approach
4. If all else fails, we may need to investigate webpack's internal path resolution
