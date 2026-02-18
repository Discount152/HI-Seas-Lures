# Builder Page Handoff Packet

## Overview

The Builder page is an interactive, multi-step product recommendation tool that guides customers through selecting fishing baits based on water type, target species, and depth/current conditions. The page features smooth animations, card-based selections, and culminates in a custom bundle results page.

**Route:** `/builder`  
**Results Route:** `/builder/results`

## User Flow

1. **Step 1: Water Type Selection** (Single selection)
   - User selects between "Fresh water" or "Salt water"
   - Cards display corresponding fishing images
   - Selected card animates and remains visible

2. **Step 2: Species Selection** (Multiple selections)
   - Species options appear based on water type selection
   - Fresh water: Pike, Zander, Perch, Catfish, Carp, Bream, Rainbow Trout, Brown Trout
   - Salt water: Seabass, Mackerel, Cod, Flatfish, Mullet, Sea trout
   - User can select multiple species
   - "Continue" button appears after selections
   - Selected cards reorganize into a row after confirmation

3. **Step 3: Depth & Current Selection** (Multiple selections)
   - Options: Shallow/slow, Mid/steady, Deep/fast
   - User can select multiple options
   - "Continue" button appears after selections
   - Selected cards reorganize into a row after confirmation

4. **Final CTA**
   - "Show me my bait" button appears after all steps complete
   - Redirects to `/builder/results` with query parameters

5. **Results Page**
   - Displays filtered products matching ALL selected tags (AND logic)
   - Each product card includes:
     - Color swatch selector
     - Quantity selector
     - Clickable to product detail page
   - "Add Bundle To Cart" button adds all selected items
   - Cart drawer opens after adding bundle

## Technical Architecture

### Backend (Django)

#### Models
- **ProductTag** (`store/models.py`)
  - Categories: `water_type`, `species`, `depth_current`, `color`
  - Fields: `name`, `slug`, `category`, `created_at`
  
- **ProductVariant** (`store/models.py`)
  - Represents color variants for products
  - Fields: `product`, `color_name`, `color_hex`, `image`, `is_default`, `sort_order`
  
- **Product** (modified)
  - Added `tags` ManyToManyField to `ProductTag`

#### API Endpoints
- **`/api/builder/results/`** (`store/api_views.py`)
  - Query parameters: `water_type`, `species` (comma-separated), `depth_current` (comma-separated)
  - Filters products using AND logic (must have ALL selected tags)
  - Returns paginated results with variant data
  - Includes `include_variants=True` in serialization

### Frontend (Next.js 16.1.6)

#### File Structure
```
storefront/src/
├── app/
│   └── builder/
│       ├── page.tsx                    # Route entry point
│       └── results/
│           └── page.tsx                # Results page entry point
├── features/
│   └── builder/
│       ├── BuilderPage.tsx             # Main container component
│       ├── BuilderStep1.tsx            # Water type selection
│       ├── BuilderStep2.tsx            # Species selection
│       ├── BuilderStep3.tsx            # Depth & current selection
│       ├── BuilderCTA.tsx              # Final "Show me my bait" button
│       ├── WaterTypeCard.tsx           # Water type card component
│       ├── SpeciesCard.tsx             # Species card component
│       ├── DepthCurrentCard.tsx        # Depth/current card component
│       ├── constants.ts                # Constants and type definitions
│       └── results/
│           ├── BundleResultsPage.tsx   # Results page container
│           ├── BundleProductCard.tsx    # Enhanced product card
│           └── AddBundleButton.tsx     # Add to cart button
└── components/
    ├── QuantitySelector.tsx            # Reusable quantity selector
    └── ColorSwatchSelector.tsx          # Reusable color swatch selector
```

## Component Details

### BuilderPage.tsx
**State Management:**
- `waterType`: Selected water type (single selection)
- `species`: Array of selected species slugs
- `depthCurrent`: Array of selected depth/current slugs
- `step1Complete`: Boolean flag
- `step2Visible`: Controls Step 2 visibility
- `step2Confirmed`: User clicked Continue in Step 2
- `step3Visible`: Controls Step 3 visibility
- `step3Confirmed`: User clicked Continue in Step 3

**Key Features:**
- Manages overall builder state
- Controls step progression and visibility
- Handles selection callbacks
- Conditionally renders steps based on state

### BuilderStep1.tsx
**Animation Pattern:** `AnimatePresence mode="wait"`
- Two-card view: Grid layout with both water type cards
- Selected view: Single centered card (same width as original cards)
- Uses `AnimatePresence` to replace entire view (not reorganize)

**Styling:**
- Container: `grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto`
- Selected card: Centered using flex with `w-full md:w-1/2` constraint
- Card images: Full width with `h-56 md:h-64`, `p-3` padding, `object-cover object-center`

**Images:**
- Freshwater: `/images/c__Users_brons_AppData_Roaming_Cursor_User_workspaceStorage_e79bf74964d1e71ecf2a0a6277d86974_images_ChatGPT_Image_Feb_12__2026__05_44_53_PM-40bf6825-1055-4a89-87c7-27ff5cd8a866.png`
- Saltwater: `/images/c__Users_brons_AppData_Roaming_Cursor_User_workspaceStorage_e79bf74964d1e71ecf2a0a6277d86974_images_ChatGPT_Image_Feb_12__2026__05_44_59_PM-1d085a86-1912-4769-a765-693113735f38.png`

### BuilderStep2.tsx
**Animation Pattern:** `AnimatePresence mode="wait"`
- Grid view: `grid-cols-2 sm:grid-cols-3 lg:grid-cols-4` with `justify-items-center`
- Row view: `flex flex-wrap justify-center` for selected cards
- Cards fade out individually when unselected

**Styling:**
- Container: `max-w-5xl mx-auto`
- Grid: `gap-4`, centered with `justify-items-center`
- Cards: Staggered fade-in animation (`delay: 0.3 + index * 0.12`)

### BuilderStep3.tsx
**Animation Pattern:** `AnimatePresence mode="wait"`
- Grid view: `grid-cols-1 sm:grid-cols-3` with `justify-items-center`
- Row view: `flex flex-wrap justify-center` for selected cards
- Cards fade out individually when unselected

**Styling:**
- Container: `max-w-4xl mx-auto`
- Grid: `gap-4`, centered with `justify-items-center`
- Cards: Staggered fade-in animation (`delay: 0.3 + index * 0.15`)

### Card Components

#### WaterTypeCard.tsx
- Large cards with images
- Image container: `w-full h-56 md:h-64` with `p-3` padding
- Image: `object-cover object-center` with `rounded-lg`
- Card padding: `p-6 md:p-8`
- Uses `transition-all duration-700 ease-out` for hover effects

#### SpeciesCard.tsx & DepthCurrentCard.tsx
- Smaller cards without images (placeholders for future)
- Consistent styling with selection states
- Hover and tap animations via Framer Motion

## Animation Details

### Timing & Easing
- **Fade durations:** 0.3s for container transitions, 0.6s for individual cards
- **Easing:** `easeOut` for most animations
- **Stagger delays:** 
  - Step 2: `0.12s` per card
  - Step 3: `0.15s` per card

### Animation Patterns
1. **Step 1:** Complete view replacement using `AnimatePresence mode="wait"`
2. **Steps 2 & 3:** Complete view replacement (grid → row) using `AnimatePresence mode="wait"`
3. **Card animations:** Fade in with slight upward movement (`y: 20`)

### Key Animation Decisions
- **No layout animations:** Removed to prevent expansion glitches
- **Separate views:** Grid and row views are separate components, not reorganizing same cards
- **Smooth transitions:** 0.3s duration for view transitions, 0.6s for card animations

## Styling & Design

### Color Scheme
- Background: `bg-black`
- Text: `text-white`
- Cards: `card` class (rgba(15,22,35,.88) background with border)
- Selected state: `ring-2 ring-white/40 bg-white/5`
- Muted text: `muted` class (rgba(255,255,255,.72))

### Typography
- Page header: `text-3xl sm:text-4xl lg:text-5xl font-semibold`
- Step titles: `text-2xl font-semibold`
- Card labels: `text-xl font-semibold` (water type), `text-sm font-medium` (species)

### Spacing
- Page container: `pt-32 md:pt-40 pb-12` (accounts for navbar)
- Step spacing: `mb-12` between steps
- Card gaps: `gap-4` (steps 2 & 3), `gap-6` (step 1)
- Header margin: `mb-12` below header text

### Layout Constraints
- Step 1: `max-w-4xl mx-auto`
- Step 2: `max-w-5xl mx-auto`
- Step 3: `max-w-4xl mx-auto`
- All cards centered with `justify-items-center` or `justify-center`

## Current Implementation Status

### ✅ Completed Features
- Multi-step builder flow with state management
- Water type selection with images
- Species selection (context-aware based on water type)
- Depth & current selection
- Smooth animations and transitions
- Results page with filtered products
- Color swatch selection
- Quantity selection
- Add bundle to cart functionality
- Cart drawer integration

### 🎨 Design Considerations
- Images match new arrivals card styling (full width with padding)
- Cards are properly centered on all steps
- Selected water type card maintains original size (not stretched)
- Consistent animation timing across all steps
- Responsive design for mobile, tablet, and desktop

### 📝 Known Implementation Details
- Image filenames are long UUIDs (should be renamed for cleaner code)
- CSS transitions removed from cards to prevent conflicts with Framer Motion
- No layout animations used (prevents expansion glitches)
- Continue buttons appear after selections are made
- Selected cards reorganize into rows after confirmation

### 🔧 Problem-Solving Journey

#### Issue 1: Multi-Selection Flow
**Problem:** Users couldn't make multiple selections - page transitioned immediately after first selection.

**Solution:** Added `step2Confirmed` and `step3Confirmed` state flags. Users can select multiple cards, then click "Continue" to proceed. This separates selection phase from transition animation.

#### Issue 2: Animation Speed
**Problem:** Initial animations felt rushed and not experiential.

**Solution:** Increased animation durations from 0.3s to 0.6s for card animations, maintained 0.3s for view transitions. Added stagger delays (0.12s-0.15s per card) for sequential appearance.

#### Issue 3: Card Reorganization Glitches
**Problem:** Cards were expanding/resizing and appearing as duplicates during reorganization.

**Root Cause:** Using `layout` animations with conditional container switching caused React to unmount/remount cards, creating visual glitches.

**Solution:** Switched to `AnimatePresence mode="wait"` pattern - completely replace grid view with row view instead of reorganizing same cards. This matches Step 1's approach and eliminates glitches.

#### Issue 4: CSS Transition Conflicts
**Problem:** Cards were quickly expanding before resizing, causing jarring visual effects.

**Root Cause:** CSS `transition-all duration-700` on card buttons conflicted with Framer Motion layout animations.

**Solution:** Removed `transition-all` from card components. Only kept `transition-transform` for hover effects on unselected cards. Let Framer Motion handle all layout animations.

#### Issue 5: Navbar Overlap
**Problem:** Header text appeared behind/above navbar.

**Solution:** Added `pt-32 md:pt-40` padding to BuilderPage container to account for navbar height.

#### Issue 6: Selected Card Size
**Problem:** Selected water type card was too wide and skewed images.

**Solution:** Constrained selected card to `w-full md:w-1/2` to match original card size, centered with flex.

#### Issue 7: Image Cropping
**Problem:** Bottom of images was being cut off.

**Solution:** Used `object-cover object-center` with increased container height (`h-56 md:h-64`) and proper padding (`p-3`).

#### Issue 8: Card Centering
**Problem:** Cards in Steps 2 and 3 were not centered.

**Solution:** Added `justify-items-center` to grid containers in Steps 2 and 3.

## API Integration

### Fetching Results
```typescript
// storefront/src/lib/api.ts
fetchBuilderResults(params: {
  water_type: string;
  species?: string; // comma-separated
  depth_current?: string; // comma-separated
  page?: number;
})
```

### Response Format
```typescript
{
  count: number;
  next: string | null;
  previous: string | null;
  results: Product[];
}

Product {
  id: number;
  name: string;
  slug: string;
  price_cents: number;
  image_url: string;
  variants?: ProductVariant[];
  // ... other fields
}
```

## Future Enhancement Opportunities

### Aesthetic Improvements
1. **Image Optimization**
   - Rename image files to cleaner names
   - Optimize image sizes and formats
   - Consider lazy loading for better performance

2. **Visual Polish**
   - Add subtle shadows or depth to cards
   - Enhance hover states with more sophisticated effects
   - Consider adding background gradients or patterns
   - Improve spacing and visual hierarchy

3. **Animation Refinements**
   - Add micro-interactions on card selection
   - Consider spring animations for more natural feel
   - Add loading states for results page
   - Smooth scroll animations between steps

4. **Typography & Branding**
   - Refine font weights and sizes
   - Add brand-specific color accents
   - Improve readability and contrast
   - Consider custom font pairings

5. **Component Enhancements**
   - Add skeleton loaders for results
   - Improve error states and empty states
   - Add progress indicator for multi-step flow
   - Enhance accessibility (ARIA labels, keyboard navigation)

6. **Image Display**
   - Add image overlays or filters
   - Consider aspect ratio consistency
   - Add image zoom on hover
   - Implement better image fallbacks

### Technical Improvements
- Extract animation constants to shared config
- Add TypeScript strict typing improvements
- Implement error boundaries
- Add analytics tracking
- Optimize bundle size

## Code Examples

### Adding a New Species Option
```typescript
// storefront/src/features/builder/constants.ts
export const FRESH_WATER_SPECIES: SpeciesOption[] = [
  // ... existing species
  { id: "new_species", name: "New Species", slug: "new_species" },
];
```

### Modifying Animation Timing
```typescript
// In BuilderStep2.tsx or BuilderStep3.tsx
transition={{ 
  duration: 0.6,  // Adjust duration
  ease: "easeOut", // Change easing function
  delay: 0.3 + index * 0.12, // Adjust stagger delay
}}
```

### Adding New Tag Categories
```python
# store/models.py
class ProductTag(models.Model):
    class Category(models.TextChoices):
        # ... existing categories
        NEW_CATEGORY = "new_category", "New Category"
```

## Dependencies

### Required Packages
- `framer-motion`: ^11.11.17 (animations)
- `next`: 16.1.6 (framework)
- `react`: Latest (UI library)

### Backend Requirements
- Django 6.0.1
- Django REST Framework
- Pillow (for image handling)

## Testing Considerations

### User Flow Testing
- Test all selection combinations
- Verify filtering logic (AND logic)
- Test cart integration
- Verify responsive behavior

### Edge Cases
- No products match selected tags
- Single selection in multi-select steps
- Rapid clicking/selection changes
- Browser back/forward navigation

## Notes for Aesthetic Enhancement

When elevating the aesthetic, consider:
1. **Visual Hierarchy:** Ensure clear progression through steps
2. **Consistency:** Match design language with rest of site
3. **Performance:** Maintain smooth animations even with enhancements
4. **Accessibility:** Don't sacrifice usability for aesthetics
5. **Brand Identity:** Incorporate brand colors, fonts, and visual elements
6. **User Experience:** Enhance without overwhelming the user

The current implementation provides a solid foundation with clean code structure and smooth animations. Focus on visual polish, refined spacing, enhanced imagery, and brand-aligned styling to elevate the aesthetic while maintaining the excellent user experience already established.
