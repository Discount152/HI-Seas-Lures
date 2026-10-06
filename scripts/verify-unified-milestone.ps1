#Requires -Version 5.1
<#
.SYNOPSIS
  Run milestone verification: API tests, storefront typecheck, lint, build, and e2e smoke tests.
.DESCRIPTION
  Expects API (8787) and storefront (3001) dev servers already running, OR set -StartServers.
#>
[CmdletBinding()]
param(
    [switch]$StartServers,
    [switch]$SkipE2e
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"
$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path

function Write-Step($msg) { Write-Host "`n==> $msg" -ForegroundColor Cyan }
function Fail($msg) { Write-Host "FAILED: $msg" -ForegroundColor Red; exit 1 }

function Wait-ForHttpOk {
    param([string]$Url, [int]$TimeoutSeconds = 60)
    $elapsed = 0
    while ($elapsed -lt $TimeoutSeconds) {
        try {
            $r = Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec 5
            if ($r.StatusCode -ge 200 -and $r.StatusCode -lt 400) { return $true }
        } catch { }
        Start-Sleep -Seconds 2
        $elapsed += 2
    }
    return $false
}

function Stop-StorefrontDev {
    $conns = Get-NetTCPConnection -LocalPort 3001 -State Listen -ErrorAction SilentlyContinue
    foreach ($c in $conns) {
        Stop-Process -Id $c.OwningProcess -Force -ErrorAction SilentlyContinue
    }
    if ($conns) { Start-Sleep -Seconds 2 }
}

function Restart-StorefrontDev {
    Write-Step "Restarting storefront dev server (clean .next)"
    Stop-StorefrontDev
    Remove-Item -Recurse -Force "$RepoRoot\storefront\.next" -ErrorAction SilentlyContinue
    $script:startedSf = Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$RepoRoot\storefront'; pnpm dev" -PassThru
    if (-not (Wait-ForHttpOk -Url "http://localhost:3001/" -TimeoutSeconds 60)) {
        Fail "Storefront dev server did not become healthy on :3001"
    }
}

$startedApi = $null
$startedSf = $null

if ($StartServers) {
    Write-Step "Starting API on :8787"
    $startedApi = Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$RepoRoot\packages\api'; pnpm dev" -PassThru
    Start-Sleep -Seconds 8
    Write-Step "Starting storefront on :3001"
    $startedSf = Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$RepoRoot\storefront'; pnpm dev" -PassThru
    Start-Sleep -Seconds 15
}

try {
    Write-Step "API unit tests"
    Push-Location "$RepoRoot\packages\api"
    pnpm test
    if ($LASTEXITCODE -ne 0) { Fail "API tests" }
    Pop-Location

    Write-Step "Storefront typecheck"
    Push-Location "$RepoRoot\storefront"
    pnpm exec tsc --noEmit
    if ($LASTEXITCODE -ne 0) { Fail "Typecheck" }

    Write-Step "Storefront lint"
    pnpm lint
    if ($LASTEXITCODE -ne 0) { Fail "Lint" }

    if (-not $SkipE2e) {
        if (-not (Wait-ForHttpOk -Url "http://localhost:3001/" -TimeoutSeconds 5)) {
            if ($StartServers) {
                Fail "Storefront dev server not healthy on :3001 (use -StartServers to launch)"
            }
            Restart-StorefrontDev
        } elseif (-not (Wait-ForHttpOk -Url "http://localhost:3001/bo/login" -TimeoutSeconds 5)) {
            Restart-StorefrontDev
        }
        Write-Step "Storefront e2e smoke (public + /bo)"
        $env:PLAYWRIGHT_BASE_URL = "http://localhost:3001"
        pnpm test:e2e
        if ($LASTEXITCODE -ne 0) { Fail "E2E" }
    }

    Write-Step "Storefront production build"
    # next build and next dev share .next — stop dev first or webpack chunks go missing (e.g. ./241.js)
    Stop-StorefrontDev
    pnpm build
    if ($LASTEXITCODE -ne 0) { Fail "Build" }
    Restart-StorefrontDev

    Pop-Location

    Write-Host "`nAll milestone verification checks passed." -ForegroundColor Green
} finally {
    if ($StartServers -or $startedSf) {
        if ($startedSf) { Stop-Process -Id $startedSf.Id -Force -ErrorAction SilentlyContinue }
        if ($startedApi) { Stop-Process -Id $startedApi.Id -Force -ErrorAction SilentlyContinue }
    }
}
