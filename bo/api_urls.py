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
    products_list,
    product_detail,
    product_update,
    products_summary,
    customers_list,
    customer_detail,
    customers_summary,
    discounts_summary,
)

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
    # Products
    path("products/", products_list, name="bo_api_products_list"),
    path("products/<int:product_id>/", product_detail, name="bo_api_product_detail"),
    path("products/<int:product_id>/update/", product_update, name="bo_api_product_update"),
    path("pages/products/summary/", products_summary, name="bo_api_products_summary"),
    # Customers
    path("customers/", customers_list, name="bo_api_customers_list"),
    path("customers/<str:email_key>/", customer_detail, name="bo_api_customer_detail"),
    path("pages/customers/summary/", customers_summary, name="bo_api_customers_summary"),
    # Discounts
    path("pages/discounts/summary/", discounts_summary, name="bo_api_discounts_summary"),
]
