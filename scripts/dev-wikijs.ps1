Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

# Check Docker is reachable
$docker = Get-Command docker -ErrorAction SilentlyContinue
if (-not $docker) {
  throw "Docker is not installed or not in PATH."
}
docker info 2>&1 | Out-Null
if ($LASTEXITCODE -ne 0) {
  throw "Docker daemon is not running. Start Docker Desktop first."
}

# Remind about env var
if (-not $env:WIKIJS_DB_PASSWORD) {
  Write-Warning "WIKIJS_DB_PASSWORD is not set in the environment. Make sure it is in .env for docker-compose."
}

docker compose -f docker-compose.wikijs.yml up -d
Write-Host "Wiki.js starting on http://localhost:3001"
