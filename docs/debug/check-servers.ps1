# Quick diagnostic script to check server status and gather error info

Write-Host "=== Server Status Check ===" -ForegroundColor Cyan
Write-Host ""

# Check Django (port 8000)
Write-Host "Django (port 8000):" -ForegroundColor Yellow
$django = netstat -ano | findstr ":8000"
if ($django) {
    Write-Host "  ✓ Django is listening on port 8000" -ForegroundColor Green
    $django | ForEach-Object { Write-Host "    $_" }
} else {
    Write-Host "  ✗ Django is NOT running on port 8000" -ForegroundColor Red
}
Write-Host ""

# Check Backoffice (port 3000)
Write-Host "Backoffice (port 3000):" -ForegroundColor Yellow
$backoffice = netstat -ano | findstr ":3000"
if ($backoffice) {
    Write-Host "  ✓ Backoffice is listening on port 3000" -ForegroundColor Green
    $backoffice | ForEach-Object { Write-Host "    $_" }
} else {
    Write-Host "  ✗ Backoffice is NOT running on port 3000" -ForegroundColor Red
}
Write-Host ""

# Check Storefront (port 3001)
Write-Host "Storefront (port 3001):" -ForegroundColor Yellow
$storefront = netstat -ano | findstr ":3001"
if ($storefront) {
    Write-Host "  ✓ Storefront is listening on port 3001" -ForegroundColor Green
    $storefront | ForEach-Object { Write-Host "    $_" }
} else {
    Write-Host "  ✗ Storefront is NOT running on port 3001" -ForegroundColor Red
}
Write-Host ""

# Test HTTP endpoints
Write-Host "=== HTTP Endpoint Tests ===" -ForegroundColor Cyan
Write-Host ""

function Test-HttpEndpoint {
    param([string]$Url, [string]$Name)
    try {
        $response = Invoke-WebRequest -Uri $Url -Method Get -TimeoutSec 5 -UseBasicParsing -ErrorAction Stop
        Write-Host "$Name ($Url):" -ForegroundColor Yellow
        Write-Host "  Status: $($response.StatusCode)" -ForegroundColor Green
        if ($response.StatusCode -eq 200) {
            Write-Host "  OK" -ForegroundColor Green
        } else {
            Write-Host "  Unexpected status code" -ForegroundColor Yellow
        }
    } catch {
        Write-Host "$Name ($Url):" -ForegroundColor Yellow
        if ($_.Exception.Response) {
            $statusCode = [int]$_.Exception.Response.StatusCode
            Write-Host "  Status: $statusCode" -ForegroundColor Red
            Write-Host "  Error: $($_.Exception.Message)" -ForegroundColor Red
        } else {
            Write-Host "  Connection failed: $($_.Exception.Message)" -ForegroundColor Red
        }
    }
    Write-Host ""
}

Test-HttpEndpoint -Url "http://localhost:8000" -Name "Django"
Test-HttpEndpoint -Url "http://localhost:3000" -Name "Backoffice"
Test-HttpEndpoint -Url "http://localhost:3001" -Name "Storefront"

Write-Host "=== Next Steps ===" -ForegroundColor Cyan
Write-Host ""
Write-Host "1. Check Django terminal window for Python errors"
Write-Host "2. Check Backoffice terminal window for Next.js build errors"
Write-Host "3. Check Storefront terminal window for Next.js build errors"
Write-Host "4. Open browser console (F12) and check for JavaScript errors"
Write-Host "5. See docs/debug/GATHER-ERROR-LOGS.md for detailed instructions"
Write-Host ""
