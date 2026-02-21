# Storefront Layout Issue - Troubleshooting

## Issue
After router fix, storefront works but recent changes (last 12 hours) are gone and layout is askew.

## Possible Causes

### 1. Stale Build Cache
The `.next` cache might contain old build artifacts that don't match current source.

### 2. CSS/Styling Not Recompiled
Webpack might not have recompiled CSS/styling after the config change.

### 3. Git State Issue
Files might be in an unexpected git state.

## Fix Steps

### Step 1: Complete Cache Clear

```powershell
cd D:\Dev\HI-Seas-Lures\storefront

# Stop dev server (Ctrl+C)

# Clear all caches
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue
Remove-Item -Recurse -Force node_modules\.cache -ErrorAction SilentlyContinue

# Clear browser cache (or use incognito/private window)
```

### Step 2: Verify Source Files

Check if your recent changes are still in the source files:

```powershell
# Check what files were modified recently
git status
git diff HEAD

# If changes are missing, check git log
git log --oneline --since="12 hours ago"
```

### Step 3: Hard Rebuild

```powershell
# Reinstall dependencies (optional, but ensures clean state)
pnpm install

# Rebuild
pnpm dev
```

### Step 4: Check Browser

- Use incognito/private window to avoid browser cache
- Hard refresh: Ctrl+Shift+R (Windows) or Cmd+Shift+R (Mac)
- Check browser console for CSS/styling errors

---

## If Changes Are Actually Missing

If git shows your changes are gone:

### Option 1: Check Git Reflog

```powershell
git reflog
# Find the commit hash before changes were lost
git checkout <commit-hash>
```

### Option 2: Check Stash

```powershell
git stash list
# If you see stashes, restore them:
git stash pop
```

### Option 3: Check Other Branches

```powershell
git branch -a
git log --all --oneline --since="12 hours ago"
```

---

## Quick Fix (Most Likely)

The issue is probably just stale cache. Try this:

```powershell
cd D:\Dev\HI-Seas-Lures\storefront

# Stop dev server
# Clear cache
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue

# Restart
pnpm dev
```

Then **hard refresh browser** (Ctrl+Shift+R) or use incognito window.

---

## Note

The webpack fix we added should NOT affect layout/styling. It only affects module resolution for React/Next.js packages. If layout is broken, it's likely:
1. Cache issue (most likely)
2. CSS not recompiling
3. Git state issue (less likely)
