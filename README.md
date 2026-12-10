# Skincare store (React + Vite)

    npm install
    npm run dev

## Customer accounts and orders

Customers can browse as guests. Signing in or creating an account is required to place an order and view order history. Passwords are stored as salted scrypt hashes, never as plain text; account records and orders are saved on the server in `.data/store.json`, which is excluded from Git. Keep this directory on persistent, private storage when deploying the app.

Orders are saved as store records; online payment and shipping-address collection are not configured.

## Admin access

Configure `ADMIN_USERNAME`, `ADMIN_PASSWORD_SALT`, and `ADMIN_PASSWORD_HASH` on the server using the format in `.env.example`. The admin login is available from the storefront navigation.

## Structure
    src/
      App.jsx                  page layout + category/sort/bag state
      data/products.js         products + categories (edit here)
      components/
        AnnouncementBar.jsx    dismissible notice + black perks strip
        Navbar.jsx             logo, links, search/account/bag
        PageHero.jsx           "Face Care" banner with watercolor wash
        CategoryTabs.jsx       filter tabs
        ProductToolbar.jsx     product count + sort
        ProductGrid.jsx        2-column grid
        ProductCard.jsx        image, rating, details, Add to bag pill
        ProductBottle.jsx      SVG placeholder bottles (swap for <img>)
        StarRating.jsx, Icons.jsx
      styles/                  one CSS file per component + global.css
# DioBrillo
