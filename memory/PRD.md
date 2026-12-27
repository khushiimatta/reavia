# REAVIA — Product Requirements Document

## Original Problem Statement
Build a complete, premium, fully functional, responsive e-commerce website for the women's clothing brand REAVIA (www.reavia.in), initially selling statement tops to college girls, young women and fashion-conscious women in India (INR ₹). Quiet-luxury + feminine contemporary aesthetic; a distinctive editorial experience, not a generic template. Phased build: brand/homepage → catalogue → accounts/cart/checkout → admin → Outfit Studio → payments → reviews/marketing → testing/SEO/deploy.

A later approved plan added a **Visual Transformation** (Pinterest-luxury redesign) on top of the existing app: new wordmark, moodboard categories, masonry inspiration feed, Personal Colour Studio (5 shades × 4 undertones = 20 live themes), flat-lay Outfit Studio, unified My Wardrobe, mobile polish, and bug fixes — while preserving all existing functionality and data.

## User Personas
- **Muse (customer)**: college girl / young professional discovering statement tops, saving inspiration, building outfits, checking out COD or as a signed-in member.
- **House Admin**: REAVIA owner managing orders, products and content via the admin dashboard (Google-login, email allowlist).

## Architecture
- **Frontend**: React 19 + Tailwind + framer-motion + lenis. Design system: Playfair Display/Cormorant serif headings, Manrope body, JetBrains Mono meta. Colour Studio applies 20 CSS-variable themes (`--cv-bg/surface/accent/...`) live.
- **Backend**: FastAPI + Motor (async MongoDB). Routes under `/api`. JWT email/password auth + Emergent-managed Google OAuth (session cookie). Admin role from `ADMIN_EMAILS` allowlist.
- **Database**: MongoDB `test_database`. Collections: users, user_sessions, products, orders, carts, wishlists, reviews, coupons, settings, collections, journal_articles, styling_items, inspiration_pins, saved_outfits, newsletter_subscribers, login_attempts. All queries exclude `_id`; custom `user_id`/`product_id` UUIDs. Soft-deletes only.

## Core Requirements (static)
Premium editorial e-commerce; full product catalogue with variants & stock; accounts + guest checkout; COD now, Indian gateway later; secure admin CMS; Outfit Studio; Colour Studio; Journal; SEO-ready; mobile-first.

## What's Implemented (with dates)
- **2026-12-01** — Phase 1–3: REAVIA brand + kinetic editorial homepage; 6 seeded products with size/colour variants & live stock; shop with filters/sort; rich PDP (gallery, size guide, fabric/care, reviews); cart, wishlist, COD checkout with live inventory validation, order confirmation; email/password + Google OAuth; admin (stats, orders, status updates); Outfit Studio (model-based); Journal; newsletter.
- **2026-12-27** — Visual Transformation: wordmark-only logo + favicon; Pinterest-luxury sitewide theme; moodboard category tiles; masonry inspiration feed (save/share/shop pins); Personal Colour Studio (20 live themes, persisted); flat-lay Outfit Studio (layered garments, individually replaceable, tops purchasable/companions inspiration-only); unified My Wardrobe (saved looks, wishlist, orders, colour theme); `/account` → `/wardrobe` redirect; header/nav spacing fix; mobile/tablet/desktop responsive.

## Verified Working
- Products list/detail/meta, filters, search. Cart persists; COD checkout decrements stock; coupon REAVIA10. Email/password register+login+me; outfit save; inspiration feed (10 pins, 6 shoppable). Colour Studio live re-theme. Full journey PDP → bag → checkout → auth rendered correctly.

## Known Limitations / Not Yet Live
- **Payments are COD-only.** UPI/cards/net banking (Razorpay/Cashfree) deferred to Phase 3 pending merchant credentials. Do not claim payments are live.
- **Admin CMS is partial**: order management + stats work; full product/homepage/journal/coupon editing UI is Phase 3 (products are currently DB-seeded, not via admin UI).
- **Instagram feed & journal** use curated placeholders (not live API).
- The page-header "Unexpected token" error traced to the **platform's injected error-overlay script** (contains a literal `</script>` in its source), not app code; the app mounts and runs with zero overlay errors.

## Prioritized Backlog
- **P0**: Payment gateway (Razorpay/Cashfree) + payment verification; full admin product/homepage CMS.
- **P1**: Expanded product photography/variants & product video; richer inspiration content; related/recently-viewed refinements.
- **P2**: Coupons/marketing campaigns; loyalty; personalised recommendations; international shipping & multi-currency; advanced virtual styling.

## Next Tasks
1. Collect Razorpay/Cashfree merchant keys → wire live payments alongside COD.
2. Build full admin CMS (products, homepage sections, journal, coupons).
3. Expand catalogue imagery + product video support.
4. SEO hardening (sitemap, structured data) and deploy to www.reavia.in.
