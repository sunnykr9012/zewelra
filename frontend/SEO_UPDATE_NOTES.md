# Zewelra SEO Update

This build keeps the approved UI and adds SEO-focused copy/configuration for Zewelra as an artificial/fashion jewellery brand.

Updated:
- Home title, meta description and hero SEO copy
- Dynamic route titles/descriptions/canonical tags
- Product-specific title/description metadata
- noindex for login/cart/checkout/account/admin
- Open Graph + Twitter metadata
- sitemap/robots generation during production build
- SEO-friendly product descriptions for all 40 local products
- Removed precious-metal certification claims from customer-facing copy

Before Render production build set VITE_SITE_URL to the exact frontend URL. When a custom domain is connected later, change only VITE_SITE_URL and related backend/domain environment variables; code changes are not required.
