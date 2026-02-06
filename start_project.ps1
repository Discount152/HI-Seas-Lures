#Requires -Version 5.1
<#
.SYNOPSIS
  Start the myshop Django dev environment (prereqs, containers, server, browser). Optionally start Next.js backoffice.
.DESCRIPTION
  Compose-first: if a compose file exists, always start it (unless -SkipContainers).
  Ensures repo root, config, Postgres readiness (parsed port), migrations, then server and browser.
  By default, also starts the Next.js backoffice (localhost:3000) if .\backoffice exists. Use -NoBackoffice to skip.
.PARAMETER UseSqliteDefault
  When DATABASE_URL is missing/empty, set it to sqlite:///db.sqlite3 (otherwise script stops with options).
.PARAMETER SkipContainers
  Do not start any compose stack (use when DB is remote or already running).
.PARAMETER Port
  Override server port (default: 8000). Use when default is in use.
.PARAMETER AutoInstall
  If Docker or Poetry is missing, attempt install via winget (when available).
.PARAMETER OpenCursor
  Open Cursor editor at repo root after starting.
.PARAMETER NoBrowser
  Do not open the browser to the app URL.
.PARAMETER NoMigrate
  Skip running database migrations.
.PARAMETER Install
  Force poetry install before starting.
.PARAMETER Force
  Restart containers (compose down then up) before starting server.
.PARAMETER NoDetach
  Run the Django server in the current window (default: new window).
.PARAMETER NoBackoffice
  Do not start the Next.js backoffice app. By default it starts when .\backoffice exists.
#>
[CmdletBinding()]
param(
    [switch]$UseSqliteDefault,
    [switch]$SkipContainers,
    [int]$Port = 0,
    [switch]$AutoInstall,
    [switch]$OpenCursor,
    [switch]$NoBrowser,
    [switch]$NoMigrate,
    [switch]$Install,
    [switch]$Force,
    [switch]$NoDetach,
    [switch]$NoBackoffice
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

# --- Config ---
$RepoRoot     = $PSScriptRoot
$LogDir       = Join-Path $RepoRoot "logs"
$LogFile      = Join-Path $LogDir "startup.log"
$StateFile    = Join-Path $RepoRoot ".start_project_state.json"
$DefaultPort  = 8000
$BaseUrl      = "http://localhost"
$BackofficeDir = "backoffice"
$BackofficePort = 3000
$BackofficeUrl  = "http://localhost:3000"
$ComposeGenerated = "compose.generated.yml"
$ComposeProjectName = "myshop-dev"
$script:ContainersStarted = $false

function Write-Log { param([string]$Message, [string]$Level = "INFO")
    $ts = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    $line = "[$ts] [$Level] $Message"
    if (-not (Test-Path $LogDir)) { New-Item -ItemType Directory -Path $LogDir -Force | Out-Null }
    Add-Content -Path $LogFile -Value $line -ErrorAction SilentlyContinue
    if ($Level -eq "ERROR") { Write-Host $Message -ForegroundColor Red } else { Write-Host $Message }
}

function Assert-RepoRoot {
    Set-Location $RepoRoot
    if (-not (Test-Path (Join-Path $RepoRoot "pyproject.toml"))) {
        Write-Log "Run from repo root or fix repo layout. Expected pyproject.toml in: $RepoRoot" ERROR
        exit 1
    }
    Write-Log "Repo root: $RepoRoot"
}

function Assert-ExecutionPolicy {
    $policy = Get-ExecutionPolicy -Scope CurrentUser -ErrorAction SilentlyContinue
    if ($policy -eq "Restricted" -or $policy -eq "Undefined") {
        Write-Log "Script execution is blocked. Run this in PowerShell (as yourself):" ERROR
        Write-Log "  Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned" ERROR
        Write-Log "Then run .\start_project.ps1 again." ERROR
        exit 1
    }
}

# Parse DATABASE_URL using System.Uri (scheme substitution) and URL-decode credentials.
# Handles special chars in user/password; explicit port detected only in host:port segment.
function Parse-DatabaseUrl {
    $raw = Get-Content (Join-Path $RepoRoot ".env") -ErrorAction SilentlyContinue | Where-Object { $_ -match '^\s*DATABASE_URL\s*=' } | Select-Object -First 1
    if (-not $raw -or $raw -notmatch 'postgres(ql)?://') { return $null }
    if ($raw -notmatch '=\s*(.+)') { return $null }
    $url = $Matches[1].Trim().Trim('"').Trim("'")
    if ([string]::IsNullOrWhiteSpace($url)) { return $null }
    # Substitute scheme so System.Uri can parse (postgres isn't a known scheme).
    $substituted = $url -replace '^postgres(ql)?://', 'http://'
    try {
        $uri = [System.Uri]$substituted
    } catch {
        return $null
    }
    $dbHost = $uri.Host
    $db = $uri.AbsolutePath.TrimStart('/')
    # Port: Uri.Port is 80 for http when no port in URL; use 5432 for Postgres unless explicit port in host:port segment.
    $authority = $substituted.Substring($substituted.IndexOf("//") + 2)
    $slashIdx = $authority.IndexOf('/')
    if ($slashIdx -ge 0) { $authority = $authority.Substring(0, $slashIdx) }
    $hostPortSegment = if ($authority.Contains('@')) { $authority.Substring($authority.LastIndexOf('@') + 1) } else { $authority }
    $hasExplicitPort = $hostPortSegment -match ':\d+$'
    $portNum = if ($hasExplicitPort -and $uri.Port -ne 80) { $uri.Port } else { 5432 }
    # Credentials: split UserInfo on first colon only; URL-decode both parts.
    $user = ''
    $password = ''
    if (-not [string]::IsNullOrEmpty($uri.UserInfo)) {
        $parts = $uri.UserInfo -split ':', 2
        $user = [System.Net.WebUtility]::UrlDecode($parts[0])
        $password = if ($parts.Length -gt 1) { [System.Net.WebUtility]::UrlDecode($parts[1]) } else { '' }
    }
    return @{
        IsPostgres = $true
        Host      = $dbHost
        Port      = $portNum
        User      = $user
        Password  = $password
        Db        = $db
        RawUrl    = $url
    }
}

function Get-EnvDatabaseUrl {
    $envPath = Join-Path $RepoRoot ".env"
    if (-not (Test-Path $envPath)) { return $null }
    $line = Get-Content $envPath -ErrorAction SilentlyContinue | Where-Object { $_ -match '^\s*DATABASE_URL\s*=' } | Select-Object -First 1
    if (-not $line -or $line -notmatch '=\s*(.+)') { return $null }
    return $Matches[1].Trim().Trim('"').Trim("'")
}

function Ensure-EnvFile {
    $envPath = Join-Path $RepoRoot ".env"
    $examplePath = Join-Path $RepoRoot ".env.example"
    if (-not (Test-Path $envPath)) {
        if (Test-Path $examplePath) {
            Copy-Item $examplePath $envPath
            Write-Log "Created .env from .env.example. Fill SECRET_KEY and DATABASE_URL if needed."
        } else {
            Write-Log "Missing .env and no .env.example. Create .env with at least: DEBUG, SECRET_KEY, ALLOWED_HOSTS, DATABASE_URL" ERROR
            exit 1
        }
    }
    $dbUrl = Get-EnvDatabaseUrl
    if ([string]::IsNullOrWhiteSpace($dbUrl)) {
        if ($UseSqliteDefault) {
            $defaultSqlite = "sqlite:///db.sqlite3"
            $content = Get-Content $envPath -Raw -ErrorAction SilentlyContinue
            if (-not ($content -match 'DATABASE_URL\s*=')) { Add-Content -Path $envPath -Value "DATABASE_URL=$defaultSqlite" }
            else { (Get-Content $envPath) -replace 'DATABASE_URL\s*=.*', "DATABASE_URL=$defaultSqlite" | Set-Content $envPath }
            Write-Log "DATABASE_URL was empty; set to SQLite ( -UseSqliteDefault )."
            return
        }
        Write-Log "DATABASE_URL is missing or empty in .env. Choose one:" ERROR
        Write-Log "  1. Set DATABASE_URL=sqlite:///db.sqlite3 in .env (no DB server), or" ERROR
        Write-Log "  2. Set DATABASE_URL=postgres://user:password@host:port/dbname and ensure Docker/compose is configured." ERROR
        Write-Log "To set SQLite automatically, run: .\start_project.ps1 -UseSqliteDefault" ERROR
        exit 1
    }
}

function Test-DatabaseUrlIsPostgres {
    $parsed = Parse-DatabaseUrl
    return ($null -ne $parsed -and $parsed.IsPostgres)
}

function Get-PortInUse {
    param([int]$Port)
    try {
        $conn = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
        if ($null -ne $conn) { return $true }
    } catch { }
    try {
        $t = Test-NetConnection -ComputerName 127.0.0.1 -Port $Port -WarningAction SilentlyContinue -ErrorAction SilentlyContinue
        return ($null -ne $t -and $t.TcpTestSucceeded)
    } catch { }
    return $false
}

function Get-AvailablePort {
    param([int]$PreferredPort = $DefaultPort)
    $port = $PreferredPort
    $max = 10
    while (Get-PortInUse -Port $port) {
        $port++
        if (($port - $PreferredPort) -ge $max) {
            Write-Log "Ports $PreferredPort..$($PreferredPort + $max - 1) are in use. Free a port or run with -Port <port>." ERROR
            exit 1
        }
        Write-Log "Port $($port - 1) in use; trying $port"
    }
    return $port
}

function Test-DockerReachable {
    try {
        $out = & docker version 2>&1 | Out-String
        return ($out -match "Server:")
    } catch { return $false }
}

function Start-DockerDesktopIfNeeded {
    if (Test-DockerReachable) { return $true }
    $paths = @(
        "${env:ProgramFiles}\Docker\Docker\Docker Desktop.exe",
        "${env:ProgramFiles(x86)}\Docker\Docker\Docker Desktop.exe",
        "$env:LOCALAPPDATA\Docker\Docker Desktop.exe"
    )
    $exe = $paths | Where-Object { Test-Path $_ } | Select-Object -First 1
    if (-not $exe) {
        if ($AutoInstall) {
            $winget = Get-Command winget -ErrorAction SilentlyContinue
            if ($winget) {
                Write-Log "Installing Docker Desktop via winget..."
                & winget install --id Docker.DockerDesktop -e --accept-source-agreements --accept-package-agreements 2>&1 | Out-Null
                if (Test-Path $paths[0]) { $exe = $paths[0] }
            }
        }
        if (-not $exe) {
            Write-Log "Docker is not reachable and Docker Desktop was not found." ERROR
            Write-Log "Install: winget install Docker.DockerDesktop (or start Docker Desktop if already installed)." ERROR
            return $false
        }
    }
    Write-Log "Starting Docker Desktop..."
    Start-Process -FilePath $exe -WindowStyle Hidden
    $timeout = 90
    $elapsed = 0
    while ($elapsed -lt $timeout) {
        Start-Sleep -Seconds 3
        $elapsed += 3
        if (Test-DockerReachable) { Write-Log "Docker is ready."; return $true }
        Write-Log "Waiting for Docker... ($elapsed s)"
    }
    Write-Log "Docker did not become ready in ${timeout}s. Start Docker Desktop manually and run the script again." ERROR
    return $false
}

function Wait-ForTcpPort {
    param([string]$HostAddr = "127.0.0.1", [int]$Port, [int]$TimeoutSeconds = 30)
    $elapsed = 0
    while ($elapsed -lt $TimeoutSeconds) {
        try {
            $c = New-Object System.Net.Sockets.TcpClient
            $c.ConnectAsync($HostAddr, $Port).Wait(2000) | Out-Null
            $c.Close(); return $true
        } catch { }
        Start-Sleep -Seconds 2
        $elapsed += 2
    }
    return $false
}

function Get-ExistingComposeFile {
    $names = @("compose.yml", "compose.yaml", "docker-compose.yml", "docker-compose.yaml")
    foreach ($n in $names) {
        $p = Join-Path $RepoRoot $n
        if (Test-Path $p) { return $n }
    }
    return $null
}

# Returns list of compose service names (for DB host classification).
function Get-ComposeServiceNames {
    param([string]$ComposeFile)
    $fullPath = Join-Path $RepoRoot $ComposeFile
    if (-not (Test-Path $fullPath)) { return @() }
    try {
        $servicesOut = & docker compose -p $ComposeProjectName -f $fullPath config --services 2>&1
        if ($LASTEXITCODE -ne 0) { return @() }
        return @($servicesOut | Where-Object { $_ -and $_.Trim() -match '\S' })
    } catch { return @() }
}

# Classify DB: Local (localhost/127.0.0.1/empty), ComposeService (host in compose services), Remote.
function Get-DbClassification {
    param([string]$ComposeFileUsed)
    $parsed = Parse-DatabaseUrl
    if (-not $parsed -or -not $parsed.IsPostgres) { return "None" }
    $dbHost = $parsed.Host
    if ([string]::IsNullOrWhiteSpace($dbHost) -or $dbHost -eq "localhost" -or $dbHost -eq "127.0.0.1") {
        return "Local"
    }
    if ($ComposeFileUsed) {
        $services = Get-ComposeServiceNames -ComposeFile $ComposeFileUsed
        foreach ($s in $services) {
            if ($dbHost -eq $s) { return "ComposeService" }
        }
    }
    return "Remote"
}

# Detect Postgres service name and host-mapped port from compose (no YAML parsing).
# Priority: postgres, db, database; then try each service with "port <service> 5432".
# Returns @{ ServiceName = "postgres"; HostPort = 5433 } or $null if no port mapping.
function Get-ComposePostgresServiceAndPort {
    param([string]$ComposeFile)
    $fullPath = Join-Path $RepoRoot $ComposeFile
    if (-not (Test-Path $fullPath)) { return $null }
    $proj = $ComposeProjectName
    try {
        $servicesOut = & docker compose -p $proj -f $fullPath config --services 2>&1
        if ($LASTEXITCODE -ne 0) { return $null }
        $services = @($servicesOut | Where-Object { $_ -and $_.Trim() -match '\S' })
        $candidates = @("postgres", "db", "database")
        $toTry = @()
        foreach ($c in $candidates) { if ($services -contains $c) { $toTry += $c } }
        foreach ($s in $services) { if ($toTry -notcontains $s) { $toTry += $s } }
        foreach ($serviceName in $toTry) {
            $portOut = & docker compose -p $proj -f $fullPath port $serviceName 5432 2>&1
            if ($LASTEXITCODE -eq 0 -and -not [string]::IsNullOrWhiteSpace($portOut)) {
                $portOut = $portOut.Trim()
                if ($portOut -match ':(\d+)\s*$') {
                    $hostPort = [int]$Matches[1]
                    return @{ ServiceName = $serviceName; HostPort = $hostPort }
                }
            }
        }
        return $null
    } catch { return $null }
}

function New-ComposeGenerated {
    $parsed = Parse-DatabaseUrl
    if (-not $parsed -or -not $parsed.IsPostgres) { return $null }
    # Host must be localhost/127 for generated compose
    if ($parsed.Host -and $parsed.Host -ne "localhost" -and $parsed.Host -ne "127.0.0.1") { return $null }
    $path = Join-Path $RepoRoot $ComposeGenerated
    $portMap = "$($parsed.Port):5432"
    $pgUser = $parsed.User
    $pgDb = $parsed.Db
    $pgPass = $parsed.Password
    if ([string]::IsNullOrWhiteSpace($pgPass)) {
        Write-Log "DATABASE_URL is missing a password; set it in .env (e.g. postgres://user:yourpassword@127.0.0.1:5432/dbname)." ERROR
        Write-Log "For dev-only trust (no password), we could set POSTGRES_HOST_AUTH_METHOD=trust; not done by default." ERROR
        exit 1
    }
    $yaml = @"
# Generated by start_project.ps1 - do not edit; use compose.yml for overrides
services:
  postgres:
    image: postgres:16-alpine
    container_name: myshop-postgres-dev
    environment:
      POSTGRES_USER: $pgUser
      POSTGRES_PASSWORD: $pgPass
      POSTGRES_DB: $pgDb
    ports:
      - "$portMap"
    volumes:
      - myshop_postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U $pgUser -d $pgDb"]
      interval: 3s
      timeout: 3s
      retries: 10

volumes:
  myshop_postgres_data:
"@
    Set-Content -Path $path -Value $yaml -Encoding UTF8
    Write-Log "Generated $ComposeGenerated (Postgres, port $($parsed.Port))."
    return $path
}

function Start-Containers {
    param([string]$ComposeFile, [switch]$ForceRestart)
    if (-not $ComposeFile) { return }
    $fullPath = Join-Path $RepoRoot $ComposeFile
    if (-not (Test-Path $fullPath)) { return }
    $proj = $ComposeProjectName
    if ($ForceRestart) {
        Write-Log "Restarting containers (-Force)..."
        $prevErrorAction = $ErrorActionPreference
        $ErrorActionPreference = 'Continue'
        try { & docker compose -p $proj -f $fullPath down 2>&1 | Out-Null } finally { $ErrorActionPreference = $prevErrorAction }
    }
    Write-Log "Starting containers: $ComposeFile (project: $proj)"
    $prevErrorAction = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try {
        & docker compose -p $proj -f $fullPath up -d --remove-orphans 2>&1 | Out-Null
    } finally {
        $ErrorActionPreference = $prevErrorAction
    }
    if ($LASTEXITCODE -ne 0) {
        Write-Log "docker compose up failed. Check Docker and $ComposeFile" ERROR
        exit 1
    }
    $script:ContainersStarted = $true
}

# Wait for Postgres: prefer docker compose exec <serviceName> pg_isready; fallback TCP on 127.0.0.1:<hostPort>.
# $PostgresInfo: @{ ServiceName = "postgres"; HostPort = 5433 } from Get-ComposePostgresServiceAndPort (optional).
function Wait-ForPostgresReady {
    param([int]$TimeoutSeconds = 45, [hashtable]$PostgresInfo = $null)
    $parsed = Parse-DatabaseUrl
    if (-not $parsed) { return $true }
    $checkPort = $parsed.Port
    $checkHost = $parsed.Host
    if ($PostgresInfo -and $PostgresInfo.HostPort -gt 0) {
        $checkPort = $PostgresInfo.HostPort
        Write-Log "Postgres service: $($PostgresInfo.ServiceName), host port: $checkPort"
    }
    $isLocalHost = ($checkHost -eq "localhost" -or $checkHost -eq "127.0.0.1" -or [string]::IsNullOrWhiteSpace($checkHost))
    if (-not $isLocalHost) {
        Write-Log "DATABASE_URL host is '$checkHost' (service name). Using compose host port $checkPort for readiness."
    }
    if ($script:ComposeFileUsed -and $PostgresInfo -and $PostgresInfo.ServiceName) {
        $fullPath = Join-Path $RepoRoot $script:ComposeFileUsed
        $proj = $ComposeProjectName
        try {
            $out = & docker compose -p $proj -f $fullPath exec -T $PostgresInfo.ServiceName pg_isready -U $parsed.User -d $parsed.Db 2>&1
            if ($LASTEXITCODE -eq 0) {
                Write-Log "Postgres is ready (compose exec $($PostgresInfo.ServiceName) pg_isready)."
                return $true
            }
        } catch { }
    }
    if (Wait-ForTcpPort -HostAddr "127.0.0.1" -Port $checkPort -TimeoutSeconds $TimeoutSeconds) {
        Write-Log "Postgres is reachable on 127.0.0.1:$checkPort."
        return $true
    }
    Write-Log "Postgres did not become reachable on 127.0.0.1:$checkPort. Check containers and port mapping." ERROR
    return $false
}

function Ensure-Poetry {
    try {
        $v = & poetry --version 2>&1
        if ($LASTEXITCODE -ne 0) { throw "not found" }
        Write-Log "Poetry: $v"
        return $true
    } catch {
        if ($AutoInstall) {
            $winget = Get-Command winget -ErrorAction SilentlyContinue
            if ($winget) {
                Write-Log "Installing Python via winget..."
                & winget install --id Python.Python.3.12 -e --accept-source-agreements --accept-package-agreements 2>&1 | Out-Null
                $env:Path = [System.Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path", "User")
                $pip = Get-Command pip2 -ErrorAction SilentlyContinue; if (-not $pip) { $pip = Get-Command pip -ErrorAction SilentlyContinue }
                if ($pip) {
                    & pip install poetry 2>&1 | Out-Null
                    $env:Path = [System.Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path", "User")
                    if (Get-Command poetry -ErrorAction SilentlyContinue) { Write-Log "Poetry installed."; return $true }
                }
            }
        }
        Write-Log "Poetry is not installed or not on PATH." ERROR
        Write-Log "Install: winget install Python.Python.3.12 then pip install poetry" ERROR
        Write-Log "Or: https://python-poetry.org/docs/#installation" ERROR
        exit 1
    }
}

function Invoke-Migrate {
    $ok = $false
    foreach ($attempt in 1..3) {
        try {
            & poetry run python manage.py migrate 2>&1 | Out-Null
            if ($LASTEXITCODE -eq 0) { $ok = $true; break }
        } catch { }
        if ($attempt -lt 3) {
            Write-Log "Migrate attempt $attempt failed; retrying in 3s..."
            Start-Sleep -Seconds 3
        }
    }
    if (-not $ok) {
        Write-Log "Migrations failed. Check .env DATABASE_URL and that the database is running." ERROR
        exit 1
    }
    Write-Log "Migrations OK."
}

function Test-ServerAlive {
    param([string]$Url, [int]$TimeoutSeconds = 30)
    $elapsed = 0
    while ($elapsed -lt $TimeoutSeconds) {
        try {
            $r = Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec 3 -ErrorAction SilentlyContinue
            return $r.StatusCode
        } catch {
            if ($_.Exception.Response) { return $_.Exception.Response.StatusCode.value__ }
        }
        Start-Sleep -Seconds 2
        $elapsed += 2
    }
    return $null
}

function Open-CursorIfRequested {
    if (-not $OpenCursor) { return }
    $cursor = Get-Command cursor -ErrorAction SilentlyContinue
    if ($cursor) {
        & cursor $RepoRoot 2>&1 | Out-Null
        Write-Log "Opened Cursor at repo root."
        return
    }
    $paths = @(
        "$env:LOCALAPPDATA\Programs\cursor\Cursor.exe",
        "${env:ProgramFiles}\Cursor\Cursor.exe"
    )
    $exe = $paths | Where-Object { Test-Path $_ } | Select-Object -First 1
    if ($exe) {
        Start-Process -FilePath $exe -ArgumentList $RepoRoot
        Write-Log "Opened Cursor at repo root."
    } else {
        Write-Log "Cursor not found; skipped -OpenCursor."
    }
}

# --- Main ---
Assert-ExecutionPolicy
Assert-RepoRoot
Ensure-EnvFile
$null = Ensure-Poetry

if ($Install) {
    Write-Log "Running poetry install..."
    & poetry install 2>&1 | Out-Null
}

# Compose-first: if any compose file exists, always start it (unless -SkipContainers).
$script:ComposeFileUsed = $null
$composeFile = Get-ExistingComposeFile

if ($composeFile -and -not $SkipContainers) {
    if (-not (Test-DockerReachable)) {
        if (-not (Start-DockerDesktopIfNeeded)) { exit 1 }
    }
    Start-Containers -ComposeFile $composeFile -ForceRestart:$Force
    $script:ComposeFileUsed = $composeFile
}

# If no compose exists but we use Postgres on localhost, generate and start.
$parsed = Parse-DatabaseUrl
$usesPostgres = ($null -ne $parsed -and $parsed.IsPostgres)
if ($usesPostgres -and -not $composeFile -and -not $SkipContainers) {
    $isLocal = ($parsed.Host -eq "localhost" -or $parsed.Host -eq "127.0.0.1" -or [string]::IsNullOrWhiteSpace($parsed.Host))
    if ($isLocal) {
        if (-not (Test-DockerReachable)) {
            if (-not (Start-DockerDesktopIfNeeded)) { exit 1 }
        }
        New-ComposeGenerated | Out-Null
        $composeFile = $ComposeGenerated
        Start-Containers -ComposeFile $composeFile -ForceRestart:$Force
        $script:ComposeFileUsed = $composeFile
    } else {
        Write-Log "Using remote DB: $($parsed.Host) (no local container started)."
    }
}

# Guard: -SkipContainers with a host that looks like a compose service name (e.g. postgres, db) would cause TCP to fail.
if ($SkipContainers -and $usesPostgres) {
    $h = $parsed.Host
    $isLocal = [string]::IsNullOrWhiteSpace($h) -or $h -eq 'localhost' -or $h -eq '127.0.0.1'
    if (-not $isLocal) {
        $noDot = $h.IndexOf('.') -lt 0
        $isIPv4 = $h -match '^\d{1,3}(\.\d{1,3}){3}$'
        if ($noDot -and -not $isIPv4) {
            Write-Log "DATABASE_URL host '$h' looks like a Docker compose service name. Either run without -SkipContainers, or point DATABASE_URL at the host (e.g. 127.0.0.1) and the port your compose maps (e.g. 5432)." ERROR
            exit 1
        }
    }
}

# Postgres readiness: classify DB (Local / ComposeService / Remote); require port mapping only for Local/ComposeService.
$script:PostgresInfo = $null
$dbClassification = Get-DbClassification -ComposeFileUsed $script:ComposeFileUsed

if ($usesPostgres) {
    if ($dbClassification -eq "Remote") {
        Write-Log "Remote DB: $($parsed.Host):$($parsed.Port)"
        if (-not (Wait-ForTcpPort -HostAddr $parsed.Host -Port $parsed.Port -TimeoutSeconds 15)) {
            Write-Log "Remote DB $($parsed.Host):$($parsed.Port) is not reachable. Check network/firewall/VPN or DATABASE_URL." ERROR
            exit 1
        }
        Write-Log "Remote DB is reachable."
    } else {
        # Local or ComposeService: Django on host needs compose to expose Postgres port.
        if ($script:ComposeFileUsed) {
            Start-Sleep -Seconds 2   # allow compose to publish ports
            $script:PostgresInfo = Get-ComposePostgresServiceAndPort -ComposeFile $script:ComposeFileUsed
            if (-not $script:PostgresInfo) {
                Write-Log "Compose does not expose Postgres on a host port (Django runs on host and needs 127.0.0.1:port)." ERROR
                Write-Log "Add ports (e.g. \"5432:5432\" or \"5433:5432\") to your postgres/db service, or run Django in a container." ERROR
                exit 1
            }
            Write-Log "Detected Postgres service: $($script:PostgresInfo.ServiceName), host port: $($script:PostgresInfo.HostPort)"
        }
        if (-not (Wait-ForPostgresReady -TimeoutSeconds 45 -PostgresInfo $script:PostgresInfo)) { exit 1 }
    }
} elseif ($parsed -and $parsed.IsPostgres) {
    # Remote Postgres already reported above
}

$serverPortPreferred = if ($Port -gt 0) { $Port } else { $DefaultPort }
$script:ServerPort = Get-AvailablePort -PreferredPort $serverPortPreferred
$url = "${BaseUrl}:${script:ServerPort}/"

# State written in detached block (with ServerPid). If we only started containers, write now so stop_project can down them.
if ($script:ContainersStarted -and $NoDetach) {
    @{
        ProjectName       = $ComposeProjectName
        ComposeFile       = $script:ComposeFileUsed
        ContainersStarted = $true
        ServerPid         = $null
        Port              = $script:ServerPort
    } | ConvertTo-Json | Set-Content -Path $StateFile -Encoding UTF8
}

if (-not $NoMigrate) { Invoke-Migrate }

# Start server
if ($NoDetach) {
    Write-Host ""
    Write-Host "Starting myshop at $url" -ForegroundColor Cyan
    Write-Host "View webshop: $url" -ForegroundColor Green
    Write-Host "In -NoDetach mode, stop server with Ctrl+C." -ForegroundColor Gray
    if (-not $NoBrowser) { Start-Process $url }
    Open-CursorIfRequested
    & poetry run python manage.py runserver localhost:$script:ServerPort
} else {
    Write-Host ""
    Write-Host "Starting myshop at $url" -ForegroundColor Cyan
    Write-Host "View webshop: $url" -ForegroundColor Green
    $cmd = "Set-Location '$RepoRoot'; poetry run python manage.py runserver localhost:$script:ServerPort"
    $proc = Start-Process powershell -ArgumentList "-NoExit", "-Command", $cmd -PassThru
    Start-Sleep -Seconds 4
    $status = Test-ServerAlive -Url $url -TimeoutSeconds 20
    if ($null -ne $status) {
        if ($status -eq 404) {
            Write-Log "Server is running; root URL returns 404. Add a route in store/urls.py if you want a homepage."
        } else {
            Write-Log "Server responded with HTTP $status."
        }
    }
    $backofficePid = $null
    if (-not $NoBackoffice) {
        $boPath = Join-Path $RepoRoot $BackofficeDir
        if (Test-Path $boPath) {
            Write-Log "Starting Next.js backoffice at $BackofficeUrl ..."
            $boCmd = "Set-Location '$boPath'; pnpm dev"
            $boProc = Start-Process powershell -ArgumentList "-NoExit", "-Command", $boCmd -PassThru
            if ($boProc -and $boProc.Id) {
                $backofficePid = $boProc.Id
                Write-Log "Backoffice running in new window (PID $backofficePid). Visit $BackofficeUrl"
            }
        } else {
            Write-Log "Backoffice folder not found ($BackofficeDir). Run .\setup_backoffice.ps1 first. Skipping backoffice."
        }
    }
    if ($proc -and $proc.Id) {
        $stateObj = @{
            ProjectName       = $ComposeProjectName
            ComposeFile       = $script:ComposeFileUsed
            ContainersStarted = $script:ContainersStarted
            ServerPid         = $proc.Id
            Port              = $script:ServerPort
            ServerStarted     = ($null -ne $status)
            BackofficePid     = $backofficePid
        }
        $stateObj | ConvertTo-Json | Set-Content -Path $StateFile -Encoding UTF8
    }
    if (-not $NoBrowser) { Start-Process $url }
    Open-CursorIfRequested
    Write-Host ""
    Write-Log "--- Summary ---"
    Write-Log "URL: $url"
    if ($backofficePid) { Write-Log "Backoffice: $BackofficeUrl (PID $backofficePid)" }
    if ($script:ContainersStarted) { Write-Log "Containers: started with $($script:ComposeFileUsed)" }
    Write-Log "Server: running in new window (PID $($proc.Id)). Use .\stop_project.ps1 to stop server and containers."
    Write-Log "Stop: .\stop_project.ps1 (stops Django and backoffice if started, plus containers)."
}
