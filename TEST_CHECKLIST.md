# Test Checklist - Backoffice V1

## ✅ Git Operations Complete
- [x] Removed git lock file
- [x] Staged all changes
- [x] Committed with message
- [x] Tagged as v0.3.2

## 🧪 Manual Testing Required

### Prerequisites
1. Start project: `.\start_project.ps1`
2. Log in to Django admin: `http://localhost:8000/admin/` (as staff user)
3. Open backoffice: `http://localhost:3000/`
4. Open browser DevTools → Network tab

### Test 1: CSRF Token Handling ✅
**Test bulkUpdateOrderStatus**
- [ ] Go to Orders page
- [ ] Select 2-3 orders (checkboxes)
- [ ] Click "Mark Paid" or "Mark Pending"
- [ ] **Expected**: Success message, orders update
- [ ] **Check Network**: POST request includes `X-CSRFToken` header
- [ ] **Verify DB**: Check Django admin that statuses changed

**Test updateProduct**
- [ ] Go to Products page
- [ ] Click product row to open drawer
- [ ] Click "Edit" button
- [ ] Change price/weight/toggle is_active
- [ ] Click "Save"
- [ ] **Expected**: Product updates, drawer refreshes
- [ ] **Check Network**: PATCH request includes `X-CSRFToken` header
- [ ] **Verify DB**: Check Django admin that product changed

### Test 2: CSV Export ✅
- [ ] Go to Orders page
- [ ] Set filters (date range, status, search)
- [ ] Click "Export" button
- [ ] **Expected**: CSV downloads as `orders-export-YYYY-MM-DD.csv`
- [ ] **Verify**: CSV contains orders matching filters
- [ ] **Verify**: CSV columns match table columns

### Test 3: Customer Detail Drawer ✅
- [ ] Go to Customers page
- [ ] Click a customer row
- [ ] **Expected**: Drawer opens showing:
  - [ ] Customer contact info
  - [ ] Lifetime orders count
  - [ ] Lifetime spend
  - [ ] Order history list
  - [ ] Unique shipping addresses

### Test 4: Product Detail Drawer ✅
- [ ] Go to Products page
- [ ] Click a product row
- [ ] **Expected**: Drawer opens showing:
  - [ ] Product details (name, price, weight, description)
  - [ ] Active status
  - [ ] Gallery images
  - [ ] Edit functionality works

### Test 5: Related Name Change ✅
- [ ] Products page loads without errors
- [ ] Products show `units_sold` and `revenue_cents` correctly
- [ ] No Django errors about `orderitem_set` vs `order_items`

### Test 6: Error Handling ✅
- [ ] Try bulk update with invalid order IDs → Should show error
- [ ] Try product update with invalid data → Should show validation error
- [ ] Try accessing endpoints without staff login → Should return 401/403

## 🐛 If You See CSRF Errors

1. **Check CSRF cookie exists**: DevTools → Application → Cookies → `csrftoken`
2. **Verify Django hostname**: Must be `localhost:8000` (not `127.0.0.1`)
3. **Check CORS settings**: `config/settings.py` should include `localhost:3000`
4. **Restart Django**: Sometimes cookies need refresh

## 📊 Success Criteria

All tests pass when:
- ✅ No 403 CSRF errors in Network tab
- ✅ POST/PATCH requests include `X-CSRFToken` header
- ✅ Bulk updates work correctly
- ✅ CSV export matches filtered data
- ✅ Drawers open and display data correctly
- ✅ No console errors or Django errors
