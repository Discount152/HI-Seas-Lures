# Builder Page - Wireframes & User Flow

## Overview

This document provides visual mockups and detailed specifications for the Builder page flow. All designs match the existing dark theme design system.

---

## Design System Reference

- **Background**: `#000` (black)
- **Card Background**: `rgba(15, 22, 35, 0.88)` (dark blue-gray)
- **Card Border**: `rgba(255, 255, 255, 0.08)` (subtle white)
- **Text Primary**: `#fff` (white)
- **Text Muted**: `rgba(255, 255, 255, 0.72)` (light gray)
- **Border Radius**: `14px` (rounded-2xl)
- **Selected State**: Border highlight or subtle glow
- **Hover Effect**: Slight lift (`translate-y-[-2px]`)

---

## User Flow

### Step 1: Water Type Selection

**Mockups**: 
- Initial state: `builder-step1-mockup.png`
- After selection: `builder-step1-after-selection.png`

**Initial Layout**:
- **Header Text** (centered, below nav):
  - Large: "Need help choosing the best baits?"
  - Small (below): "Choose your adventure"
- **Two Cards Side-by-Side**:
  - Left: "Fresh water" card
  - Right: "Salt water" card
  - Cards: Equal width, large clickable area
  - Placeholder for images/icons (to be added later)

**After Selection**:
- **Unselected card**: Fades out and is removed
- **Selected card**: 
  - Slides to center of screen (horizontal centering)
  - Slides up (~100px) to make room for Step 2
  - Remains visible and highlighted

**Card Specifications**:
- Size: ~400px wide × ~200px tall (responsive)
- Background: Dark card style
- Border: Subtle white border
- Hover: Lift effect + border highlight
- Selected: Border glow or ring effect

**Interaction**:
- Single selection only
- Clicking a card selects it, triggers animations, then shows Step 2

---

### Step 2: Species Selection

**Mockups**: 
- Initial state: `builder-step2-mockup.png`
- After selection: `builder-step2-after-selection.png`

**Initial Appearance**:
- Previous Step 1 card remains visible (centered, elevated)
- **New Text** (centered, fades in): "What are we fishing for?"
- **Species Cards Grid** (fades in):
  - Fresh Water: Pike, Zander, Perch, Catfish, Carp, Bream, Rainbow Trout, Brown Trout (8 cards)
  - Salt Water: Seabass, Mackerel, Cod, Flatfish, Mullet, Sea trout (6 cards)
  - Grid: 2-3 columns on mobile, 3-4 columns on desktop

**After Selection(s)**:
- **Unselected cards**: Fade out and are removed
- **Selected cards**: Rearrange into a single horizontal row
- **Position**: Directly below the selected water type card
- **Layout**: Row 1 (water type) → Row 2 (selected species)

**Card Specifications**:
- Size: ~150px × ~120px (responsive)
- Shows: Species name + icon/image placeholder
- Multiple selection allowed
- Selected cards: Border highlight/glow
- Hover: Lift effect

**Interaction**:
- Multiple cards can be selected
- Selected cards remain highlighted
- Clicking selected card deselects it
- After selection, cards rearrange into row below water type card
- Selecting at least one species enables Step 3

---

### Step 3: Depth & Current Selection

**Mockups**: 
- Initial state: `builder-step3-mockup.png`
- Final state (all steps complete): `builder-final-state.png`

**Initial Appearance**:
- Previous selections remain visible:
  - Row 1: Selected water type card (centered, elevated)
  - Row 2: Selected species cards (horizontal row)
- **New Text** (centered, fades in): "Depth & Current"
- **Three Cards** (fade in):
  - "Shallow/slow"
  - "Mid/steady"
  - "Deep/fast"

**After Selection(s)**:
- **Unselected cards**: Fade out and are removed
- **Selected cards**: Rearrange into a single horizontal row
- **Position**: Directly below the selected species cards row
- **Layout**: Row 1 (water type) → Row 2 (species) → Row 3 (depth/current)

**CTA Button** (appears after Step 3 animation):
- "Show me my bait"
- White background, dark text
- Large, prominent, rounded
- Fades in after cards rearrange

**Card Specifications**:
- Size: ~200px × ~150px (responsive)
- Multiple selection allowed
- Selected: Border highlight/glow
- Hover: Lift effect

**Button Specifications**:
- Size: Full width on mobile, auto-width on desktop
- Style: White background (`bg-white`), dark text (`text-slate-900`)
- Padding: `px-7 py-3`
- Border radius: `rounded-full`
- Hover: Slight opacity change

**Interaction**:
- Multiple depth/current cards can be selected
- After selection, cards rearrange into row below species cards
- CTA button appears after Step 3 animation completes
- Clicking button redirects to `/builder/results` with query params

---

### Step 4: Custom Bundle Results

**Mockup**: `bundle-results-mockup.png`

**Layout**:
- **Header**: "Custom bundle for you" (centered, large text)
- **Product Grid**: 2-3 columns mobile, 3-4 columns desktop
- **Each Product Card**:
  - Product image (top)
  - Product name
  - Price
  - **Color Swatch Selector** (below image):
    - Small colored circles (4-6 colors)
    - Selected color highlighted
    - Clicking color changes product image
  - **Quantity Selector** (below color swatches):
    - Minus button (-)
    - Number display (default: 1)
    - Plus button (+)
    - Styled like existing cart quantity controls
  - Stock status indicator
  - Clickable to product detail page
- **Add Bundle To Cart Button** (bottom, full width):
  - White background, dark text
  - Large, prominent

**Product Card Specifications**:
- Base: Reuse existing `ProductCard` component
- Enhancements:
  - Color swatch selector (new component)
  - Quantity selector (new component)
  - Maintains click-through to product detail

**Color Swatch Selector**:
- Layout: Horizontal row of circles
- Size: ~24px diameter circles
- Spacing: ~8px between circles
- Selected: Ring/border highlight
- Hover: Slight scale effect
- Click: Updates product image to selected color variant

**Quantity Selector**:
- Layout: Horizontal controls (similar to cart drawer)
- Style: Border, rounded, matches existing design
- Min/Max: 0 to 99 (or reasonable limit)
- Default: 1
- Zero quantity: Product excluded from bundle

**Interaction**:
- Color selection updates product image immediately
- Quantity can be set to 0 (excludes from bundle)
- Product card click navigates to product detail
- "Add Bundle To Cart" button:
  - Adds all products with quantity > 0
  - Opens cart drawer automatically
  - Shows loading state during add

---

## Responsive Behavior

### Mobile (< 640px)
- Single column for water type cards
- 2 columns for species cards
- 1 column for depth/current cards
- Full-width buttons
- Stacked layout

### Tablet (640px - 1024px)
- 2 columns for water type cards
- 3 columns for species cards
- 3 columns for depth/current cards
- 3 columns for product grid

### Desktop (> 1024px)
- 2 columns for water type cards (side-by-side)
- 4 columns for species cards
- 3 columns for depth/current cards (in row)
- 4 columns for product grid

---

## Layout Structure

### Final Layout (All Steps Complete)
```
┌─────────────────────────────────────┐
│                                     │
│         [Selected Water Type]       │  ← Row 1: Centered, elevated
│                                     │
│  [Species 1] [Species 2] [Species 3]  │  ← Row 2: Horizontal (rearranged)
│                                     │
│      [Depth 1] [Depth 2]           │  ← Row 3: Horizontal (rearranged)
│                                     │
│      [Show me my bait]              │  ← CTA Button (fades in)
└─────────────────────────────────────┘
```

### Animation Flow Summary
1. **Step 1**: Unselected fades out → Selected slides center → Selected slides up
2. **Step 2**: Title fades in → Cards fade in → Unselected fade out → Selected rearrange to row
3. **Step 3**: Title fades in → Cards fade in → Unselected fade out → Selected rearrange to row
4. **CTA**: Button fades in after Step 3 completes

---

## Animation Specifications

### Step 1: Water Type Selection
- **Unselected Card**: Fades out (300ms, ease-out)
- **Selected Card**: 
  - Slides to center (400ms, ease-in-out)
  - Slides up to make room (300ms, ease-out)
  - Final position: Centered horizontally, elevated ~100px

### Step 2: Species Selection
- **Title**: Fades in (300ms, delay 200ms, ease-out)
- **Cards**: Fade in (400ms, delay 400ms, ease-out)
- **On Selection**:
  - Unselected cards fade out (300ms, ease-out)
  - Selected cards rearrange into horizontal row below water type card (500ms, ease-in-out)

### Step 3: Depth & Current Selection
- **Title**: Fades in (300ms, delay 200ms, ease-out)
- **Cards**: Fade in (400ms, delay 400ms, ease-out)
- **On Selection**:
  - Unselected cards fade out (300ms, ease-out)
  - Selected cards rearrange into horizontal row below species cards (500ms, ease-in-out)

### CTA Button
- **Appearance**: Fades in (400ms, delay 300ms after Step 3, ease-out)
- **Optional**: Subtle scale-up effect

### Card Hover
- **Effect**: `translate-y-[-2px]`
- **Duration**: 200ms
- **Easing**: `ease-in-out`

### Selection Highlight
- **Effect**: Border color change + subtle glow
- **Duration**: 200ms
- **Easing**: `ease-in-out`

### Button Loading State
- **Effect**: Opacity reduction + "Adding..." text
- **Duration**: Until API call completes

**See `builder-page-animation-specs.md` for detailed animation specifications.**

---

## State Management

### Builder State
```typescript
type BuilderState = {
  waterType: 'fresh_water' | 'salt_water' | null;
  species: string[];  // e.g., ['pike', 'perch']
  depthCurrent: string[];  // e.g., ['shallow_slow', 'mid_steady']
};
```

### Bundle State
```typescript
type BundleState = {
  products: Product[];
  quantities: Record<number, number>;  // productId -> quantity
  selectedColors: Record<number, string>;  // productId -> colorId
};
```

---

## URL Structure

### Builder Page
- Route: `/builder`
- No query params needed (state managed in component)

### Bundle Results Page
- Route: `/builder/results`
- Query params:
  - `water_type`: `fresh_water` | `salt_water`
  - `species`: Comma-separated (e.g., `pike,perch,zander`)
  - `depth_current`: Comma-separated (e.g., `shallow_slow,mid_steady`)

**Example**: `/builder/results?water_type=fresh_water&species=pike,perch&depth_current=shallow_slow`

---

## Accessibility

### Keyboard Navigation
- Tab through cards
- Enter/Space to select
- Escape to deselect (optional)

### ARIA Labels
- Cards: `role="button"`, `aria-label="Select {name}"`
- Selected state: `aria-selected="true"`
- Button: `aria-label="Show me my bait"`

### Screen Reader Support
- Announce step changes
- Announce selections
- Announce button availability

---

## Edge Cases

### No Products Match
- Show empty state message
- Suggest: "Try adjusting your selections"
- Link back to builder

### All Quantities Zero
- Disable "Add Bundle To Cart" button
- Show message: "Select at least one product"

### Network Errors
- Show error message
- Retry button
- Fallback to show all products (optional)

---

## Next Steps

1. **Review wireframes** with stakeholder
2. **Confirm layout and interactions**
3. **Provide images** for water type and species cards
4. **Approve design** before implementation
5. **Begin implementation** after approval

---

## Notes

- All mockups use placeholder images/icons
- Actual images will be added later
- Color swatches will use actual product color data
- Animations should be subtle and performant
- Mobile-first responsive design approach
