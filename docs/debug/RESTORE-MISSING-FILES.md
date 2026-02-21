# Restore Missing Files from Commit

## Issue
Files from commit `9e0bc73` ("Layout, Product, Limited V1") that should include Superuser role UI and other changes are missing.

## Quick Fix: Restore Files from Commit

If the files exist in commit `9e0bc73` but not in your working directory:

```powershell
cd D:\Dev\HI-Seas-Lures

# Restore staff settings page
git checkout 9e0bc73 -- backoffice/src/app/(bo)/settings/staff/page.tsx

# Restore tags settings page  
git checkout 9e0bc73 -- backoffice/src/app/(bo)/settings/tags/page.tsx

# Restore activity settings page
git checkout 9e0bc73 -- backoffice/src/app/(bo)/settings/activity/page.tsx

# Restore permissions hook
git checkout 9e0bc73 -- backoffice/src/hooks/usePermissions.ts

# Restore tags lib
git checkout 9e0bc73 -- backoffice/src/lib/tags.ts

# Restore staff views
git checkout 9e0bc73 -- bo/views_staff.py

# Restore tags views
git checkout 9e0bc73 -- bo/views_tags.py

# Restore permissions
git checkout 9e0bc73 -- bo/permissions.py

# Restore models
git checkout 9e0bc73 -- bo/models.py

# Restore migrations
git checkout 9e0bc73 -- bo/migrations/
```

## Or Restore Everything from That Commit

```powershell
# See what files changed in that commit
git show 9e0bc73 --name-only

# Restore all files from that commit (CAREFUL - this will overwrite current changes)
git checkout 9e0bc73 -- .
```

## Better: Pull from Remote First

Before restoring, try pulling latest:

```powershell
# Save current router fix work
git add backoffice/next.config.ts storefront/next.config.ts backoffice/src/components/bo/KpiRevenueAnalytics.tsx
git commit -m "Fix: Router error via webpack resolve alias + hooks order fix"

# Fetch and pull
git fetch origin
git pull origin react-migration
```

---

## Important Notes

1. **Save router fix first** - Don't lose the webpack alias fix we just implemented
2. **Check what's on remote** - The missing changes might be on remote
3. **Restore selectively** - Only restore files you know are missing

---

## Check What's Missing

```powershell
# See all files in commit 9e0bc73
git show 9e0bc73 --name-only --pretty=format:"" | Sort-Object

# Compare with current files
git diff --name-only 9e0bc73 HEAD
```
