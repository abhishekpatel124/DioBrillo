# Diosbrillo Store Change Log

This log records the website changes implemented in this project and the files affected at each step. The current behavior and architecture are described in [plan.md](./plan.md). Entries are ordered from earlier to later implementation work.

## 1. Functional section navigation and catalog sections

**Change:** Replaced placeholder navigation behavior with interactive section selection. Added catalog sections for Hair & Body, Ointments, Accessories, Collections, and Winter picks, in addition to the existing Face catalog. Added associated example products and section-specific category tabs. Search, account, and shopping-bag header buttons were wired to panels.

**Files changed:**

- `src/App.jsx` — section/category selection and panel state.
- `src/components/Navbar.jsx` — section navigation and header action callbacks.
- `src/data/products.js` — section categories and product records.
- `src/styles/Navbar.css` — navigation selected-state styling.
- `src/styles/global.css` — shared panel styling.

**Verification:** Production build passed.

## 2. Interactive “See all” product carousel

**Change:** Added a carousel for “See all” views, keeping category-filtered results in a product grid. The carousel shows three cards on wide screens, supports automatic movement when there are more than three products, previous/next and pause/play buttons, horizontal scrolling, keyboard arrow navigation, and pauses on hover/focus. Reduced-motion preferences disable autoplay.

**Files changed:**

- `src/components/ProductCarousel.jsx` — carousel behavior and controls.
- `src/styles/ProductCarousel.css` — responsive carousel layout and controls.
- `src/App.jsx` — use carousel for “See all”.

**Verification:** Production build passed; browser confirmed the carousel controls and cards render.

## 3. Product details, INR pricing, cart, and checkout demo

**Change:** Product image buttons open a product details panel. Add-to-bag now tracks item quantities, and the bag panel shows item names, unit prices, quantity controls, remove actions, subtotal, delivery, and total. Delivery is ₹40 for a non-empty subtotal below ₹999 and free at ₹999 or above. Added checkout summary and a client-side order confirmation flow. Product prices and delivery messaging were changed from GBP to INR.

**Files changed:**

- `src/App.jsx` — cart calculations, quantity and removal handlers, product details, cart, checkout, and confirmation panels.
- `src/components/ProductCard.jsx` — product details action and rupee display.
- `src/components/ProductGrid.jsx` — pass product detail callback into cards.
- `src/components/ProductCarousel.jsx` — pass product detail callback into cards.
- `src/styles/ProductCard.css` — interactive media button layout.
- `src/styles/global.css` — cart and checkout panel layout.
- `src/data/products.js` — INR prices for the catalog.

**Limitations:** Cart state is in-memory only. Checkout does not connect to shipping, payment, stock management, or an order API.

**Verification:** Production build passed. Browser checks confirmed adding/removing items and the ₹599 subtotal + ₹40 delivery = ₹639 case.

## 4. Diosbrillo identity and logo icon

**Change:** Saved the supplied logo icon in `images/logo.png`, displayed it in the navbar beside the Diosbrillo brand name, and changed remaining visible Aurelle references and the document title to Diosbrillo.

**Files changed:**

- `images/logo.png` — supplied logo asset.
- `src/components/Navbar.jsx` — image and Diosbrillo brand name.
- `src/styles/Navbar.css` — logo layout.
- `src/App.jsx` — brand references in page and panels.
- `index.html` — initial document title.

**Verification:** Production build passed and a search found no remaining Aurelle references in source or the document shell.

## 5. Brand banner image

**Change:** Added the supplied Diosbrillo brand artwork as a responsive banner above the page title. Imported the banner and logo assets through Vite so both are included in production output.

**Files changed:**

- `images/brand_image.jpeg` — supplied brand image.
- `src/components/PageHero.jsx` — render the banner with descriptive alt text.
- `src/styles/PageHero.css` — responsive banner presentation.
- `src/components/Navbar.jsx` — bundle logo icon via import.

**Verification:** Production build emitted both image assets.

## 6. Real section routes

**Change:** Replaced placeholder/hash navigation with direct paths for Discover, Face, Hair & Body, Ointments, Accessories, Collections, Perfume, and Winter picks. Added pathname-to-section resolution, History API navigation, browser Back/Forward support, root-path normalization to `/face`, and dynamic page titles. Main navigation items are anchors with usable `href` values.

**Files changed:**

- `src/App.jsx` — route table, direct route initialization, history handling, and page titles.
- `src/components/Navbar.jsx` — real section links and client-side navigation.

**Verification:** Production build passed; direct load of `/hair-body` showed the correct section, and source search found no hash-only navigation.

## 7. Perfume and Therapeutic Perfume categories

**Change:** Added the `/perfume` section, with “See all”, “Therapeutic Perfume”, and “Perfume” categories. Added two example products for each category. Product cards, category filtering, details, and cart behavior use the existing shared product flow.

**Files changed:**

- `src/components/Navbar.jsx` — Perfume navigation link.
- `src/App.jsx` — Perfume route.
- `src/data/products.js` — category tabs and four perfume product records.

**Verification:** Production build passed; direct browser load of `/perfume` showed four products and both category tabs. Selecting “Therapeutic Perfume” filtered to its two matching products.

## 8. Perfume tab and featured product ordering

**Change:** Changed category order to “See all”, “Therapeutic Perfume”, then “Perfume”. The default “See all” featured order now places therapeutic perfumes before regular perfumes; other selected sort modes continue to use their selected sorting.

**Files changed:**

- `src/data/products.js` — perfume tab order.
- `src/App.jsx` — default featured ordering for Perfume.

**Verification:** Production build passed; browser confirmed the category order and therapeutic products first in “See all”.

## 9. Project workflow documentation

**Change:** Added the project overview, visitor workflow, routes, product and cart behavior, code layout, libraries, development commands, limitations, and future implementation plan.

**File changed:**

- `plan.md`

## Libraries and commands

The project uses React, React DOM, Vite, and `@vitejs/plugin-react`, with native browser APIs and CSS for routing, interactions, and presentation. No new dependencies were installed during the recorded changes. See [plan.md](./plan.md) for package versions and full workflow details.

- `npm run dev` — start local development.
- `npm run build` — build production assets. This command passed after the major implementation milestones above.
- `npm run preview` — preview the production build.

## 10. Separate Skin section and interactive product cards

**Change:** Added a dedicated Skin navigation route at `/skin`. It has its own skincare category tabs and uses the existing Face skincare catalog. Product names and product images now open the product detail panel, with a visible “View details” action on each card. Cards provide hover and keyboard-focus feedback by lifting slightly, gaining a shadow, and scaling the product illustration; reduced-motion preferences disable the card transitions.

**Files changed:**

- `src/components/Navbar.jsx` — Skin route link.
- `src/App.jsx` — Skin route mapping, product selection, and Skin Care heading.
- `src/data/products.js` — Skin category tabs.
- `src/components/CategoryTabs.jsx` — customizable accessible tab-list label.
- `src/components/ProductCard.jsx` — clickable product title and details control.
- `src/styles/ProductCard.css` — hover/focus and reduced-motion behavior.
- `plan.md` — current route and card behavior documentation.

**Verification:** Production build and browser check of the `/skin` route and product-card actions.

## 11. Admin product manager and local catalog uploads

**Change:** Added a dedicated Admin dashboard at `/store-admin`, linked from the store footer. The form accepts a product name, whole-number INR price, store section and category, description, ingredients/materials, intended use, and image upload (up to 8 MB) with preview. New products appear in the selected store section and can be removed from the admin list. Product metadata and image blobs persist in this browser using IndexedDB. The dashboard uses the Diosbrillo icon and brand banner and provides success/error feedback.

**Files changed:**

- `Admin.jsx` — admin dashboard, validation, upload preview, product form, and uploaded product list.
- `src/data/adminProducts.js` — IndexedDB create/read/save/delete operations.
- `src/App.jsx` — `/store-admin` route, persisted custom catalog integration, footer link, and product image rendering in details.
- `src/components/ProductCard.jsx` — use uploaded product photos when present.
- `src/styles/Admin.css` — responsive admin layout and form styling.
- `src/styles/ProductCard.css` — uploaded photo styling.
- `src/styles/global.css` — storefront admin-dashboard link.
- `plan.md` — current admin workflow and persistence notes.

**Limitations:** This is a browser-local demo with no authentication, backend, or cross-device synchronization. It should not be used as a production admin system without server-side access control and a shared product/image service.

**Verification:** `npm run build` passed. Browser testing uploaded a product image, saved a product under the Perfume section/category, confirmed it persisted after reload and appeared in the matching storefront category, then removed it successfully. The test exposed and led to a fix for a stale image-preview state after the form resets.

## 12. Server-checked admin sign-in

**Change:** Added a sign-in gate to `/store-admin` using credentials configured only on the server. Password verification uses Node's scrypt and a constant-time hash comparison; successful sign-in creates an HttpOnly, SameSite session cookie with an eight-hour lifetime. Failed sign-ins are rate-limited per client address. Added auth middleware to Vite development/preview and a Node production static server with SPA fallback and auth endpoints. Added `.env.example`, ignored environment files, and an `npm start` command. The supplied admin username and a scrypt hash/salt are configured in the ignored local `.env.local`; the plaintext password is not stored in source or sent to the browser.

**Files changed:**

- `Admin.jsx` — session check, sign-in form, and sign-out action.
- `src/server/adminAuth.js` — credential verification, session cookie, logout, and login rate limiting.
- `src/server/index.js` — production static hosting, SPA fallback, and auth API.
- `vite.config.js` — load server-only environment values and install auth middleware.
- `package.json` — add `npm start`.
- `.gitignore` and `.env.example` — ignore secrets and document required configuration.
- `plan.md` — document the admin authentication workflow, server commands, and deployment limits.

**Limitations:** Sessions and rate limits are in-memory and are not shared across server processes. Admin product records and images remain in browser-local IndexedDB. Production use requires HTTPS, secure cookie configuration, shared/durable session and rate-limit storage for multiple instances, and a shared catalog backend.

**Verification:** `npm run build` passed. Automated HTTP checks against both Vite and the production-style Node server verified signed-out state, rejected invalid credentials, accepted configured credentials, session persistence across requests, logout invalidation, and SPA route fallback.