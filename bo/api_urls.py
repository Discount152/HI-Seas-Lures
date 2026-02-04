from django.urls import path
from .views import (
    me,
    net_sales,
    net_sales_week_compare,
    fulfilled_orders_week_compare,
    visitors_week_compare,
    revenue_analytics,
    orders_list,
    order_detail,
    orders_summary,
    products_list,
    product_detail,
    products_summary,
    customers_list,
    customer_detail,
    customers_summary,
    discounts_summary,
)

urlpatterns = [
    path("me/", me, name="bo_api_me"),
    path("metrics/net-sales/", net_sales, name="bo_metrics_net_sales"),
    path("metrics/net-sales-week-compare/", net_sales_week_compare, name="bo_metrics_net_sales_week_compare"),
    path("metrics/orders-fulfilled-week-compare/", fulfilled_orders_week_compare, name="bo_metrics_orders_fulfilled_week_compare"),
    path("metrics/visitors-week-compare/", visitors_week_compare, name="bo_metrics_visitors_week_compare"),
    path("metrics/revenue-analytics/", revenue_analytics, name="bo_metrics_revenue_analytics"),
    # Orders
    path("orders/", orders_list, name="bo_api_orders_list"),
    path("orders/<int:order_id>/", order_detail, name="bo_api_order_detail"),
    path("pages/orders/summary/", orders_summary, name="bo_api_orders_summary"),
    # Products
    path("products/", products_list, name="bo_api_products_list"),
    path("products/<int:product_id>/", product_detail, name="bo_api_product_detail"),
    path("pages/products/summary/", products_summary, name="bo_api_products_summary"),
    # Customers
    path("customers/", customers_list, name="bo_api_customers_list"),
    path("customers/<str:email_key>/", customer_detail, name="bo_api_customer_detail"),
    path("pages/customers/summary/", customers_summary, name="bo_api_customers_summary"),
    # Discounts
    path("pages/discounts/summary/", discounts_summary, name="bo_api_discounts_summary"),
]
