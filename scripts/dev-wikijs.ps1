Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"
docker compose -f docker-compose.wikijs.yml up -d
Write-Host "Wiki.js starting on http://localhost:3001"
