import pytest
from datetime import date, datetime, time, timedelta
from django.contrib.auth import get_user_model
from django.test import Client
from django.urls import reverse
from django.utils import timezone as django_timezone

from store.models import Order, OrderItem, Product

pytestmark = pytest.mark.django_db


def test_revenue_analytics_timezone_day_grouping():
    """
    Test that TruncDate with tzinfo correctly groups orders by local calendar day.
    
    This ensures that orders created at different UTC times but on the same
    local calendar day are grouped together.
    """
    User = get_user_model()
    staff = User.objects.create_user(
        username="staff1",
        email="[email protected]",
        password="pass",
        is_staff=True,
    )
    client = Client()
    client.force_login(staff)
    
    # Create a product
    product = Product.objects.create(
        name="Test Product",
        slug="test-product",
        price_cents=1000,
        is_active=True,
    )
    
    # Get current timezone
    tz = django_timezone.get_current_timezone()
    now = django_timezone.now()
    today_local = django_timezone.localtime(now, tz).date()
    
    # Create orders at different UTC times but same local day
    # Order 1: Early morning UTC (might be previous day in some timezones, but same day in Europe)
    # Order 2: Late evening UTC (might be next day in some timezones, but same day in Europe)
    
    # Create order at start of local day
    start_of_day_local = django_timezone.make_aware(
        datetime.combine(today_local, time.min), tz
    )
    order1 = Order.objects.create(
        email="[email protected]",
        shipping_name="Test User",
        shipping_street="123 Test St",
        shipping_city="Test City",
        shipping_postcode="1234AB",
        shipping_country="NL",
        status=Order.Status.PAID,
        subtotal_cents=1000,
        discount_cents=0,
        shipping_cents=500,
        total_cents=1500,
        created_at=start_of_day_local,
    )
    OrderItem.objects.create(
        order=order1,
        product=product,
        product_name="Test Product",
        unit_price_cents=1000,
        quantity=1,
        line_total_cents=1000,
        weight_grams=500,
    )
    
    # Create order near end of local day
    end_of_day_local = django_timezone.make_aware(
        datetime.combine(today_local, time(23, 59, 59)), tz
    )
    order2 = Order.objects.create(
        email="[email protected]",
        shipping_name="Test User 2",
        shipping_street="456 Test St",
        shipping_city="Test City",
        shipping_postcode="5678CD",
        shipping_country="NL",
        status=Order.Status.PAID,
        subtotal_cents=2000,
        discount_cents=0,
        shipping_cents=500,
        total_cents=2500,
        created_at=end_of_day_local,
    )
    OrderItem.objects.create(
        order=order2,
        product=product,
        product_name="Test Product",
        unit_price_cents=2000,
        quantity=1,
        line_total_cents=2000,
        weight_grams=500,
    )
    
    # Fetch revenue analytics for today
    resp = client.get(reverse("bo_metrics_revenue_analytics"), {"range": "7d"})
    assert resp.status_code == 200
    data = resp.json()
    
    # Find today's point in the series
    today_iso = today_local.isoformat()
    today_point = next((p for p in data["points"] if p["day"] == today_iso), None)
    
    assert today_point is not None, f"Today ({today_iso}) should be in the series"
    assert today_point["revenue_cents"] == 4000, "Both orders should be grouped on same day"
    assert today_point["orders"] == 2, "Both orders should be counted"


def test_revenue_analytics_range_parsing():
    """Test that range parsing works correctly for all supported ranges."""
    User = get_user_model()
    staff = User.objects.create_user(
        username="staff2",
        email="[email protected]",
        password="pass",
        is_staff=True,
    )
    client = Client()
    client.force_login(staff)
    
    for range_key in ["7d", "14d", "this_month", "3m", "6m", "12m"]:
        resp = client.get(reverse("bo_metrics_revenue_analytics"), {"range": range_key})
        assert resp.status_code == 200, f"Range {range_key} should be valid"
        data = resp.json()
        assert "points" in data
        assert isinstance(data["points"], list)
    
    # Test invalid range
    resp = client.get(reverse("bo_metrics_revenue_analytics"), {"range": "invalid"})
    assert resp.status_code == 400
