# Error Audit Report
**Date:** 2026-02-19  
**Scope:** Full project audit for error-causing code

## Summary

This audit identifies potential runtime errors, silent failures, and error-handling gaps across the storefront (Next.js), backoffice (Next.js), and Django backend.

---

## 🔴 Critical Issues

### 1. **Missing Error Boundaries** (Storefront & Backoffice)
**Risk:** Unhandled React errors crash entire pages  
**Location:** No error boundaries found in either app  
**Impact:** High - any unhandled error in a component tree crashes the whole page  
**Recommendation:** Add `<ErrorBoundary>` components wrapping major sections:
- Storefront: Wrap page content in `app/layout.tsx` or per-route
- Backoffice: Wrap `(bo)/layout.tsx` content

### 2. **API Error Handling - Silent Failures**
**Risk:** Errors logged to console but not surfaced to users  
**Location:** Multiple files

**Examples:**
- `storefront/src/features/shop/ShopPLP.tsx:107` - `.catch(console.error)` - errors silently logged
- `storefront/src/features/shop/ShopPLP.tsx:115` - `.catch(console.error)` - tag fetch errors ignored
- `storefront/src/components/CheckoutForm.tsx:66` - shipping estimate errors only logged
- `storefront/src/components/CheckoutForm.tsx:84` - postcode blur errors only logged

**Recommendation:** Show user-friendly error messages or retry UI instead of silent failures.

### 3. **Array Operations Without Null Checks**
**Risk:** `.map()` or `.filter()` on undefined/null throws  
**Location:** Several components

**Examples:**
- `storefront/src/features/home/HighlightsRow.tsx:24` - `.filter()` on `featured` array (could be null)
- `storefront/src/features/home/FeaturedProducts.tsx:43` - `.map()` on `topProducts` (should check length first)

**Status:** Most have guards (`?? []` or length checks), but verify all paths.

### 4. **useEffect Dependency Array Issues**
**Risk:** Stale closures, infinite loops, or missing updates  
**Location:** Multiple components

**Examples:**
- `storefront/src/features/shop/ShopPLP.tsx:109` - Dependencies include `filter.species.join(",")` and `filter.depth_current.join(",")` - these are computed values that change reference on every render, potentially causing loops
- `storefront/src/components/CheckoutForm.tsx:53` - `onSummaryChange` in deps but might not be memoized by parent

**Recommendation:** Review all `useEffect` dependencies; use `useMemo` for computed values in deps.

---

## 🟡 Medium Priority Issues

### 5. **Django API Views - Missing Try/Except**
**Risk:** Unhandled exceptions return 500 errors  
**Location:** `store/api_views.py`

**Status:** Most views have error handling, but:
- `api_home` now has try/except with DEBUG response ✅
- `api_tags` now has try/except with DEBUG response ✅
- Other views should be audited for missing exception handling

**Recommendation:** Ensure all API views wrap risky operations in try/except.

### 6. **Type Safety - Optional Chaining**
**Risk:** Runtime errors if API response shape changes  
**Location:** API response handling

**Examples:**
- `storefront/src/lib/api.ts:175` - `res.json()` might fail if response isn't JSON
- `storefront/src/lib/api.ts:184` - `res.json()` in `getOptional` - same risk

**Status:** Already has `.catch()` fallbacks ✅, but could be more defensive.

### 7. **Cart/Auth Provider Error Handling**
**Risk:** Silent failures in critical user flows  
**Location:** `storefront/src/hooks/useCart.tsx`, `useAuth.tsx`

**Examples:**
- `useCart.tsx:42` - Cart fetch errors are silently swallowed (intentional for offline support)
- `useAuth.tsx:39` - Auth errors set user to null (acceptable)

**Status:** These are intentional silent failures for graceful degradation ✅

### 8. **Missing Loading States**
**Risk:** Users see stale data or broken UI during async operations  
**Location:** Some components don't show loading states

**Examples:**
- `storefront/src/components/CheckoutForm.tsx` - Shipping estimate has no loading indicator
- Various API calls in backoffice might not show loading states

**Recommendation:** Add loading indicators for all async operations.

---

## 🟢 Low Priority / Code Quality

### 9. **Console.error Usage**
**Risk:** Errors logged but not tracked  
**Location:** Throughout codebase

**Recommendation:** Consider error tracking service (Sentry, LogRocket) instead of console.error.

### 10. **Error Message Consistency**
**Risk:** Inconsistent error messages confuse users  
**Location:** Various error handlers

**Recommendation:** Standardize error messages and use i18n if needed.

### 11. **Network Error Handling**
**Risk:** Network failures not distinguished from API errors  
**Location:** `storefront/src/lib/api.ts`

**Status:** Generic error messages don't distinguish network vs. server errors.

**Recommendation:** Detect `fetch` network errors (no response) vs. HTTP errors (4xx/5xx).

---

## ✅ Good Practices Found

1. **Defensive Array Handling** - Most components use `?? []` or length checks before `.map()`
2. **Error Boundaries in Next.js** - `error.tsx` files exist in backoffice
3. **Try/Except in Django** - Most critical views have error handling
4. **Graceful Degradation** - Cart/Auth providers handle failures gracefully
5. **Type Safety** - TypeScript types help catch many errors at compile time

---

## Recommended Actions

### Immediate (Critical)
1. ✅ **DONE:** Add `AfterMount` wrapper to fix layout router errors
2. ✅ **DONE:** Add error handling to `api_home` and `api_tags`
3. **TODO:** Add React Error Boundaries to both apps
4. **TODO:** Review and fix `useEffect` dependency arrays (especially ShopPLP)

### Short-term (High Priority)
5. Replace silent `.catch(console.error)` with user-facing error messages
6. Add loading states for all async operations
7. Audit all Django API views for missing try/except blocks

### Long-term (Medium Priority)
8. Implement error tracking service (Sentry)
9. Standardize error messages
10. Add network error detection in API client

---

## Files Requiring Attention

### Storefront
- `src/features/shop/ShopPLP.tsx` - Error handling, useEffect deps
- `src/components/CheckoutForm.tsx` - Error messages, loading states
- `src/app/layout.tsx` - Add ErrorBoundary
- `src/lib/api.ts` - Network error detection

### Backoffice
- `src/app/(bo)/layout.tsx` - Add ErrorBoundary
- Various KPI components - Ensure error handling

### Django
- `store/api_views.py` - Audit remaining views for try/except
- `bo/views.py` - Ensure all API endpoints have error handling

---

## Testing Recommendations

1. **Test error scenarios:**
   - Network failures (disconnect internet)
   - API 500 errors (mock server errors)
   - Invalid API responses (malformed JSON)
   - Missing data (null/undefined arrays)

2. **Test edge cases:**
   - Empty product lists
   - Cart with deleted products
   - Expired sessions
   - Concurrent requests

3. **Monitor in production:**
   - Track error rates
   - Monitor API response times
   - Watch for unhandled promise rejections

---

## Notes

- Most critical issues have been addressed (layout router, API error handling)
- Codebase generally follows good practices (defensive checks, type safety)
- Main gaps are in user-facing error messages and error boundaries
- Consider adding automated error monitoring in production
