"""
Shipping calculation: PostNL domestic rates for Netherlands (NL) only.
Other countries use a flat international rate in checkout.
Rates are approximate and can be adjusted as needed.
"""

import re
from typing import Optional, Tuple

# Dutch postcode regex: 4 digits + optional space + 2 letters
DUTCH_POSTCODE_REGEX = re.compile(r'^[1-9][0-9]{3}\s?[A-Za-z]{2}$')

# PostNL domestic shipping rates (in cents) based on weight
# Format: (max_weight_grams, price_cents, description)
SHIPPING_RATES = [
    (2000, 450, "Letterbox packet"),      # Up to 2kg: €4.50
    (5000, 725, "Small parcel"),          # 2-5kg: €7.25
    (10000, 800, "Medium parcel"),        # 5-10kg: €8.00
    (20000, 1200, "Large parcel"),        # 10-20kg: €12.00
    (30000, 1750, "Extra large parcel"),  # 20-30kg: €17.50
]

# Free shipping threshold (in cents) - set to 0 to disable
FREE_SHIPPING_THRESHOLD_CENTS = 5000  # Free shipping over €50

# Default weight per item if product doesn't have weight set (in grams)
DEFAULT_ITEM_WEIGHT_GRAMS = 500


def validate_dutch_postcode(postcode: str) -> bool:
    """Validate that the postcode matches Netherlands format (1234 AB)."""
    if not postcode:
        return False
    return bool(DUTCH_POSTCODE_REGEX.match(postcode.strip()))


def normalize_postcode(postcode: str) -> str:
    """Normalize postcode to standard format (1234AB - no space, uppercase)."""
    cleaned = postcode.strip().upper().replace(" ", "")
    return f"{cleaned[:4]} {cleaned[4:]}"  # Add space back: "1234 AB"


def calculate_shipping_cost(
    total_weight_grams: int,
    subtotal_cents: int,
    postcode: str
) -> Tuple[int, str]:
    """
    Calculate shipping cost based on weight and subtotal.
    
    Args:
        total_weight_grams: Total weight of all items in grams
        subtotal_cents: Cart subtotal in cents
        postcode: Netherlands (NL) postcode for validation
        
    Returns:
        Tuple of (shipping_cost_cents, description)
    """
    # Validate postcode
    if not validate_dutch_postcode(postcode):
        raise ValueError("For Netherlands, use postcode format: 4 digits, 2 letters (e.g. 1234 AB).")
    
    # Check for free shipping
    if FREE_SHIPPING_THRESHOLD_CENTS > 0 and subtotal_cents >= FREE_SHIPPING_THRESHOLD_CENTS:
        return (0, "Free shipping")
    
    # Find the appropriate rate based on weight
    for max_weight, price_cents, description in SHIPPING_RATES:
        if total_weight_grams <= max_weight:
            return (price_cents, description)
    
    # If weight exceeds all brackets, use the highest rate
    _, highest_price, highest_desc = SHIPPING_RATES[-1]
    return (highest_price, f"{highest_desc} (max weight exceeded)")


def get_free_shipping_remaining(subtotal_cents: int) -> Optional[int]:
    """
    Get the remaining amount needed for free shipping.
    
    Returns:
        Remaining cents needed, or None if free shipping is disabled or already qualified
    """
    if FREE_SHIPPING_THRESHOLD_CENTS <= 0:
        return None
    
    remaining = FREE_SHIPPING_THRESHOLD_CENTS - subtotal_cents
    if remaining <= 0:
        return None
    
    return remaining


def format_cents_as_euro(cents: int) -> str:
    """Format cents as Euro currency string."""
    euros = cents / 100
    return f"€{euros:.2f}"
