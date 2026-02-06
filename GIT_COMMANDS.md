# Git Commands to Execute

The git lock file is preventing automated operations. Please run these commands manually:

## Step 1: Remove Git Lock File
```powershell
cd C:\dev\myshop
Remove-Item .git\index.lock -Force
```

If that fails, check for running git processes:
```powershell
Get-Process | Where-Object {$_.ProcessName -like "*git*"}
```

Close any git-related processes (like Git GUI, VS Code git operations, etc.) and try again.

## Step 2: Stage All Changes
```powershell
git add -A
```

## Step 3: Commit with Message
```powershell
git commit -F COMMIT_MESSAGE.txt
```

Or commit directly:
```powershell
git commit -m "Backoffice V1: Orders/Products/Customers + bulk actions + export + drawers + CSRF + hardening

Features Added:
- Bulk order status update (POST /bo/api/orders/bulk-status/)
- CSV export for orders (GET /bo/api/orders/export.csv)
- Customer detail drawer with order history and addresses
- Product detail drawer with editing (price, weight, description, is_active)
- CSRF token handling for all POST/PATCH endpoints

Security & Hardening:
- CSRF token support: Added getCsrfToken() helper and X-CSRFToken headers
- Explicit related_name: OrderItem.product now uses related_name=\"order_items\"
- Consistent Coalesce patterns: Verified safe aggregation patterns throughout"
```

## Step 4: Tag the Release
```powershell
git tag -a v0.3.2 -m "Backoffice V1: Complete with CSRF and hardening"
```

## Step 5: Push (when ready)
```powershell
git push origin main --tags
```
