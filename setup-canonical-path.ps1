#Requires -Version 5.1
<#
.SYNOPSIS
  Sets up a canonical SUBST drive mapping to prevent Windows path casing issues.
.DESCRIPTION
  Creates a virtual drive (X:) that maps to D:\Dev to ensure consistent path casing
  across all processes (dev server, HMR, browser, IDE). This prevents webpack from
  treating D:\Dev\ and D:\dev\ as different module identities.
  
  Run this script once per Windows session, or add it to your startup scripts.
.PARAMETER Drive
  The drive letter to use for the canonical mapping (default: X:)
.PARAMETER SourcePath
  The source path to map (default: D:\Dev)
#>
[CmdletBinding()]
param(
    [string]$Drive = "X:",
    [string]$SourcePath = "D:\Dev"
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Canonical Path Setup" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check if source path exists
if (-not (Test-Path $SourcePath)) {
    Write-Host "ERROR: Source path does not exist: $SourcePath" -ForegroundColor Red
    exit 1
}

# Remove existing mapping if it exists
$existingMapping = subst 2>&1 | Where-Object { $_ -match "^$Drive\s+" }
if ($existingMapping) {
    Write-Host "Removing existing mapping for $Drive..." -ForegroundColor Yellow
    subst $Drive /D 2>&1 | Out-Null
}

# Create new mapping
Write-Host "Creating canonical path mapping..." -ForegroundColor Yellow
Write-Host "  $Drive -> $SourcePath" -ForegroundColor Gray

try {
    subst $Drive $SourcePath
    Write-Host "✓ Canonical path created successfully!" -ForegroundColor Green
    Write-Host ""
    Write-Host "Next steps:" -ForegroundColor Cyan
    Write-Host "  1. Use $Drive\HI-Seas-Lures for all operations" -ForegroundColor White
    Write-Host "  2. Open Cursor/VSCode from: $Drive\HI-Seas-Lures" -ForegroundColor White
    Write-Host "  3. Run dev commands from: $Drive\HI-Seas-Lures\<app>" -ForegroundColor White
    Write-Host ""
    Write-Host "Note: This mapping persists until you log out or run:" -ForegroundColor Yellow
    Write-Host "  subst $Drive /D" -ForegroundColor Gray
    Write-Host ""
} catch {
    Write-Host "ERROR: Failed to create SUBST mapping: $_" -ForegroundColor Red
    exit 1
}

# Verify mapping
$verify = subst 2>&1 | Where-Object { $_ -match "^$Drive\s+" }
if ($verify) {
    Write-Host "Verification: $verify" -ForegroundColor Green
} else {
    Write-Host "WARNING: Mapping created but verification failed" -ForegroundColor Yellow
}
