#Requires -Version 5.1
<#
.SYNOPSIS
  Start the HI Seas Lures dev environment: PostgreSQL, Django, Backoffice, Storefront, Cursor, and Opera.
.DESCRIPTION
  1. Ensures PostgreSQL: starts Docker Desktop if needed (when using Docker on port 5433), then starts Postgres via Docker Compose or Windows service.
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
$RepoRoot = $PSScriptRoot
$RepoRoot = (Resolve-Path $RepoRoot).Path

$LogDir         = Join-Path $RepoRoot "logs"
$LogFile        = Join-Path $LogDir "startup.log"
$StateFile      = Join-Path $RepoRoot ".start_project_state.json"
# PostgreSQL service names to try (in order)
$PgServiceNames = @("postgresql-x64-18", "postgresql-x64-16", "postgresql-x64-15", "postgresql-x64-14")
$PgPort         = 1520  # Default, will be overridden by DATABASE_URL if found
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

function Test-DockerDaemonReady {
    try {
        $null = docker info 2>&1
        return ($LASTEXITCODE -eq 0)
    } catch {
        return $false
    }
}

function Start-DockerDesktopIfNeeded {
    param([int]$WaitSeconds = 90)
    if (Test-DockerDaemonReady) {
        Write-Log "Docker is already running." STEP
        return $true
    }
    $dockerExePaths = @(
        "${env:ProgramFiles}\Docker\Docker\Docker Desktop.exe",
        "${env:ProgramFiles(x86)}\Docker\Docker\Docker Desktop.exe",
        "$env:LOCALAPPDATA\Docker\wsl\Docker Desktop.exe"
    )
    $dockerExe = $dockerExePaths | Where-Object { Test-Path $_ } | Select-Object -First 1
    if (-not $dockerExe) {
        Write-Log "Docker Desktop not found. Please install Docker Desktop or start it manually." ERROR
        return $false
    }
    Write-Log "Starting Docker Desktop (this may take a minute)..." STEP
    try {
        Start-Process -FilePath $dockerExe -WindowStyle Hidden -ErrorAction Stop
    } catch {
        Write-Log "Could not start Docker Desktop: $_" ERROR
        return $false
    }
    $elapsed = 0
    while ($elapsed -lt $WaitSeconds) {
        Start-Sleep -Seconds 3
        $elapsed += 3
        if (Test-DockerDaemonReady) {
            Write-Log "Docker is ready." SUCCESS
            return $true
        }
        Write-Log "  Waiting for Docker... ($elapsed/$WaitSeconds s)" STEP
    }
    Write-Log "Docker did not become ready within ${WaitSeconds}s. Start Docker Desktop manually and run the script again." ERROR
    return $false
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

# Try to extract port from DATABASE_URL in .env
$envFile = Join-Path $RepoRoot ".env"
$dbPortFromEnv = $null
if (Test-Path $envFile) {
    $envContent = Get-Content $envFile -Raw
    if ($envContent -match 'DATABASE_URL=.*?://.*?:(\d+)/') {
        $dbPortFromEnv = [int]$matches[1]
        $PgPort = $dbPortFromEnv
        Write-Log "Detected PostgreSQL port $PgPort from DATABASE_URL" STEP
    }
}

# Check for Docker Compose PostgreSQL first (if DATABASE_URL uses port 5433)
$dockerComposeFile = Join-Path $RepoRoot "docker-compose.django.yml"
$usingDocker = $false
if ((Test-Path $dockerComposeFile) -and ($dbPortFromEnv -eq 5433)) {
    if (-not (Start-DockerDesktopIfNeeded)) {
        Write-Log "Skipping Docker Compose; will try Windows PostgreSQL service or exit." STEP
    } else {
        try {
            $dockerPs = docker ps --format "{{.Names}}" 2>&1
            if ($dockerPs -like "*django_db*") {
                $usingDocker = $true
                Write-Log "PostgreSQL running in Docker Compose (django_db)" STEP
            } elseif ($LASTEXITCODE -eq 0) {
                # Docker is available but container not running, try to start it
                Write-Log "Starting PostgreSQL via Docker Compose..." STEP
                Push-Location $RepoRoot
                docker-compose -f docker-compose.django.yml up -d django_db 2>&1 | Out-Null
                Pop-Location
                Start-Sleep -Seconds 5
                if (Wait-ForTcpPort -Port $PgPort -TimeoutSeconds 20) {
                    $usingDocker = $true
                    Write-Log "PostgreSQL started via Docker Compose on port $PgPort" SUCCESS
                } else {
                    Write-Log "Docker Compose PostgreSQL failed to start on port $PgPort" ERROR
                }
            }
        } catch {
            # Docker not available or error, continue to check Windows service
            Write-Log "Docker not available, checking Windows services..." STEP
        }
    }
}

# If not using Docker, check Windows services
if (-not $usingDocker) {
    $pgService = $null
    $pgServiceName = $null
    foreach ($name in $PgServiceNames) {
        $svc = Get-Service -Name $name -ErrorAction SilentlyContinue
        if ($svc) {
            $pgService = $svc
            $pgServiceName = $name
            break
        }
    }
    
    if (-not $pgService) {
        # Check for any PostgreSQL service
        $allPgServices = Get-Service | Where-Object { $_.Name -like "*postgres*" -or $_.DisplayName -like "*postgres*" }
        if ($allPgServices) {
            $pgService = $allPgServices[0]
            $pgServiceName = $pgService.Name
            Write-Log "Found PostgreSQL service: $pgServiceName" STEP
        } else {
            Write-Log "PostgreSQL service not found. Options:" ERROR
            Write-Log "  1. Install PostgreSQL Windows service" ERROR
            Write-Log "  2. Use Docker Compose: docker-compose -f docker-compose.django.yml up -d django_db" ERROR
            Write-Log "  3. Update DATABASE_URL in .env to use SQLite: sqlite:///db.sqlite3" ERROR
            exit 1
        }
    }
    
    if ($pgService.Status -ne "Running") {
        Write-Log "Starting PostgreSQL service '$pgServiceName'..."
        Start-Service -Name $pgServiceName
        Start-Sleep -Seconds 3
    }
    
    # Verify the port from DATABASE_URL is actually reachable
    if (-not (Wait-ForTcpPort -Port $PgPort -TimeoutSeconds 10)) {
        Write-Log "PostgreSQL service '$pgServiceName' is running, but port $PgPort is not reachable." ERROR
        Write-Log "Your DATABASE_URL specifies port $PgPort, but the Windows service may be on a different port." ERROR
        Write-Log "Options:" ERROR
        Write-Log "  1. Update DATABASE_URL in .env to match the Windows service port (usually 5432)" ERROR
        Write-Log "  2. Use Docker Compose: docker-compose -f docker-compose.django.yml up -d django_db" ERROR
        Write-Log "  3. Check PostgreSQL configuration for the actual port" ERROR
        exit 1
    }
    Write-Log "PostgreSQL is running on port $PgPort (service: $pgServiceName)" SUCCESS
} else {
    # Verify Docker PostgreSQL is reachable
    if (-not (Wait-ForTcpPort -Port $PgPort -TimeoutSeconds 10)) {
        Write-Log "PostgreSQL Docker container is not reachable on port $PgPort. Check docker-compose logs." ERROR
        exit 1
    }
    Write-Log "PostgreSQL is running on port $PgPort (Docker)" SUCCESS
}

# --- Step 2: Migrations ---
if (-not $SkipMigrate) {
    Write-Log "[2/7] Running migrations..." STEP
    
    # Ensure Poetry environment is ready (this may create venv on first run)
    Write-Log "  Ensuring Poetry environment is ready..." STEP
    $envInfo = & poetry env info 2>&1
    if ($LASTEXITCODE -ne 0 -or $envInfo -like "*No virtualenv*" -or $envInfo -like "*No environment*") {
        Write-Log "  Poetry virtual environment not found. Installing dependencies (this may take 2-3 minutes)..." STEP
        Write-Log "  Please wait, this only happens on first run..." STEP
        $installOutput = & poetry install --no-interaction 2>&1
        if ($LASTEXITCODE -ne 0) {
            Write-Log "  Poetry install failed. Output:" ERROR
            $installOutput | Select-Object -Last 20 | ForEach-Object { Write-Log "    $_" ERROR }
            Write-Log "  You can skip migrations with: .\start_project.ps1 -SkipMigrate" ERROR
            exit 1
        }
        Write-Log "  Poetry environment ready." SUCCESS
    } else {
        Write-Log "  Poetry environment found." SUCCESS
    }
    
    # Test database connection first
    Write-Log "  Testing database connection..." STEP
    $dbCheck = & poetry run python manage.py check --database default 2>&1
    if ($LASTEXITCODE -ne 0) {
        Write-Log "  Database connection test failed:" ERROR
        $dbCheck | Select-Object -Last 10 | ForEach-Object { Write-Log "    $_" ERROR }
        Write-Log "  Check your DATABASE_URL in .env and that PostgreSQL is running on port $PgPort" ERROR
        exit 1
    }
    Write-Log "  Database connection OK." SUCCESS
    
    # Run migrations
    Write-Log "  Running migrations..." STEP
    $migrateOk = $false
    foreach ($attempt in 1..3) {
        try {
            $migrateOutput = & poetry run python manage.py migrate 2>&1
            $migrateExitCode = $LASTEXITCODE
            if ($migrateExitCode -eq 0) {
                $migrateOk = $true
                # Show last few lines of output
                $outputLines = $migrateOutput | Select-Object -Last 5
                if ($outputLines) {
                    $outputLines | ForEach-Object { Write-Log "    $_" }
                }
                break
            } else {
                Write-Log "  Migration attempt $attempt failed (exit code: $migrateExitCode)" ERROR
                $migrateOutput | Select-Object -Last 15 | ForEach-Object { Write-Log "    $_" ERROR }
            }
        } catch {
            Write-Log "  Migration attempt $attempt threw exception: $_" ERROR
        }
        if ($attempt -lt 3) {
            Write-Log "  Retrying in 3s..." STEP
            Start-Sleep -Seconds 3
        }
    }
    if (-not $migrateOk) {
        Write-Log "Migrations failed after 3 attempts." ERROR
        Write-Log "Check:" ERROR
        Write-Log "  - DATABASE_URL in .env is correct" ERROR
        Write-Log "  - PostgreSQL is running on port $PgPort" ERROR
        Write-Log "  - Database 'hiseas' exists and user 'postgres' has access" ERROR
        Write-Log "You can skip migrations with: .\start_project.ps1 -SkipMigrate" ERROR
        exit 1
    }
    Write-Log "Migrations OK." SUCCESS
} else {
    Write-Log "[2/7] Skipping migrations (-SkipMigrate)." STEP
}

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
    $boPath = (Resolve-Path $boPath).Path
    if (Test-Path $boPath) {
        Write-Log "[4/7] Starting backoffice on $BackofficeUrl ..." STEP
        $boCmd = "Set-Location '$boPath'; if (-not (Test-Path node_modules)) { pnpm install }; pnpm dev"
        $boProc = Start-Process powershell -ArgumentList "-NoExit", "-Command", $boCmd -PassThru
        $backofficePid = $boProc.Id
        Start-Sleep -Seconds 3
        Write-Log "Backoffice starting at $BackofficeUrl (PID $backofficePid)" SUCCESS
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
    $sfPath = (Resolve-Path $sfPath).Path
    if (Test-Path $sfPath) {
        Write-Log "[5/7] Starting storefront on $StorefrontUrl ..." STEP
        $sfCmd = "Set-Location '$sfPath'; if (-not (Test-Path node_modules)) { pnpm install }; pnpm dev"
        $sfProc = Start-Process powershell -ArgumentList "-NoExit", "-Command", $sfCmd -PassThru
        $storefrontPid = $sfProc.Id
        Start-Sleep -Seconds 3
        Write-Log "Storefront starting at $StorefrontUrl (PID $storefrontPid)" SUCCESS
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
    # Give servers a moment to fully initialize
    Start-Sleep -Seconds 2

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
