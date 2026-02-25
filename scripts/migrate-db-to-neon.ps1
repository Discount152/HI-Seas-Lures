# Migrate Django PostgreSQL database to Neon
# Reads: .env (source DATABASE_URL), packages/api/.dev.vars (target DATABASE_URL)
# Requires: Docker (uses postgres:16 image for pg_dump/psql)

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot
if (-not (Test-Path $RepoRoot)) { $RepoRoot = (Get-Location).Path }

# Load .env (source)
$envPath = Join-Path $RepoRoot ".env"
if (-not (Test-Path $envPath)) {
    Write-Host "ERROR: .env not found at $envPath" -ForegroundColor Red
    Write-Host "Ensure DATABASE_URL is set (e.g. postgresql://postgres:PASSWORD@127.0.0.1:5433/hiseas)" -ForegroundColor Yellow
    exit 1
}
Get-Content $envPath | ForEach-Object {
    if ($_ -match '^([^#=]+)=(.*)$') {
        [Environment]::SetEnvironmentVariable($matches[1].Trim(), $matches[2].Trim().Replace("`r",""), "Process")
    }
}

$SourceUrl = $env:DATABASE_URL
if (-not $SourceUrl -or $SourceUrl -match '^sqlite') {
    Write-Host "ERROR: DATABASE_URL in .env is missing or SQLite. This script requires PostgreSQL." -ForegroundColor Red
    exit 1
}

# Load .dev.vars (target)
$devVarsPath = Join-Path $RepoRoot "packages\api\.dev.vars"
if (-not (Test-Path $devVarsPath)) {
    Write-Host "ERROR: packages/api/.dev.vars not found. Add your Neon DATABASE_URL there." -ForegroundColor Red
    exit 1
}
Get-Content $devVarsPath | ForEach-Object {
    if ($_ -match '^([^#=]+)=(.*)$') {
        [Environment]::SetEnvironmentVariable($matches[1].Trim(), $matches[2].Trim().Replace("`r",""), "Process")
    }
}

$TargetUrl = $env:DATABASE_URL
if (-not $TargetUrl) {
    Write-Host "ERROR: DATABASE_URL not found in packages/api/.dev.vars" -ForegroundColor Red
    exit 1
}

# Ensure Docker is available
try {
    docker info 2>$null | Out-Null
} catch {
    Write-Host "ERROR: Docker is not running or not installed. This script uses Docker for pg_dump/psql." -ForegroundColor Red
    exit 1
}

$DumpFile = Join-Path $RepoRoot "neon-migration-dump.sql"

Write-Host "Migrating database to Neon..." -ForegroundColor Cyan
Write-Host "  Source: (from .env)" -ForegroundColor Gray
Write-Host "  Target: Neon (from packages/api/.dev.vars)" -ForegroundColor Gray
Write-Host ""

# When running pg_dump inside Docker, 127.0.0.1 points to the container. Use host.docker.internal to reach host Postgres.
$SourceUrlForDocker = $SourceUrl -replace '127\.0\.0\.1', 'host.docker.internal'

# Step 1: Dump from source (--clean adds DROP before CREATE so Neon tables get replaced)
Write-Host "[1/2] Exporting from source database..." -ForegroundColor Yellow
docker run --rm -v "${RepoRoot}:/host" postgres:16 pg_dump "$SourceUrlForDocker" --clean --if-exists --no-owner --no-acl -f /host/neon-migration-dump.sql 2>&1

if ($LASTEXITCODE -ne 0) {
    Write-Host "ERROR: pg_dump failed." -ForegroundColor Red
    exit 1
}

if (-not (Test-Path $DumpFile)) {
    Write-Host "ERROR: Dump file was not created." -ForegroundColor Red
    exit 1
}

Write-Host "  Dump saved to neon-migration-dump.sql" -ForegroundColor Green

# Step 2: Import into Neon (connection string includes credentials)
Write-Host "[2/2] Importing into Neon..." -ForegroundColor Yellow
docker run --rm -v "${RepoRoot}:/host" postgres:16 psql "$TargetUrl" -f /host/neon-migration-dump.sql 2>&1

if ($LASTEXITCODE -ne 0) {
    Write-Host "WARNING: psql import had errors. Some statements may have failed (e.g. DROP on non-existent objects)." -ForegroundColor Yellow
    Write-Host "Dump file kept at neon-migration-dump.sql for inspection." -ForegroundColor Gray
    Write-Host "Check if data was imported by visiting http://localhost:8787/api/products" -ForegroundColor Gray
} else {
    Write-Host "  Import complete." -ForegroundColor Green
    Remove-Item $DumpFile -Force -ErrorAction SilentlyContinue
}

Write-Host ""
Write-Host "Done. Restart the API (pnpm dev in packages/api) and test /api/products" -ForegroundColor Cyan
