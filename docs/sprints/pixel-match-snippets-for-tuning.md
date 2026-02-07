# Pixel-match tuning — exact snippets (paste these for class-by-class diffs)

Copy each section below and paste where requested. These are the **current** class strings so someone can return exact replacements.

---

## 1) home.html — Hero band wrapper + hero panel block

From the opening `<section ...>` of the hero band through the end of the **left** hero panel (headline / subline / buttons only). Includes:

- Outer full-width hero band section classes  
- Inner max-w-6xl container classes  
- Grid classes  
- Hero panel container classes (rounded / height / padding)  
- Overlay wrapper classes  
- H1 + subline + button row classes  

```html
  <!-- HERO BAND: 2-column Hero + Sidebar (above-the-fold, full-width) -->
  <section class="w-screen relative left-1/2 right-1/2 -ml-[50vw] -mr-[50vw] bg-black py-8 md:py-12">
    <div class="max-w-6xl mx-auto px-4">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <!-- LEFT: Hero panel -->
        <div class="lg:col-span-8">
          <div class="relative rounded-2xl overflow-hidden min-h-[18rem] h-72 md:h-80 bg-black">
            <img src="{% static 'store/images/banner-image.png' %}" alt="Fishing lures banner" class="absolute inset-0 w-full h-full object-cover">
            <div class="absolute inset-0 bg-black/40 flex flex-col justify-center items-start text-left px-6 md:px-10">
              <h1 class="text-2xl sm:text-3xl md:text-4xl font-semibold">Find your perfect bait.</h1>
              <p class="muted text-sm sm:text-base mt-2 max-w-md">Built for Benelux waters. 30+ colors. Fast shipping.</p>
              <div class="flex flex-wrap gap-3 mt-6">
                <a href="#builder" class="px-5 py-2.5 rounded font-medium transition-colors btn-grad">Start the Builder</a>
              </div>
            </div>
          </div>
        </div>
```

**Extracted class strings (for reference):**

| Element | Current classes |
|--------|------------------|
| Outer hero band `<section>` | `w-screen relative left-1/2 right-1/2 -ml-[50vw] -mr-[50vw] bg-black py-8 md:py-12` |
| Inner container `<div>` | `max-w-6xl mx-auto px-4` |
| Grid `<div>` | `grid grid-cols-1 lg:grid-cols-12 gap-6` |
| Hero panel wrapper (lg:col-span-8) | `lg:col-span-8` |
| Hero panel container (rounded/height) | `relative rounded-2xl overflow-hidden min-h-[18rem] h-72 md:h-80 bg-black` |
| Overlay wrapper | `absolute inset-0 bg-black/40 flex flex-col justify-center items-start text-left px-6 md:px-10` |
| H1 | `text-2xl sm:text-3xl md:text-4xl font-semibold` |
| Subline `<p>` | `muted text-sm sm:text-base mt-2 max-w-md` |
| Button row `<div>` | `flex flex-wrap gap-3 mt-6` |

---

## 2) home.html — Right sidebar cards (Limited Drop + Shipping)

Container + card wrappers and their heading/body line classes only.

```html
        <!-- RIGHT: Sidebar (Limited Drop + Shipping) -->
        <div class="lg:col-span-4 flex flex-col gap-4">
          <div class="card rounded-2xl p-6">
            <h3 class="text-lg font-semibold">-Limited Drop-</h3>
            {% if show_limited_drop %}
            <p class="muted text-sm mt-1 uppercase tracking-wide">LIVE NOW - ONLY 5 DAYS LEFT!</p>
            <div class="mt-3 mb-4 h-20 rounded-lg bg-white/10 border border-white/10 flex items-center justify-center overflow-hidden">
              <img src="{% static 'store/images/banner-image.png' %}" alt="" class="h-full w-auto object-cover opacity-80" />
            </div>
            <a href="{% url 'store:limited' %}" class="inline-block w-full text-center px-5 py-2.5 rounded font-semibold transition-colors btn-grad">SHOP LIMITED DROP</a>
            {% else %}
            <p class="muted text-sm mt-1">No drop live right now.</p>
            <div class="mt-3 mb-4 h-20 rounded-lg bg-white/10 border border-white/10 flex items-center justify-center muted text-xs">Lure image</div>
            <a href="{% url 'store:limited' %}" class="inline-block mt-2 text-sm muted hover:opacity-80 transition-opacity">View limited</a>
            {% endif %}
          </div>
          <div class="card rounded-2xl p-6">
            <p class="text-sm font-medium">Free shipping over {{ free_shipping_threshold_formatted|default:"€50.00" }}</p>
            <a href="{% url 'store:bundles' %}" class="inline-block w-full text-center mt-4 px-5 py-2.5 rounded font-semibold transition-colors btn-grad">SHOP BUNDLES</a>
          </div>
        </div>
```

**Extracted class strings (for reference):**

| Element | Current classes |
|--------|------------------|
| Sidebar column | `lg:col-span-4 flex flex-col gap-4` |
| Card wrapper (each) | `card rounded-2xl p-6` |
| Limited Drop h3 | `text-lg font-semibold` |
| Limited Drop subtitle `<p>` | `muted text-sm mt-1 uppercase tracking-wide` (or `muted text-sm mt-1` when disabled) |
| Lure image block | `mt-3 mb-4 h-20 rounded-lg bg-white/10 border border-white/10 flex items-center justify-center overflow-hidden` |
| Shipping card body line | `text-sm font-medium` |

---

## 3) home.html — Builder wrapper (container + card line only)

The wrapper around the builder that aligns it to max-w-6xl, plus the builder `<div class="card ...">` line.

```html
  <!-- BUILDER v1 -->
  <section id="builder" class="mt-12 scroll-mt-24">
    <div class="max-w-6xl mx-auto px-4">
      <div class="card rounded-2xl p-6 max-w-3xl">
```

**Extracted class strings (for reference):**

| Element | Current classes |
|--------|------------------|
| Builder `<section>` | `mt-12 scroll-mt-24` (plus `id="builder"`) |
| Builder container (max-w-6xl) | `max-w-6xl mx-auto px-4` |
| Builder card `<div>` | `card rounded-2xl p-6 max-w-3xl` |

---

## 4) _shape_card.html — One shape card: opening tag, silhouette block, “Choose color” span

Only these three lines:

**Opening `<a>` (card wrapper):**
```html
<a id="shape-{{ shape.slug }}" href="{% url 'store:shop' %}?shape={{ shape.slug }}#shape-{{ shape.slug }}" class="block card rounded-2xl p-4 hover:translate-y-[-2px] transition {% if highlight %}ring-2 ring-white/40{% endif %}">
```

**Silhouette block div:**
```html
  <div class="rounded-xl h-32 bg-white/5 border border-white/10 overflow-hidden flex items-center justify-center mb-3">
```

**“Choose color” span:**
```html
  <span class="mt-3 inline-flex w-full items-center justify-center px-4 py-2.5 rounded font-semibold btn-solid">CHOOSE COLOR &gt;</span>
```

**Extracted class strings (for reference):**

| Element | Current classes |
|--------|------------------|
| Card `<a>` | `block card rounded-2xl p-4 hover:translate-y-[-2px] transition` (+ conditional `ring-2 ring-white/40`) |
| Silhouette block `<div>` | `rounded-xl h-32 bg-white/5 border border-white/10 overflow-hidden flex items-center justify-center mb-3` |
| “Choose color” `<span>` | `mt-3 inline-flex w-full items-center justify-center px-4 py-2.5 rounded font-semibold btn-solid` |

---

## Typography & spacing targets (for the person doing the tuning)

Use these as the intended mock-style values when returning class-by-class diffs:

**Typography:**
- Hero H1: `text-3xl sm:text-4xl md:text-5xl lg:text-6xl leading-[1.05] tracking-tight font-semibold`
- Hero subline: `text-sm sm:text-base md:text-lg muted max-w-[38ch]`
- Section titles (“Shop by Shape”, “Find your shape”): `text-xl font-semibold tracking-tight`
- Small labels: keep `text-xs uppercase tracking-wide`

**Spacing:**
- Hero band vertical padding: `py-10 md:py-12`
- Grid gap: `gap-6` (desktop), ensure items-stretch
- Hero panel internal padding (overlay): `p-7 md:p-10`
- Sidebar cards padding: `p-5 md:p-6`, stack spacing `space-y-4`
- Builder section: `mt-10` instead of `mt-12` if it feels too far
- Shape cards: card padding `p-5` or `p-6`; silhouette height `h-28` to `h-32`; “30+ colors” line `mt-2` not `mt-4`; “Choose color” button full width, `py-2.5`, `rounded-lg`

---

End of snippets. Paste sections 1–4 as requested and you’ll get exact replacement class strings and “change this to that” diffs.
