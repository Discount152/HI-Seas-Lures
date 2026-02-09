#Requires -Version 5.1
<#
setup_backoffice.ps1
Run from repo root (e.g. C:\dev\myshop)

- Installs Node.js LTS on HOST if missing (via winget)
- Enables pnpm via corepack
- Scaffolds Next.js app in .\backoffice (TS + Tailwind + ESLint + App Router)
- Installs lucide-react + recharts
- Adds django-cors-headers via Poetry
- Patches config/settings.py safely (no BOM, preserves indentation, backups file)
#>

param(
  [string]$RepoRoot = (Get-Location).Path,
  [string]$BackofficeDir = "backoffice",
  [string]$DjangoSettingsPath = "config\settings.py"
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

function Step($msg) { Write-Host "`n==> $msg" -ForegroundColor Cyan }
function Warn($msg) { Write-Host "WARNING: $msg" -ForegroundColor Yellow }
function Ok($msg)   { Write-Host "OK: $msg" -ForegroundColor Green }

function Ensure-Command($name, $hint) {
  if (-not (Get-Command $name -ErrorAction SilentlyContinue)) {
    throw "Missing command '$name'. $hint"
  }
}

Step "Repo root: $RepoRoot"
Set-Location $RepoRoot

# --- Ensure winget exists ---
if (-not (Get-Command winget -ErrorAction SilentlyContinue)) {
  throw "winget not found. Install 'App Installer' from Microsoft Store, then re-run."
}

# --- Ensure Node exists on HOST ---
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Step "Node.js not found on HOST. Installing Node.js LTS via winget..."
  winget install -e --id OpenJS.NodeJS.LTS --accept-source-agreements --accept-package-agreements

  # Patch PATH for this session if needed
  $nodePath = "C:\Program Files\nodejs"
  if (Test-Path "$nodePath\node.exe") {
    if ($env:Path -notlike "*$nodePath*") { $env:Path = "$nodePath;$env:Path" }
    Ok "Added $nodePath to PATH for this session."
  } else {
    Warn "Node installed but node.exe not found at $nodePath. You may need to open a new PowerShell and re-run."
  }
}

Ensure-Command node "Install Node.js LTS (host) and ensure node.exe is on PATH."
Step "Node version:"; node -v
Step "npm version:"; npm -v

# --- Enable pnpm via Corepack ---
Step "Enabling pnpm via Corepack..."
corepack enable | Out-Null
corepack prepare pnpm@latest --activate | Out-Null
Ensure-Command pnpm "pnpm should be available after corepack enable/prepare."
Step "pnpm version:"; pnpm -v

# --- Scaffold Next.js backoffice if missing ---
$boPath = Join-Path $RepoRoot $BackofficeDir
if (-not (Test-Path $boPath)) {
  Step "Scaffolding Next.js app at $boPath ..."
  pnpm dlx create-next-app@latest $BackofficeDir `
    --ts `
    --tailwind `
    --eslint `
    --app `
    --src-dir `
    --import-alias "@/*" `
    --use-pnpm
  Ok "Created backoffice app."
} else {
  Ok "Backoffice folder already exists ($boPath). Skipping scaffolding."
}

# --- Install common UI deps ---
Step "Installing common UI deps in backoffice (icons + charts)..."
Push-Location $boPath
pnpm add lucide-react recharts | Out-Null
Ok "Installed lucide-react + recharts."
Pop-Location

# --- Add django-cors-headers via Poetry ---
Ensure-Command poetry "Install Poetry first, then re-run."
Step "Adding django-cors-headers to Django backend via Poetry..."
poetry add django-cors-headers | Out-Null
Ok "Added django-cors-headers."

# --- Patch Django settings.py safely ---
$settingsFile = Join-Path $RepoRoot $DjangoSettingsPath
if (-not (Test-Path $settingsFile)) { throw "Django settings file not found: $settingsFile" }

Step "Backing up settings.py..."
$bak = "$settingsFile.bak"
if (-not (Test-Path $bak)) {
  Copy-Item $settingsFile $bak
  Ok "Backup created: $bak"
} else {
  Ok "Backup already exists: $bak"
}

Step "Patching Django settings: $settingsFile"
$txt = Get-Content $settingsFile -Raw

# Helper: insert a line after a matched line, preserving indentation
function Insert-AfterLine([string]$text, [string]$pattern, [string]$lineToInsert) {
  if ($text -match $pattern) {
    return [regex]::Replace($text, $pattern, { param($m) "$($m.Value)`r`n$lineToInsert" }, 1)
  }
  return $text
}

# 1) INSTALLED_APPS: add 'corsheaders' after 'django.contrib.sites',
if ($txt -notmatch "(?m)^[ \t]*['""]corsheaders['""],") {
  $txt2 = Insert-AfterLine $txt "(?m)^[ \t]*['""]django\.contrib\.sites['""],\s*$" "    'corsheaders',"
  if ($txt2 -eq $txt) {
    # fallback: add near top of INSTALLED_APPS list
    $txt2 = [regex]::Replace($txt, "(?m)^(INSTALLED_APPS\s*=\s*\[\s*)$", "`$1`r`n    'corsheaders',", 1)
    Ok "Added 'corsheaders' to INSTALLED_APPS (fallback)."
  } else {
    Ok "Added 'corsheaders' to INSTALLED_APPS."
  }
  $txt = $txt2
} else {
  Ok "'corsheaders' already present in INSTALLED_APPS."
}

# 2) MIDDLEWARE: add CorsMiddleware after SecurityMiddleware
if ($txt -notmatch "corsheaders\.middleware\.CorsMiddleware") {
  $txt2 = Insert-AfterLine $txt "(?m)^[ \t]*['""]django\.middleware\.security\.SecurityMiddleware['""],\s*$" "    'corsheaders.middleware.CorsMiddleware',"
  if ($txt2 -ne $txt) {
    Ok "Inserted CorsMiddleware after SecurityMiddleware."
  } else {
    Warn "Could not find SecurityMiddleware line; please insert CorsMiddleware manually near the top of MIDDLEWARE."
  }
  $txt = $txt2
} else {
  Ok "CorsMiddleware already present."
}

# 3) CORS/CSRF dev block (idempotent via markers)
$begin = "# --- Backoffice dev (Next.js) origin allowlist ---"
$end   = "# --- End Backoffice allowlist ---"

$block = @"
$begin
# Allows http://localhost:3000 (Next dev server) to call Django with session cookies.
CORS_ALLOWED_ORIGINS = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]
CORS_ALLOW_CREDENTIALS = True
CSRF_TRUSTED_ORIGINS = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]
$end
"@

if ($txt -match [regex]::Escape($begin)) {
  # Replace existing marked block
  $pattern = "(?ms)^" + [regex]::Escape($begin) + ".*?^" + [regex]::Escape($end) + "\s*$"
  $txt = [regex]::Replace($txt, $pattern, $block.TrimEnd(), 1)
  Ok "Updated existing Backoffice dev CORS/CSRF block."
} else {
  # Append block
  $txt = $txt.TrimEnd() + "`r`n`r`n" + $block.TrimEnd() + "`r`n"
  Ok "Appended Backoffice dev CORS/CSRF block."
}

# Write settings.py as UTF-8 WITHOUT BOM (works in Windows PowerShell too)
[System.IO.File]::WriteAllText($settingsFile, $txt, [System.Text.UTF8Encoding]::new($false))
Ok "settings.py patched (UTF-8 no BOM)."

Step "DONE."
Write-Host "`nNext steps:" -ForegroundColor Cyan
Write-Host "1) Start Django:   poetry run python manage.py runserver" -ForegroundColor Gray
Write-Host "2) Start Next:     cd .\backoffice ; pnpm dev" -ForegroundColor Gray
Write-Host "3) Visit:          http://localhost:3000" -ForegroundColor Gray
Write-Host "4) If something looks wrong, restore from config\settings.py.bak" -ForegroundColor Gray
