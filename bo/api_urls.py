from django.urls import path
from .views import (
    api_root,
    me,
    net_sales,
    net_sales_week_compare,
    fulfilled_orders_week_compare,
    visitors_week_compare,
    revenue_analytics,
    orders_list,
    order_detail,
    orders_summary,
    orders_bulk_status,
    orders_export_csv,
    products_summary,
    customers_list,
    customer_detail,
    customers_summary,
    discounts_summary,
    inventory_lookup,
    inventory_movements,
    inventory_movement_detail,
    inventory_levels_list,
    inventory_summary,
    inventory_labels_pdf,
    dashboard_recent_orders,
    dashboard_recent_activity,
    audit_log_list,
)
from .views_products import (
    products_list,
    product_detail,
    product_archive,
    product_unarchive,
    product_images_upload,
    product_image_patch,
    product_image_delete,
)
from .views_staff import staff_list, staff_invite, staff_update
from .views_tags import tags_list_or_create, tag_detail

urlpatterns = [
    path("", api_root, name="bo_api_root"),
    path("me/", me, name="bo_api_me"),
    path("metrics/net-sales/", net_sales, name="bo_metrics_net_sales"),
    path("metrics/net-sales-week-compare/", net_sales_week_compare, name="bo_metrics_net_sales_week_compare"),
    path("metrics/orders-fulfilled-week-compare/", fulfilled_orders_week_compare, name="bo_metrics_orders_fulfilled_week_compare"),
    path("metrics/visitors-week-compare/", visitors_week_compare, name="bo_metrics_visitors_week_compare"),
    path("metrics/revenue-analytics/", revenue_analytics, name="bo_metrics_revenue_analytics"),
    # Orders
    path("orders/", orders_list, name="bo_api_orders_list"),
    path("orders/<int:order_id>/", order_detail, name="bo_api_order_detail"),
    path("orders/bulk-status/", orders_bulk_status, name="bo_api_orders_bulk_status"),
    path("orders/export.csv", orders_export_csv, name="bo_api_orders_export_csv"),
    path("pages/orders/summary/", orders_summary, name="bo_api_orders_summary"),
    # Products (CRUD + archive + images; CSRF required for writes)
    path("products/", products_list, name="bo_api_products_list"),
    path("products/<int:product_id>/", product_detail, name="bo_api_product_detail"),
    path("products/<int:product_id>/archive/", product_archive, name="bo_api_product_archive"),
    path("products/<int:product_id>/unarchive/", product_unarchive, name="bo_api_product_unarchive"),
    path("products/<int:product_id>/images/", product_images_upload, name="bo_api_product_images_upload"),
    path(
        "products/<int:product_id>/images/<int:image_id>/",
        product_image_patch,
        name="bo_api_product_image_patch",
    ),
    path("pages/products/summary/", products_summary, name="bo_api_products_summary"),
    # Customers
    path("customers/", customers_list, name="bo_api_customers_list"),
    path("customers/<str:email_key>/", customer_detail, name="bo_api_customer_detail"),
    path("pages/customers/summary/", customers_summary, name="bo_api_customers_summary"),
    # Discounts
    path("pages/discounts/summary/", discounts_summary, name="bo_api_discounts_summary"),
    # Inventory
    path("inventory/lookup/", inventory_lookup, name="bo_api_inventory_lookup"),
    path("inventory/movements/", inventory_movements, name="bo_api_inventory_movements"),
    path("inventory/movements/<uuid:movement_id>/", inventory_movement_detail, name="bo_api_inventory_movement_detail"),
    path("inventory/levels/", inventory_levels_list, name="bo_api_inventory_levels_list"),
    path("inventory/summary/", inventory_summary, name="bo_api_inventory_summary"),
    path("inventory/labels.pdf", inventory_labels_pdf, name="bo_api_inventory_labels_pdf"),
    # Dashboard
    path("pages/dashboard/recent-orders/", dashboard_recent_orders, name="bo_api_dashboard_recent_orders"),
    path("pages/dashboard/recent-activity/", dashboard_recent_activity, name="bo_api_dashboard_recent_activity"),
    # Audit log
    path("audit-log/", audit_log_list, name="bo_api_audit_log"),
    # Staff management (superuser-only)
    path("staff/", staff_list, name="bo_api_staff_list"),
    path("staff/invite/", staff_invite, name="bo_api_staff_invite"),
    path("staff/<int:user_id>/", staff_update, name="bo_api_staff_update"),
    # Product tags (shop filter tags; staff with view_product_tags / manage_product_tags)
    path("tags/", tags_list_or_create, name="bo_api_tags_list"),
    path("tags/<int:tag_id>/", tag_detail, name="bo_api_tag_detail"),
]
