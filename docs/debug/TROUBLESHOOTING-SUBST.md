# Troubleshooting SUBST Test

## Issue: Unable to Connect

### Step 1: Check if Dev Server is Running

Look at your PowerShell terminal where you ran `pnpm dev`. Do you see:
- ✅ `Ready in XXXXms` - Server is running
- ❌ Error messages - Server crashed
- ⏳ Still compiling - Wait for it to finish

### Step 2: Verify Port

Check what port the server is running on:
- Backoffice should be: http://localhost:3000
- Storefront should be: http://localhost:3001

### Step 3: Check Terminal Output

Look for any errors in the terminal, such as:
- Port already in use
- Module resolution errors
- Build errors

### Step 4: Verify SUBST Drive Still Exists

```powershell
subst
```

Should show: `X:\: => D:\Dev`

If not, recreate it:
```powershell
subst X: D:\Dev
```

### Step 5: Try Direct Connection

Try these URLs:
- http://localhost:3000
- http://127.0.0.1:3000

### Step 6: Check if Another Process is Using Port 3000

```powershell
netstat -ano | findstr :3000
```

If something is using it, you may need to:
- Stop the other process
- Or use a different port: `pnpm dev --port 3002`

### Step 7: Restart Dev Server

If the server crashed or isn't responding:

```powershell
# Stop the current server (Ctrl+C)
# Then restart:
cd X:\HI-Seas-Lures\backoffice
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue
pnpm dev
```

---

## Common Issues

### Issue: "Port 3000 is already in use"
**Solution:** Stop the other process or use a different port

### Issue: SUBST drive disappeared
**Solution:** Recreate it: `subst X: D:\Dev`

### Issue: Server starts but browser shows "Unable to connect"
**Solution:** 
- Check firewall settings
- Try http://127.0.0.1:3000 instead of localhost
- Check if antivirus is blocking the connection

### Issue: Server crashes immediately
**Solution:**
- Check terminal for error messages
- Clear .next cache: `Remove-Item -Recurse -Force .next`
- Check if node_modules is corrupted: `pnpm install`

---

## Next Steps

Once you can connect:
1. Open browser console (F12)
2. Check for casing warnings
3. Check for router invariant errors
4. Test navigation between pages
