#Requires -Version 5.1
<#
.SYNOPSIS
  Stop all dev services started by start_project.ps1.
.DESCRIPTION
  Reads .start_project_state.json and stops Workers API, Backoffice, and Storefront processes.
#>
[CmdletBinding()]
param()

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$RepoRoot       = $PSScriptRoot
$StateFile      = Join-Path $RepoRoot ".start_project_state.json"
$LogDir         = Join-Path $RepoRoot "logs"
$LogFile        = Join-Path $LogDir "startup.log"
$PgServiceName  = "postgresql-x64-18"

function Write-Log {
    param([string]$Message, [string]$Level = "INFO")
    $ts = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    if (Test-Path $LogDir) { Add-Content -Path $LogFile -Value "[$ts] [STOP] $Message" -ErrorAction SilentlyContinue }
    switch ($Level) {
        "ERROR"   { Write-Host $Message -ForegroundColor Red }
        "SUCCESS" { Write-Host $Message -ForegroundColor Green }
        "STEP"    { Write-Host $Message -ForegroundColor Cyan }
        default   { Write-Host $Message }
    }
}

function Stop-ProcessById {
    param([string]$Name, $Pid)
    if (-not $Pid -or $Pid -le 0) { return }
    try {
        $proc = Get-Process -Id $Pid -ErrorAction SilentlyContinue
        if ($proc) {
            # Also kill child processes (node, python spawned by powershell window)
            Get-CimInstance Win32_Process | Where-Object { $_.ParentProcessId -eq $Pid } | ForEach-Object {
                Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue
            }
            Stop-Process -Id $Pid -Force -ErrorAction SilentlyContinue
            Write-Log "Stopped $Name (PID $Pid)." SUCCESS
        } else {
            Write-Log "$Name (PID $Pid) was not running."
        }
    } catch {
        Write-Log "Could not stop $Name (PID $Pid): $_" ERROR
    }
}

if (-not (Test-Path $StateFile)) {
    Write-Log "No .start_project_state.json found. Nothing to stop."
    Write-Log "To kill all dev processes manually:"
    Write-Log "  Get-Process -Name python, node -ErrorAction SilentlyContinue | Stop-Process -Force"
    exit 0
}

$state = Get-Content $StateFile -Raw -ErrorAction SilentlyContinue | ConvertFrom-Json

Write-Host ""
Write-Log "========================================" STEP
Write-Log "  Stopping dev environment..." STEP
Write-Log "========================================" STEP
Write-Host ""

# Stop Workers API
Stop-ProcessById -Name "Workers API" -Pid $state.ServerPid

# Stop Backoffice
Stop-ProcessById -Name "Backoffice (Next.js)" -Pid $state.BackofficePid

# Stop Storefront
Stop-ProcessById -Name "Storefront (React)" -Pid $state.StorefrontPid

# Clean up state file
Remove-Item $StateFile -Force -ErrorAction SilentlyContinue

Write-Host ""
Write-Log "All services stopped." SUCCESS
Write-Log "PostgreSQL service is still running (use 'Stop-Service $($PgServiceName)' to stop it)."
Write-Host ""
