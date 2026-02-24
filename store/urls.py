from django.urls import path
from . import views

app_name = "store"

urlpatterns = [
    # Pages
    path("", views.home, name="home"),
    path("shop/", views.shop, name="shop"),
    path("limited/", views.limited, name="limited"),
    path("bundles/", views.bundles, name="bundles"),
    path("colors/", views.colors, name="colors"),
    path("products/", views.product_list, name="product_list"),
    path("products/<slug:slug>/", views.product_detail, name="product_detail"),
    path("search/", views.search, name="search"),
    path("about/", views.about, name="about"),
    path("contact/", views.contact, name="contact"),
    path("stories/", views.stories, name="stories"),
    path("category/", views.category_index, name="category_index"),
    path("category/<slug:category_slug>/", views.category_detail, name="category_detail"),
    
    # Account
    path("accounts/profile/", views.profile, name="profile"),

    # Cart page (fallback)
    path("cart/", views.cart_detail, name="cart_detail"),
    
    # Cart actions
    path("cart/add/<int:product_id>/", views.cart_add, name="cart_add"),
    path("cart/update/<int:product_id>/", views.cart_update, name="cart_update"),
    path("cart/remove/<int:product_id>/", views.cart_remove, name="cart_remove"),
    
    # Cart API (for drawer AJAX)
    path("cart/data/", views.cart_data, name="cart_data"),
    path("cart/apply-coupon/", views.apply_coupon, name="apply_coupon"),
    path("cart/remove-coupon/", views.remove_coupon, name="remove_coupon"),
    path("cart/estimate-shipping/", views.estimate_shipping, name="estimate_shipping"),
    
    # Checkout
    path("checkout/", views.checkout, name="checkout"),
    path("checkout/init-payment/", views.init_payment_intent, name="init_payment_intent"),
    path("checkout/update-payment/", views.update_payment_intent, name="update_payment_intent"),
    path("checkout/validate-address/", views.validate_address, name="validate_address"),
    path("checkout/create-order/", views.create_order, name="create_order"),
    path("checkout/success/", views.checkout_success, name="checkout_success"),
    
    # Stripe webhook
    path("stripe/webhook/", views.stripe_webhook, name="stripe_webhook"),
]
