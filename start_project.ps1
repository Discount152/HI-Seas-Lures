#Requires -Version 5.1
<#
.SYNOPSIS
  Start the HI Seas Lures dev environment: PostgreSQL, Workers API, unified Storefront (+ /bo), Cursor, and Opera.
.DESCRIPTION
  1. Ensures PostgreSQL: starts Docker Desktop if needed, then starts Postgres via Docker Compose or Windows service.
  2. Runs Drizzle db:push (API schema).
  3. Starts Workers API (wrangler dev)  (http://localhost:8787)  in a new window.
  4. Starts unified Next.js storefront (http://localhost:3001, back office at /bo) in a new window.
  5. Opens Cursor IDE at the repo root.
  6. Opens Opera with tabs for all services.
.PARAMETER SkipMigrate
  Skip running database migrations.
.PARAMETER NoBrowser
  Do not open Opera.
.PARAMETER NoCursor
  Do not open Cursor IDE.
.PARAMETER NoStorefront
  Do not start the storefront app.
.PARAMETER LegacyBackoffice
  Also start the legacy standalone backoffice app (http://localhost:3000). Prefer /bo on the storefront.
#>
[CmdletBinding()]
param(
    [switch]$SkipMigrate,
    [switch]$NoBrowser,
    [switch]$NoCursor,
    [switch]$NoStorefront,
    [switch]$LegacyBackoffice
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
$ApiPort        = 8787
$BackofficeDir  = "backoffice"
$BackofficePort = 3000
$StorefrontDir  = "storefront"
$StorefrontPort = 3001

$ApiUrl         = "http://localhost:$ApiPort"
$BackofficeUrl  = "http://localhost:$BackofficePort"
$StorefrontUrl  = "http://localhost:$StorefrontPort"
$BackofficeInStorefrontUrl = "$StorefrontUrl/bo"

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
if (-not (Test-Path (Join-Path $RepoRoot "pnpm-workspace.yaml"))) {
    Write-Log "pnpm-workspace.yaml not found. Run this script from the repo root." ERROR
    exit 1
}

# DATABASE_URL for PostgreSQL check: from .env or packages/api/.dev.vars
$apiDevVars = Join-Path $RepoRoot "packages\api\.dev.vars"
if (-not (Test-Path (Join-Path $RepoRoot ".env")) -and -not (Test-Path $apiDevVars)) {
    Write-Log "Neither .env nor packages/api/.dev.vars found. Copy packages/api/.dev.vars.example to .dev.vars for API." ERROR
    exit 1
}

# Check pnpm
try {
    $pnpmVersion = & pnpm --version 2>&1
    if ($LASTEXITCODE -ne 0) { throw "not found" }
    Write-Log "pnpm: $pnpmVersion"
} catch {
    Write-Log "pnpm is not installed or not on PATH. Install: npm install -g pnpm" ERROR
    exit 1
}

Write-Host ""
Write-Log "========================================" STEP
Write-Log "  HI Seas Lures - Dev Environment" STEP
Write-Log "========================================" STEP
Write-Host ""

# --- Step 1: PostgreSQL ---
Write-Log "[1/6] Checking PostgreSQL..." STEP

# Try to extract port from DATABASE_URL in .env or packages/api/.dev.vars
$dbPortFromEnv = $null
foreach ($f in @((Join-Path $RepoRoot ".env"), $apiDevVars)) {
    if (Test-Path $f) {
        $envContent = Get-Content $f -Raw

        if ($envContent -match 'DATABASE_URL=.*?://.*?:(\d+)/') {
            $dbPortFromEnv = [int]$matches[1]
            $PgPort = $dbPortFromEnv
            Write-Log "Detected PostgreSQL port $PgPort from DATABASE_URL" STEP
            break
        }
    }
}

# Check for Docker Compose PostgreSQL (if DATABASE_URL uses port 5432 - local dev)
$dockerComposeFile = Join-Path $RepoRoot "docker-compose.yml"
$usingDocker = $false
if ((Test-Path $dockerComposeFile) -and ($dbPortFromEnv -eq 5432 -or $null -eq $dbPortFromEnv)) {
    if (-not (Start-DockerDesktopIfNeeded)) {
        Write-Log "Skipping Docker Compose; will try Windows PostgreSQL service or exit." STEP
    } else {
        try {
            $dockerPs = docker ps --format "{{.Names}}" 2>&1
            if ($dockerPs -like "*hiseas*db*" -or $dockerPs -like "*_db_*") {
                $usingDocker = $true
                Write-Log "PostgreSQL running in Docker Compose (db)" STEP
            } elseif ($LASTEXITCODE -eq 0) {
                # Docker is available but container not running, try to start it
                Write-Log "Starting PostgreSQL via Docker Compose..." STEP
                Push-Location $RepoRoot
                docker-compose up -d db 2>&1 | Out-Null
                Pop-Location
                Start-Sleep -Seconds 5
                $PgPort = if ($dbPortFromEnv) { $dbPortFromEnv } else { 5432 }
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
            Write-Log "  2. Use Docker Compose: docker-compose up -d db" ERROR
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
        Write-Log "  2. Use Docker Compose: docker-compose up -d db" ERROR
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

# --- Step 2: Migrations (Drizzle db:push) ---
if (-not $SkipMigrate) {
    Write-Log "[2/6] Running Drizzle db:push..." STEP
    
    if (-not (Test-Path $apiDevVars)) {
        Write-Log "  packages/api/.dev.vars not found. Copy from .dev.vars.example and set DATABASE_URL." ERROR
        Write-Log "  You can skip migrations with: .\start_project.ps1 -SkipMigrate" ERROR
        exit 1
    }
    
    $apiPath = Join-Path $RepoRoot "packages\api"
    Push-Location $apiPath
    try {
        if (-not (Test-Path "node_modules")) {
            Write-Log "  Installing API dependencies..." STEP
            & pnpm install 2>&1 | Out-Null
        }
        $migrateOutput = & pnpm db:push 2>&1
        $migrateExitCode = $LASTEXITCODE
        Pop-Location
        if ($migrateExitCode -eq 0) {
            Write-Log "  db:push OK." SUCCESS
        } else {
            Write-Log "  db:push failed (exit code: $migrateExitCode)" ERROR
            $migrateOutput | Select-Object -Last 15 | ForEach-Object { Write-Log "    $_" ERROR }
            Write-Log "  Check DATABASE_URL in packages/api/.dev.vars and PostgreSQL on port $PgPort" ERROR
            Write-Log "  You can skip migrations with: .\start_project.ps1 -SkipMigrate" ERROR
            exit 1
        }
    } catch {
        Pop-Location
        Write-Log "  db:push threw exception: $_" ERROR
        exit 1
    }
} else {
    Write-Log "[2/6] Skipping migrations (-SkipMigrate)." STEP
}

# --- Step 3: Workers API ---
Write-Log "[3/6] Starting Workers API on $ApiUrl ..." STEP
$apiPath = Join-Path $RepoRoot "packages\api"
$apiCmd = "Set-Location '$apiPath'; if (-not (Test-Path node_modules)) { pnpm install }; pnpm dev"
$apiProc = Start-Process powershell -ArgumentList "-NoExit", "-Command", $apiCmd -PassThru
Start-Sleep -Seconds 5

if (-not (Wait-ForTcpPort -Port $ApiPort -TimeoutSeconds 25)) {
    Write-Log "Workers API did not start on port $ApiPort. Check the API window for errors." ERROR
} else {
    Write-Log "Workers API is running at $ApiUrl" SUCCESS
}

# --- Step 4: Legacy backoffice (optional) ---
$backofficePid = $null
if ($LegacyBackoffice) {
    $boPath = Join-Path $RepoRoot $BackofficeDir
    $boPath = (Resolve-Path $boPath).Path
    if (Test-Path $boPath) {
        Write-Log "[4/6] Starting legacy backoffice on $BackofficeUrl ..." STEP
        $boCmd = "Set-Location '$boPath'; if (-not (Test-Path node_modules)) { pnpm install }; pnpm dev"
        $boProc = Start-Process powershell -ArgumentList "-NoExit", "-Command", $boCmd -PassThru
        $backofficePid = $boProc.Id
        Start-Sleep -Seconds 3
        Write-Log "Legacy backoffice starting at $BackofficeUrl (PID $backofficePid)" SUCCESS
    } else {
        Write-Log "[4/6] Legacy backoffice directory not found. Skipping." STEP
    }
} else {
    Write-Log "[4/6] Skipping legacy backoffice (use -LegacyBackoffice to start it). Back office: $BackofficeInStorefrontUrl" STEP
}

# --- Step 5: Storefront ---
$storefrontPid = $null
if (-not $NoStorefront) {
    $sfPath = Join-Path $RepoRoot $StorefrontDir
    $sfPath = (Resolve-Path $sfPath).Path
    if (Test-Path $sfPath) {
        Write-Log "[5/6] Starting storefront on $StorefrontUrl (back office at /bo) ..." STEP
        $sfCmd = "Set-Location '$sfPath'; if (-not (Test-Path node_modules)) { pnpm install }; pnpm dev"
        $sfProc = Start-Process powershell -ArgumentList "-NoExit", "-Command", $sfCmd -PassThru
        $storefrontPid = $sfProc.Id
        Start-Sleep -Seconds 3
        Write-Log "Storefront starting at $StorefrontUrl (PID $storefrontPid)" SUCCESS
    } else {
        Write-Log "[5/6] Storefront directory not found. Skipping." STEP
    }
} else {
    Write-Log "[5/6] Skipping storefront (-NoStorefront)." STEP
}

# --- Step 6: Cursor IDE ---
if (-not $NoCursor) {
    Write-Log "[6/6] Opening Cursor IDE..." STEP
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
    Write-Log "[6/6] Skipping Cursor IDE (-NoCursor)." STEP
}

# --- Browser ---
if (-not $NoBrowser) {
    Write-Log "Opening Opera browser..." STEP
    # Give servers a moment to fully initialize
    Start-Sleep -Seconds 2

    $operaPaths = @(
        "$env:LOCALAPPDATA\Programs\Opera\launcher.exe",
        "$env:LOCALAPPDATA\Programs\Opera\opera.exe",
        "${env:ProgramFiles}\Opera\launcher.exe",
        "${env:ProgramFiles(x86)}\Opera\launcher.exe"
    )
    $operaExe = $operaPaths | Where-Object { Test-Path $_ } | Select-Object -First 1

    $urls = @($ApiUrl)
    if (-not $NoStorefront) {
        $urls += $StorefrontUrl
        $urls += $BackofficeInStorefrontUrl
    }
    if ($LegacyBackoffice) { $urls += $BackofficeUrl }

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
    Write-Log "Skipping browser (-NoBrowser)." STEP
}

# --- Save state for stop_project.ps1 ---
$stateObj = @{
    ServerPid     = if ($apiProc) { $apiProc.Id } else { $null }
    BackofficePid = $backofficePid
    StorefrontPid = $storefrontPid
    ApiPort       = $ApiPort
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
Write-Log "  Workers API:       $ApiUrl" SUCCESS
if (-not $NoStorefront) {
    Write-Log "  Storefront:        $StorefrontUrl" SUCCESS
    Write-Log "  Back office:       $BackofficeInStorefrontUrl" SUCCESS
}
if ($LegacyBackoffice) { Write-Log "  Legacy backoffice: $BackofficeUrl" SUCCESS }
Write-Host ""
Write-Log "  Stop everything:   .\stop_project.ps1"
Write-Host ""
