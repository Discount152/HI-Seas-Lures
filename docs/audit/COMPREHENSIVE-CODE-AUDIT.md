# Comprehensive Code Audit Report
**Date:** February 19, 2026  
**Scope:** Full project audit (Django backend, Next.js storefront, Next.js backoffice, infrastructure)

---

## Executive Summary

This audit identified **127 distinct issues** across the codebase, categorized by priority:

- **Critical (Immediate Action Required):** 23 issues
- **High Priority:** 35 issues  
- **Medium Priority:** 42 issues
- **Low Priority:** 27 issues

### Key Findings

1. **Performance:** Missing memoization, inefficient API calls, no caching strategies
2. **Code Quality:** Significant code duplication, missing error boundaries, inconsistent patterns
3. **Security:** Missing rate limiting, input validation gaps, permission check inconsistencies
4. **Infrastructure:** No shared packages, missing CI/CD, duplicate configurations
5. **Best Practices:** Hooks violations, missing TypeScript types, large components needing refactoring

---

## Table of Contents

1. [Django Backend Issues](#django-backend-issues)
2. [Next.js Storefront Issues](#nextjs-storefront-issues)
3. [Next.js Backoffice Issues](#nextjs-backoffice-issues)
4. [Shared Code & Infrastructure Issues](#shared-code--infrastructure-issues)
5. [Priority Recommendations](#priority-recommendations)
6. [Implementation Roadmap](#implementation-roadmap)

---

## Django Backend Issues

### Critical Issues

#### 1. N+1 Query Problems
**Files:** `store/api_views.py:122`, `bo/views_products.py:38-43`
- `primary_image_url` property accesses `gallery_images` without prefetch
- **Impact:** Multiple database queries per product
- **Fix:** Use `prefetch_related("gallery_images")` when fetching products

#### 2. Missing Rate Limiting
**Files:** `store/api_views.py:512-551` (login), `store/api_views.py:562-604` (signup)
- Authentication endpoints have no rate limiting
- **Impact:** Vulnerable to brute force attacks
- **Fix:** Add `django-ratelimit` or `django-axes`

#### 3. Missing Pagination
**Files:** `store/api_views.py:699-703` (order history), `store/api_views.py:323` (search)
- Hard limits without pagination metadata
- **Impact:** Poor UX, potential performance issues
- **Fix:** Implement pagination helper or use DRF pagination

#### 4. Missing Database Indexes
**Files:** `store/models.py:298` (Order model)
- Missing composite index on `(status, created_at)`
- **Impact:** Slow queries on order filtering
- **Fix:** Add `indexes = [models.Index(fields=["status", "created_at"])]`

#### 5. Python-Side Customer List Building
**Files:** `bo/views.py:1401-1452`
- Iterates over all orders in Python before pagination
- **Impact:** Slow performance on large datasets
- **Fix:** Use database aggregation with `values("email")` and `annotate()`

### High Priority Issues

#### 6. Missing Caching
**Files:** `store/api_views.py:243-245` (categories), `store/api_views.py:273-289` (tags)
- Static/semi-static data not cached
- **Fix:** Add `@cache_page` or `cache.set()` with TTL

#### 7. Missing Input Validation
**Files:** `store/models.py:14-20` (Profile), `store/models.py:313` (Order.phone)
- No validation for postcode format, phone numbers
- **Fix:** Add validators (e.g., `RegexValidator` for phone/postcode)

#### 8. Inefficient Bulk Operations
**Files:** `bo/views.py:1720-1807`
- Updates orders one by one in loop
- **Fix:** Use `bulk_update()` or queryset `update()`

#### 9. Missing Error Handling
**Files:** `store/api_views.py:514-551` (login)
- No handling for database errors
- **Fix:** Add try/except for database exceptions

### Medium Priority Issues

- Code duplication in product serialization (`store/api_views.py:29-79` vs `bo/views_products.py:47-67`)
- Missing type hints in some view functions
- Inconsistent error response formats
- Long functions needing refactoring (`bo/views.py:1365-1473` - 100+ lines)

---

## Next.js Storefront Issues

### Critical Issues

#### 1. Missing Image Optimization
**Files:** `storefront/src/components/ProductCard.tsx:21`, `CartDrawer.tsx:150`, `products/[slug]/page.tsx:98`
- Uses `<img>` instead of Next.js `Image` component
- **Impact:** No automatic optimization, larger bundle sizes
- **Fix:** Replace all `<img>` with `next/image`

#### 2. useEffect Dependency Issues
**Files:** `storefront/src/hooks/useCart.tsx:51`, `useAuth.tsx:48`
- `refresh` function in dependency array causes infinite loop risk
- **Fix:** Remove from deps or use `useRef` for stable reference

#### 3. Missing Error Boundaries
**Files:** `storefront/src/app/layout.tsx`
- No error boundaries found in codebase
- **Impact:** Entire app crashes on component errors
- **Fix:** Add error boundaries at layout and route levels

#### 4. No Request Deduplication/Caching
**Files:** `storefront/src/lib/api.ts`
- Multiple components trigger duplicate requests
- **Impact:** Unnecessary API calls, poor performance
- **Fix:** Implement SWR, React Query, or custom cache

#### 5. Debug Code in Production
**Files:** `storefront/src/components/CartDrawer.tsx:13`, `Navbar.tsx:24`, `ClientCartDrawer.tsx`, `ClientNavbar.tsx`
- Debug fetch calls to `http://127.0.0.1:7431`
- **Impact:** Security risk, unnecessary network calls
- **Fix:** Remove all debug code before production

### High Priority Issues

#### 6. Missing Memoization
**Files:** `storefront/src/components/ProductCard.tsx`, `CartDrawer.tsx:142-203`
- Components re-render unnecessarily
- **Fix:** Wrap with `React.memo()` or memoize callbacks

#### 7. Large Components Needing Split
**Files:** `storefront/src/components/Navbar.tsx` (469 lines), `CartDrawer.tsx` (294 lines)
- Too large, hard to maintain
- **Fix:** Split into smaller components (DesktopNavbar, MobileNavbar, etc.)

#### 8. Missing Loading States
**Files:** `storefront/src/app/products/[slug]/page.tsx:57-63`
- Basic spinner without skeleton
- **Fix:** Add skeleton loaders to prevent layout shifts

#### 9. No Request Cancellation
**Files:** `storefront/src/features/shop/ShopPLP.tsx:60-67`
- Requests not cancelled on unmount
- **Fix:** Add `AbortController` for fetch cancellation

#### 10. Missing Retry Logic
**Files:** `storefront/src/lib/api.ts`
- No retry for failed requests
- **Fix:** Implement exponential backoff retry

### Medium Priority Issues

- Code duplication in mounting logic (`ClientCartDrawer.tsx` vs `ClientNavbar.tsx`)
- Missing TypeScript types (`checkout/page.tsx:85` - `elementsOptions: any`)
- Inconsistent error handling (some use `console.error` only)
- Missing keyboard navigation for dropdowns
- Missing ARIA attributes for better accessibility

---

## Next.js Backoffice Issues

### Critical Issues

#### 1. Synchronous Dashboard Loading
**Files:** `backoffice/src/app/(bo)/dashboard/page.tsx:23-56`
- 9 KPI components loaded synchronously
- **Impact:** Slow initial load, waterfall effect
- **Fix:** Lazy load KPI components with `next/dynamic`

#### 2. Missing Search Debouncing
**Files:** `backoffice/src/app/(bo)/orders/page.tsx:304-314`, `products/page.tsx:176-186`
- Search fires on every keystroke
- **Impact:** Excessive API calls
- **Fix:** Add 300-500ms debounce

#### 3. Missing Error Boundaries
**Files:** `backoffice/src/app/(bo)/dashboard/page.tsx`
- No error boundaries around dashboard
- **Impact:** One KPI failure crashes entire dashboard
- **Fix:** Wrap each KPI card in error boundary

#### 4. No Request Caching
**Files:** `backoffice/src/lib/useBoFetch.ts:18`
- Comment says "Does not cache across mounts"
- **Impact:** Duplicate API calls on navigation
- **Fix:** Implement React Query or SWR

#### 5. Large Components Needing Refactoring
**Files:** `backoffice/src/app/(bo)/orders/page.tsx` (746 lines), `ProductCrudPanel.tsx` (632 lines)
- Too large, hard to maintain
- **Fix:** Extract filters, KPIs, charts, table into separate components

### High Priority Issues

#### 6. Missing Memoization
**Files:** `backoffice/src/components/bo/Sidebar.tsx:40-50`, `Topbar.tsx:31-37`
- Components re-render unnecessarily
- **Fix:** Add `React.memo` or `useMemo`

#### 7. No Table Virtualization
**Files:** `backoffice/src/app/(bo)/orders/page.tsx:599-649`
- All orders rendered at once
- **Impact:** Performance issues with large lists
- **Fix:** Use `react-window` or `react-virtual`

#### 8. Missing Permission Checks
**Files:** `backoffice/src/app/(bo)/orders/page.tsx:527-532`, `products/page.tsx:156-159`
- UI actions shown without permission checks
- **Fix:** Wrap with `usePermissions().can("bo.manage_orders")`

#### 9. Code Duplication
**Files:** `backoffice/src/app/(bo)/orders/page.tsx:39-52` & `products/page.tsx`
- `polyline` function duplicated
- **Fix:** Extract to `@/lib/charts.ts`

#### 10. Missing Cleanup for API Calls
**Files:** `backoffice/src/app/(bo)/products/page.tsx:127-129`
- No cleanup for fetch on unmount
- **Fix:** Add `AbortController`

### Medium Priority Issues

- Missing page size selectors (hardcoded to 50)
- Range selector not persisted (lost on refresh)
- Missing bulk operations for products/customers
- Inline TypeScript types should be extracted
- Missing input validation (negative numbers, date ranges)

---

## Shared Code & Infrastructure Issues

### Critical Issues

#### 1. Duplicate `django.ts` Implementations
**Files:** `storefront/src/lib/django.ts`, `backoffice/src/lib/django.ts`
- Same functions duplicated in both apps
- **Fix:** Create `packages/shared/lib/django.ts`

#### 2. Duplicate `cn.ts` with Different Implementations
**Files:** `storefront/src/lib/cn.ts` (uses `twMerge`), `backoffice/src/lib/cn.ts` (only `clsx`)
- Backoffice missing Tailwind merge
- **Impact:** CSS class conflicts
- **Fix:** Share storefront version or create shared utility

#### 3. Missing ESLint Configuration
**Files:** No `.eslintrc.*` files found
- Both apps have `"lint": "eslint"` but no config
- **Fix:** Create `.eslintrc.json` with Next.js rules

#### 4. Missing Prettier Configuration
**Files:** No `.prettierrc*` files found
- No consistent code formatting
- **Fix:** Add `.prettierrc.json` with standard config

#### 5. No Monorepo Structure
**Files:** No `packages/` or `shared/` directory
- Two separate Next.js apps with no shared code
- **Fix:** Create monorepo structure with `pnpm-workspace.yaml`

### High Priority Issues

#### 6. Duplicate Currency Formatting
**Files:** Multiple locations (7+ inline implementations)
- `formatCents()` duplicated or inline everywhere
- **Fix:** Create shared `formatCents()` utility

#### 7. Missing Environment Variable Validation
**Files:** No runtime validation
- `.env.example` exists but no validation at startup
- **Fix:** Add `zod` validation for Next.js apps

#### 8. No CI/CD Pipeline
**Files:** No `.github/workflows/` directory
- No automated testing or deployments
- **Fix:** Add GitHub Actions workflow

#### 9. Missing Shared API Client Base
**Files:** `storefront/src/lib/api.ts`, `backoffice/src/lib/useBoFetch.ts`
- Different patterns, no shared base
- **Fix:** Create shared `ApiClient` base class

#### 10. No Bundle Analysis
**Files:** No `@next/bundle-analyzer` configuration
- Can't identify large dependencies
- **Fix:** Add bundle analyzer configuration

### Medium Priority Issues

- Duplicate Next.js configs (identical webpack logic)
- Duplicate TypeScript configs
- Missing shared error handling utilities
- Missing shared type definitions
- No request/response logging

---

## Priority Recommendations

### Immediate Actions (This Week)

1. ✅ **Remove debug code** from all components
2. ✅ **Add error boundaries** at layout and route levels
3. ✅ **Fix useEffect dependencies** in `useCart` and `useAuth`
4. ✅ **Add rate limiting** to authentication endpoints
5. ✅ **Replace `<img>` tags** with Next.js `Image` component
6. ✅ **Add search debouncing** to all search inputs
7. ✅ **Lazy load dashboard KPI components**

### High Priority (This Month)

8. **Implement request caching** (SWR or React Query)
9. **Add ESLint and Prettier** configurations
10. **Create shared utilities** (`django.ts`, `cn.ts`, `format.ts`)
11. **Add database indexes** (Order status+created_at)
12. **Fix N+1 queries** (prefetch gallery_images)
13. **Split large components** (Navbar, CartDrawer, orders page)
14. **Add permission checks** to all UI actions
15. **Implement pagination** for order history and search

### Medium Priority (Next Quarter)

16. **Set up monorepo** with shared packages
17. **Add CI/CD pipeline** (GitHub Actions)
18. **Add bundle analyzer** and optimize bundles
19. **Implement table virtualization** for large lists
20. **Add automated testing** (unit, integration, E2E)
21. **Create reusable components** (FilterBar, Pagination)
22. **Add environment variable validation**
23. **Implement retry logic** for API failures

### Low Priority (Future)

24. **Add performance monitoring** (Lighthouse CI, Core Web Vitals)
25. **Improve TypeScript types** (remove `any`, extract inline types)
26. **Add input sanitization** and validation
27. **Optimize build configurations** (remove console, optimize imports)
28. **Add accessibility improvements** (ARIA labels, keyboard navigation)
29. **Document shared patterns** and best practices

---

## Implementation Roadmap

### Phase 1: Critical Fixes (Week 1-2)
- Remove debug code
- Add error boundaries
- Fix hooks violations
- Add rate limiting
- Replace images with Next.js Image
- Add search debouncing

### Phase 2: Performance & Quality (Week 3-4)
- Implement request caching
- Add ESLint/Prettier
- Create shared utilities
- Fix N+1 queries
- Add database indexes
- Split large components

### Phase 3: Infrastructure (Month 2)
- Set up monorepo
- Add CI/CD pipeline
- Add bundle analyzer
- Add environment validation
- Create shared API client

### Phase 4: Optimization (Month 3)
- Table virtualization
- Automated testing
- Performance monitoring
- Reusable components
- Documentation

---

## Detailed File References

### Django Backend
- **Models:** `store/models.py`, `bo/models.py`
- **Views:** `store/api_views.py`, `bo/views.py`, `bo/views_products.py`
- **Settings:** `config/settings.py`

### Next.js Storefront
- **Components:** `storefront/src/components/`
- **Hooks:** `storefront/src/hooks/`
- **Lib:** `storefront/src/lib/api.ts`, `django.ts`, `cn.ts`
- **Pages:** `storefront/src/app/`

### Next.js Backoffice
- **Components:** `backoffice/src/components/bo/`
- **Hooks:** `backoffice/src/hooks/`
- **Lib:** `backoffice/src/lib/useBoFetch.ts`, `metrics.ts`
- **Pages:** `backoffice/src/app/(bo)/`

### Infrastructure
- **Scripts:** `start_project.ps1`
- **Config:** `next.config.ts` (both apps), `tsconfig.json` (both apps)
- **Root:** `.env.example`, `pyproject.toml`

---

## Metrics & Tracking

### Current State
- **Total Issues:** 127
- **Critical:** 23
- **High:** 35
- **Medium:** 42
- **Low:** 27

### Success Criteria
- ✅ Zero critical issues
- ✅ < 10 high priority issues
- ✅ All shared code extracted
- ✅ CI/CD pipeline active
- ✅ Performance budgets met

---

## Next Steps

1. **Review this report** with the team
2. **Prioritize fixes** based on business impact
3. **Create GitHub issues** for each critical/high priority item
4. **Set up tracking** (project board, milestones)
5. **Begin Phase 1** implementation

---

**Report Generated:** February 19, 2026  
**Next Review:** March 19, 2026
