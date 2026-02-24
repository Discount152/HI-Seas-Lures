# Feature flags

Feature flags allow enabling or disabling e-commerce features without a code deploy. They are read from environment variables and exposed to the storefront via `GET /api/config/` under `feature_flags`.

## Environment variables

Set in `.env` (or your deployment config). All default to `True` if unset.

| Variable | Description | Default |
|----------|-------------|---------|
| `FEATURE_PDP_VARIANTS` | Show product variant picker (e.g. color) on product detail page | `True` |
| `FEATURE_MULTI_CARRIER` | Show multiple shipping options at checkout (PostNL, DHL, etc.) | `True` |
| `FEATURE_B2B_PRICES` | Show wholesale/tiered pricing for users in a customer group | `True` |
| `FEATURE_RETURNS_PORTAL` | Enable returns (RMA) request flow and account returns page | `True` |
| `FEATURE_WISHLIST` | Enable wishlist (save for later) and account wishlist page | `True` |
| `FEATURE_MULTI_CURRENCY` | Display and pay in multiple currencies (Phase 3) | `False` |

## Enabling / disabling

- **Disable a feature:** set the variable to `false` (e.g. `FEATURE_PDP_VARIANTS=false`). Restart the Django app so config is reloaded. The storefront will receive the updated flags on next config fetch (or after cache expiry, 30 minutes).
- **Enable again:** set to `true` or remove the variable, then restart.

## API response

`GET /api/config/` includes:

```json
{
  "feature_flags": {
    "pdp_variants": true,
    "multi_carrier": true,
    "b2b_prices": true,
    "returns_portal": true,
    "wishlist": true,
    "multi_currency": false
  }
}
```

The storefront can gate UI (e.g. variant picker, wishlist heart, returns link) on these values. Backend behaviour (e.g. cart with variant_id, returns API) remains available; flags are for rollout and rollback of UI/flow.
