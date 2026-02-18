# Builder Page - Analysis & Implementation Plan

## Executive Summary

This document analyzes the Builder page requirements, identifies technical considerations, and outlines an implementation plan. The Builder page will guide customers through a multi-step selection process to find personalized bait recommendations.

---

## Requirements Analysis

### Core Flow
1. **Entry Point**: "Start the Builder" button in Hero → `/builder`
2. **Step 1**: Select water type (Fresh water OR Salt water) - **Single selection**
3. **Step 2**: Select target species - **Multiple selections allowed**
4. **Step 3**: Select depth & current conditions - **Multiple selections allowed**
5. **Result**: Redirect to "Custom bundle for you" page with filtered products
6. **Bundle Page**: Display products with quantity selectors → "Add Bundle To Cart" → Cart drawer opens

### Species Options

**Fresh Water:**
- Pike
- Zander
- Perch
- Catfish
- Carp
- Bream
- Trout (Rainbow and Brown) - *Note: Should this be two separate options or one?*

**Salt Water:**
- Seabass
- Mackerel
- Cod
- Flatfish
- Mullet - *Note: Listed twice in requirements*
- Sea trout

**Depth & Current:**
- Shallow/slow
- Mid/steady
- Deep/fast

---

## Technical Considerations & Questions

### ✅ Confirmed Working
1. **Hero Link**: Already links to `/builder` ✓
2. **Cart System**: Fully functional with drawer auto-open on add ✓
3. **Product API**: `/api/products/` supports filtering ✓
4. **Product Cards**: Component exists and works ✓

### ⚠️ Issues & Clarifications Needed

#### 1. **Product Tagging System**
**Current State**: Products are filtered by name/slug keyword matching (see `api_views.py` lines 96-105, 107-114). There's no explicit tag field on the Product model.

**Question**: How should Builder selections map to products?
- **Option A**: Add tags to Product model (requires migration)
- **Option B**: Use existing keyword matching (name/slug contains species/conditions)
- **Option C**: Create a new ProductTag model with many-to-many relationship

**Recommendation**: Option C provides most flexibility for future features.

#### 2. **Color Swatches**
**Current State**: No color swatch functionality exists in ProductCard or product detail pages.

**Question**: 
- Are color swatches a separate product variant system?
- Or are different colors different products?
- What data structure stores color information?

**Recommendation**: Clarify product structure first. If colors are variants, we need a variant system. If colors are separate products, we can filter by color tags.

#### 3. **Species Duplication**
- Mullet appears twice in Salt Water list
- Trout: Should "Rainbow and Brown" be one selection or two?

**Action Required**: Clarify exact species list.

#### 4. **Product Filtering Logic**
**✅ Confirmed: AND logic required**

- Products must match ALL selected tags
- Example: If user selects Pike + Perch + Shallow/slow + Mid/steady
  - Product must have tags: Pike AND Perch AND Shallow/slow AND Mid/steady
  - This is more restrictive but ensures precise matches

#### 5. **Bundle Quantity Management**
**Current State**: Cart supports quantity per product via `updateCartItem`.

**Question**: Should bundle quantities be:
- Pre-filled with recommended quantities?
- Default to 1 each?
- Allow zero quantities (exclude from bundle)?

**Recommendation**: Default to 1, allow adjustment, require at least one product with qty > 0.

#### 6. **Images for Water Type Cards**
**Question**: Do you have images for Fresh water and Salt water cards?

**Action Required**: Provide or specify placeholder approach.

---

## Implementation Plan

### Phase 1: Data Model & Backend (If tags needed)

#### 1.1 Product Tagging System
**✅ Confirmed: Formal ProductTag model required**

```python
# New model in store/models.py
class ProductTag(models.Model):
    name = models.CharField(max_length=50, unique=True)
    slug = models.SlugField(unique=True)
    category = models.CharField(max_length=20, choices=[
        ('water_type', 'Water Type'),
        ('species', 'Species'),
        ('depth_current', 'Depth & Current'),
        ('color', 'Color'),  # For color variants
    ])
    
class Product(models.Model):
    # ... existing fields
    tags = models.ManyToManyField(ProductTag, blank=True)
```

**Migration Required**: Yes - new ProductTag model + ManyToMany relationship

#### 1.2 API Endpoint for Builder Results
**New endpoint**: `/api/builder/results/`

**Query params**:
- `water_type`: fresh_water | salt_water
- `species`: comma-separated (e.g., "pike,perch")
- `depth_current`: comma-separated (e.g., "shallow_slow,mid_steady")

**Response**: Paginated product list matching criteria

**Filtering Logic**: ✅ AND logic - product must have ALL specified tags
```python
# Pseudo-code
tags = [water_type_tag] + species_tags + depth_current_tags
products = Product.objects.filter(
    tags__in=tags
).annotate(
    tag_count=Count('tags', filter=Q(tags__in=tags))
).filter(
    tag_count=len(tags)  # Must have all tags
)
```

**Implementation**: Create new view `api_builder_results` in `api_views.py`

---

### Phase 2: Frontend - Builder Page

#### 2.1 Route Structure
```
storefront/src/app/builder/page.tsx
```

#### 2.2 Component Structure
```
BuilderPage (main)
├── BuilderHeader (text: "Need help choosing the best baits?")
├── BuilderStep1 (Water Type Selection)
│   ├── WaterTypeCard (Fresh water)
│   └── WaterTypeCard (Salt water)
├── BuilderStep2 (Species Selection) - conditional render
│   └── SpeciesCard[] (dynamic based on water type)
├── BuilderStep3 (Depth & Current) - conditional render
│   └── DepthCurrentCard[] (3 cards)
└── BuilderCTA ("Show me my bait" button) - conditional render
```

#### 2.3 State Management
```typescript
type BuilderState = {
  waterType: 'fresh_water' | 'salt_water' | null;
  species: string[];  // Multiple selections
  depthCurrent: string[];  // Multiple selections
};
```

#### 2.4 Animations
- Fade-in for Step 2 and Step 3 rows
- Use CSS transitions or Framer Motion
- Smooth card selection states

#### 2.5 Species Data Structure
```typescript
const FRESH_WATER_SPECIES = [
  { id: 'pike', name: 'Pike', image?: string },
  { id: 'zander', name: 'Zander', image?: string },
  // ... etc
];

const SALT_WATER_SPECIES = [
  { id: 'seabass', name: 'Seabass', image?: string },
  // ... etc
];
```

---

### Phase 3: Frontend - Custom Bundle Page

#### 3.1 Route Structure
```
storefront/src/app/builder/results/page.tsx
```

**URL with query params**: `/builder/results?water_type=fresh_water&species=pike,perch&depth_current=shallow_slow`

#### 3.2 Component Structure
```
BundleResultsPage
├── BundleHeader ("Custom bundle for you")
├── ProductGrid
│   └── BundleProductCard[] (enhanced ProductCard)
│       ├── ProductCard (existing component)
│       └── QuantitySelector (new component)
└── AddBundleToCartButton
```

#### 3.3 Enhanced ProductCard for Bundle
**Features**:
- Quantity selector (increase/decrease buttons)
- Color swatch selector (if applicable)
- Clickable to product detail page
- Visual feedback for selected quantity

#### 3.4 Bundle Cart Logic
```typescript
async function handleAddBundle() {
  const items = products
    .filter(p => quantities[p.id] > 0)
    .map(p => ({ productId: p.id, qty: quantities[p.id] }));
  
  // Add each item to cart
  for (const item of items) {
    await addToCart(item.productId, item.qty);
  }
  
  // Cart drawer opens automatically via useCart hook
}
```

---

### Phase 4: Color Variants & Swatches

#### 4.1 Product Variant Model
**✅ Confirmed: Colors are variants of products**

```python
# New model in store/models.py
class ProductVariant(models.Model):
    product = models.ForeignKey(Product, related_name='variants', on_delete=models.CASCADE)
    color_name = models.CharField(max_length=50)  # e.g., "Fire Red", "Electric Blue"
    color_hex = models.CharField(max_length=7, blank=True)  # e.g., "#FF0000"
    image = models.ImageField(upload_to='products/variants/', blank=True, null=True)
    is_default = models.BooleanField(default=False)
    sort_order = models.PositiveIntegerField(default=0)
    
    class Meta:
        ordering = ['sort_order', 'id']
```

**Migration Required**: Yes - new ProductVariant model

#### 4.2 API Updates
- Include variants in product API response
- Variant images replace product image when selected

#### 4.3 Color Swatch Component
```typescript
<ColorSwatchSelector
  variants={product.variants}
  selected={selectedVariantId}
  onChange={(variantId) => {
    setSelectedVariantId(variantId);
    setProductImage(variant.image_url);
  }}
/>
```

**Behavior**: 
- Clicking color swatch updates product image immediately
- Selected color highlighted with ring/border
- Default variant shown initially

---

## File Structure

### New Files to Create
```
storefront/src/app/builder/
  └── page.tsx

storefront/src/app/builder/results/
  └── page.tsx

storefront/src/features/builder/
  ├── BuilderPage.tsx
  ├── BuilderStep1.tsx
  ├── BuilderStep2.tsx
  ├── BuilderStep3.tsx
  ├── WaterTypeCard.tsx
  ├── SpeciesCard.tsx
  ├── DepthCurrentCard.tsx
  └── index.ts

storefront/src/features/builder/results/
  ├── BundleResultsPage.tsx
  ├── BundleProductCard.tsx
  ├── QuantitySelector.tsx
  └── index.ts

storefront/src/components/
  └── ColorSwatchSelector.tsx (if needed)
```

### Backend Files to Modify/Create
```
store/models.py (if adding tags)
store/api_views.py (new endpoint)
store/urls.py (new route)
```

---

## Design Considerations

### UI/UX
1. **Progressive Disclosure**: Show steps as user progresses
2. **Visual Feedback**: Highlight selected cards, show progress
3. **Responsive**: Mobile-friendly card layouts
4. **Accessibility**: Keyboard navigation, ARIA labels
5. **Loading States**: Show loading while fetching results

### Animations
- Fade-in transitions for new rows (300ms ease-out)
- Card hover effects (subtle lift)
- Button loading states

### Styling
- Match existing design system (card styles, colors)
- Use existing Tailwind classes where possible
- Consistent spacing with shop pages

---

## Testing Checklist

### Builder Page
- [ ] Water type selection works (single select)
- [ ] Species cards appear after water type selection
- [ ] Species multi-select works
- [ ] Depth/current cards appear after species selection
- [ ] Depth/current multi-select works
- [ ] "Show me my bait" button appears after all selections
- [ ] Button redirects with correct query params
- [ ] Animations work smoothly
- [ ] Mobile responsive

### Bundle Results Page
- [ ] Products filter correctly by tags/selections
- [ ] Product cards display correctly
- [ ] Quantity selectors work
- [ ] Color swatches work (if implemented)
- [ ] "Add Bundle To Cart" adds all items
- [ ] Cart drawer opens after adding bundle
- [ ] Cart shows correct quantities
- [ ] Empty state if no products match

### Edge Cases
- [ ] No products match criteria → show empty state
- [ ] User navigates back → preserve selections (URL params or state)
- [ ] User selects all species → reasonable product count
- [ ] Cart already has items → bundle adds to existing cart

---

## ✅ Confirmed Requirements

1. **Tagging System**: ✅ Formal ProductTag model required
2. **Color Swatches**: ✅ Colors are variants - product images switch based on color selection
3. **Species List**: ✅ 
   - Fresh Water: Pike, Zander, Perch, Catfish, Carp, Bream, Rainbow Trout, Brown Trout (8 total)
   - Salt Water: Seabass, Mackerel, Cod, Flatfish, Mullet, Sea trout (6 total, duplicate removed)
4. **Filtering Logic**: ✅ AND logic - products must match ALL selected tags
5. **Images**: ⏳ Will be provided later (use placeholders for now)
6. **Default Quantities**: ✅ Default to 1, allow adjustment
7. **Empty Results**: ✅ Show empty state with suggestion to adjust selections

---

## Estimated Effort

### Backend (if tags needed)
- ProductTag model + migration: 2-3 hours
- API endpoint: 2 hours
- Testing: 1 hour
**Total**: 5-6 hours

### Frontend
- Builder page components: 6-8 hours
- Bundle results page: 4-5 hours
- Color swatches (if needed): 3-4 hours
- Animations & polish: 2-3 hours
- Testing & bug fixes: 3-4 hours
**Total**: 18-24 hours

### Total Estimated Time
**30-35 hours** (includes ProductTag model, ProductVariant model, AND filtering logic, color swatches)

---

## Next Steps

1. **Review this document** with stakeholder
2. **Answer open questions** above
3. **Confirm approach** for tagging and colors
4. **Provide assets** (images for cards if available)
5. **Approve implementation plan**
6. **Begin Phase 1** (backend if needed)
7. **Begin Phase 2** (Builder page)
8. **Begin Phase 3** (Bundle results)
9. **Begin Phase 4** (Color swatches if needed)
10. **Testing & refinement**

---

## Notes

- This plan assumes we're building from scratch. If there's existing builder functionality in Django templates, we may need to migrate it.
- The Hero component already links to `/builder`, so routing is ready.
- Cart system is fully functional and will auto-open drawer on add.
- Product API is flexible and can be extended for builder filtering.
