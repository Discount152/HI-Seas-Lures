# Gathering Error Logs for Internal Server Error

## Step 1: Check Django Terminal
Look at the terminal where Django is running (`poetry run python manage.py runserver`).

**What to look for:**
- Python tracebacks (red text)
- Import errors
- Database errors
- 500 errors with stack traces
- Any error messages in red

**Copy the last 20-30 lines of output.**

## Step 2: Check Backoffice Next.js Terminal
Look at the terminal where backoffice is running (`pnpm -C backoffice dev` or similar).

**What to look for:**
- Build errors
- Module resolution errors
- Compilation errors
- Runtime errors
- Any red error messages

**Copy the last 20-30 lines of output.**

## Step 3: Check Storefront Next.js Terminal
Look at the terminal where storefront is running (`pnpm -C storefront dev` or similar).

**What to look for:**
- Build errors
- Module resolution errors
- Compilation errors
- Runtime errors
- Any red error messages

**Copy the last 20-30 lines of output.**

## Step 4: Check Browser Console
1. Open the browser (Chrome/Edge/Firefox)
2. Open Developer Tools (F12)
3. Go to the **Console** tab
4. Navigate to `http://localhost:3000` (backoffice) or `http://localhost:3001` (storefront)
5. Look for:
   - Red error messages
   - Network errors (check Network tab too)
   - JavaScript errors
   - React errors

**Copy all red error messages from the console.**

## Step 5: Check Network Tab
1. In Developer Tools, go to the **Network** tab
2. Refresh the page
3. Look for requests that return:
   - Status 500 (Internal Server Error)
   - Status 404 (Not Found)
   - Status 502 (Bad Gateway)
4. Click on any failed requests
5. Check the **Response** tab for error details

**Copy the response body of any failed requests.**

## Quick Checks

### Verify Django is running:
```powershell
netstat -ano | findstr :8000
```
Should show Python process listening on port 8000.

### Verify Next.js apps are running:
```powershell
netstat -ano | findstr :3000
netstat -ano | findstr :3001
```

### Check Django logs for recent errors:
```powershell
cd D:\Dev\HI-Seas-Lures
# Look for any log files or check terminal output
```

## Common Issues to Check

1. **Django not running** → Start with `poetry run python manage.py runserver localhost:8000`
2. **Database connection error** → Check Django terminal for database errors
3. **Missing environment variables** → Check `.env` files exist and have correct values
4. **Port conflicts** → Check if ports 3000, 3001, 8000 are already in use
5. **Build cache issues** → Try clearing `.next` folders:
   ```powershell
   Remove-Item -Recurse -Force backoffice\.next -ErrorAction SilentlyContinue
   Remove-Item -Recurse -Force storefront\.next -ErrorAction SilentlyContinue
   ```

## What to Share

Please provide:
1. **Django terminal output** (last 30 lines)
2. **Backoffice terminal output** (last 30 lines)
3. **Storefront terminal output** (last 30 lines)
4. **Browser console errors** (all red errors)
5. **Network tab errors** (any 500/404 responses with their response bodies)
