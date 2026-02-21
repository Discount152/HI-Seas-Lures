# Pull Latest Changes from GitHub

## Commands

```powershell
cd D:\Dev\HI-Seas-Lures

# Fetch latest from remote
git fetch origin

# See what's on remote that you don't have
git log HEAD..origin/react-migration --oneline

# Pull latest changes
git pull origin react-migration
```

## If There Are Conflicts

If `git pull` shows conflicts:

```powershell
# See conflicted files
git status

# Resolve conflicts manually, then:
git add <resolved-files>
git commit -m "Merge: Resolve conflicts with remote"
```

## Alternative: Check What Branch Has Latest Changes

```powershell
# Check main/master branch
git fetch origin main
git log origin/main --oneline --since="2 days ago" | Select-Object -First 10

# If changes are on main, merge them
git merge origin/main
```

---

## After Pulling

1. **Restart dev servers** (clear cache first):
   ```powershell
   cd backoffice
   Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue
   pnpm dev
   ```

2. **Check if changes are restored** - Navigate to settings pages and verify they work

3. **Verify router fix still works** - Check browser console for router errors
