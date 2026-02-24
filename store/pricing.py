"""
B2B tiered pricing: effective unit price for a product given customer group and quantity.
"""
from typing import Optional

from .models import CustomerGroup, Product


def get_effective_unit_price_cents(
    product: Product,
    customer_group: Optional[CustomerGroup],
    quantity: int,
) -> int:
    """
    Return unit price in cents for this product and quantity.
    If customer_group is set and product has tiered prices for that group,
    return the best matching tier (highest min_quantity <= quantity); else retail price.
    """
    if not customer_group or quantity < 1:
        return product.price_cents
    tiers = (
        product.tiered_prices.filter(customer_group=customer_group)
        .filter(min_quantity__lte=quantity)
        .order_by("-min_quantity")
    )
    first = tiers.first()
    return first.price_cents if first else product.price_cents
