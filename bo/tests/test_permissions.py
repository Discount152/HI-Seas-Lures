"""
Tests for the RBAC permission system.

Verifies that each predefined role can access the correct endpoints
and is blocked from the ones it shouldn't reach.
"""
import importlib

import pytest
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group, Permission
from django.contrib.contenttypes.models import ContentType
from django.test import Client
from django.urls import reverse

pytestmark = pytest.mark.django_db

User = get_user_model()


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _bo_content_type():
    return ContentType.objects.get(app_label="bo", model="backofficepermission")


def _ensure_groups_exist():
    """Ensure the data migration groups exist (call once per test session)."""
    ct = _bo_content_type()
    mod = importlib.import_module("bo.migrations.0002_create_staff_groups")
    GROUPS = mod.GROUPS

    for group_name, codenames in GROUPS.items():
        group, _ = Group.objects.get_or_create(name=group_name)
        perms = Permission.objects.filter(content_type=ct, codename__in=codenames)
        group.permissions.set(perms)


def _make_staff(username, group_name):
    """Create a staff user assigned to the given group."""
    _ensure_groups_exist()
    user = User.objects.create_user(
        username=username,
        email=f"{username}@test.com",
        password="pass",
        is_staff=True,
    )
    group = Group.objects.get(name=group_name)
    user.groups.add(group)
    return user


def _make_superuser():
    return User.objects.create_superuser(
        username="super",
        email="[email protected]",
        password="pass",
    )


def _login(client, user):
    client.force_login(user)
    return client


# ---------------------------------------------------------------------------
# Endpoint groups with expected minimum permission
# ---------------------------------------------------------------------------

DASHBOARD_READ_URLS = [
    "bo_metrics_net_sales",
    "bo_metrics_net_sales_week_compare",
    "bo_metrics_orders_fulfilled_week_compare",
    "bo_metrics_visitors_week_compare",
    "bo_metrics_revenue_analytics",
    "bo_api_dashboard_recent_orders",
    "bo_api_dashboard_recent_activity",
]

ORDERS_READ_URLS = [
    "bo_api_orders_list",
    "bo_api_orders_summary",
    "bo_api_orders_export_csv",
    "bo_api_finance_summary",
]

PRODUCTS_READ_URLS = [
    "bo_api_products_list",
    "bo_api_products_summary",
]

INVENTORY_READ_URLS = [
    "bo_api_inventory_levels_list",
    "bo_api_inventory_summary",
]

CUSTOMERS_READ_URLS = [
    "bo_api_customers_list",
    "bo_api_customers_summary",
]

DISCOUNTS_READ_URLS = [
    "bo_api_discounts_summary",
]


# ---------------------------------------------------------------------------
# Test: unauthenticated users get 401
# ---------------------------------------------------------------------------

class TestUnauthenticated:
    def test_unauthenticated_returns_401(self):
        client = Client()
        resp = client.get(reverse("bo_api_me"))
        assert resp.status_code == 401


# ---------------------------------------------------------------------------
# Test: non-staff authenticated users get 403
# ---------------------------------------------------------------------------

class TestNonStaff:
    def test_non_staff_returns_403(self):
        user = User.objects.create_user(username="cust", email="[email protected]", password="pass")
        client = Client()
        _login(client, user)
        resp = client.get(reverse("bo_api_me"))
        assert resp.status_code == 403


# ---------------------------------------------------------------------------
# Test: superuser can access everything
# ---------------------------------------------------------------------------

class TestSuperuser:
    def test_superuser_can_access_all_read_endpoints(self):
        su = _make_superuser()
        client = Client()
        _login(client, su)

        all_urls = (
            DASHBOARD_READ_URLS
            + ORDERS_READ_URLS
            + PRODUCTS_READ_URLS
            + INVENTORY_READ_URLS
            + CUSTOMERS_READ_URLS
            + DISCOUNTS_READ_URLS
        )
        for url_name in all_urls:
            resp = client.get(reverse(url_name))
            assert resp.status_code != 401, f"Superuser got 401 on {url_name}"
            assert resp.status_code != 403, f"Superuser got 403 on {url_name}"


# ---------------------------------------------------------------------------
# Test: Store Manager has full access to all areas
# ---------------------------------------------------------------------------

class TestStoreManager:
    def test_can_access_all_read_areas(self):
        user = _make_staff("mgr", "Store Manager")
        client = Client()
        _login(client, user)

        all_urls = (
            DASHBOARD_READ_URLS
            + ORDERS_READ_URLS
            + PRODUCTS_READ_URLS
            + INVENTORY_READ_URLS
            + CUSTOMERS_READ_URLS
            + DISCOUNTS_READ_URLS
        )
        for url_name in all_urls:
            resp = client.get(reverse(url_name))
            assert resp.status_code != 403, f"Store Manager got 403 on {url_name}"


# ---------------------------------------------------------------------------
# Test: Customer Service Rep — orders + customers + dashboard + discounts (view)
# ---------------------------------------------------------------------------

class TestCSRep:
    def test_can_view_dashboard(self):
        user = _make_staff("cs", "Customer Service Rep")
        client = Client()
        _login(client, user)
        for url_name in DASHBOARD_READ_URLS:
            resp = client.get(reverse(url_name))
            assert resp.status_code != 403, f"CS Rep got 403 on {url_name}"

    def test_can_view_orders(self):
        user = _make_staff("cs2", "Customer Service Rep")
        client = Client()
        _login(client, user)
        for url_name in ORDERS_READ_URLS:
            resp = client.get(reverse(url_name))
            assert resp.status_code != 403, f"CS Rep got 403 on {url_name}"

    def test_can_view_customers(self):
        user = _make_staff("cs3", "Customer Service Rep")
        client = Client()
        _login(client, user)
        for url_name in CUSTOMERS_READ_URLS:
            resp = client.get(reverse(url_name))
            assert resp.status_code != 403, f"CS Rep got 403 on {url_name}"

    def test_cannot_view_products(self):
        user = _make_staff("cs4", "Customer Service Rep")
        client = Client()
        _login(client, user)
        resp = client.get(reverse("bo_api_products_list"))
        assert resp.status_code == 403

    def test_cannot_view_inventory(self):
        user = _make_staff("cs5", "Customer Service Rep")
        client = Client()
        _login(client, user)
        resp = client.get(reverse("bo_api_inventory_levels_list"))
        assert resp.status_code == 403


# ---------------------------------------------------------------------------
# Test: Warehouse Staff — inventory + dashboard + orders + products (view)
# ---------------------------------------------------------------------------

class TestWarehouseStaff:
    def test_can_view_dashboard(self):
        user = _make_staff("wh", "Warehouse Staff")
        client = Client()
        _login(client, user)
        for url_name in DASHBOARD_READ_URLS:
            resp = client.get(reverse(url_name))
            assert resp.status_code != 403, f"Warehouse got 403 on {url_name}"

    def test_can_view_inventory(self):
        user = _make_staff("wh2", "Warehouse Staff")
        client = Client()
        _login(client, user)
        for url_name in INVENTORY_READ_URLS:
            resp = client.get(reverse(url_name))
            assert resp.status_code != 403, f"Warehouse got 403 on {url_name}"

    def test_can_view_orders(self):
        user = _make_staff("wh3", "Warehouse Staff")
        client = Client()
        _login(client, user)
        for url_name in ORDERS_READ_URLS:
            resp = client.get(reverse(url_name))
            assert resp.status_code != 403, f"Warehouse got 403 on {url_name}"

    def test_can_view_products(self):
        user = _make_staff("wh4", "Warehouse Staff")
        client = Client()
        _login(client, user)
        for url_name in PRODUCTS_READ_URLS:
            resp = client.get(reverse(url_name))
            assert resp.status_code != 403, f"Warehouse got 403 on {url_name}"

    def test_cannot_view_customers(self):
        user = _make_staff("wh5", "Warehouse Staff")
        client = Client()
        _login(client, user)
        resp = client.get(reverse("bo_api_customers_list"))
        assert resp.status_code == 403

    def test_cannot_view_discounts(self):
        user = _make_staff("wh6", "Warehouse Staff")
        client = Client()
        _login(client, user)
        resp = client.get(reverse("bo_api_discounts_summary"))
        assert resp.status_code == 403


# ---------------------------------------------------------------------------
# Test: Marketing Editor — products + dashboard + customers + discounts (view)
# ---------------------------------------------------------------------------

class TestMarketingEditor:
    def test_can_view_products(self):
        user = _make_staff("mkt", "Marketing Editor")
        client = Client()
        _login(client, user)
        for url_name in PRODUCTS_READ_URLS:
            resp = client.get(reverse(url_name))
            assert resp.status_code != 403, f"Marketing got 403 on {url_name}"

    def test_can_view_dashboard(self):
        user = _make_staff("mkt2", "Marketing Editor")
        client = Client()
        _login(client, user)
        for url_name in DASHBOARD_READ_URLS:
            resp = client.get(reverse(url_name))
            assert resp.status_code != 403, f"Marketing got 403 on {url_name}"

    def test_cannot_view_orders(self):
        user = _make_staff("mkt3", "Marketing Editor")
        client = Client()
        _login(client, user)
        resp = client.get(reverse("bo_api_orders_list"))
        assert resp.status_code == 403

    def test_cannot_view_inventory(self):
        user = _make_staff("mkt4", "Marketing Editor")
        client = Client()
        _login(client, user)
        resp = client.get(reverse("bo_api_inventory_levels_list"))
        assert resp.status_code == 403


# ---------------------------------------------------------------------------
# Test: Analytics Viewer — all view, no manage
# ---------------------------------------------------------------------------

class TestAnalyticsViewer:
    def test_can_view_all_areas(self):
        user = _make_staff("ana", "Analytics Viewer")
        client = Client()
        _login(client, user)

        all_view_urls = (
            DASHBOARD_READ_URLS
            + ORDERS_READ_URLS
            + PRODUCTS_READ_URLS
            + INVENTORY_READ_URLS
            + CUSTOMERS_READ_URLS
            + DISCOUNTS_READ_URLS
        )
        for url_name in all_view_urls:
            resp = client.get(reverse(url_name))
            assert resp.status_code != 403, f"Analytics Viewer got 403 on {url_name}"
