#Requires -Version 5.1
<#
.SYNOPSIS
  Stop what start_project.ps1 started (Django server process and/or compose stack).
.DESCRIPTION
  Reads .start_project_state.json: stops the server by PID if present, then runs docker compose down if containers were started.
.PARAMETER Purge
  Remove volumes (docker compose down -v).
#>
[CmdletBinding()]
param([switch]$Purge)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$RepoRoot  = $PSScriptRoot
$StateFile = Join-Path $RepoRoot ".start_project_state.json"
$LogDir    = Join-Path $RepoRoot "logs"
$LogFile   = Join-Path $LogDir "startup.log"
$DefaultProjectName = "myshop-dev"

function Write-Log { param([string]$Message)
    $ts = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    if (Test-Path $LogDir) { Add-Content -Path $LogFile -Value "[$ts] [STOP] $Message" -ErrorAction SilentlyContinue }
    Write-Host $Message
}

if (-not (Test-Path $StateFile)) {
    Write-Log "No .start_project_state.json found. Nothing was started by start_project.ps1 (or state was removed)."
    Write-Log "To stop containers manually: docker compose -f <compose-file> down"
    exit 0
}

$state = Get-Content $StateFile -Raw -ErrorAction SilentlyContinue | ConvertFrom-Json

# Stop Django server process if we have a PID
$serverPid = $state.ServerPid
if ($serverPid -and $serverPid -gt 0) {
    try {
        $proc = Get-Process -Id $serverPid -ErrorAction SilentlyContinue
        if ($proc) {
            Stop-Process -Id $serverPid -Force -ErrorAction SilentlyContinue
            Write-Log "Stopped Django server (PID $serverPid)."
        } else {
            Write-Log "Server process PID $serverPid was not running."
        }
    } catch {
        Write-Log "Could not stop process $serverPid : $_"
    }
}

# Stop Next.js backoffice process if we have a PID
$backofficePid = $state.BackofficePid
if ($backofficePid -and $backofficePid -gt 0) {
    try {
        $boProc = Get-Process -Id $backofficePid -ErrorAction SilentlyContinue
        if ($boProc) {
            Stop-Process -Id $backofficePid -Force -ErrorAction SilentlyContinue
            Write-Log "Stopped Next.js backoffice (PID $backofficePid)."
        } else {
            Write-Log "Backoffice process PID $backofficePid was not running."
        }
    } catch {
        Write-Log "Could not stop backoffice process $backofficePid : $_"
    }
}

# Stop compose only if we actually started containers (or state from before ContainersStarted existed)
$composeFile = $state.ComposeFile
$containersStarted = $state.ContainersStarted
$projectName = $state.ProjectName
if ([string]::IsNullOrWhiteSpace($projectName)) {
    $projectName = $DefaultProjectName
    Write-Log "ProjectName not in state; using default: $projectName"
}

if ($composeFile -and ($containersStarted -ne $false)) {
    $fullPath = Join-Path $RepoRoot $composeFile
    if (Test-Path $fullPath) {
        Write-Log "Stopping containers: $composeFile (project: $projectName)"
        try {
            if ($Purge) {
                & docker compose -p $projectName -f $fullPath down -v 2>&1 | Out-Null
                if ($LASTEXITCODE -eq 0) { Write-Log "Stopped and removed volumes (-Purge)." }
                else { Write-Log "Docker compose down -v returned non-zero (Docker may not be running). Continuing cleanup." }
            } else {
                & docker compose -p $projectName -f $fullPath down 2>&1 | Out-Null
                if ($LASTEXITCODE -eq 0) { Write-Log "Stopped containers (volumes kept). Use -Purge to remove volumes." }
                else { Write-Log "Docker compose down returned non-zero (Docker may not be running). Continuing cleanup." }
            }
        } catch {
            Write-Log "Docker not running or compose down failed: $_. Continuing cleanup."
        }
    } else {
        Write-Log "Compose file not found: $composeFile. Cannot run down; skipping."
    }
} elseif ($composeFile) {
    Write-Log "Containers were not started by start_project.ps1 (ContainersStarted=false). Skipping compose down."
}

Remove-Item $StateFile -Force -ErrorAction SilentlyContinue
Write-Log "Removed state file. Done."
