# Network Error Troubleshooting

## Issue
After fixing router error, login page loads but shows: `NetworkError when attempting to fetch resource.`

## Root Cause
The `MeGate` component (used in backoffice layout) calls `getMe()` API on mount, which tries to fetch from Django backend at `http://localhost:8000/bo/api/me/`.

## Troubleshooting Steps

### 1. Check Django Backend is Running

```powershell
# Check if Django is running on port 8000
netstat -ano | findstr :8000
```

If not running, start it:
```powershell
cd D:\Dev\HI-Seas-Lures
poetry run python manage.py runserver localhost:8000
```

### 2. Check Browser Console for Exact Error

Open browser DevTools (F12) → Console tab and look for:
- Exact error message
- Which URL is failing
- CORS errors
- 404/500 errors

### 3. Check Environment Variables

Verify `NEXT_PUBLIC_DJANGO_BASE_URL` is set correctly:

```powershell
# Check .env file
cat backoffice\.env.local
# or
cat backoffice\.env
```

Should contain:
```
NEXT_PUBLIC_DJANGO_BASE_URL=http://localhost:8000
```

### 4. Test Django API Directly

```powershell
# Test if Django API is accessible
curl http://localhost:8000/bo/api/me/
```

Or open in browser: http://localhost:8000/bo/api/me/

### 5. Check CORS Configuration

If Django is running but CORS errors appear, check Django CORS settings in `config/settings.py`:

```python
CORS_ALLOWED_ORIGINS = [
    "http://localhost:3000",  # Backoffice
    "http://localhost:3001",  # Storefront
]
```

### 6. Common Issues

**Issue: Django not running**
- Solution: Start Django server

**Issue: Port mismatch**
- Django on different port than expected
- Solution: Update `NEXT_PUBLIC_DJANGO_BASE_URL` or start Django on port 8000

**Issue: CORS error**
- Solution: Add `http://localhost:3000` to Django CORS allowed origins

**Issue: Cookie/session issue**
- Solution: Clear browser cookies, ensure using `localhost` consistently (not `127.0.0.1`)

---

## Quick Fix

If Django backend is not running:

```powershell
# Start Django (from repo root)
cd D:\Dev\HI-Seas-Lures
poetry run python manage.py runserver localhost:8000
```

Then refresh the backoffice page.

---

## Note

This network error is **unrelated to the router fix**. The router fix is working correctly - the app loads and routing works. This is a separate backend connectivity issue.
