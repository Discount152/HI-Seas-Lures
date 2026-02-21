#Requires -Version 5.1
<#
.SYNOPSIS
  Restores missing code from commit 9e0bc73 while preserving router fix.
.DESCRIPTION
  This script restores files that were deleted/reverted after commit 9e0bc73,
  but keeps the router fix we just implemented.
#>
[CmdletBinding()]
param()

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$RepoRoot = $PSScriptRoot

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Restore Missing Code from 9e0bc73" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

Push-Location $RepoRoot

# Files to restore from commit 9e0bc73
$filesToRestore = @(
    "bo/views.py",
    "bo/views_staff.py",
    "bo/views_tags.py",
    "bo/api_urls.py",
    "bo/models.py",
    "bo/permissions.py",
    "bo/audit.py",
    "store/api_views.py",
    "store/api_urls.py",
    "store/models.py",
    "backoffice/src/lib/django.ts",
    "backoffice/src/lib/me.ts",
    ".env.example",
    "config/settings.py"
)

Write-Host "Restoring files from commit 9e0bc73..." -ForegroundColor Yellow
Write-Host ""

foreach ($file in $filesToRestore) {
    if (Test-Path $file) {
        Write-Host "  Restoring: $file" -ForegroundColor Gray
        git checkout 9e0bc73 -- $file 2>&1 | Out-Null
    } else {
        Write-Host "  Skipping (not in commit): $file" -ForegroundColor Yellow
    }
}

Write-Host ""
Write-Host "Preserving router fix files..." -ForegroundColor Yellow
Write-Host ""

# Restore router fix files (they were overwritten)
$routerFixFiles = @(
    "backoffice/next.config.ts",
    "storefront/next.config.ts",
    "backoffice/src/components/bo/KpiRevenueAnalytics.tsx",
    "backoffice/src/app/(bo)/settings/page.tsx"
)

foreach ($file in $routerFixFiles) {
    Write-Host "  Keeping router fix: $file" -ForegroundColor Gray
    git checkout HEAD -- $file 2>&1 | Out-Null
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Restoration Complete" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "  1. Review changes: git status" -ForegroundColor White
Write-Host "  2. Commit restored files: git add . && git commit -m 'Restore: Missing code from 9e0bc73'" -ForegroundColor White
Write-Host "  3. Restart Django backend" -ForegroundColor White
Write-Host "  4. Restart Next.js apps (clear .next cache)" -ForegroundColor White
Write-Host ""

Pop-Location
