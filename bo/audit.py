from __future__ import annotations

from typing import Any

from .permissions import get_client_ip


def log_action(
    request,
    action: str,
    target_type: str = "",
    target_id: str = "",
    detail: dict[str, Any] | None = None,
) -> None:
    """
    Record a staff action in the audit log.

    Call from any backoffice view after a mutation succeeds:
        log_action(request, "order.status_update", "Order", str(order.id), {"old": "PENDING", "new": "PAID"})
    """
    from .models import AuditLog

    AuditLog.objects.create(
        user=request.user if request.user.is_authenticated else None,
        action=action,
        target_type=target_type,
        target_id=str(target_id),
        detail=detail or {},
        ip_address=get_client_ip(request),
    )
