Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

if (-not (Test-Path backoffice)) {
  throw "backoffice/ directory not found. Run .\setup_backoffice.ps1 first."
}

Push-Location backoffice
try {
  if (-not (Test-Path node_modules)) {
    pnpm install
  }
  pnpm dev
} finally {
  Pop-Location
}
