# Router Mounting Error - Comprehensive Diagnostic Script
# Run this script to capture all diagnostic data for the invariant error investigation

$ErrorActionPreference = "Continue"
$RepoRoot = $PSScriptRoot | Split-Path -Parent | Split-Path -Parent

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Router Error Diagnostic Script" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Test 0: Current Working Directory and Path Resolution
Write-Host "[Test 0] Current Working Directory and Path Resolution" -ForegroundColor Yellow
Write-Host "---------------------------------------------------" -ForegroundColor Yellow
$cwd = node -p "process.cwd()"
$realpath = node -p "require('fs').realpathSync.native(process.cwd())"
$initCwd = node -p "process.env.INIT_CWD || ''"
Write-Host "process.cwd(): $cwd"
Write-Host "realpathSync.native: $realpath"
Write-Host "INIT_CWD: $initCwd"
Write-Host ""

# Test 5: Module Resolution Paths
Write-Host "[Test 5] Module Resolution Paths" -ForegroundColor Yellow
Write-Host "---------------------------------------------------" -ForegroundColor Yellow

foreach ($app in @("backoffice", "storefront")) {
    $appDir = Join-Path $RepoRoot $app
    if (-not (Test-Path $appDir)) {
        Write-Host "Skipping $app - directory not found" -ForegroundColor Red
        continue
    }
    
    Write-Host "`n[$app] Module Resolution:" -ForegroundColor Green
    Push-Location $appDir
    
    $nextPath = pnpm exec node -p "require.resolve('next/package.json')" 2>&1 | Select-Object -Last 1
    $reactPath = pnpm exec node -p "require.resolve('react/package.json')" 2>&1 | Select-Object -Last 1
    $reactDomPath = pnpm exec node -p "require.resolve('react-dom/package.json')" 2>&1 | Select-Object -Last 1
    
    Write-Host "  next: $nextPath"
    Write-Host "  react: $reactPath"
    Write-Host "  react-dom: $reactDomPath"
    
    # Check for casing inconsistencies in paths
    if ($nextPath -match 'D:\\[Dd]ev' -or $reactPath -match 'D:\\[Dd]ev' -or $reactDomPath -match 'D:\\[Dd]ev') {
        Write-Host "  ⚠️  WARNING: Path casing inconsistency detected!" -ForegroundColor Red
    }
    
    Pop-Location
}

Write-Host ""

# Test 5b: pnpm Dependency Tree
Write-Host "[Test 5b] pnpm Dependency Tree" -ForegroundColor Yellow
Write-Host "---------------------------------------------------" -ForegroundColor Yellow
Push-Location $RepoRoot
$pnpmList = pnpm -r list next react react-dom --depth 10 2>&1
Write-Host $pnpmList
Pop-Location
Write-Host ""

# Instructions for Manual Tests
Write-Host "[Manual Tests Required]" -ForegroundColor Yellow
Write-Host "---------------------------------------------------" -ForegroundColor Yellow
Write-Host ""
Write-Host "Test 1: Production Build Verification" -ForegroundColor Cyan
Write-Host "  Run: cd $RepoRoot\backoffice; pnpm build; pnpm start"
Write-Host "  Then: cd $RepoRoot\storefront; pnpm build; pnpm start"
Write-Host "  Check: Does the error occur in production mode?"
Write-Host ""

Write-Host "Test 2: Bundler Comparison" -ForegroundColor Cyan
Write-Host "  Default (Turbopack): Remove --webpack from package.json dev script"
Write-Host "  Webpack: Keep --webpack flag (current state)"
Write-Host "  Compare: Does error occur with both bundlers?"
Write-Host ""

Write-Host "Test 3: Path-Casing A/B Test (CRITICAL)" -ForegroundColor Cyan
Write-Host "  Terminal A: cd /d D:\Dev\HI-Seas-Lures\backoffice; pnpm dev"
Write-Host "  Terminal B: cd /d D:\dev\HI-Seas-Lures\backoffice; pnpm dev"
Write-Host "  For each:"
Write-Host "    - Check browser console for casing warnings"
Write-Host "    - Check if router invariant occurs"
Write-Host "    - Note when it crashes (first load / navigation / after HMR)"
Write-Host ""

Write-Host "Test 4: SUBST Drive Workaround" -ForegroundColor Cyan
Write-Host "  Run: subst X: D:\Dev"
Write-Host "  Then: cd /d X:\HI-Seas-Lures\backoffice; pnpm dev"
Write-Host "  Check: Do casing warnings disappear? Does invariant disappear?"
Write-Host ""

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Diagnostic Complete" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
