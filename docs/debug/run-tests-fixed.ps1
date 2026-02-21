#Requires -Version 5.1
<#
.SYNOPSIS
  Runs systematic tests for router mounting error diagnosis.
.DESCRIPTION
  This script guides you through all required tests to diagnose the
  "invariant expected layout router to be mounted" error.
  
  Tests will be run interactively with prompts for results.
#>
[CmdletBinding()]
param(
    [switch]$SkipTest1,
    [switch]$SkipTest2,
    [switch]$SkipTest3,
    [switch]$SkipTest4,
    [switch]$AllTests
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Continue"

$RepoRoot = if (Test-Path "X:\HI-Seas-Lures") { "X:\HI-Seas-Lures" } else { "D:\Dev\HI-Seas-Lures" }
$ResultsFile = Join-Path $RepoRoot "docs\debug\test-results.md"

function Write-TestHeader {
    param([string]$TestName, [string]$Description)
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Cyan
    Write-Host "  $TestName" -ForegroundColor Cyan
    Write-Host "========================================" -ForegroundColor Cyan
    Write-Host $Description -ForegroundColor Gray
    Write-Host ""
}

function Test-ProductionBuild {
    param([string]$AppName, [string]$AppDir)
    
    Write-Host "[$AppName] Production Build Test" -ForegroundColor Yellow
    Write-Host "-----------------------------------" -ForegroundColor Yellow
    
    Push-Location $AppDir
    
    Write-Host "Step 1: Building production bundle..." -ForegroundColor Cyan
    Write-Host "Command: pnpm build" -ForegroundColor Gray
    Write-Host ""
    Write-Host "Press Enter when build completes, or Ctrl+C to skip..." -ForegroundColor Yellow
    Read-Host
    
    Write-Host ""
    Write-Host "Step 2: Starting production server..." -ForegroundColor Cyan
    Write-Host "Command: pnpm start" -ForegroundColor Gray
    Write-Host ""
    $port = if ($AppName -eq 'backoffice') { '3000' } else { '3001' }
    Write-Host "This will start the server. Open http://localhost:$port in your browser." -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Press Enter when server is running and you've checked the browser..." -ForegroundColor Yellow
    Read-Host
    
    Write-Host ""
    Write-Host "Browser Console Check:" -ForegroundColor Cyan
    $hasWarnings = Read-Host "  Do you see casing warnings? (y/n)"
    $hasError = Read-Host "  Does the router invariant error occur? (y/n)"
    $errorTiming = Read-Host "  When does it occur? (first-load/navigation/never)"
    
    Write-Host ""
    Write-Host "Result Summary:" -ForegroundColor Green
    Write-Host "  Casing warnings: $hasWarnings"
    Write-Host "  Router error: $hasError"
    Write-Host "  Error timing: $errorTiming"
    
    Pop-Location
    
    $result = @{
        Warnings = $hasWarnings
        Error = $hasError
        Timing = $errorTiming
    }
    return $result
}

function Test-BundlerComparison {
    param([string]$AppName, [string]$AppDir)
    
    Write-Host "[$AppName] Bundler Comparison Test" -ForegroundColor Yellow
    Write-Host "-----------------------------------" -ForegroundColor Yellow
    
    Push-Location $AppDir
    
    $packageJson = Get-Content "package.json" | ConvertFrom-Json
    
    Write-Host ""
    Write-Host "Test A: Default Dev Server (Turbopack)" -ForegroundColor Cyan
    Write-Host "Removing --webpack flag temporarily..." -ForegroundColor Gray
    
    $originalDev = $packageJson.scripts.dev
    $turbopackDev = $originalDev -replace ' --webpack', ''
    
    $packageJson.scripts.dev = $turbopackDev
    $packageJson | ConvertTo-Json -Depth 10 | Set-Content "package.json"
    
    Write-Host "Clearing .next cache..." -ForegroundColor Gray
    Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue
    
    Write-Host ""
    Write-Host "Starting dev server with Turbopack..." -ForegroundColor Yellow
    Write-Host "Command: pnpm dev" -ForegroundColor Gray
    Write-Host ""
    Write-Host "Open browser and check console. Press Enter when done..." -ForegroundColor Yellow
    Read-Host
    
    $turbopackWarnings = Read-Host "  Casing warnings? (y/n)"
    $turbopackError = Read-Host "  Router invariant error? (y/n)"
    $turbopackTiming = Read-Host "  Error timing? (first-load/navigation/hmr/never)"
    
    $packageJson.scripts.dev = $originalDev
    $packageJson | ConvertTo-Json -Depth 10 | Set-Content "package.json"
    
    Write-Host ""
    Write-Host "Test B: Webpack Dev Server" -ForegroundColor Cyan
    Write-Host "Restored --webpack flag..." -ForegroundColor Gray
    
    Write-Host "Clearing .next cache..." -ForegroundColor Gray
    Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue
    
    Write-Host ""
    Write-Host "Starting dev server with Webpack..." -ForegroundColor Yellow
    Write-Host "Command: pnpm dev" -ForegroundColor Gray
    Write-Host ""
    Write-Host "Open browser and check console. Press Enter when done..." -ForegroundColor Yellow
    Read-Host
    
    $webpackWarnings = Read-Host "  Casing warnings? (y/n)"
    $webpackError = Read-Host "  Router invariant error? (y/n)"
    $webpackTiming = Read-Host "  Error timing? (first-load/navigation/hmr/never)"
    
    Pop-Location
    
    $result = @{
        Turbopack = @{
            Warnings = $turbopackWarnings
            Error = $turbopackError
            Timing = $turbopackTiming
        }
        Webpack = @{
            Warnings = $webpackWarnings
            Error = $webpackError
            Timing = $webpackTiming
        }
    }
    return $result
}

function Test-PathCasing {
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Cyan
    Write-Host "  Test 3: Path-Casing A/B Test" -ForegroundColor Cyan
    Write-Host "========================================" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "This test requires TWO separate terminal windows." -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Terminal A Instructions:" -ForegroundColor Cyan
    Write-Host "  1. Open a NEW PowerShell window" -ForegroundColor White
    Write-Host "  2. Run: cd /d D:\Dev\HI-Seas-Lures\backoffice" -ForegroundColor Gray
    Write-Host "  3. Run: Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue" -ForegroundColor Gray
    Write-Host "  4. Run: pnpm dev" -ForegroundColor Gray
    Write-Host "  5. Open browser and check console" -ForegroundColor White
    Write-Host ""
    Write-Host "Terminal B Instructions:" -ForegroundColor Cyan
    Write-Host "  1. Open ANOTHER NEW PowerShell window" -ForegroundColor White
    Write-Host "  2. Run: cd /d D:\dev\HI-Seas-Lures\backoffice" -ForegroundColor Gray
    Write-Host "  3. Run: Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue" -ForegroundColor Gray
    Write-Host "  4. Run: pnpm dev" -ForegroundColor Gray
    Write-Host "  5. Open browser and check console" -ForegroundColor White
    Write-Host ""
    Write-Host "Press Enter when BOTH terminals are running and you've checked browsers..." -ForegroundColor Yellow
    Read-Host
    
    Write-Host ""
    Write-Host "Terminal A Results (D:\Dev\):" -ForegroundColor Cyan
    $termAWarnings = Read-Host "  Casing warnings? (y/n)"
    $termAError = Read-Host "  Router invariant error? (y/n)"
    $termATiming = Read-Host "  Error timing? (first-load/navigation/hmr/never)"
    
    Write-Host ""
    Write-Host "Terminal B Results (D:\dev\):" -ForegroundColor Cyan
    $termBWarnings = Read-Host "  Casing warnings? (y/n)"
    $termBError = Read-Host "  Router invariant error? (y/n)"
    $termBTiming = Read-Host "  Error timing? (first-load/navigation/hmr/never)"
    
    $result = @{
        TerminalA = @{
            Path = "D:\Dev\"
            Warnings = $termAWarnings
            Error = $termAError
            Timing = $termATiming
        }
        TerminalB = @{
            Path = "D:\dev\"
            Warnings = $termBWarnings
            Error = $termBError
            Timing = $termBTiming
        }
    }
    return $result
}

function Test-SubstWorkaround {
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Cyan
    Write-Host "  Test 4: SUBST Drive Workaround" -ForegroundColor Cyan
    Write-Host "========================================" -ForegroundColor Cyan
    Write-Host ""
    
    Write-Host "Creating SUBST drive mapping..." -ForegroundColor Yellow
    Write-Host "Command: subst X: D:\Dev" -ForegroundColor Gray
    subst X: D:\Dev 2>&1 | Out-Null
    Write-Host "✓ SUBST X: ready (may already exist)" -ForegroundColor Green
    
    Write-Host ""
    Write-Host "Now test using X:\HI-Seas-Lures paths:" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "Backoffice:" -ForegroundColor Yellow
    Write-Host "  1. Open PowerShell" -ForegroundColor White
    Write-Host "  2. Run: cd /d X:\HI-Seas-Lures\backoffice" -ForegroundColor Gray
    Write-Host "  3. Run: Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue" -ForegroundColor Gray
    Write-Host "  4. Run: pnpm dev" -ForegroundColor Gray
    Write-Host "  5. Check browser console" -ForegroundColor White
    Write-Host ""
    Write-Host "Press Enter when done testing backoffice..." -ForegroundColor Yellow
    Read-Host
    
    $substBackofficeWarnings = Read-Host "  Casing warnings? (y/n)"
    $substBackofficeError = Read-Host "  Router invariant error? (y/n)"
    $substBackofficeTiming = Read-Host "  Error timing? (first-load/navigation/hmr/never)"
    
    Write-Host ""
    Write-Host "Storefront:" -ForegroundColor Yellow
    Write-Host "  1. Open PowerShell" -ForegroundColor White
    Write-Host "  2. Run: cd /d X:\HI-Seas-Lures\storefront" -ForegroundColor Gray
    Write-Host "  3. Run: Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue" -ForegroundColor Gray
    Write-Host "  4. Run: pnpm dev" -ForegroundColor Gray
    Write-Host "  5. Check browser console" -ForegroundColor White
    Write-Host ""
    Write-Host "Press Enter when done testing storefront..." -ForegroundColor Yellow
    Read-Host
    
    $substStorefrontWarnings = Read-Host "  Casing warnings? (y/n)"
    $substStorefrontError = Read-Host "  Router invariant error? (y/n)"
    $substStorefrontTiming = Read-Host "  Error timing? (first-load/navigation/hmr/never)"
    
    $result = @{
        Backoffice = @{
            Warnings = $substBackofficeWarnings
            Error = $substBackofficeError
            Timing = $substBackofficeTiming
        }
        Storefront = @{
            Warnings = $substStorefrontWarnings
            Error = $substStorefrontError
            Timing = $substStorefrontTiming
        }
    }
    return $result
}

# Main execution
Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Router Error Diagnostic Tests" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "This script will guide you through all required tests." -ForegroundColor Gray
Write-Host "Results will be saved to: $ResultsFile" -ForegroundColor Gray
Write-Host ""

if (-not $AllTests) {
    $runAll = Read-Host "Run all tests? (y/n)"
    if ($runAll -ne 'y') {
        Write-Host "Skipping tests. Use -AllTests flag to run all tests automatically." -ForegroundColor Yellow
        exit 0
    }
}

$results = @{}

if (-not $SkipTest1) {
    Write-TestHeader "Test 1: Production Build Verification" "Tests if error occurs in production mode"
    
    $results.Test1 = @{
        Backoffice = Test-ProductionBuild "backoffice" (Join-Path $RepoRoot "backoffice")
        Storefront = Test-ProductionBuild "storefront" (Join-Path $RepoRoot "storefront")
    }
}

if (-not $SkipTest2) {
    Write-TestHeader "Test 2: Bundler Comparison" "Compares Turbopack vs Webpack behavior"
    
    $results.Test2 = @{
        Backoffice = Test-BundlerComparison "backoffice" (Join-Path $RepoRoot "backoffice")
        Storefront = Test-BundlerComparison "storefront" (Join-Path $RepoRoot "storefront")
    }
}

if (-not $SkipTest3) {
    $results.Test3 = Test-PathCasing
}

if (-not $SkipTest4) {
    $results.Test4 = Test-SubstWorkaround
}

Write-Host ""
Write-Host "Saving results to $ResultsFile..." -ForegroundColor Cyan
$results | ConvertTo-Json -Depth 10 | Set-Content $ResultsFile
Write-Host "✓ Results saved!" -ForegroundColor Green

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Tests Complete!" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Review results in: $ResultsFile" -ForegroundColor Yellow
Write-Host ""
