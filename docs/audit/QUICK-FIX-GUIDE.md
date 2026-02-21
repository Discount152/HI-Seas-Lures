# Quick Fix Guide - Critical Issues

This guide provides step-by-step instructions for fixing the most critical issues identified in the audit.

---

## 🔴 Critical Fixes (Do First)

### 1. Remove Debug Code

**Files to fix:**
- `storefront/src/components/CartDrawer.tsx` (line 13)
- `storefront/src/components/Navbar.tsx` (line 24)
- `storefront/src/components/ClientCartDrawer.tsx` (multiple lines)
- `storefront/src/components/ClientNavbar.tsx` (multiple lines)

**Action:**
```typescript
// REMOVE all lines like this:
fetch('http://127.0.0.1:7431/...', { method: 'POST', body: JSON.stringify({...}) })
```

**Impact:** Security risk, unnecessary network calls

---

### 2. Fix useEffect Dependencies

**File:** `storefront/src/hooks/useCart.tsx`

**Current (WRONG):**
```typescript
useEffect(() => {
  refresh();
}, [refresh]); // refresh changes every render!
```

**Fix:**
```typescript
const refreshRef = useRef(refresh);
refreshRef.current = refresh;

useEffect(() => {
  refreshRef.current();
}, []); // Only run on mount
```

**Or better:**
```typescript
const refresh = useCallback(async () => {
  // ... existing code
}, []); // Stable reference

useEffect(() => {
  refresh();
}, [refresh]); // Now safe
```

**Same fix needed in:** `storefront/src/hooks/useAuth.tsx`

---

### 3. Add Error Boundaries

**File:** `storefront/src/app/layout.tsx`

**Add:**
```typescript
import { ErrorBoundary } from 'react-error-boundary';

function ErrorFallback({ error, resetErrorBoundary }) {
  return (
    <div role="alert" className="p-8 text-center">
      <h2 className="text-xl font-bold mb-4">Something went wrong</h2>
      <pre className="text-sm text-red-600 mb-4">{error.message}</pre>
      <button onClick={resetErrorBoundary} className="btn-primary">
        Try again
      </button>
    </div>
  );
}

// In your layout:
<ErrorBoundary FallbackComponent={ErrorFallback}>
  {children}
</ErrorBoundary>
```

**Also add to:** `backoffice/src/app/(bo)/layout.tsx`

---

### 4. Replace `<img>` with Next.js `Image`

**Files to fix:**
- `storefront/src/components/ProductCard.tsx:21`
- `storefront/src/components/CartDrawer.tsx:150`
- `storefront/src/app/products/[slug]/page.tsx:98`
- `storefront/src/features/home/FeaturedProducts.tsx:68`
- `storefront/src/features/home/Hero.tsx:7`
- `storefront/src/components/Navbar.tsx:359`

**Example fix:**
```typescript
// BEFORE:
<img src={product.image} alt={product.name} />

// AFTER:
import Image from 'next/image';

<Image
  src={product.image}
  alt={product.name}
  width={400}
  height={400}
  className="object-cover"
/>
```

**For responsive images:**
```typescript
<div className="relative w-full h-64">
  <Image
    src={product.image}
    alt={product.name}
    fill
    className="object-cover"
  />
</div>
```

---

### 5. Add Search Debouncing

**File:** `backoffice/src/app/(bo)/orders/page.tsx`

**Add hook:**
```typescript
import { useDebouncedCallback } from 'use-debounce';

const debouncedSearch = useDebouncedCallback(
  (value: string) => {
    setSearchQuery(value);
  },
  300 // 300ms delay
);

// In JSX:
<input
  onChange={(e) => debouncedSearch(e.target.value)}
  // ... other props
/>
```

**Or create custom hook:**
```typescript
// hooks/useDebounce.ts
import { useEffect, useState } from 'react';

export function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}
```

**Apply to:** `orders/page.tsx`, `products/page.tsx`, `customers/page.tsx`

---

### 6. Add Rate Limiting to Django

**Install:**
```bash
poetry add django-ratelimit
```

**File:** `store/api_views.py`

**Add:**
```python
from django_ratelimit.decorators import ratelimit
from django_ratelimit.exceptions import Ratelimited

@ratelimit(key='ip', rate='5/m', method='POST')
def api_login(request):
    if getattr(request, 'limited', False):
        return JsonResponse({"error": "Too many attempts. Please try again later."}, status=429)
    # ... existing code
```

**Apply to:** Login, signup, password reset endpoints

---

### 7. Fix N+1 Queries

**File:** `store/api_views.py`

**Current (WRONG):**
```python
qs = Product.objects.filter(is_archived=False, is_published=True)
# Later accesses product.gallery_images without prefetch
```

**Fix:**
```python
qs = Product.objects.filter(
    is_archived=False, 
    is_published=True
).prefetch_related("gallery_images", "tags")
```

**Also fix:** `bo/views_products.py:38-43` - ensure products are prefetched before accessing `primary_image_url`

---

### 8. Add Database Index

**File:** `store/models.py`

**Add to Order model:**
```python
class Order(models.Model):
    # ... existing fields
    
    class Meta:
        # ... existing Meta options
        indexes = [
            models.Index(fields=["status", "created_at"]),
            models.Index(fields=["user", "status", "created_at"]),
        ]
```

**Then migrate:**
```bash
poetry run python manage.py makemigrations
poetry run python manage.py migrate
```

---

### 9. Lazy Load Dashboard KPIs

**File:** `backoffice/src/app/(bo)/dashboard/page.tsx`

**Replace:**
```typescript
import KpiNetSales from "@/components/bo/KpiNetSales";
import KpiRevenueAnalytics from "@/components/bo/KpiRevenueAnalytics";
// ... etc
```

**With:**
```typescript
import dynamic from 'next/dynamic';

const KpiNetSales = dynamic(() => import("@/components/bo/KpiNetSales"), {
  ssr: false,
  loading: () => <div className="h-32 bg-gray-100 animate-pulse rounded" />
});

const KpiRevenueAnalytics = dynamic(() => import("@/components/bo/KpiRevenueAnalytics"), {
  ssr: false,
  loading: () => <div className="h-32 bg-gray-100 animate-pulse rounded" />
});
// ... repeat for all KPIs
```

---

### 10. Add Request Caching

**Option 1: Use SWR**

**Install:**
```bash
pnpm add swr
```

**File:** `storefront/src/lib/api.ts`

**Create hook:**
```typescript
import useSWR from 'swr';

const fetcher = (url: string) => fetch(url).then(r => r.json());

export function useProducts(filters?: any) {
  const { data, error, isLoading } = useSWR(
    `/api/products?${new URLSearchParams(filters)}`,
    fetcher,
    { revalidateOnFocus: false }
  );
  
  return { products: data, error, isLoading };
}
```

**Option 2: Use React Query**

**Install:**
```bash
pnpm add @tanstack/react-query
```

**File:** `storefront/src/app/layout.tsx`

**Add provider:**
```typescript
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000, // 1 minute
      cacheTime: 5 * 60 * 1000, // 5 minutes
    },
  },
});

// Wrap app:
<QueryClientProvider client={queryClient}>
  {children}
</QueryClientProvider>
```

---

## 🟡 High Priority Fixes (This Month)

### 11. Create Shared Utilities

**Create:** `packages/shared/lib/django.ts`

**Move from:** `storefront/src/lib/django.ts` and `backoffice/src/lib/django.ts`

**Create:** `packages/shared/lib/format.ts`

**Add:**
```typescript
export function formatCents(cents: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(cents / 100);
}
```

**Update imports in both apps to use shared version**

---

### 12. Add ESLint Configuration

**Create:** `.eslintrc.json` (root)

```json
{
  "extends": [
    "next/core-web-vitals",
    "plugin:@typescript-eslint/recommended"
  ],
  "rules": {
    "@typescript-eslint/no-unused-vars": "warn",
    "@typescript-eslint/no-explicit-any": "warn",
    "react-hooks/exhaustive-deps": "warn"
  }
}
```

---

### 13. Add Prettier Configuration

**Create:** `.prettierrc.json` (root)

```json
{
  "semi": true,
  "trailingComma": "es5",
  "singleQuote": true,
  "printWidth": 100,
  "tabWidth": 2,
  "useTabs": false
}
```

**Create:** `.prettierignore`

```
node_modules
.next
dist
build
```

---

### 14. Split Large Components

**File:** `storefront/src/components/Navbar.tsx`

**Split into:**
- `Navbar.tsx` (main wrapper)
- `DesktopNavbar.tsx`
- `MobileNavbar.tsx`
- `SearchDropdown.tsx`
- `UserDropdown.tsx`
- `ShopDropdown.tsx`

**File:** `backoffice/src/app/(bo)/orders/page.tsx`

**Split into:**
- `OrdersPage.tsx` (main)
- `OrdersFilters.tsx`
- `OrdersKPIs.tsx`
- `OrdersCharts.tsx`
- `OrdersTable.tsx`

---

### 15. Add Permission Checks

**File:** `backoffice/src/app/(bo)/orders/page.tsx`

**Wrap bulk actions:**
```typescript
import { usePermissions } from '@/hooks/usePermissions';

const { can } = usePermissions();

{can('bo.manage_orders') && (
  <button onClick={handleBulkUpdate}>
    Update Status
  </button>
)}
```

**Apply to:** All write operations in backoffice

---

## 📋 Checklist

- [ ] Remove all debug code
- [ ] Fix useEffect dependencies (useCart, useAuth)
- [ ] Add error boundaries (storefront, backoffice layouts)
- [ ] Replace all `<img>` with Next.js `Image`
- [ ] Add search debouncing (3 files)
- [ ] Add rate limiting (Django auth endpoints)
- [ ] Fix N+1 queries (prefetch gallery_images)
- [ ] Add database indexes (Order model)
- [ ] Lazy load dashboard KPIs
- [ ] Implement request caching (SWR or React Query)
- [ ] Create shared utilities (django.ts, format.ts)
- [ ] Add ESLint config
- [ ] Add Prettier config
- [ ] Split large components
- [ ] Add permission checks

---

## 🚀 Quick Wins (Low Effort, High Impact)

1. **Add loading skeletons** - Prevents layout shifts
2. **Memoize ProductCard** - Reduces re-renders
3. **Add request cancellation** - Prevents race conditions
4. **Extract duplicate functions** - Reduces code duplication
5. **Add TypeScript types** - Prevents runtime errors

---

**Next Steps:** Start with Critical Fixes #1-10, then move to High Priority fixes.
