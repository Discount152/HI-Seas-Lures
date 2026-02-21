# Storefront Test - Router Error Fix

## Test Steps

### 1. Clear Cache and Start Dev Server

```powershell
cd D:\Dev\HI-Seas-Lures\storefront
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue
pnpm dev
```

### 2. Check Browser Console

Open http://localhost:3001 and check browser console (F12):

**What to Check:**
- [ ] No casing warnings about `D:\Dev\` vs `D:\dev\`
- [ ] No router invariant errors
- [ ] App loads correctly
- [ ] Navigation works (click links, use navbar)

### 3. Test with Different Path Casing (Optional)

To verify the fix works with different casing:

```powershell
# Stop current server (Ctrl+C)
cd D:\dev\HI-Seas-Lures\storefront
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue
pnpm dev
```

Should work correctly even with lowercase `d:\dev\`.

### 4. Test Navigation

Try navigating to different pages:
- Home page
- Products page
- Category pages
- Search
- Cart
- Account pages

All should work without router errors.

---

## Expected Results

✅ **Success:**
- No casing warnings
- No router invariant errors
- All pages load correctly
- Navigation works smoothly

❌ **If errors occur:**
- Check browser console for exact error messages
- Verify `storefront/next.config.ts` has the webpack alias fix
- Check if Django backend is running (for API calls)

---

## Notes

- Storefront uses port 3001 (backoffice uses 3000)
- Storefront may have different API dependencies than backoffice
- If you see network errors, check if Django backend is running
