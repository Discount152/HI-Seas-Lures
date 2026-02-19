#Requires -Version 5.1
<#
.SYNOPSIS
  Start the HI Seas Lures dev environment: PostgreSQL, Django, Backoffice, Storefront, Cursor, and Opera.
.DESCRIPTION
  1. Ensures PostgreSQL Windows service is running (port 1520).
  2. Runs Django migrations.
  3. Starts Django dev server        (http://localhost:8000)  in a new window.
  4. Starts Next.js backoffice       (http://localhost:3000)  in a new window.
  5. Starts React storefront         (http://localhost:3001)  in a new window.
  6. Opens Cursor IDE at the repo root.
  7. Opens Opera with tabs for all three services.
.PARAMETER SkipMigrate
  Skip running database migrations.
.PARAMETER NoBrowser
  Do not open Opera.
.PARAMETER NoCursor
  Do not open Cursor IDE.
.PARAMETER NoBackoffice
  Do not start the Next.js backoffice.
.PARAMETER NoStorefront
  Do not start the React storefront.
#>
[CmdletBinding()]
param(
    [switch]$SkipMigrate,
    [switch]$NoBrowser,
    [switch]$NoCursor,
    [switch]$NoBackoffice,
    [switch]$NoStorefront
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

# --- Config ---
$RepoRoot       = $PSScriptRoot
$LogDir         = Join-Path $RepoRoot "logs"
$LogFile        = Join-Path $LogDir "startup.log"
$StateFile      = Join-Path $RepoRoot ".start_project_state.json"
$PgServiceName  = "postgresql-x64-18"
$PgPort         = 1520
$DjangoPort     = 8000
$BackofficeDir  = "backoffice"
$BackofficePort = 3000
$StorefrontDir  = "storefront"
$StorefrontPort = 3001

$DjangoUrl      = "http://localhost:$DjangoPort"
$BackofficeUrl  = "http://localhost:$BackofficePort"
$StorefrontUrl  = "http://localhost:$StorefrontPort"

# --- Helpers ---
function Write-Log {
    param([string]$Message, [string]$Level = "INFO")
    $ts = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    $line = "[$ts] [$Level] $Message"
    if (-not (Test-Path $LogDir)) { New-Item -ItemType Directory -Path $LogDir -Force | Out-Null }
    Add-Content -Path $LogFile -Value $line -ErrorAction SilentlyContinue
    switch ($Level) {
        "ERROR"   { Write-Host $Message -ForegroundColor Red }
        "SUCCESS" { Write-Host $Message -ForegroundColor Green }
        "STEP"    { Write-Host $Message -ForegroundColor Cyan }
        default   { Write-Host $Message }
    }
}

function Wait-ForTcpPort {
    param([string]$HostAddr = "127.0.0.1", [int]$Port, [int]$TimeoutSeconds = 30)
    $elapsed = 0
    while ($elapsed -lt $TimeoutSeconds) {
        try {
            $c = New-Object System.Net.Sockets.TcpClient
            $c.ConnectAsync($HostAddr, $Port).Wait(2000) | Out-Null
            $c.Close()
            return $true
        } catch { }
        Start-Sleep -Seconds 2
        $elapsed += 2
    }
    return $false
}

function Free-PortIfInUse {
    param([int[]]$Ports = @(8000, 3000, 3001))
    foreach ($port in $Ports) {
        $conn = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
        if ($conn) {
            $pid = $conn.OwningProcess
            try {
                Stop-Process -Id $pid -Force -ErrorAction SilentlyContinue
                Write-Log "Freed port $port (stopped PID $pid)." SUCCESS
            } catch {
                Write-Log "Could not free port $port (PID $pid): $_" ERROR
            }
        }
    }
}

# --- Pre-flight checks ---
Set-Location $RepoRoot
if (-not (Test-Path (Join-Path $RepoRoot "pyproject.toml"))) {
    Write-Log "pyproject.toml not found. Run this script from the repo root." ERROR
    exit 1
}

if (-not (Test-Path (Join-Path $RepoRoot ".env"))) {
    Write-Log ".env file not found. Copy .env.example to .env and fill in your values." ERROR
    exit 1
}

# Check Poetry
try {
    $poetryVersion = & poetry --version 2>&1
    if ($LASTEXITCODE -ne 0) { throw "not found" }
    Write-Log "Poetry: $poetryVersion"
} catch {
    Write-Log "Poetry is not installed or not on PATH. Install: pip install poetry" ERROR
    exit 1
}

Write-Host ""
Write-Log "========================================" STEP
Write-Log "  HI Seas Lures - Dev Environment" STEP
Write-Log "========================================" STEP
Write-Host ""

# --- Step 1: PostgreSQL ---
Write-Log "[1/7] Checking PostgreSQL..." STEP

$pgService = Get-Service -Name $PgServiceName -ErrorAction SilentlyContinue
$useDockerPg = $false
$actualPgPort = $PgPort

if ($pgService) {
    if ($pgService.Status -ne "Running") {
        Write-Log "Starting PostgreSQL service..."
        Start-Service -Name $PgServiceName
        Start-Sleep -Seconds 3
    }
    if (-not (Wait-ForTcpPort -Port $PgPort -TimeoutSeconds 30)) {
        Write-Log "PostgreSQL is not reachable on port $PgPort. Falling back to Docker." STEP
        $useDockerPg = $true
    }
} else {
    Write-Log "Windows PostgreSQL service not found. Using Docker Postgres." STEP
    $useDockerPg = $true
}

if ($useDockerPg) {
    $djangoCompose = Join-Path $RepoRoot "docker-compose.django.yml"
    if (-not (Test-Path $djangoCompose)) {
        Write-Log "docker-compose.django.yml not found. Install PostgreSQL or add it." ERROR
        exit 1
    }
    # Django Docker Postgres uses port 5433 on host (to avoid conflict with other Postgres)
    $actualPgPort = 5433
    Write-Log "Starting Docker Postgres (port $actualPgPort)..."
    $prevErrPref = $ErrorActionPreference
    $ErrorActionPreference = 'SilentlyContinue'
    & docker compose -f $djangoCompose up -d *>$null
    $ErrorActionPreference = $prevErrPref
    if ($LASTEXITCODE -ne 0) {
        Write-Log "Docker Postgres failed. Ensure .env has DJANGO_DB_PASSWORD and DATABASE_URL=postgresql://postgres:PASSWORD@127.0.0.1:5433/hiseas" ERROR
        exit 1
    }
    Start-Sleep -Seconds 5
    if (-not (Wait-ForTcpPort -Port $actualPgPort -TimeoutSeconds 60)) {
        Write-Log "Docker Postgres did not become ready on port $actualPgPort." ERROR
        exit 1
    }
    Write-Log "Docker Postgres is running on port $actualPgPort." SUCCESS
} else {
    Write-Log "PostgreSQL is running on port $PgPort." SUCCESS
}

# --- Step 2: Migrations ---
if (-not $SkipMigrate) {
    Write-Log "[2/7] Running migrations..." STEP
    $migrateOk = $false
    foreach ($attempt in 1..3) {
        try {
            & poetry run python manage.py migrate 2>&1 | Out-Null
            if ($LASTEXITCODE -eq 0) { $migrateOk = $true; break }
        } catch { }
        if ($attempt -lt 3) {
            Write-Log "Migrate attempt $attempt failed; retrying in 3s..."
            Start-Sleep -Seconds 3
        }
    }
    if (-not $migrateOk) {
        Write-Log "Migrations failed. Check .env DATABASE_URL and that PostgreSQL is running." ERROR
        exit 1
    }
    Write-Log "Migrations OK." SUCCESS
} else {
    Write-Log "[2/7] Skipping migrations (-SkipMigrate)." STEP
}

# --- Step 2.5: Free ports if already in use (EADDRINUSE prevention) ---
Write-Log "Checking ports $DjangoPort, $BackofficePort, $StorefrontPort..." STEP
Free-PortIfInUse -Ports @($DjangoPort, $BackofficePort, $StorefrontPort)

# --- Step 3: Django dev server ---
Write-Log "[3/7] Starting Django dev server on $DjangoUrl ..." STEP
$djangoCmd = "Set-Location '$RepoRoot'; poetry run python manage.py runserver localhost:$DjangoPort"
$djangoProc = Start-Process powershell -ArgumentList "-NoExit", "-Command", $djangoCmd -PassThru
Start-Sleep -Seconds 4

if (-not (Wait-ForTcpPort -Port $DjangoPort -TimeoutSeconds 20)) {
    Write-Log "Django did not start on port $DjangoPort. Check the Django window for errors." ERROR
} else {
    Write-Log "Django is running at $DjangoUrl" SUCCESS
}

# --- Step 4: Backoffice ---
$backofficePid = $null
if (-not $NoBackoffice) {
    $boPath = Join-Path $RepoRoot $BackofficeDir
    if (Test-Path $boPath) {
        Write-Log "[4/7] Starting backoffice on $BackofficeUrl ..." STEP
        $boCmd = "Set-Location '$boPath'; if (-not (Test-Path node_modules)) { pnpm install }; pnpm dev"
        $boProc = Start-Process powershell -ArgumentList "-NoExit", "-Command", $boCmd -PassThru
        $backofficePid = $boProc.Id
        if (Wait-ForTcpPort -Port $BackofficePort -TimeoutSeconds 90) {
            Write-Log "Backoffice is running at $BackofficeUrl (PID $backofficePid)" SUCCESS
        } else {
            Write-Log "Backoffice did not start on port $BackofficePort. Check the backoffice window for errors." ERROR
        }
    } else {
        Write-Log "[4/7] Backoffice directory not found. Skipping." STEP
    }
} else {
    Write-Log "[4/7] Skipping backoffice (-NoBackoffice)." STEP
}

# --- Step 5: Storefront ---
$storefrontPid = $null
if (-not $NoStorefront) {
    $sfPath = Join-Path $RepoRoot $StorefrontDir
    if (Test-Path $sfPath) {
        Write-Log "[5/7] Starting storefront on $StorefrontUrl ..." STEP
        $sfCmd = "Set-Location '$sfPath'; if (-not (Test-Path node_modules)) { pnpm install }; pnpm dev"
        $sfProc = Start-Process powershell -ArgumentList "-NoExit", "-Command", $sfCmd -PassThru
        $storefrontPid = $sfProc.Id
        if (Wait-ForTcpPort -Port $StorefrontPort -TimeoutSeconds 90) {
            Write-Log "Storefront is running at $StorefrontUrl (PID $storefrontPid)" SUCCESS
        } else {
            Write-Log "Storefront did not start on port $StorefrontPort. Check the storefront window for errors." ERROR
        }
    } else {
        Write-Log "[5/7] Storefront directory not found. Skipping." STEP
    }
} else {
    Write-Log "[5/7] Skipping storefront (-NoStorefront)." STEP
}

# --- Step 6: Cursor IDE ---
if (-not $NoCursor) {
    Write-Log "[6/7] Opening Cursor IDE..." STEP
    $cursorCmd = Get-Command cursor -ErrorAction SilentlyContinue
    if ($cursorCmd) {
        & cursor $RepoRoot 2>&1 | Out-Null
        Write-Log "Cursor opened at $RepoRoot" SUCCESS
    } else {
        $cursorPaths = @(
            "$env:LOCALAPPDATA\Programs\cursor\Cursor.exe",
            "${env:ProgramFiles}\Cursor\Cursor.exe"
        )
        $cursorExe = $cursorPaths | Where-Object { Test-Path $_ } | Select-Object -First 1
        if ($cursorExe) {
            Start-Process -FilePath $cursorExe -ArgumentList $RepoRoot
            Write-Log "Cursor opened at $RepoRoot" SUCCESS
        } else {
            Write-Log "Cursor IDE not found. Skipping." STEP
        }
    }
} else {
    Write-Log "[6/7] Skipping Cursor IDE (-NoCursor)." STEP
}

# --- Step 7: Opera browser ---
if (-not $NoBrowser) {
    Write-Log "[7/7] Opening Opera browser..." STEP
    # Servers are already listening (we waited for ports); brief pause for any last startup
    Start-Sleep -Seconds 1

    $operaPaths = @(
        "$env:LOCALAPPDATA\Programs\Opera\launcher.exe",
        "$env:LOCALAPPDATA\Programs\Opera\opera.exe",
        "${env:ProgramFiles}\Opera\launcher.exe",
        "${env:ProgramFiles(x86)}\Opera\launcher.exe"
    )
    $operaExe = $operaPaths | Where-Object { Test-Path $_ } | Select-Object -First 1

    $urls = @($DjangoUrl)
    if (-not $NoBackoffice)  { $urls += $BackofficeUrl }
    if (-not $NoStorefront)  { $urls += $StorefrontUrl }

    if ($operaExe) {
        # Open all URLs as separate tabs in Opera
        Start-Process -FilePath $operaExe -ArgumentList ($urls -join " ")
        Write-Log "Opened Opera with: $($urls -join ', ')" SUCCESS
    } else {
        # Fallback: use default browser via Start-Process
        Write-Log "Opera not found. Opening in default browser..." STEP
        foreach ($u in $urls) { Start-Process $u }
        Write-Log "Opened default browser with: $($urls -join ', ')" SUCCESS
    }
} else {
    Write-Log "[7/7] Skipping browser (-NoBrowser)." STEP
}

# --- Save state for stop_project.ps1 ---
$stateObj = @{
    ServerPid     = if ($djangoProc) { $djangoProc.Id } else { $null }
    BackofficePid = $backofficePid
    StorefrontPid = $storefrontPid
    DjangoPort    = $DjangoPort
    BackofficePort = $BackofficePort
    StorefrontPort = $StorefrontPort
}
$stateObj | ConvertTo-Json | Set-Content -Path $StateFile -Encoding UTF8

# --- Summary ---
Write-Host ""
Write-Log "========================================" STEP
Write-Log "  All services started!" STEP
Write-Log "========================================" STEP
Write-Host ""
Write-Log "  Django backend:    $DjangoUrl" SUCCESS
if (-not $NoBackoffice)  { Write-Log "  Backoffice:        $BackofficeUrl" SUCCESS }
if (-not $NoStorefront)  { Write-Log "  React storefront:  $StorefrontUrl" SUCCESS }
Write-Host ""
Write-Log "  Stop everything:   .\stop_project.ps1"
Write-Host ""
