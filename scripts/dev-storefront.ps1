<#
.SYNOPSIS
  Start the Next.js storefront dev server on port 3001.
#>

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

if (-not (Test-Path "storefront")) {
    throw "storefront/ directory not found. Run this from the Django repo root."
}

Push-Location storefront
try {
    Write-Host "Starting storefront dev server on http://localhost:3001 ..." -ForegroundColor Cyan
    pnpm dev
} finally {
    Pop-Location
}
