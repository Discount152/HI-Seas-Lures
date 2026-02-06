# Testing Guide - CSRF Token & Write Endpoints

## Prerequisites
1. Start the project: `.\start_project.ps1`
2. Log in to Django admin: `http://localhost:8000/admin/` (as staff user)
3. Open backoffice: `http://localhost:3000/`

## Test 1: CSRF Token Handling

### Test bulkUpdateOrderStatus
1. Go to Orders page
2. Select 2-3 orders (checkboxes)
3. Click "Mark Paid" or "Mark Pending"
4. **Expected**: Orders update successfully, no 403 error
5. **Check Network tab**: POST request should include `X-CSRFToken` header
6. **Verify DB**: Check Django admin or database that order statuses changed

### Test updateProduct
1. Go to Products page
2. Click on a product row to open drawer
3. Click "Edit" button
4. Change price, weight, or toggle `is_active`
5. Click "Save"
6. **Expected**: Product updates successfully, drawer refreshes with new data
7. **Check Network tab**: PATCH request should include `X-CSRFToken` header
8. **Verify DB**: Check Django admin that product fields changed

### Test exportOrdersCSV
1. Go to Orders page
2. Set some filters (date range, status, etc.)
3. Click "Export" button
4. **Expected**: CSV file downloads with filename `orders-export-YYYY-MM-DD.csv`
5. **Verify**: CSV contains orders matching current filters

## Test 2: Verify No CSRF Errors

If you see `403 Forbidden` errors:
- Check browser console for CSRF token errors
- Verify `csrftoken` cookie exists (DevTools → Application → Cookies)
- Verify Django is running on `localhost:8000` (not `127.0.0.1`)

## Test 3: Verify Related Name Change

1. Products page should load without errors
2. Products should show `units_sold` and `revenue_cents` correctly
3. No errors in Django logs about `orderitem_set` vs `order_items`
