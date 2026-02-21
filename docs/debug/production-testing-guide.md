# Production Build Testing Guide

## Purpose
Test if the router error occurs in production mode. This will tell us if it's a dev/HMR issue or a real layout structure problem.

## Test Steps

### 1. Build and Start Storefront

```powershell
# Navigate to storefront
cd D:\Dev\HI-Seas-Lures\storefront

# Build production bundle
pnpm build

# Start production server
pnpm start
```

**Expected:** Server starts on port 3001 (or configured port)

**Test:**
- Open http://localhost:3001 in browser
- Navigate to pages that previously showed the error
- Check browser console for errors
- Check terminal for server errors

**Record Results:**
- [ ] Error occurs in production
- [ ] Error does NOT occur in production
- [ ] Notes: _______________

---

### 2. Build and Start Backoffice

```powershell
# Navigate to backoffice
cd D:\Dev\HI-Seas-Lures\backoffice

# Build production bundle
pnpm build

# Start production server
pnpm start
```

**Expected:** Server starts on port 3000 (or configured port)

**Test:**
- Open http://localhost:3000 in browser
- Navigate to pages that previously showed the error (especially dashboard, settings, etc.)
- Check browser console for errors
- Check terminal for server errors

**Record Results:**
- [ ] Error occurs in production
- [ ] Error does NOT occur in production
- [ ] Notes: _______________

---

## Interpreting Results

### ✅ If Error Disappears in Production
**Meaning:** The error is dev/HMR/bundler related, not a layout structure issue.

**Next Steps:**
1. Focus on HMR/webpack configuration
2. Check Fast Refresh behavior
3. Consider disabling HMR temporarily to confirm
4. May be Turbopack-related (but you're already using --webpack)

### ❌ If Error Persists in Production
**Meaning:** Real context mismatch or layout tree issue.

**Next Steps:**
1. Check error boundary logs (if implemented)
2. Investigate layout tree structure
3. Verify route group mounting order
4. Check for context provider issues

---

## Additional Notes

- **Next.js 16 uses Turbopack by default** for `next build`, but you're using `--webpack` in dev
- Production builds are optimized and may behave differently than dev mode
- If error only happens after navigation (not first load), note that
- If error happens on first load, note that too

---

## Quick Test Script

You can also test both quickly:

```powershell
# Terminal 1: Storefront
cd D:\Dev\HI-Seas-Lures\storefront
pnpm build && pnpm start

# Terminal 2: Backoffice  
cd D:\Dev\HI-Seas-Lures\backoffice
pnpm build && pnpm start
```

Then test both apps in separate browser tabs.
