import { useEffect, useMemo, useState } from "react";
import AnnouncementBar from "./components/AnnouncementBar.jsx";
import Navbar from "./components/Navbar.jsx";
import PageHero from "./components/PageHero.jsx";
import CategoryTabs from "./components/CategoryTabs.jsx";
import ProductToolbar from "./components/ProductToolbar.jsx";
import ProductGrid from "./components/ProductGrid.jsx";
import ProductCarousel from "./components/ProductCarousel.jsx";
import Admin from "../Admin.jsx";
import { products, sectionCategories } from "./data/products.js";
import { deleteAdminProduct, getAdminProducts, saveAdminProduct } from "./data/adminProducts.js";
import {
  getCurrentUser,
  getOrders,
  placeOrder as saveOrder,
  registerAccount,
  signIn,
  signOut,
} from "./data/account.js";

const sorters = {
  featured: () => 0,
  "price-asc": (a, b) => a.price - b.price,
  "price-desc": (a, b) => b.price - a.price,
  rating: (a, b) => b.rating - a.rating,
};

const sectionPaths = {
  Discover: "/discover",
  Face: "/face",
  Skin: "/skin",
  Lip: "/lip",
  Hair: "/hair",
  "Hair & Body": "/hair-body",
  Ointments: "/ointments",
  Accessories: "/accessories",
  Collections: "/collections",
  Perfume: "/perfume",
  "Winter picks": "/winter-picks",
  Admin: "/store-admin",
};

const getSectionFromPath = (pathname) =>
  Object.entries(sectionPaths).find(([, path]) => path === pathname)?.[0] ?? "Face";

export default function App() {
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState("featured");
  const [cart, setCart] = useState([]);
  const [activeSection, setActiveSection] = useState(() => getSectionFromPath(window.location.pathname));
  const [panel, setPanel] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [customProducts, setCustomProducts] = useState([]);
  const [catalogError, setCatalogError] = useState("");
  const [currentUser, setCurrentUser] = useState(null);
  const [accountMode, setAccountMode] = useState("sign-in");
  const [accountName, setAccountName] = useState("");
  const [accountEmail, setAccountEmail] = useState("");
  const [accountPassword, setAccountPassword] = useState("");
  const [accountError, setAccountError] = useState("");
  const [accountBusy, setAccountBusy] = useState(false);
  const [orders, setOrders] = useState([]);
  const [ordersError, setOrdersError] = useState("");
  const [pendingCheckout, setPendingCheckout] = useState(false);
  const [orderBusy, setOrderBusy] = useState(false);

  const bagCount = cart.reduce((count, item) => count + item.quantity, 0);
  const subtotal = cart.reduce((total, item) => total + item.product.price * item.quantity, 0);
  const deliveryCharge = subtotal > 0 && subtotal < 999 ? 40 : 0;
  const grandTotal = subtotal + deliveryCharge;

  const addToCart = (product) => {
    setCart((current) => {
      const existing = current.find((item) => item.product.id === product.id);
      if (existing) {
        return current.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...current, { product, quantity: 1 }];
    });
  };

  const changeQuantity = (productId, change) => {
    setCart((current) =>
      current
        .map((item) =>
          item.product.id === productId
            ? { ...item, quantity: item.quantity + change }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeFromCart = (productId) => {
    setCart((current) => current.filter((item) => item.product.id !== productId));
  };

  useEffect(() => {
    const handlePopState = () => {
      setActiveSection(getSectionFromPath(window.location.pathname));
      setCategory("all");
    };

    if (!Object.values(sectionPaths).includes(window.location.pathname)) {
      window.history.replaceState(null, "", sectionPaths[activeSection]);
    }

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    let active = true;
    getAdminProducts()
      .then((savedProducts) => {
        if (active) setCustomProducts(savedProducts);
      })
      .catch((error) => {
        if (active) setCatalogError(error.message);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    getCurrentUser()
      .then(({ user }) => {
        if (active) setCurrentUser(user);
      })
      .catch(() => {
        if (active) setCurrentUser(null);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (panel?.type !== "account" || !currentUser) return undefined;
    let active = true;
    setOrdersError("");
    getOrders()
      .then(({ orders: savedOrders }) => {
        if (active) setOrders(savedOrders);
      })
      .catch((error) => {
        if (active) setOrdersError(error.message);
      });
    return () => {
      active = false;
    };
  }, [panel?.type, currentUser]);

  const catalogProducts = useMemo(() => [...products, ...customProducts], [customProducts]);

  const visible = useMemo(() => {
    let sectionProducts =
      activeSection === "Discover"
        ? catalogProducts
        : activeSection === "Skin"
          ? catalogProducts.filter((product) => product.section === "Skin")
          : activeSection === "Hair"
            ? catalogProducts.filter((product) => product.section === "Hair" || product.section === "Hair & Body")
        : catalogProducts.filter((product) => product.section === activeSection);

    if (activeSection === "Discover" && category === "face") {
      sectionProducts = catalogProducts.filter((product) => product.section === "Face" || product.section === "Skin");
    } else if (activeSection === "Discover" && (category === "body" || category === "oint")) {
      sectionProducts = catalogProducts.filter((product) => product.category === category);
    }

    let list =
      category === "all" || activeSection === "Discover"
        ? sectionProducts
        : sectionProducts.filter((product) => product.category === category);
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      list = list.filter((product) =>
        `${product.name} ${product.description} ${product.ingredients} ${product.for}`
          .toLowerCase()
          .includes(query)
      );
    }
    return [...list].sort((a, b) => {
      if (activeSection === "Perfume" && category === "all" && sort === "featured") {
        const categoryOrder = { perfume: 0, "therapeutic-perfume": 1 };
        return (categoryOrder[a.category] ?? 2) - (categoryOrder[b.category] ?? 2);
      }
      return sorters[sort](a, b);
    });
  }, [activeSection, category, sort, searchQuery, catalogProducts]);

  const handleSectionChange = (section, path = sectionPaths[section]) => {
    if (window.location.pathname !== path) {
      window.history.pushState(null, "", path);
    }
    setActiveSection(section);
    setCategory("all");
  };

  const handleAccountSubmit = async (event) => {
    event.preventDefault();
    setAccountError("");
    setAccountBusy(true);
    try {
      const result = accountMode === "register"
        ? await registerAccount(accountName, accountEmail, accountPassword)
        : await signIn(accountEmail, accountPassword);
      setCurrentUser(result.user);
      setAccountPassword("");
      setAccountName("");
      if (pendingCheckout) {
        setPendingCheckout(false);
        setPanel({ type: "checkout", subtotal, deliveryCharge, grandTotal });
      }
    } catch (error) {
      setAccountError(error.message);
    } finally {
      setAccountBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAccountError("");
    setAccountBusy(true);
    try {
      await signOut();
      setCurrentUser(null);
      setOrders([]);
      setAccountPassword("");
      setAccountMode("sign-in");
    } catch (error) {
      setAccountError(error.message);
    } finally {
      setAccountBusy(false);
    }
  };

  const handlePlaceOrder = async () => {
    if (!currentUser) {
      setPendingCheckout(true);
      setAccountMode("sign-in");
      setAccountError("");
      setPanel({ type: "account" });
      return;
    }
    setOrderBusy(true);
    setAccountError("");
    try {
      const result = await saveOrder(cart.map(({ product, quantity }) => ({
        productId: product.id,
        name: product.name,
        price: product.price,
        quantity,
      })));
      setOrders((current) => [result.order, ...current]);
      setCart([]);
      setPanel({ type: "order-confirmed", order: result.order });
    } catch (error) {
      setAccountError(error.message);
    } finally {
      setOrderBusy(false);
    }
  };

  const title =
    activeSection === "Discover"
      ? "Discover Diosbrillo"
      : activeSection === "Face"
        ? "Face Care"
      : activeSection === "Skin"
        ? "Skin Care"
      : activeSection === "Lip"
        ? "Lip Care"
      : activeSection === "Hair"
        ? "Hair Care"
      : activeSection === "Hair & Body"
        ? "Hair & Body"
        : activeSection;

  useEffect(() => {
    document.title = activeSection === "Discover" ? "Discover | Diosbrillo" : `${title} | Diosbrillo`;
  }, [activeSection, title]);

  const categories = sectionCategories[activeSection] || sectionCategories.Discover;
  const isOverlayOpen = panel !== null;

  if (activeSection === "Admin") {
    return (
      <Admin
        products={customProducts}
        storageError={catalogError}
        onProductAdded={async (product) => {
          const savedProduct = await saveAdminProduct(product);
          setCustomProducts((current) => [...current, savedProduct]);
          setCatalogError("");
          return savedProduct;
        }}
        onProductRemoved={async (product) => {
          await deleteAdminProduct(product.id);
          setCustomProducts((current) => current.filter((item) => item.id !== product.id));
          URL.revokeObjectURL(product.imageUrl);
        }}
        onBack={() => handleSectionChange("Face", sectionPaths.Face)}
      />
    );
  }

  return (
    <>
      <AnnouncementBar
        message="Bank Holiday closure – orders will be processed on our return on Tuesday 12th"
        perks="100% Organic Certified  |  Free delivery over ₹999"
      />
      <Navbar
        bagCount={bagCount}
        activeSection={activeSection}
        onSectionChange={handleSectionChange}
        onSearch={() => setPanel({ type: "search" })}
        onAccount={() => setPanel({ type: "account" })}
        onBag={() => setPanel({ type: "bag" })}
        onAdmin={() => handleSectionChange("Admin", sectionPaths.Admin)}
      />
      <main>
        <PageHero title={title}>
          <CategoryTabs
            categories={categories}
            active={category}
            onChange={setCategory}
            label={`${activeSection} categories`}
          />
        </PageHero>
        <section className="container">
          <ProductToolbar count={visible.length} sort={sort} onSortChange={setSort} />
          {category === "all" ? (
            <ProductCarousel
              products={visible}
              onAdd={addToCart}
              onView={(product) => setPanel({ type: "product", product })}
            />
          ) : (
            <ProductGrid
              products={visible}
              onAdd={addToCart}
              onView={(product) => setPanel({ type: "product", product })}
            />
          )}
        </section>
      </main>
      <footer className="store-footer">
        <div className="container">
          <a
            href={sectionPaths.Admin}
            onClick={(event) => {
              event.preventDefault();
              handleSectionChange("Admin", sectionPaths.Admin);
            }}
          >
            Admin dashboard
          </a>
        </div>
      </footer>
      {isOverlayOpen && (
        <div className="overlay" role="presentation" onMouseDown={() => setPanel(null)}>
          <aside
            className="panel"
            role="dialog"
            aria-modal="true"
            aria-label={panel.type === "search" ? "Search" : panel.type === "account" ? "Account" : panel.type === "product" ? "Product details" : "Shopping bag"}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <button className="panel__close" aria-label="Close" onClick={() => setPanel(null)}>×</button>
            {panel.type === "search" && (
              <>
                <h2>Search Diosbrillo</h2>
                <input
                  className="panel__search"
                  type="search"
                  placeholder="Search products"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  autoFocus
                />
                {searchQuery && <p className="panel__result">{visible.length} matching products</p>}
              </>
            )}
            {panel.type === "account" && (
              <>
                <h2>My account</h2>
                {currentUser ? (
                  <>
                    <p className="account__welcome">Signed in as <strong>{currentUser.name}</strong><br />{currentUser.email}</p>
                    <div className="orders">
                      <h3>Your orders</h3>
                      {ordersError && <p className="account__error" role="alert">{ordersError}</p>}
                      {orders.length === 0 ? (
                        <p>Your placed orders will appear here.</p>
                      ) : (
                        <div className="orders__list">
                          {orders.map((order) => (
                            <article className="orders__item" key={order.id}>
                              <div className="orders__heading">
                                <strong>Order {order.id.slice(0, 8).toUpperCase()}</strong>
                                <span>₹{order.total.toLocaleString("en-IN")}</span>
                              </div>
                              <small>{new Date(order.createdAt).toLocaleDateString("en-IN")}</small>
                              <ul>
                                {order.items.map((item, index) => (
                                  <li key={`${order.id}-${index}`}>{item.name} × {item.quantity}</li>
                                ))}
                              </ul>
                            </article>
                          ))}
                        </div>
                      )}
                    </div>
                    {accountError && <p className="account__error" role="alert">{accountError}</p>}
                    <button className="panel__action" disabled={accountBusy} onClick={handleSignOut}>
                      {accountBusy ? "Signing out…" : "Sign out"}
                    </button>
                  </>
                ) : (
                  <>
                    <p>Browse and add products as a guest. Sign in or create an account to place and review your orders.</p>
                    <form className="account-form" onSubmit={handleAccountSubmit}>
                      {accountMode === "register" && (
                        <label>
                          Name
                          <input autoComplete="name" value={accountName} onChange={(event) => setAccountName(event.target.value)} maxLength={80} required />
                        </label>
                      )}
                      <label>
                        Email
                        <input type="email" autoComplete="email" value={accountEmail} onChange={(event) => setAccountEmail(event.target.value)} required />
                      </label>
                      <label>
                        Password
                        <input
                          type="password"
                          autoComplete={accountMode === "register" ? "new-password" : "current-password"}
                          minLength={accountMode === "register" ? 10 : undefined}
                          value={accountPassword}
                          onChange={(event) => setAccountPassword(event.target.value)}
                          required
                        />
                        {accountMode === "register" && <small>Use at least 10 characters.</small>}
                      </label>
                      {accountError && <p className="account__error" role="alert">{accountError}</p>}
                      <button className="panel__action" type="submit" disabled={accountBusy}>
                        {accountBusy ? "Please wait…" : accountMode === "register" ? "Create account" : "Sign in"}
                      </button>
                    </form>
                    <button
                      className="account__switch"
                      type="button"
                      onClick={() => {
                        setAccountMode(accountMode === "register" ? "sign-in" : "register");
                        setAccountError("");
                      }}
                    >
                      {accountMode === "register" ? "Already have an account? Sign in" : "New here? Create an account"}
                    </button>
                  </>
                )}
              </>
            )}
            {panel.type === "product" && (
              <>
                {panel.product.imageUrl && (
                  <img className="panel__product-image" src={panel.product.imageUrl} alt={panel.product.name} />
                )}
                <h2>{panel.product.name}</h2>
                <p>{panel.product.description}</p>
                <p className="panel__detail"><strong>Star ingredients:</strong> {panel.product.ingredients}</p>
                <p className="panel__detail"><strong>Especially for:</strong> {panel.product.for}</p>
                <button className="panel__action" onClick={() => addToCart(panel.product)}>
                  Add to bag · ₹{panel.product.price.toLocaleString("en-IN")}
                </button>
              </>
            )}
            {panel.type === "checkout" && (
              <>
                <h2>Checkout</h2>
                <p>Your order is ready to place.</p>
                <div className="checkout__summary">
                  <div><span>Subtotal</span><strong>₹{panel.subtotal.toLocaleString("en-IN")}</strong></div>
                  <div><span>Delivery</span><strong>{panel.deliveryCharge === 0 ? "Free" : `₹${panel.deliveryCharge}`}</strong></div>
                  <div className="cart__total"><span>Total</span><strong>₹{panel.grandTotal.toLocaleString("en-IN")}</strong></div>
                </div>
                <button
                  className="panel__action cart__checkout"
                  disabled={orderBusy}
                  onClick={handlePlaceOrder}
                >
                  {orderBusy ? "Placing order…" : "Place order"}
                </button>
                {accountError && <p className="account__error" role="alert">{accountError}</p>}
              </>
            )}
            {panel.type === "order-confirmed" && (
              <>
                <h2>Order confirmed</h2>
                <p>Thank you, {currentUser?.name}. Your Diosbrillo order has been saved to your account.</p>
                {panel.order && <p className="account__order-number">Order {panel.order.id.slice(0, 8).toUpperCase()}</p>}
                <button className="panel__action" onClick={() => setPanel({ type: "account" })}>View my orders</button>
                <button className="account__switch" onClick={() => setPanel(null)}>Continue shopping</button>
              </>
            )}
            {panel.type === "bag" && (
              <>
                <h2>Your bag</h2>
                {cart.length === 0 ? (
                  <p>Your bag is currently empty.</p>
                ) : (
                  <>
                    <div className="cart__items">
                      {cart.map(({ product, quantity }) => (
                        <div className="cart__item" key={product.id}>
                          <div className="cart__item-info">
                            <strong>{product.name}</strong>
                            <span>₹{product.price.toLocaleString("en-IN")} each</span>
                          </div>
                          <div className="cart__controls">
                            <button type="button" aria-label={`Decrease ${product.name}`} onClick={() => changeQuantity(product.id, -1)}>−</button>
                            <span>{quantity}</span>
                            <button type="button" aria-label={`Increase ${product.name}`} onClick={() => changeQuantity(product.id, 1)}>+</button>
                            <button className="cart__remove" type="button" aria-label={`Remove ${product.name}`} onClick={() => removeFromCart(product.id)}>Remove</button>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="cart__summary">
                      <div><span>Subtotal</span><strong>₹{subtotal.toLocaleString("en-IN")}</strong></div>
                      <div><span>Delivery</span><strong>{deliveryCharge === 0 ? "Free" : `₹${deliveryCharge}`}</strong></div>
                      {subtotal < 999 && <p>Add ₹{(999 - subtotal).toLocaleString("en-IN")} for free delivery</p>}
                      <div className="cart__total"><span>Total</span><strong>₹{grandTotal.toLocaleString("en-IN")}</strong></div>
                      <button
                        className="panel__action cart__checkout"
                        onClick={() => setPanel({ type: "checkout", subtotal, deliveryCharge, grandTotal })}
                      >
                        Proceed to checkout
                      </button>
                    </div>
                  </>
                )}
              </>
            )}
          </aside>
        </div>
      )}
    </>
  );
}
