from __future__ import annotations

from dataclasses import dataclass
from typing import TYPE_CHECKING, Dict, List, Optional, Tuple

from .models import Product

if TYPE_CHECKING:
    from .models import ProductVariant

CART_SESSION_KEY = "cart"  # { "<product_id>" or "<product_id>:<variant_id>": quantity }
MAX_QTY_PER_ITEM = 99  # Upper bound per product to prevent abuse


def _cart_key(product_id: int, variant_id: Optional[int] = None) -> str:
    """Cart session key: product only or product:variant."""
    if variant_id is None:
        return str(product_id)
    return f"{product_id}:{variant_id}"


def _parse_cart_key(key: str) -> Tuple[int, Optional[int]]:
    """Parse cart key into (product_id, variant_id or None)."""
    parts = key.split(":", 1)
    product_id = int(parts[0])
    variant_id = int(parts[1]) if len(parts) > 1 else None
    return product_id, variant_id


@dataclass(frozen=True)
class CartLine:
    product: Product
    quantity: int
    variant: Optional[ProductVariant] = None

    @property
    def line_total_cents(self) -> int:
        return self.product.price_cents * self.quantity

    @property
    def line_total_formatted(self) -> str:
        """Return line total formatted as Euro currency."""
        return f"€{self.line_total_cents / 100:.2f}"


def _get_cart_dict(request) -> Dict[str, int]:
    cart = request.session.get(CART_SESSION_KEY)
    if not isinstance(cart, dict):
        cart = {}
        request.session[CART_SESSION_KEY] = cart
    return cart


def add(request, product_id: int, qty: int = 1, variant_id: Optional[int] = None) -> None:
    cart = _get_cart_dict(request)
    key = _cart_key(product_id, variant_id)
    cart[key] = min(int(cart.get(key, 0)) + int(qty), MAX_QTY_PER_ITEM)
    if cart[key] <= 0:
        cart.pop(key, None)
    request.session.modified = True


def set_qty(request, product_id: int, qty: int, variant_id: Optional[int] = None) -> None:
    cart = _get_cart_dict(request)
    key = _cart_key(product_id, variant_id)
    qty = min(int(qty), MAX_QTY_PER_ITEM)
    if qty <= 0:
        cart.pop(key, None)
    else:
        cart[key] = qty
    request.session.modified = True


def remove(request, product_id: int, variant_id: Optional[int] = None) -> None:
    cart = _get_cart_dict(request)
    cart.pop(_cart_key(product_id, variant_id), None)
    request.session.modified = True


def clear(request) -> None:
    request.session[CART_SESSION_KEY] = {}
    request.session.modified = True


def get_lines_and_total(request) -> Tuple[List[CartLine], int]:
    from .models import ProductVariant, Profile
    from . import pricing

    cart = _get_cart_dict(request)
    if not cart:
        return [], 0

    customer_group = None
    if getattr(request, "user", None) and getattr(request.user, "is_authenticated", False):
        profile = Profile.objects.filter(user=request.user).select_related("customer_group").first()
        if profile and profile.customer_group_id:
            customer_group = profile.customer_group

    product_ids = set()
    variant_ids = []
    for key in cart.keys():
        pid, vid = _parse_cart_key(key)
        product_ids.add(pid)
        if vid is not None:
            variant_ids.append(vid)

    products = Product.objects.in_bulk(product_ids)
    variants_qs = ProductVariant.objects.filter(id__in=variant_ids).select_related("product")
    variants_by_id = {v.id: v for v in variants_qs} if variant_ids else {}

    lines: List[CartLine] = []
    total = 0
    for key, qty in cart.items():
        pid, vid = _parse_cart_key(key)
        p = products.get(pid)
        if not p or not p.is_active or p.is_archived or not p.is_published:
            continue
        qty_int = int(qty)
        variant = None
        if vid is not None:
            v = variants_by_id.get(vid)
            if v and v.product_id == pid:
                variant = v
        line = CartLine(product=p, quantity=qty_int, variant=variant)
        unit_cents = pricing.get_effective_unit_price_cents(p, customer_group, qty_int)
        line.effective_unit_price_cents = unit_cents
        line.effective_line_total_cents = unit_cents * qty_int
        lines.append(line)
        total += line.effective_line_total_cents

    return lines, total
