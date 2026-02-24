"""
Public storefront API URL routing.

Mounted at /api/ in config/urls.py.
"""
from django.urls import path
from . import api_views

app_name = "store_api"

urlpatterns = [
    # Store config
    path("config/", api_views.api_config, name="config"),
    path("storefront-copy/", api_views.api_storefront_copy, name="storefront_copy"),

    # Homepage
    path("home/", api_views.api_home, name="home"),

    # Products
    path("products/", api_views.api_products, name="products"),
    path("products/<slug:slug>/", api_views.api_product_detail, name="product_detail"),
    path("recommendations/", api_views.api_recommendations, name="recommendations"),
    path("products/<slug:slug>/reviews/", api_views.api_product_reviews, name="product_reviews"),
    path("reviews/create/", api_views.api_review_create, name="review_create"),

    # Categories
    path("categories/", api_views.api_categories, name="categories"),
    path("categories/<slug:slug>/", api_views.api_category_detail, name="category_detail"),

    # Tags (shop sidebar)
    path("tags/", api_views.api_tags, name="tags"),

    # Search
    path("search/", api_views.api_search, name="search"),
    path("search/suggest/", api_views.api_search_suggest, name="search_suggest"),

    # Limited drops
    path("limited-drops/", api_views.api_limited_drops, name="limited_drops"),

    # Builder results
    path("builder/results/", api_views.api_builder_results, name="builder_results"),

    # Auth
    path("auth/me/", api_views.api_auth_me, name="auth_me"),
    path("auth/login/", api_views.api_auth_login, name="auth_login"),
    path("auth/logout/", api_views.api_auth_logout, name="auth_logout"),
    path("auth/signup/", api_views.api_auth_signup, name="auth_signup"),
    path("auth/password-reset/", api_views.api_auth_password_reset, name="auth_password_reset"),

    # Profile
    path("profile/", api_views.api_profile, name="profile"),
    path("profile/update/", api_views.api_profile_update, name="profile_update"),

    # Orders (user history)
    path("orders/", api_views.api_orders, name="orders"),

    # Returns (RMA)
    path("returns/", api_views.api_returns_list, name="returns_list"),
    path("returns/create/", api_views.api_return_create, name="return_create"),
    path("returns/<int:return_id>/", api_views.api_return_detail, name="return_detail"),

    # Wishlist
    path("wishlist/", api_views.api_wishlist, name="wishlist"),
    path("wishlist/add/<int:product_id>/", api_views.api_wishlist_add, name="wishlist_add"),
    path("wishlist/remove/<int:product_id>/", api_views.api_wishlist_remove, name="wishlist_remove"),

    # Newsletter (email marketing)
    path("newsletter/subscribe/", api_views.api_newsletter_subscribe, name="newsletter_subscribe"),

    # Blog
    path("blog/", api_views.api_blog_list, name="blog_list"),
    path("blog/<slug:slug>/", api_views.api_blog_detail, name="blog_detail"),

    # Subscriptions (Phase 3)
    path("subscriptions/", api_views.api_subscriptions_list, name="subscriptions_list"),
    path("subscriptions/create/", api_views.api_subscription_create, name="subscription_create"),
]
