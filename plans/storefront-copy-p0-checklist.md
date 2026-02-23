# Storefront copy — P0 checklist

- [x] Backend: Add `StorefrontCopy` model (key, value, updated_at); migration.
- [x] Backend: GET `/bo/api/storefront-copy/` (optional `?area=`); return merged defaults + DB. PATCH for single key or bulk `updates`.
- [x] Backend: Default copy for Home (Hero, Value section, Newsletter).
- [x] BO: Nav "Content" at `/content` (permission `bo.manage_settings`).
- [x] BO: Content page with area selector, Home section cards (Hero, Value section, Newsletter), labeled inputs, Save.
- [x] Verification: Open /content, change a Home field, save; reload and confirm value persisted.
