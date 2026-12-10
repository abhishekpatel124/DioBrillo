# Diosbrillo Store: Website Workflow and Project Plan

## Project overview

Diosbrillo is a responsive, single-page fragrance and personal-care storefront built with React and Vite. It presents product collections, lets visitors filter and sort products, and provides a client-side shopping-bag and checkout demonstration. The server handles static production delivery and admin sign-in; catalog data, uploaded admin products, and checkout are still demonstrations without a shared product database or payment service.

## Main visitor workflow

1. **Open the storefront**
   - `/` is normalized to `/face`.
   - The initial storefront includes an announcement banner, brand navigation, a Diosbrillo brand image, and the current section's title and products.
2. **Choose a section**
   - Navigation links use real paths rather than hash-only links:

     | Section | URL |
     | --- | --- |
     | Discover | `/discover` |
     | Face | `/face` |
     | Skin | `/skin` |
     | Hair & Body | `/hair-body` |
     | Ointments | `/ointments` |
     | Accessories | `/accessories` |
     | Collections | `/collections` |
     | Perfume | `/perfume` |
     | Winter picks | `/winter-picks` |
     | Admin dashboard | `/store-admin` |

   - The app maps the current pathname to the selected section. Navigation updates the URL with the History API; `popstate` handles browser Back and Forward. Direct links work when the host serves the app entry point for these paths.
   - Changing sections resets the selected category to “See all”.
3. **Browse and refine products**
   - Category tabs filter the active section's product list.
   - The toolbar shows the current result count and supports featured, ascending-price, descending-price, and top-rated sorting.
   - Search opens a side panel and filters the current product results as the visitor types.
   - The Perfume section has “See all”, “Therapeutic Perfume”, and “Perfume” categories. In its default “See all” ordering, therapeutic perfumes appear before regular perfumes.
4. **Inspect or add a product**
   - Product cards show product artwork, award status when applicable, rating, description, ingredients, intended use, and price in Indian rupees. Hover/focus lifts the card, adds a shadow, and gently scales the product illustration.
   - Selecting the product image, product name, or “View details” opens its details panel. “Add to bag” adds the item to the bag; adding the same product again increases its quantity.
5. **Use the shopping bag**
   - The bag icon displays the total item quantity.
   - The bag panel lists product names, unit prices, and quantities. Visitors can increase or decrease quantities, or remove a product.
   - Subtotal is the sum of each item's price multiplied by its quantity.
   - Delivery costs ₹40 when the subtotal is greater than ₹0 and less than ₹999. Delivery is free for subtotals of ₹999 or more.
   - The total is subtotal plus delivery. A prompt indicates how much more is needed to qualify for free delivery.
6. **Checkout demonstration**
   - “Proceed to checkout” opens an order summary.
   - “Place order” clears the current bag and displays a confirmation message.
   - This is a frontend demonstration only; it does not collect shipping or payment details or create a real order.
7. **Manage products**
   - Open the Admin dashboard from the store footer or `/store-admin`.
   - Sign in at `/store-admin` using the server-configured admin username and password. The password is stored as a scrypt hash and salt in the ignored local `.env.local` file, not in the browser bundle or tracked source.
   - Enter a product name, whole-number INR price, store section, category, description, ingredients/materials, intended use, and an image (up to 8 MB).
   - The image preview appears before saving. On save, the product and image are written to this browser's IndexedDB and added to the selected store section.
   - Uploaded products appear in the storefront immediately and remain in this browser after refresh. The admin list allows removal.
   - Sign out to invalidate the server session. Sessions are held in server memory for up to eight hours; repeated failed logins are temporarily rate-limited.
   - Product uploads remain browser-local and do not synchronize across devices. The admin sign-in protects the dashboard UI but does not provide shared catalog storage or a production-grade identity service.

## Page and product behavior

- **Discover** displays products across sections and offers high-level category filters.
- **Skin** is a separate route and navigation section that reuses the Face skincare products with dedicated skincare category tabs.
- Other main sections display products assigned to that section in the product data.
- “See all” uses the interactive product carousel. It displays up to three cards at a time on wide screens, advances automatically when there are more than three products, and includes previous, next, pause, and play controls. It also supports horizontal touch/scroll interaction, keyboard arrow navigation, and pauses on hover or focus. Reduced-motion preferences disable automatic movement.
- Selecting a specific category displays a regular product grid instead of the carousel.
- Empty filtered results show a message suggesting that the visitor try another category.
- Search, account, product, bag, checkout, and confirmation interfaces are panels layered over the page. Account sign-in is currently a placeholder, not a connected authentication flow.
- The Admin dashboard uses server-checked sign-in, then stores new product metadata and image blobs in browser IndexedDB.
- The announcement notice can be dismissed for the current page session.
- Cart contents and selected filters currently live in React state; they are not saved across reloads.

## Product data

`src/data/products.js` is the catalog source of truth. It exports:

- `products`: product records with an ID, name, section, category, bottle illustration shape, rating, review count, INR price, award flag, description, ingredients, and intended use.
- `sectionCategories`: the category-tab definitions keyed by section.

Adding a catalog item means adding a product record with a unique ID and a section/category pair that corresponds to the desired navigation and tab setup. Product cards, filters, sorting, search, carousel, and cart use this shared data.

## Code layout

- `index.html` — document shell and browser title.
- `src/main.jsx` — mounts the React application and global stylesheet.
- `src/App.jsx` — route mapping, product filtering/sorting, app state, cart calculations, and side-panel workflows.
- `Admin.jsx` — product management UI at `/store-admin`.
- `src/server/adminAuth.js` — Vite middleware and server-side credential/session handling for admin sign-in.
- `src/server/index.js` — Node static server with SPA fallback and the admin authentication API.
- `.env.example` — placeholder configuration reference; copy values into ignored `.env.local` for local use.
- `src/data/products.js` — static product catalog and section category definitions.
- `src/data/adminProducts.js` — IndexedDB access for uploaded product metadata and image blobs.
- `src/components/` — navigation, announcement, hero, category tabs, toolbar, product cards, product grid/carousel, rating, icons, and bottle illustrations.
- `src/styles/` — global styles and component stylesheets.
- `images/logo.png` and `images/brand_image.jpeg` — provided Diosbrillo brand assets imported into the Vite build.
- `dist/` — generated production output; rebuild it rather than editing it by hand.

## Libraries and tooling

| Package/tool | Use |
| --- | --- |
| React (`^18.3.1`) | UI components, state, memoized filtering, and effects. |
| React DOM (`^18.3.1`) | Mounts the React app in the browser. |
| Vite (`^5.4.0`) | Development server and production bundler. |
| `@vitejs/plugin-react` (`^4.3.1`) | React/JSX support in Vite. |
| Node.js built-ins | Production HTTP/static server, environment configuration, scrypt password verification, and session tokens. |
| Native browser APIs | History API routing, popstate events, timers, scrolling, media queries, DOM title updates, object URLs, and IndexedDB product persistence. |
| CSS | Responsive layout, carousel, product cards, panels, and visual design. |

There is no React Router, component/UI framework, global-state package, CSS framework, or backend client in the current dependency list.

## Development commands

- `npm run dev` — start the Vite development server.
- `npm run build` — create the production bundle in `dist/`.
- `npm run preview` — preview the production build locally.
- `npm start` — serve the built app and admin auth API (run `npm run build` first).

For local admin sign-in, keep the configured username, scrypt salt, and password hash in `.env.local`; `.env.example` documents the required variable names. Do not put the password in Vite `VITE_*` variables or client-side source. Set `ADMIN_COOKIE_SECURE=true` behind HTTPS in deployment. The standalone server uses in-memory sessions and rate-limit state, so production deployments with multiple instances need shared session/rate-limit storage and a durable catalog service.

For production hosting, configure the web server to return `index.html` for the section paths (SPA fallback); otherwise direct visits or reloads of paths such as `/perfume` may return a host-level 404.

## Future implementation plan

1. Connect the product catalog to a backend or content-management system.
2. Persist carts and customer preferences, and implement account authentication.
3. Replace the simulated checkout with shipping, tax, inventory, and payment-provider workflows.
4. Add automated coverage for route resolution, product filtering, price sorting, carousel interaction, and delivery-threshold calculations.
5. Configure and verify SPA path fallback in the deployment environment.