import pytest
from django.contrib.auth import get_user_model
from django.test import Client
from django.urls import reverse

pytestmark = pytest.mark.django_db


def test_me_unauthenticated_returns_401():
    client = Client()
    resp = client.get(reverse("bo_api_me"))
    assert resp.status_code == 401
    data = resp.json()
    assert data["is_authenticated"] is False
    assert data["is_staff"] is False
    assert data["is_superuser"] is False
    assert data["can_emergency_admin"] is False
    assert data["email"] == ""
    assert data["name"] == ""


def test_me_authenticated_non_staff_returns_403_and_no_emergency_admin():
    User = get_user_model()
    user = User.objects.create_user(
        username="u1",
        email="[email protected]",
        password="pass",
        is_staff=False,
        is_superuser=True,  # even if toggled, admin requires is_staff
    )
    client = Client()
    client.force_login(user)
    resp = client.get(reverse("bo_api_me"))
    assert resp.status_code == 403
    data = resp.json()
    assert data["is_authenticated"] is True
    assert data["is_staff"] is False
    assert data["is_superuser"] is True
    assert data["can_emergency_admin"] is False


def test_me_staff_non_superuser_returns_200_and_no_emergency_admin():
    User = get_user_model()
    staff = User.objects.create_user(
        username="staff1",
        email="[email protected]",
        password="pass",
        is_staff=True,
        is_superuser=False,
    )
    client = Client()
    client.force_login(staff)
    resp = client.get(reverse("bo_api_me"))
    assert resp.status_code == 200
    data = resp.json()
    assert data["is_authenticated"] is True
    assert data["is_staff"] is True
    assert data["is_superuser"] is False
    assert data["can_emergency_admin"] is False


def test_me_superuser_staff_returns_200_and_emergency_admin_true():
    User = get_user_model()
    su = User.objects.create_user(
        username="su1",
        email="[email protected]",
        password="pass",
        is_staff=True,
        is_superuser=True,
        is_active=True,
    )
    client = Client()
    client.force_login(su)
    resp = client.get(reverse("bo_api_me"))
    assert resp.status_code == 200
    data = resp.json()
    assert data["is_authenticated"] is True
    assert data["is_staff"] is True
    assert data["is_superuser"] is True
    assert data["can_emergency_admin"] is True


def test_me_inactive_superuser_returns_401():
    """
    Django's authentication middleware rejects inactive users.
    Even if is_staff=True and is_superuser=True, inactive users cannot authenticate.
    """
    User = get_user_model()
    su = User.objects.create_user(
        username="su2",
        email="[email protected]",
        password="pass",
        is_staff=True,
        is_superuser=True,
        is_active=False,  # inactive = cannot authenticate
    )
    client = Client()
    client.force_login(su)
    resp = client.get(reverse("bo_api_me"))
    # Django rejects inactive users at authentication middleware level
    assert resp.status_code == 401
    data = resp.json()
    assert data["is_authenticated"] is False
    assert data["can_emergency_admin"] is False
