"""
Inventory management utilities.

This module provides concurrency-safe functions for managing stock levels
and movements. All mutations go through create_stock_movement() which
ensures data consistency and prevents race conditions.
"""

import uuid
from dataclasses import dataclass
from typing import TYPE_CHECKING

from django.contrib.auth import get_user_model
from django.db import IntegrityError, transaction
from django.utils import timezone

if TYPE_CHECKING:
    from django.contrib.auth.models import User

    from store.models import Order, Product, StockLevel, StockMovement

User = get_user_model()


@dataclass
class StockMovementResult:
    """Result of a stock movement operation."""

    movement: "StockMovement"
    stock_level: "StockLevel"

    @property
    def available_quantity(self) -> int:
        """Return available quantity (on-hand minus reserved)."""
        return self.stock_level.available_quantity


def resolve_product(sku: str | None = None, product_id: int | None = None) -> "Product":
    """
    Resolve product from SKU or product_id with validation.
    SKU is resolved by Product.sku or ProductSkuAlias.sku (active aliases).

    Args:
        sku: Product SKU (preferred for QR scanning)
        product_id: Product ID (fallback)

    Returns:
        Product instance

    Raises:
        ValueError: Neither sku nor product_id provided, or they don't match
        Product.DoesNotExist: Product not found
    """
    from store.models import Product, ProductSkuAlias

    if sku:
        sku_normalized = sku.strip().upper()
        try:
            product = Product.objects.filter(sku__iexact=sku_normalized).first()
            if product is None:
                alias = ProductSkuAlias.objects.filter(sku__iexact=sku_normalized, is_active=True).select_related("product").first()
                if alias:
                    product = alias.product
                else:
                    raise Product.DoesNotExist(f"Product with SKU '{sku}' not found")
            if product_id and product.id != product_id:
                raise ValueError(f"SKU '{sku}' does not match product_id {product_id}")
            return product
        except Product.DoesNotExist:
            raise Product.DoesNotExist(f"Product with SKU '{sku}' not found")
    elif product_id:
        return Product.objects.get(id=product_id)
    else:
        raise ValueError("Either sku or product_id must be provided")


def get_or_create_stock_level(
    product: "Product", location_id: str = "main"
) -> "StockLevel":
    """
    Get or create StockLevel with concurrency safety.

    This function must be called within a transaction (typically from
    create_stock_movement). It uses select_for_update to prevent race
    conditions when multiple threads try to create the same StockLevel.

    Args:
        product: Product instance
        location_id: Location identifier (default: "main")

    Returns:
        StockLevel instance

    Raises:
        IntegrityError: Database constraint violation (should not happen
            with proper transaction handling)
    """
    from store.models import StockLevel

    # Try to get existing level with lock
    try:
        level = StockLevel.objects.select_for_update().get(
            product=product, location_id=location_id
        )
        return level
    except StockLevel.DoesNotExist:
        # Try to create new level
        try:
            level = StockLevel.objects.create(
                product=product, location_id=location_id, quantity=0
            )
            return level
        except IntegrityError:
            # Race condition: another thread created it
            # Fetch it again with lock
            level = StockLevel.objects.select_for_update().get(
                product=product, location_id=location_id
            )
            return level


@transaction.atomic
def create_stock_movement(
    product: "Product | int",
    movement_type: str,
    *,
    quantity_delta: int | None = None,
    counted_quantity: int | None = None,
    location_id: str = "main",
    reference_type: str | None = None,
    reference_id: str | None = None,
    user: "User | None" = None,
    notes: str = "",
    movement_id: uuid.UUID | None = None,
) -> StockMovementResult:
    """
    Create stock movement with concurrency safety and validation.

    This is the single entry point for all stock mutations. It ensures:
    - Exactly-one-of validation (CYCLE_COUNT vs others)
    - Sign validation for movement types
    - Concurrency safety with select_for_update
    - Server-side computation of before/after quantities
    - Idempotency via movement_id

    Args:
        product: Product instance or product_id
        movement_type: One of StockMovement.MovementType choices
        quantity_delta: Required for all types except CYCLE_COUNT
        counted_quantity: Required only for CYCLE_COUNT
        location_id: Location identifier (default: "main")
        reference_type: Optional reference type (e.g., "order")
        reference_id: Optional reference ID (e.g., order ID)
        user: Optional user who made the movement
        notes: Optional notes
        movement_id: Optional UUID for idempotency (auto-generated if not provided)

    Returns:
        StockMovementResult with movement and updated stock_level

    Raises:
        ValueError: Invalid input parameters
        Product.DoesNotExist: Product not found
        IntegrityError: Database constraint violation (e.g., duplicate movement_id)
    """
    from store.models import Product, StockLevel, StockMovement

    # Resolve product if needed
    if isinstance(product, int):
        product = Product.objects.get(id=product)

    # Validate movement_type
    valid_types = [choice[0] for choice in StockMovement.MovementType.choices]
    if movement_type not in valid_types:
        raise ValueError(
            f"Invalid movement_type '{movement_type}'. Must be one of: {valid_types}"
        )

    # Exactly-one-of validation
    is_cycle_count = movement_type == StockMovement.MovementType.CYCLE_COUNT
    if is_cycle_count:
        if counted_quantity is None:
            raise ValueError("CYCLE_COUNT requires counted_quantity")
        if quantity_delta is not None:
            raise ValueError("CYCLE_COUNT cannot use quantity_delta")
    else:
        if quantity_delta is None:
            raise ValueError(f"{movement_type} requires quantity_delta")
        if counted_quantity is not None:
            raise ValueError(f"{movement_type} cannot use counted_quantity")

    # Idempotency check
    if movement_id:
        existing = StockMovement.objects.filter(movement_id=movement_id).first()
        if existing:
            # Return existing movement + current stock level
            level = StockLevel.objects.get(
                product=existing.product, location_id=existing.location_id
            )
            return StockMovementResult(movement=existing, stock_level=level)

    # Generate movement_id if not provided
    if not movement_id:
        movement_id = uuid.uuid4()

    # Get or create stock level with lock
    level = get_or_create_stock_level(product, location_id)

    # Compute quantity_delta for CYCLE_COUNT
    if is_cycle_count:
        quantity_delta = counted_quantity - level.quantity

    # Sign validation
    if movement_type == StockMovement.MovementType.SALE:
        if quantity_delta >= 0:
            raise ValueError("SALE movement_type requires negative quantity_delta")
    elif movement_type == StockMovement.MovementType.RECEIPT:
        if quantity_delta <= 0:
            raise ValueError("RECEIPT movement_type requires positive quantity_delta")
    elif movement_type == StockMovement.MovementType.RETURN:
        if quantity_delta < 0:
            # Warn but allow (returns can be negative in edge cases)
            pass
    elif movement_type == StockMovement.MovementType.DAMAGE:
        if quantity_delta > 0:
            # Warn but allow (damage adjustments can be positive in edge cases)
            pass
    # ADJUSTMENT and TRANSFER are flexible (either sign)

    # Compute before/after server-side
    quantity_before = level.quantity
    quantity_after = quantity_before + quantity_delta

    # Create movement
    movement = StockMovement.objects.create(
        movement_id=movement_id,
        product=product,
        stock_level=level,
        location_id=location_id,
        movement_type=movement_type,
        quantity_delta=quantity_delta,
        quantity_before=quantity_before,
        quantity_after=quantity_after,
        reference_type=reference_type,
        reference_id=reference_id,
        user=user,
        notes=notes,
    )

    # Update stock level
    level.quantity = quantity_after
    level.last_movement_at = timezone.now()
    level.save(update_fields=["quantity", "last_movement_at"])

    return StockMovementResult(movement=movement, stock_level=level)


# Namespace for deterministic UUIDs (order_item idempotency)
_ORDER_ITEM_NAMESPACE = uuid.UUID("a1b2c3d4-e5f6-5789-0abc-def012345678")


def apply_order_paid_inventory(order: "Order | int", location_id: str = "main") -> None:
    """
    Decrement inventory for all line items of an order that has been marked PAID.
    Idempotent: uses deterministic movement_id per order item so duplicate calls
    (e.g. webhook retry or multiple PAID transitions) do not double-decrement.

    Call this when an order transitions to PAID (webhook, checkout_success, or backoffice).

    Args:
        order: Order instance or order ID (will be fetched with items)
        location_id: Warehouse location to decrement from (default "main")
    """
    from store.models import Order, StockMovement

    if isinstance(order, int):
        order = Order.objects.prefetch_related("items").get(id=order)

    for item in order.items.all():
        if item.quantity <= 0:
            continue
        movement_id = uuid.uuid5(_ORDER_ITEM_NAMESPACE, f"order_item:{item.id}")
        create_stock_movement(
            product=item.product_id,
            movement_type=StockMovement.MovementType.SALE,
            quantity_delta=-item.quantity,
            location_id=location_id,
            reference_type="order_item",
            reference_id=str(item.id),
            movement_id=movement_id,
            notes=f"Order #{order.id} paid",
        )


def cycle_count(
    product: "Product | int",
    counted_quantity: int,
    location_id: str = "main",
    user: "User | None" = None,
    notes: str = "",
    movement_id: uuid.UUID | None = None,
) -> StockMovementResult:
    """
    Convenience wrapper for cycle count operations.

    This is a helper function that calls create_stock_movement with
    movement_type=CYCLE_COUNT. It's designed for QR scanning workflows
    where you scan a product and set its absolute quantity.

    Args:
        product: Product instance or product_id
        counted_quantity: The counted/observed quantity
        location_id: Location identifier (default: "main")
        user: Optional user who performed the count
        notes: Optional notes
        movement_id: Optional UUID for idempotency

    Returns:
        StockMovementResult with movement and updated stock_level
    """
    from store.models import StockMovement

    return create_stock_movement(
        product=product,
        movement_type=StockMovement.MovementType.CYCLE_COUNT,
        counted_quantity=counted_quantity,
        location_id=location_id,
        user=user,
        notes=notes,
        movement_id=movement_id,
    )
