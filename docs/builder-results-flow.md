# Builder Results Flow - After "Show me my bait" Click

## Overview

This document details the complete user flow after clicking the "Show me my bait" button on the Builder page.

---

## Step-by-Step Flow

### 1. Button Click & Navigation

**Action**: User clicks "Show me my bait" button

**What Happens**:
- Button shows loading state (optional: spinner or "Loading..." text)
- Page navigates to `/builder/results` with query parameters
- Query params encode all selections:
  - `water_type`: `fresh_water` or `salt_water`
  - `species`: Comma-separated list (e.g., `pike,perch,zander`)
  - `depth_current`: Comma-separated list (e.g., `shallow_slow,mid_steady`)

**Example URL**:
```
/builder/results?water_type=fresh_water&species=pike,perch&depth_current=shallow_slow,mid_steady
```

---

### 2. Results Page Loads

**Page Route**: `/builder/results`

**Initial State**:
- Page shows loading spinner/skeleton
- API request sent to backend with query params

**API Endpoint**: `/api/builder/results/`

**Request**:
```typescript
GET /api/builder/results/?water_type=fresh_water&species=pike,perch&depth_current=shallow_slow,mid_steady
```

---

### 3. Backend Processing

**Filtering Logic**: ✅ AND logic - products must match ALL selected tags

**Backend Process**:
1. Parse query parameters
2. Convert selections to ProductTag slugs:
   - `water_type` → tag slug (e.g., `fresh_water`)
   - `species` → tag slugs (e.g., `pike`, `perch`)
   - `depth_current` → tag slugs (e.g., `shallow_slow`, `mid_steady`)
3. Query products with ALL matching tags:
   ```python
   tags = [water_type_tag] + species_tags + depth_current_tags
   products = Product.objects.filter(
       tags__in=tags
   ).annotate(
       tag_count=Count('tags', filter=Q(tags__in=tags))
   ).filter(
       tag_count=len(tags)  # Must have all tags
   )
   ```
4. Include product variants (for color swatches)
5. Return paginated product list

**Response Format**:
```json
{
  "results": [
    {
      "id": 1,
      "name": "Curly Tail Grub - Fire Red",
      "slug": "curly-tail-grub-fire-red",
      "price_cents": 1299,
      "price_formatted": "€12.99",
      "image_url": "/media/products/curly-tail-fire-red.jpg",
      "is_active": true,
      "variants": [
        {
          "id": 1,
          "color_name": "Fire Red",
          "color_hex": "#FF0000",
          "image_url": "/media/products/variants/fire-red.jpg",
          "is_default": true
        },
        {
          "id": 2,
          "color_name": "Electric Blue",
          "color_hex": "#0066FF",
          "image_url": "/media/products/variants/electric-blue.jpg",
          "is_default": false
        }
      ]
    }
  ],
  "page": 1,
  "num_pages": 1,
  "count": 5
}
```

---

### 4. Results Page Display

**Page Header**:
- Large centered text: "Custom bundle for you"
- Optional: Subtitle showing selections (e.g., "Selected: Fresh water • Pike, Perch • Shallow/slow")

**Product Grid**:
- Responsive grid layout:
  - Mobile: 2 columns
  - Tablet: 3 columns
  - Desktop: 4 columns
- Each product card displays:

#### Product Card Components

**1. Product Image**:
- Shows default variant image initially
- Updates when color swatch is selected
- Clickable to product detail page

**2. Product Name**:
- Full product name
- Clickable to product detail page

**3. Price**:
- Formatted price (e.g., "€12.99")
- Displayed prominently

**4. Color Swatch Selector**:
- Horizontal row of colored circles
- Each circle represents a product variant/color
- Shows color hex value or variant image thumbnail
- Selected color highlighted with ring/border
- Clicking updates product image immediately
- Default variant selected initially

**5. Quantity Selector**:
- Minus button (-)
- Number display (default: 1)
- Plus button (+)
- Styled like existing cart quantity controls
- Can be set to 0 (excludes product from bundle)
- Visual feedback when quantity changes

**6. Stock Status**:
- "In stock" (green dot) or "Out of stock" (red dot)
- Matches existing ProductCard design

**7. Click Behavior**:
- Clicking card (outside controls) navigates to product detail page
- Clicking color swatch updates image (no navigation)
- Clicking quantity controls updates quantity (no navigation)

---

### 5. Empty State Handling

**If No Products Match**:
- Show empty state message:
  - "No products match your selections"
  - "Try adjusting your criteria"
- Display "Back to Builder" button
- Optionally show "Browse All Products" link

**If Products Exist But All Out of Stock**:
- Show products with "Out of stock" indicators
- Disable "Add Bundle To Cart" button
- Show message: "Some products are currently unavailable"

---

### 6. User Interactions

#### Color Selection
- User clicks color swatch
- Product image updates immediately (no page reload)
- Selected color highlighted
- State stored locally (doesn't affect URL)

#### Quantity Adjustment
- User clicks +/- buttons
- Quantity updates immediately
- Visual feedback (number changes)
- Products with quantity 0 are excluded from bundle
- State stored locally

#### Product Card Click
- User clicks product card (outside controls)
- Navigates to `/products/{slug}` (product detail page)
- User can return via browser back button

---

### 7. Add Bundle To Cart

**Button**: "Add Bundle To Cart"
- Position: Below product grid, full width on mobile
- Style: White background, dark text, prominent
- State: Enabled when at least one product has quantity > 0

**On Click**:
1. Button shows loading state ("Adding...")
2. Collect all products with quantity > 0:
   ```typescript
   const items = products
     .filter(p => quantities[p.id] > 0)
     .map(p => ({
       productId: p.id,
       variantId: selectedColors[p.id], // Selected color variant
       qty: quantities[p.id]
     }));
   ```
3. Add each item to cart sequentially:
   ```typescript
   for (const item of items) {
     await addToCart(item.productId, item.qty);
     // Note: Variant selection may need special handling
     // depending on cart implementation
   }
   ```
4. Cart drawer opens automatically (via `useCart` hook)
5. User sees their cart with all bundle items

**Error Handling**:
- If any item fails to add, show error message
- Partial success: Show which items were added
- Retry option available

---

### 8. Cart Drawer Opens

**Automatic Behavior**:
- Cart drawer slides in from right
- Shows all items including newly added bundle
- Each item shows:
  - Product image
  - Product name
  - Quantity
  - Price
  - Line total

**User Can**:
- Review bundle items
- Adjust quantities in cart
- Remove items
- Continue shopping
- Proceed to checkout

---

## State Management

### Results Page State

```typescript
type BundleResultsState = {
  // From URL params
  waterType: 'fresh_water' | 'salt_water';
  species: string[];
  depthCurrent: string[];
  
  // Product data
  products: Product[];
  loading: boolean;
  error: string | null;
  
  // User selections
  quantities: Record<number, number>;  // productId -> quantity
  selectedColors: Record<number, number>;  // productId -> variantId
  
  // UI state
  addingToCart: boolean;
};
```

---

## URL Structure

### Builder Results Page
```
/builder/results?water_type={type}&species={list}&depth_current={list}
```

**Parameters**:
- `water_type`: `fresh_water` | `salt_water` (required)
- `species`: Comma-separated slugs (e.g., `pike,perch,zander`)
- `depth_current`: Comma-separated slugs (e.g., `shallow_slow,mid_steady`)

**Example**:
```
/builder/results?water_type=fresh_water&species=pike,perch&depth_current=shallow_slow
```

---

## User Journey Summary

```
Builder Page
    ↓
[User makes selections]
    ↓
[Click "Show me my bait"]
    ↓
Navigate to /builder/results?...
    ↓
[Page loads, shows loading state]
    ↓
[API fetches filtered products]
    ↓
[Products display with color swatches & quantity selectors]
    ↓
[User selects colors & adjusts quantities]
    ↓
[Click "Add Bundle To Cart"]
    ↓
[Items added to cart]
    ↓
[Cart drawer opens automatically]
    ↓
[User reviews cart]
    ↓
[User proceeds to checkout or continues shopping]
```

---

## Edge Cases

### 1. No Products Match
- Show empty state
- Provide "Back to Builder" button
- Suggest adjusting selections

### 2. All Products Out of Stock
- Show products with out-of-stock indicators
- Disable "Add Bundle To Cart"
- Show helpful message

### 3. Network Error
- Show error message
- Provide retry button
- Option to go back to builder

### 4. Partial Cart Add Failure
- Show which items succeeded
- Show which items failed
- Provide retry option

### 5. User Navigates Away
- State preserved in URL params
- Can return via browser back
- Can bookmark/share URL

---

## Performance Considerations

1. **Lazy Loading**: Load product images as they come into view
2. **Debouncing**: Debounce quantity changes if needed
3. **Caching**: Cache API responses for same query params
4. **Pagination**: Handle large result sets with pagination
5. **Optimistic Updates**: Update UI immediately, sync with server

---

## Accessibility

- **Keyboard Navigation**: Tab through products, select colors, adjust quantities
- **Screen Reader**: Announce product names, prices, quantities
- **Focus Management**: Maintain focus after cart add
- **ARIA Labels**: Proper labels for all interactive elements

---

## Testing Checklist

- [ ] Button click navigates correctly
- [ ] Query params encoded correctly
- [ ] API request sent with correct params
- [ ] Products filtered correctly (AND logic)
- [ ] Products display correctly
- [ ] Color swatches work
- [ ] Quantity selectors work
- [ ] Product card click navigates to detail
- [ ] Empty state shows when no products
- [ ] "Add Bundle To Cart" adds all items
- [ ] Cart drawer opens automatically
- [ ] Cart shows correct items and quantities
- [ ] Error handling works
- [ ] Loading states display correctly
- [ ] Mobile responsive
- [ ] Keyboard navigation works
- [ ] Screen reader compatible

---

## Related Documents

- `builder-page-wireframes.md` - Bundle results page layout
- `builder-page-analysis-and-plan.md` - Implementation plan
- `builder-page-animation-specs.md` - Animation details
