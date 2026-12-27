# REAVIA — Visual Transformation Plan

A premium, feminine, Pinterest-inspired redesign of the existing REAVIA e-commerce website — luxury fashion magazine meets personal styling boutique — applied as targeted modifications to the current application. All existing functionality (products, cart, checkout, accounts, admin, database) is preserved and reused.

## Who it's for

College girls, young women and fashion-conscious women in India who shop for statement tops and enjoy discovering, saving and styling fashion inspiration.

## Core features and experience

**1. Sophisticated REAVIA wordmark (replaces current logo)**
- Typography-only wordmark in rich black luxury styling — an elegant high-contrast serif with refined letter-spacing.
- No "R" monogram, no tagline. Same mark used as the favicon.

**2. Premium Pinterest-inspired aesthetic (sitewide)**
- Feminine, editorial, airy look: ivory/champagne/rose base, rich black for contrast, subtle gold accents.
- Elegant serif headlines, clean body type, generous whitespace, editorial layouts with large campaign photography.

**3. Redesigned homepage**
- Feels like Pinterest crossed with a luxury fashion magazine and a styling boutique: hero campaign image, editorial sections, trending inspiration and shoppable products woven together.

**4. Pinterest-style visual categories (replaces text category buttons)**
- Image-led moodboard tiles for aesthetics, moods, occasions, colours and clothing styles. Each tile leads to a filtered shop view.

**5. Fashion inspiration feed**
- A Pinterest-style masonry grid of shoppable fashion imagery. Each pin can be saved, shared and shopped (links to the product).

**6. Personal Colour Studio**
- 5 skin-shade options and 4 undertones (Warm, Cool, Neutral, Olive) → 20 personalised website themes.
- Selecting both a shade and an undertone changes the site's background and accent colours live (light, airy variations per combination). Customers can change or reset anytime; preference is saved.

**7. Outfit Studio — flat-lay**
- Model photos removed; outfits shown as one unified flat-lay image composed of individual garment layers. Each garment is clickable and individually replaceable without disturbing the other items. Tops remain purchasable; companion pieces stay inspiration-only.

**8. Improved product catalogue**
- Model-based product photography, refined product cards and richer product detail pages.

**9. My Wardrobe**
- One place for saved outfits, inspiration boards, wishlist and personal colour preferences — improved and unified.

**10. Mobile experience**
- The entire site is made beautiful and fully responsive on mobile and desktop.

**11. Bug fixes + finish incomplete features**
- Fix the outstanding page-header script error and any other defects found, and complete partially-built flows (e.g. reviews, saved looks) without duplicating working features.

## User flow

1. Land on the redesigned homepage → browse campaign hero, moodboard categories and trending inspiration.
2. Open a moodboard category or tap an inspiration pin → reach filtered shop or a product page.
3. Open the Colour Studio → pick a skin shade + undertone → the whole site re-themes live; preference persists.
4. Browse the shop → open a product → choose size/colour → add to bag.
5. Open Outfit Studio → build a flat-lay outfit → swap individual pieces → save or add purchasable tops to bag.
6. Checkout (COD) as guest or signed-in customer → order confirmed.
7. Visit My Wardrobe → revisit saved outfits, boards, wishlist and colour preferences.

## UI/UX feel

Quiet luxury with a Pinterest sensibility: airy, feminine, editorial and image-led. Elegant serif headlines over clean sans body text; ivory/champagne/rose backgrounds that shift subtly with the customer's chosen colour theme; rich black for the wordmark and contrast; soft, purposeful motion — never busy or cheap.

## Implementation phases

**Phase 1 — MVP (built now): the visual transformation**
- New REAVIA wordmark + favicon.
- Sitewide Pinterest-luxury theme (typography, palette, spacing).
- Redesigned homepage (hero, moodboard categories, inspiration feed, shoppable products).
- Pinterest-style visual category moodboards.
- Masonry inspiration feed (save / share / shop).
- Personal Colour Studio with 20 themes + live preview + reset.
- Flat-lay Outfit Studio with individually replaceable layers.
- Improved product cards, product detail pages and My Wardrobe.
- Mobile responsiveness across the site.
- Bug fixes (including the header script error) and finishing incomplete flows.

**Phase 2 — Merchandising & depth**
- Expanded product photography/variants, more inspiration content, richer product video support, related-product and recently-viewed refinements.

**Phase 3 — Business growth**
- Payment gateway (UPI/cards/net banking via Razorpay/Cashfree) alongside existing COD, expanded admin (homepage/section/product management), coupons/marketing, and further personalisation.

## Assumptions

- This is a visual transformation of the existing site, not a rebuild: current pages, components, APIs, products, auth, cart, checkout and admin are reused and improved, not replaced. No existing data is deleted.
- "Pinterest-inspired" means image-led moodboards and a masonry feed — REAVIA's own campaign/product imagery is used; no real Pinterest integration.
- The wordmark is rendered in an elegant serif typeface as live text/SVG (no image logo file was supplied).
- Colour Studio themes adjust background, surface and accent CSS variables per shade+undertone combination (20 combos); all stay light and airy. Preference is stored locally for guests and on the account for signed-in users.
- Flat-lay outfits are composed from layered garment images; tops link to real products, other pieces remain inspiration-only and cannot be purchased.
- Payments stay COD-only in this phase; UPI/cards/net banking are deferred to Phase 3 (no merchant credentials yet).
- Work stays within the ~20 Emergent credit budget, prioritising the visual redesign and highest-impact features; anything too large is deferred and flagged before starting.

## Binding implementation rules

**Inspect before modifying.** Before any change, the full existing application (frontend, backend, database models, APIs, routes, current functionality) is inspected. The known page-header script error and other significant bugs are identified, and a concise list of proposed changes + affected files is produced. No new project is started and no working functionality is recreated.

**Preserve functionality and data.** The current React frontend, FastAPI backend, MongoDB database, APIs and components are reused. No existing collections, products, customer accounts, orders or other data are deleted, reset or restructured. Login, registration, cart, checkout, COD, order management and admin must keep working. No duplicate APIs, pages, components or features are created.

**Outfit Studio data integrity.** Each outfit is stored as individual product/layer references with selected variants and canvas positions. Replacing one layer never alters the others. Saved outfits persist across refresh and re-login. Purchasable REAVIA products are always clearly distinguished from inspiration-only items (which cannot be purchased).

**Admin & content management.** The existing admin dashboard and its permissions are preserved. Where reasonable, homepage sections, categories, inspiration content and featured products are editable via admin rather than hardcoded.

**Quality & testing.** After the redesign, all existing working features are re-tested on desktop, tablet and mobile — the full customer journey (product selection, variant availability, cart, COD checkout, order confirmation), plus console errors, API failures, broken images, navigation and responsiveness. No feature is declared complete if it is only a static mockup or placeholder.

**Credit & scope control.** Stay within ~20 Emergent credits, prioritise the highest-impact visual transformation and working MVP features, reuse code, and avoid rewrites. Any task that could consume substantial credits or need major architectural change is explained (with estimated scope) before starting. Anything that can't fit the budget is clearly identified, not silently omitted.

**Final delivery.** Provide a summary of completed changes, incomplete features and known limitations; list important files/components modified; confirm which existing features were tested and whether any regressions were found. No existing functionality is removed to make the redesign easier.
