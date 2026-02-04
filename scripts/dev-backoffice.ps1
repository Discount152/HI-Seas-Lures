Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"
Push-Location backoffice
try {
  if (-not (Test-Path node_modules)) {
    pnpm install
  }
  pnpm dev
} finally {
  Pop-Location
}
