# Builder Page - Animation Behavior Summary

## Overview

This document summarizes the animation behavior for the Builder page based on confirmed requirements. All animations follow a progressive disclosure pattern where selections trigger card rearrangements.

---

## Key Animation Principles

1. **Progressive Disclosure**: Each step reveals only after the previous step is complete
2. **Card Rearrangement**: Selected cards rearrange into clean horizontal rows
3. **Fade Transitions**: Unselected cards fade out smoothly
4. **Spatial Awareness**: Cards maintain visual hierarchy through positioning

---

## Step-by-Step Animation Flow

### Step 1: Water Type Selection

**Initial State**:
- Two cards side-by-side: "Fresh water" and "Salt water"

**On Selection**:
1. Unselected card fades out (300ms)
2. Selected card slides to center (400ms)
3. Selected card slides up ~100px (300ms)

**Result**:
- Single card centered and elevated
- Space created below for Step 2

**Mockup**: `builder-step1-after-selection.png`

---

### Step 2: Species Selection

**Initial Appearance**:
- Title "What are we fishing for?" fades in (300ms, delay 200ms)
- Species cards grid fades in (400ms, delay 400ms)

**On Selection(s)**:
1. Unselected species cards fade out (300ms)
2. Selected species cards rearrange into horizontal row
3. Row positioned directly below water type card (500ms)

**Result**:
- Row 1: Selected water type card (centered, elevated)
- Row 2: Selected species cards (horizontal row)

**Mockup**: `builder-step2-after-selection.png`

---

### Step 3: Depth & Current Selection

**Initial Appearance**:
- Title "Depth & Current" fades in (300ms, delay 200ms)
- Depth/current cards fade in (400ms, delay 400ms)

**On Selection(s)**:
1. Unselected depth/current cards fade out (300ms)
2. Selected depth/current cards rearrange into horizontal row
3. Row positioned directly below species cards row (500ms)

**Result**:
- Row 1: Selected water type card
- Row 2: Selected species cards
- Row 3: Selected depth/current cards

**Mockup**: `builder-final-state.png`

---

### CTA Button

**Appearance**:
- Fades in after Step 3 animation completes
- Delay: 300ms after Step 3 cards rearrange
- Duration: 400ms

**Result**:
- Button appears below all selected cards
- Ready for user to proceed to results

---

## Visual Layout Progression

```
Initial State:
┌─────────────────────────────┐
│  [Fresh]    [Salt]          │  ← Two cards side-by-side
└─────────────────────────────┘

After Step 1:
┌─────────────────────────────┐
│                             │
│      [Fresh Water]          │  ← Centered, elevated
│                             │
└─────────────────────────────┘

After Step 2:
┌─────────────────────────────┐
│      [Fresh Water]          │  ← Row 1
│                             │
│  [Pike] [Perch] [Zander]    │  ← Row 2 (rearranged)
└─────────────────────────────┘

After Step 3:
┌─────────────────────────────┐
│      [Fresh Water]          │  ← Row 1
│                             │
│  [Pike] [Perch] [Zander]    │  ← Row 2
│                             │
│  [Shallow] [Mid]            │  ← Row 3 (rearranged)
│                             │
│   [Show me my bait]         │  ← CTA Button
└─────────────────────────────┘
```

---

## Technical Implementation Notes

### Recommended Library: Framer Motion

**Why Framer Motion?**
- Built-in `layout` prop for automatic position animations
- `AnimatePresence` for enter/exit animations
- Smooth, performant animations
- Good TypeScript support

### Key Components

1. **AnimatePresence**: Handles fade in/out of cards
2. **layout prop**: Automatically animates position changes
3. **motion.div**: Individual animated cards
4. **useAnimation**: Control animation sequences

### Example Code Structure

```typescript
// Step 1: Water Type
<AnimatePresence mode="wait">
  {!selectedWaterType ? (
    // Show both cards
    <motion.div key="both" exit={{ opacity: 0 }}>
      <WaterTypeCard type="fresh_water" />
      <WaterTypeCard type="salt_water" />
    </motion.div>
  ) : (
    // Show selected card, centered and elevated
    <motion.div
      key="selected"
      layout
      initial={{ x: 0, y: 0 }}
      animate={{ x: 0, y: -100 }}
      transition={{ duration: 0.4 }}
    >
      <WaterTypeCard type={selectedWaterType} />
    </motion.div>
  )}
</AnimatePresence>

// Step 2: Species Cards
<AnimatePresence>
  {step2Visible && (
    <>
      <motion.h2
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
      >
        What are we fishing for?
      </motion.h2>
      <div className="grid">
        {speciesCards.map((card) => (
          <motion.div
            key={card.id}
            layout
            initial={{ opacity: 0 }}
            animate={{ 
              opacity: selectedSpecies.includes(card.id) ? 1 : 0 
            }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            {selectedSpecies.includes(card.id) && (
              <SpeciesCard {...card} />
            )}
          </motion.div>
        ))}
      </div>
      {/* Rearrange selected cards into row */}
      <motion.div layout className="flex gap-4">
        {selectedSpecies.map((id) => (
          <motion.div key={id} layout>
            <SpeciesCard id={id} />
          </motion.div>
        ))}
      </motion.div>
    </>
  )}
</AnimatePresence>
```

---

## Performance Considerations

1. **Use `will-change`**: Hint browser about upcoming animations
2. **GPU Acceleration**: Use `transform` and `opacity` only
3. **Debounce**: Prevent rapid selection conflicts
4. **Cleanup**: Remove DOM elements after fade-out completes
5. **Reduce Motion**: Respect `prefers-reduced-motion`

---

## Accessibility

- **Reduced Motion**: Skip animations if user prefers
- **Screen Reader**: Announce step changes and selections
- **Keyboard Navigation**: Tab through cards, Enter to select
- **Focus Management**: Maintain focus after animations

---

## Testing Checklist

- [ ] Step 1: Unselected card fades out correctly
- [ ] Step 1: Selected card slides to center
- [ ] Step 1: Selected card slides up
- [ ] Step 2: Title fades in
- [ ] Step 2: Cards fade in
- [ ] Step 2: Unselected cards fade out
- [ ] Step 2: Selected cards rearrange into row
- [ ] Step 3: Title fades in
- [ ] Step 3: Cards fade in
- [ ] Step 3: Unselected cards fade out
- [ ] Step 3: Selected cards rearrange into row
- [ ] CTA button appears after Step 3
- [ ] Animations are smooth (60fps)
- [ ] No layout shift during animations
- [ ] Works on mobile devices
- [ ] Reduced motion preference respected

---

## Timeline

- **Animation Implementation**: 4-6 hours
- **Testing & Refinement**: 2-3 hours
- **Performance Optimization**: 1-2 hours

**Total**: 7-11 hours

---

## Related Documents

- `builder-page-wireframes.md` - Complete wireframe specifications
- `builder-page-animation-specs.md` - Detailed animation specifications
- `builder-page-analysis-and-plan.md` - Implementation plan
