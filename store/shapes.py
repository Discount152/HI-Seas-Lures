"""
Single source of truth for bait shapes. Used in nav, homepage Shop by Shape, and /shop page.
"""

SHAPES = [
    {
        "slug": "curly_tail_grub",
        "name": "Curly Tail Grub",
        "tagline": "Finesse action that just works.",
        "tags": ["Perch", "Zander", "All-round"],
    },
    {
        "slug": "bloodworm",
        "name": "Bloodworm",
        "tagline": "Bites when nothing else does.",
        "tags": ["Perch", "Zander", "Finesse"],
    },
    {
        "slug": "silverfish",
        "name": "Silverfish",
        "tagline": "When they want baitfish.",
        "tags": ["Perch", "Pike", "Zander"],
    },
    {
        "slug": "shrimp",
        "name": "Shrimp",
        "tagline": "Bottom bites, anywhere.",
        "tags": ["Salt", "Canal", "Harbor"],
    },
    {
        "slug": "paddletail",
        "name": "Paddletail",
        "tagline": "Cover water fast.",
        "tags": ["Pike", "Zander", "Salt"],
    },
    {
        "slug": "crab",
        "name": "Crab",
        "tagline": "Structure candy.",
        "tags": ["Pike", "Salt", "Brackish"],
    },
]

SHAPE_BY_SLUG = {s["slug"]: s for s in SHAPES}
