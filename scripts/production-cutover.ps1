#Requires -Version 5.1
<#
.SYNOPSIS
  Deploy unified storefront (+ /bo) to production and run acceptance checks.
#>
[CmdletBinding()]
param(
    [switch]$SkipVerify,
    [switch]$SkipApi,
    [switch]$SkipStorefront,
    [switch]$SkipAcceptance
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"
$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path

function Write-Step($msg) { Write-Host "`n==> $msg" -ForegroundColor Cyan }
function Fail($msg) { Write-Host "FAILED: $msg" -ForegroundColor Red; exit 1 }

Write-Step "Checking Cloudflare auth"
Push-Location "$RepoRoot\packages\api"
pnpm exec wrangler whoami | Out-Null
if ($LASTEXITCODE -ne 0) { Fail "Run: cd packages/api && pnpm exec wrangler login" }
Pop-Location

if (-not $SkipVerify) {
    Write-Step "Pre-deploy verification"
    & "$RepoRoot\scripts\verify-unified-milestone.ps1" -SkipE2e
    if ($LASTEXITCODE -ne 0) { Fail "Pre-deploy verification" }
}

if (-not $SkipApi) {
    Write-Step "Deploy API (CORS includes hi-seaslures.com only; legacy bo subdomain kept for redirect window)"
    Push-Location "$RepoRoot\packages\api"
    pnpm exec wrangler deploy
    if ($LASTEXITCODE -ne 0) { Fail "API deploy" }
    Pop-Location
}

if (-not $SkipStorefront) {
    Write-Step "Deploy unified storefront (public + /bo)"
    Push-Location "$RepoRoot\storefront"
    pnpm run deploy
    if ($LASTEXITCODE -ne 0) { Fail "Storefront deploy" }
    Pop-Location
}

if (-not $SkipAcceptance) {
    Write-Step "Production acceptance tests"
    Push-Location "$RepoRoot\storefront"
    $env:PLAYWRIGHT_BASE_URL = "https://hi-seaslures.com"
    pnpm exec playwright test e2e/production-acceptance.spec.ts
    if ($LASTEXITCODE -ne 0) { Fail "Production acceptance" }
    Pop-Location
}

Write-Host "`nProduction cutover deploy complete." -ForegroundColor Green
Write-Host "Manual follow-up: add Cloudflare redirect bo.hi-seaslures.com -> https://hi-seaslures.com/bo" -ForegroundColor Yellow
Write-Host "Then retire hi-seas-backoffice worker when traffic has moved." -ForegroundColor Yellow
