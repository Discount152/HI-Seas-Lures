# Builder Page V2 Refactor Prompt - Enhanced

## Objective

Refactor the Builder page to match the Home page aesthetic (light surface, premium editorial look) while preserving all existing behavior, animations, and functionality.

## Files Required

Please provide the current contents of these files:

### Routes
- `storefront/src/app/builder/page.tsx`
- `storefront/src/app/builder/results/page.tsx`

### Builder Core
- `storefront/src/features/builder/BuilderPage.tsx`
- `storefront/src/features/builder/BuilderStep1.tsx`
- `storefront/src/features/builder/BuilderStep2.tsx`
- `storefront/src/features/builder/BuilderStep3.tsx`
- `storefront/src/features/builder/BuilderCTA.tsx`
- `storefront/src/features/builder/constants.ts`
- `storefront/src/features/builder/index.ts` (if exists)
- `storefront/src/features/builder/results/index.ts` (if exists)

### Builder Cards
- `storefront/src/features/builder/WaterTypeCard.tsx`
- `storefront/src/features/builder/SpeciesCard.tsx`
- `storefront/src/features/builder/DepthCurrentCard.tsx`

### Results Components
- `storefront/src/features/builder/results/BundleResultsPage.tsx`
- `storefront/src/features/builder/results/BundleProductCard.tsx`
- `storefront/src/features/builder/results/AddBundleButton.tsx`

### Shared Controls
- `storefront/src/components/QuantitySelector.tsx`
- `storefront/src/components/ColorSwatchSelector.tsx`

## UI Primitives (Current Implementation)

### Button Component
```typescript
// storefront/src/components/ui/Button.tsx
export function buttonClasses({
  variant = "primary",
  size = "md",
  className,
}: {
  variant?: "primary" | "primaryInvert" | "secondary" | "secondaryInvert" | "ghost";
  size?: "sm" | "md" | "mdTight";
  className?: string;
} = {}) {
  return cn(BASE, SIZE_MAP[size], VARIANT_MAP[variant], className);
}
```

**Variants:**
- `primary`: `bg-slate-900 text-white` (for light surfaces)
- `secondary`: `border border-slate-300 bg-transparent text-slate-700` (for light surfaces)
- `secondaryInvert`: `border-2 border-white bg-transparent text-white` (for dark surfaces)

### Card Component
```typescript
// storefront/src/components/ui/Card.tsx
<Card tone="light" shadow="soft" />
<Card tone="soft" shadow="float" />
```

**Tones:**
- `light`: `border-slate-200/70 bg-white`
- `soft`: `border-slate-200/70 bg-slate-50`
- `darkGlass`: `border-white/10 bg-[rgba(15,22,35,0.88)] text-white` (current Builder style)

**Shadows:**
- `soft`: `shadow-[var(--shadow-soft)]`
- `float`: `shadow-[var(--shadow-float)]`

### Section Component
```typescript
// storefront/src/components/ui/Section.tsx
<Section tone="light" size="default" />
```

**Tones:**
- `light`: `bg-white text-slate-900`
- `dark`: `bg-slate-950 text-white`
- `darkAlt`: `bg-slate-900 text-white`

### Container Component
```typescript
// storefront/src/components/ui/Container.tsx
<Container /> // mx-auto max-w-6xl px-4 sm:px-6 2xl:max-w-7xl
```

### CSS Variables (from globals.css)
```css
--radius-card: 24px;
--shadow-soft: 0 20px 60px -40px rgba(15, 23, 42, 0.35);
--shadow-float: 0 35px 75px -45px rgba(15, 23, 42, 0.55);
```

### cn Utility
```typescript
// storefront/src/lib/cn.ts
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

## Behavior Lock List (MUST NOT CHANGE)

### Step 1: Water Type Selection
- ✅ **View replacement behavior**: Uses `AnimatePresence mode="wait"` to completely replace two-card view with single selected card
- ✅ **Selected card size**: Must remain `w-full md:w-1/2` (same width as original cards), centered with flex
- ✅ **No stretch**: Selected card must NOT stretch to full width
- ✅ **Animation**: 0.3s fade duration, `easeOut` easing
- ✅ **Image sizing**: `h-56 md:h-64` with `p-3` padding, `object-cover object-center`

### Steps 2 & 3: Species & Depth/Current Selection
- ✅ **View replacement**: Uses `AnimatePresence mode="wait"` to replace grid view with row view
- ✅ **NO layout animations**: Must NOT use `layout` prop on containers or cards (prevents expansion glitches)
- ✅ **Separate views**: Grid and row views are completely separate components, not reorganizing same cards
- ✅ **Card centering**: Grids must use `justify-items-center` to center cards
- ✅ **Animation timings**: 
  - Container transitions: 0.3s duration
  - Card fades: 0.6s duration
  - Stagger delays: Step 2 = `0.12s` per card, Step 3 = `0.15s` per card
- ✅ **Continue buttons**: Appear after at least one selection is made, confirmation behavior unchanged

### Results Page
- ✅ **Filtering logic**: AND logic (must match ALL selected tags)
- ✅ **Query param format**: `water_type`, `species` (comma-separated), `depth_current` (comma-separated)
- ✅ **Add bundle**: Adds all selected items with quantities and opens cart drawer
- ✅ **Color swatches**: Functional, updates product image on selection
- ✅ **Quantity selectors**: Functional, min/max constraints respected

### General Animation Rules
- ✅ **Easing**: `easeOut` for all animations
- ✅ **No CSS transitions**: Cards must NOT use `transition-all` (conflicts with Framer Motion)
- ✅ **Allowed transitions**: Only `transition-colors` or `transition-transform` if needed for hover effects
- ✅ **Framer Motion only**: All layout/position animations handled by Framer Motion

## Styling Migration Guide

### Color Mappings (Dark → Light)

#### Text Colors
- `text-white` → `text-slate-900` (primary text)
- **`.muted` class usage**: Do NOT modify the global `.muted` class (it's used elsewhere for dark surfaces). In Builder/Results components ONLY, replace `.muted` usages with `text-slate-600` (or `text-slate-500` where appropriate for lighter muted text)
- Headers: Keep `text-slate-900` on light surface

#### Background Colors
- `bg-black` → `bg-white` (page background)
- `.card` class (dark glass) → `<Card tone="light" shadow="soft">` or `<Card tone="soft" shadow="float">`
- `bg-white/5` → `bg-slate-100` (subtle backgrounds)
- `bg-white/10` → `bg-slate-200` (hover states)

#### Borders
- `border-white/10` → `border-slate-200` or `border-slate-200/70`
- `border-white/20` → `border-slate-300`

#### Selected States
- Current: `ring-2 ring-white/40 bg-white/5`
- **New (light surface)**: `ring-2 ring-slate-500 bg-slate-50` (matches Home's editorial softness)

#### Image Containers
- Current: `bg-white/5 border border-white/10`
- **New**: `bg-slate-100 border border-slate-200` (or `bg-slate-50 border border-slate-200/70` for softer look)

### Component-Specific Styling Decisions (FIXED)

#### 1. Card Selection States
**Fixed Decision:**
- Unselected: `<Card tone="light" shadow="soft">`
- Selected: `<Card tone="light" shadow="float">` + `ring-2 ring-slate-500 bg-slate-50`

#### 2. Continue Buttons
**Fixed Decision:** Use `variant="secondary"` with `buttonClasses`:
```tsx
<motion.button
  className={buttonClasses({ variant: "secondary", size: "md" })}
  // ... motion props
/>
```

#### 3. Final CTA Button ("Show me my bait")
**Fixed Decision:** Use `variant="primary"`:
```tsx
<motion.button
  className={buttonClasses({ variant: "primary", size: "md" })}
  // ... motion props
/>
```

#### 4. Framer Motion + buttonClasses Pattern
**Pattern:**
```tsx
<motion.button
  className={buttonClasses({ variant: "secondary", size: "md" })}
  whileHover={{ scale: 1.05 }}
  whileTap={{ scale: 0.95 }}
  // ... other motion props
/>
```

#### 5. Results Page
**Fixed Decision:** Migrate to light surface for consistency. Builder should reflect Home aesthetic throughout the entire flow.

### Layout Structure Changes

#### BuilderPage.tsx
**Current:**
```tsx
<div className="min-h-screen bg-black text-white">
  <div className="max-w-6xl 2xl:max-w-7xl mx-auto px-4 sm:px-6 pt-32 md:pt-40 pb-12">
```

**New (CORRECTED - prevents padding stacking):**
```tsx
<div className="min-h-screen bg-white">
  <Section tone="light" className="py-0">
    <Container className="pt-32 md:pt-40 pb-12">
```

**Important**: Use `className="py-0"` on Section to prevent `size="default"` from adding `py-20` which would stack with `pt-32 md:pt-40`. This preserves the carefully tuned navbar offset spacing.

**Alternative**: If Section wrapper causes issues, use simple wrapper:
```tsx
<div className="min-h-screen bg-white text-slate-900">
  <Container className="pt-32 md:pt-40 pb-12">
```

#### Step Components
- Keep Container at BuilderPage level (provides horizontal padding)
- **Preserve step-level max-w constraints**: Step 1 = `max-w-4xl`, Step 2 = `max-w-5xl`, Step 3 = `max-w-4xl`
- Do NOT add nested Containers inside steps (would widen them)
- Steps already have `mx-auto` for centering, which works with Container's padding

## Implementation Checklist

### Phase 1: Surface Migration
- [ ] Replace `bg-black` with `bg-white` in BuilderPage
- [ ] Wrap content in `<Section tone="light" className="py-0">` and `<Container>` (prevents padding stacking)
- [ ] Update all `text-white` to `text-slate-900`
- [ ] Replace `.muted` class usages in Builder components with `text-slate-600` (do NOT modify global `.muted` class)
- [ ] Preserve step-level `max-w-*` constraints (don't widen steps)

### Phase 2: Card Migration
- [ ] Replace `.card` class with `<Card>` component
- [ ] Determine card tone mapping (light vs soft)
- [ ] Update selected state styling for light surface
- [ ] Add appropriate shadows (`soft` or `float`)

### Phase 3: Button Migration
- [ ] Replace Continue button custom styling with `Button` component + `buttonClasses`
- [ ] Replace Final CTA button with `Button` component
- [ ] Ensure Framer Motion props still work with Button classes

### Phase 4: Image & Visual Elements
- [ ] Update image container backgrounds (`bg-white/5` → `bg-slate-100`)
- [ ] Update image container borders (`border-white/10` → `border-slate-200`)
- [ ] Update placeholder backgrounds in SpeciesCard/DepthCurrentCard

### Phase 5: Results Page
- [ ] Migrate results page to light surface (`bg-white` instead of `bg-black`)
- [ ] Update all text colors (`text-white` → `text-slate-900`, `.muted` → `text-slate-600`)
- [ ] Replace `.card` class with `<Card tone="light" shadow="soft">`
- [ ] Update AddBundleButton styling to match light surface
- [ ] Update QuantitySelector and ColorSwatchSelector borders/backgrounds for light surface

### Phase 6: Verification
- [ ] All animations still work correctly
- [ ] Selected states are clearly visible on light surface
- [ ] Text contrast meets accessibility standards
- [ ] Hover states work properly
- [ ] Responsive behavior maintained

## Fixed Styling Decisions

1. **Selected card styling**: `ring-2 ring-slate-500 bg-slate-50` (matches Home's editorial softness)
2. **Card tones**: Unselected = `tone="light" shadow="soft"`, Selected = `tone="light" shadow="float"` + ring
3. **Continue button variant**: `variant="secondary"` (matches Home's secondary action feel)
4. **Final CTA variant**: `variant="primary"` (main conversion action)
5. **Results page**: Migrate to light surface (for consistency)
6. **Section structure**: Single Section wrapping all steps with `className="py-0"` to preserve spacing

## Selection Style Constants

Create constants for consistency across Step 2 and Step 3:

```typescript
// In constants.ts or new styles file
export const SELECTED_CARD_STYLES = "ring-2 ring-slate-500 bg-slate-50";
export const UNSELECTED_CARD_HOVER = "hover:bg-slate-50";
```

## Accessibility Requirements

- Ensure selection cards have `aria-pressed` or `aria-selected` attributes (already present)
- Maintain proper button semantics
- Ensure focus-visible rings are consistent with Home page (`focus-visible:ring-2 focus-visible:ring-slate-400`)

## Visual Reference

If possible, provide:
- 20-30s screen recording of `/builder` flow (Step 1 → Step 2 → Step 3 → CTA)
- Screenshot of `/builder/results` showing swatches + quantity + "Add bundle" button
- Screenshot of Home page for aesthetic reference

## Notes

- All Framer Motion animations must be preserved exactly as-is
- All state management logic must remain unchanged
- All API integration must remain unchanged
- Focus on visual/styling changes only, not functional changes
- Test thoroughly to ensure no regressions in behavior
- Maintain responsive design across all breakpoints

## Expected Outcome

Builder page should:
- Look like a natural extension of the Home page
- Use the same design tokens (colors, shadows, radius, spacing)
- Feel premium and editorial
- Maintain all existing functionality and animations
- Provide clear visual feedback for selections
- Be fully accessible and responsive
