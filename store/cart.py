from __future__ import annotations

from dataclasses import dataclass
from typing import Dict, List, Tuple

from .models import Product

CART_SESSION_KEY = "cart"  # { "<product_id>": quantity }
MAX_QTY_PER_ITEM = 99  # Upper bound per product to prevent abuse


@dataclass(frozen=True)
class CartLine:
    product: Product
    quantity: int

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


def add(request, product_id: int, qty: int = 1) -> None:
    cart = _get_cart_dict(request)
    key = str(product_id)
    cart[key] = min(int(cart.get(key, 0)) + int(qty), MAX_QTY_PER_ITEM)
    if cart[key] <= 0:
        cart.pop(key, None)
    request.session.modified = True


def set_qty(request, product_id: int, qty: int) -> None:
    cart = _get_cart_dict(request)
    key = str(product_id)
    qty = min(int(qty), MAX_QTY_PER_ITEM)
    if qty <= 0:
        cart.pop(key, None)
    else:
        cart[key] = qty
    request.session.modified = True


def remove(request, product_id: int) -> None:
    cart = _get_cart_dict(request)
    cart.pop(str(product_id), None)
    request.session.modified = True


def clear(request) -> None:
    request.session[CART_SESSION_KEY] = {}
    request.session.modified = True


def get_lines_and_total(request) -> Tuple[List[CartLine], int]:
    cart = _get_cart_dict(request)
    if not cart:
        return [], 0

    ids = [int(pid) for pid in cart.keys()]
    products = Product.objects.in_bulk(ids)

    lines: List[CartLine] = []
    total = 0
    for pid_str, qty in cart.items():
        p = products.get(int(pid_str))
        if not p or not p.is_active or p.is_archived or not p.is_published:
            continue
        qty_int = int(qty)
        line = CartLine(product=p, quantity=qty_int)
        lines.append(line)
        total += line.line_total_cents

    return lines, total
