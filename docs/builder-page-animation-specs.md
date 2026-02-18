# Builder Page - Animation Specifications

## Overview

This document details the specific animation behaviors for the Builder page, focusing on card selection, rearrangement, and progressive disclosure.

---

## Step 1: Water Type Selection

### Initial State
- Two cards side-by-side: "Fresh water" and "Salt water"
- Cards are equal size and positioned horizontally

### On Selection
1. **Unselected Card**:
   - Fades out (`opacity: 0`)
   - Duration: 300ms
   - Easing: `ease-out`
   - Removed from DOM after fade completes

2. **Selected Card**:
   - Slides to center of screen (horizontal centering)
   - Duration: 400ms
   - Easing: `ease-in-out`
   - Then slides up (making room for next section)
   - Duration: 300ms
   - Easing: `ease-out`
   - Final position: Centered horizontally, moved up ~100px

### Visual Result
- Selected water type card is now centered and elevated
- Space created below for Step 2 content

---

## Step 2: Species Selection

### Initial Appearance
- **Title**: "What are we fishing for?"
  - Fades in from opacity 0 to 1
  - Duration: 300ms
  - Delay: 200ms (after Step 1 animation completes)
  - Easing: `ease-out`

- **Species Cards Grid**:
  - All cards fade in simultaneously
  - Duration: 400ms
  - Delay: 400ms (after title appears)
  - Easing: `ease-out`
  - Stagger effect: 50ms delay between each card (optional, subtle)

### On Selection(s)
1. **Unselected Cards**:
   - Fade out (`opacity: 0`)
   - Duration: 300ms
   - Easing: `ease-out`
   - Removed from DOM after fade completes

2. **Selected Cards**:
   - Animate to new positions
   - Rearrange into a single horizontal row
   - Position: Directly below the selected water type card
   - Spacing: Equal gaps between cards
   - Duration: 500ms
   - Easing: `ease-in-out`
   - Cards maintain their size (no scaling)

### Visual Result
- Row 1: Selected water type card (centered, elevated)
- Row 2: Selected species cards (horizontal row, below water type card)
- Space created below for Step 3 content

---

## Step 3: Depth & Current Selection

### Initial Appearance
- **Title**: "Depth & Current"
  - Fades in from opacity 0 to 1
  - Duration: 300ms
  - Delay: 200ms (after Step 2 animation completes)
  - Easing: `ease-out`

- **Depth/Current Cards** (3 cards):
  - All cards fade in simultaneously
  - Duration: 400ms
  - Delay: 400ms (after title appears)
  - Easing: `ease-out`

### On Selection(s)
1. **Unselected Cards**:
   - Fade out (`opacity: 0`)
   - Duration: 300ms
   - Easing: `ease-out`
   - Removed from DOM after fade completes

2. **Selected Cards**:
   - Animate to new positions
   - Rearrange into a single horizontal row
   - Position: Directly below the selected species cards row
   - Spacing: Equal gaps between cards
   - Duration: 500ms
   - Easing: `ease-in-out`
   - Cards maintain their size (no scaling)

### Visual Result
- Row 1: Selected water type card (centered, elevated)
- Row 2: Selected species cards (horizontal row)
- Row 3: Selected depth/current cards (horizontal row)
- CTA button appears below

---

## CTA Button Appearance

### Timing
- Appears after Step 3 selection animation completes
- Delay: 300ms after Step 3 cards rearrange

### Animation
- Fades in from opacity 0 to 1
- Duration: 400ms
- Easing: `ease-out`
- Optional: Slight scale-up effect (1.0 → 1.05 → 1.0)

---

## Technical Implementation Notes

### State Management
```typescript
type BuilderState = {
  waterType: 'fresh_water' | 'salt_water' | null;
  species: string[];
  depthCurrent: string[];
  // Animation states
  step1Complete: boolean;
  step2Visible: boolean;
  step3Visible: boolean;
  ctaVisible: boolean;
};
```

### Animation Libraries
**Option 1**: CSS Transitions + React state
- Simple, performant
- Good for basic fade/slide animations

**Option 2**: Framer Motion
- More control over complex animations
- Better for layout animations (rearranging cards)
- Recommended for this use case

**Option 3**: React Spring
- Physics-based animations
- Smooth, natural motion

### Recommended: Framer Motion
- `AnimatePresence` for fade in/out
- `layout` prop for automatic position animations
- `motion.div` for individual cards

### Example Implementation (Framer Motion)
```typescript
// Step 1: Water type selection
<AnimatePresence>
  {!selectedWaterType ? (
    // Show both cards
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3 }}
      >
        <WaterTypeCard type="fresh_water" />
      </motion.div>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3 }}
      >
        <WaterTypeCard type="salt_water" />
      </motion.div>
    </>
  ) : (
    // Show selected card, centered and elevated
    <motion.div
      layout
      initial={{ x: 0, y: 0 }}
      animate={{ x: 0, y: -100 }}
      transition={{ duration: 0.4, ease: "easeInOut" }}
    >
      <WaterTypeCard type={selectedWaterType} />
    </motion.div>
  )}
</AnimatePresence>

// Step 2: Species cards
<AnimatePresence>
  {step2Visible && (
    <>
      <motion.h2
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2, duration: 0.3 }}
      >
        What are we fishing for?
      </motion.h2>
      <div className="grid">
        {speciesCards.map((card) => (
          <motion.div
            key={card.id}
            layout
            initial={{ opacity: 0 }}
            animate={{ opacity: selectedSpecies.includes(card.id) ? 1 : 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            style={{
              display: selectedSpecies.includes(card.id) ? 'block' : 'none'
            }}
          >
            <SpeciesCard {...card} />
          </motion.div>
        ))}
      </div>
    </>
  )}
</AnimatePresence>
```

---

## Layout Structure

### Final Layout (All Steps Complete)
```
┌─────────────────────────────────────┐
│         [Selected Water Type]       │  ← Row 1: Centered, elevated
│                                     │
│  [Species 1] [Species 2] [Species 3]  │  ← Row 2: Horizontal
│                                     │
│  [Depth 1] [Depth 2]                │  ← Row 3: Horizontal
│                                     │
│      [Show me my bait]              │  ← CTA Button
└─────────────────────────────────────┘
```

### Responsive Behavior
- **Mobile**: Cards stack vertically if needed
- **Tablet/Desktop**: Cards arrange horizontally in rows
- Animations adapt to screen size

---

## Performance Considerations

### Optimizations
1. **Use `will-change` CSS property** for animated elements
2. **Use `transform` and `opacity`** (GPU-accelerated)
3. **Avoid animating `width`, `height`, `top`, `left`** (causes reflow)
4. **Debounce rapid selections** to prevent animation conflicts
5. **Remove unused DOM elements** after fade-out completes

### Example CSS
```css
.builder-card {
  will-change: transform, opacity;
  transition: transform 0.4s ease-in-out, opacity 0.3s ease-out;
}

.builder-card.animating {
  transform: translateZ(0); /* Force GPU acceleration */
}
```

---

## Accessibility

### Reduced Motion
- Respect `prefers-reduced-motion` media query
- Skip animations if user prefers reduced motion
- Show final state immediately

### Example
```css
@media (prefers-reduced-motion: reduce) {
  .builder-card {
    transition: none;
  }
}
```

### Screen Reader Announcements
- Announce when new step appears
- Announce selections made
- Announce when CTA button becomes available

---

## Testing Checklist

- [ ] Step 1: Unselected card fades out correctly
- [ ] Step 1: Selected card slides to center
- [ ] Step 1: Selected card slides up
- [ ] Step 2: Title fades in
- [ ] Step 2: Species cards fade in
- [ ] Step 2: Unselected species cards fade out
- [ ] Step 2: Selected species cards rearrange in row
- [ ] Step 3: Title fades in
- [ ] Step 3: Depth cards fade in
- [ ] Step 3: Unselected depth cards fade out
- [ ] Step 3: Selected depth cards rearrange in row
- [ ] CTA button appears after Step 3
- [ ] Animations are smooth (60fps)
- [ ] No layout shift/jank during animations
- [ ] Works on mobile devices
- [ ] Reduced motion preference respected

---

## Timeline Estimates

- **Animation implementation**: 4-6 hours
- **Testing & refinement**: 2-3 hours
- **Performance optimization**: 1-2 hours

**Total**: 7-11 hours

---

## Notes

- All animations should feel smooth and intentional
- Avoid jarring movements or sudden changes
- Test on various devices and connection speeds
- Consider loading states if API calls are slow
- Maintain visual hierarchy throughout animations
