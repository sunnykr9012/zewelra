# Zewelra page/route audit

Existing UI preserved. Footer and company/help links are wired to running React routes.

## Help
- /faq
- /shipping-policy
- /returns-exchange
- /track-order
- /jewellery-care
- /size-guide
- /contact

## Company
- /about
- /our-story
- /careers
- /blog
- /press
- /terms
- /privacy-policy

## Compatibility aliases
- /return-refund-policy -> Returns & Exchange content
- /terms-and-conditions -> Terms content

## Main application routes
- /
- /collections
- /product/:slug
- /cart
- /checkout (authenticated)
- /order-success/:id (authenticated)
- /login
- /register
- /account (authenticated)
- /custom
- /admin (admin only)

ScrollToTop is active on pathname changes so product/support routes open at the top.
Render Static Site must keep rewrite: /* -> /index.html (Rewrite).
