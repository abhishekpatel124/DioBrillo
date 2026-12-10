import { useEffect, useMemo, useRef, useState } from "react";
import { sectionCategories } from "./src/data/products.js";
import { deleteAdminProduct, saveAdminProduct } from "./src/data/adminProducts.js";
import logoIcon from "./images/logo.png";
import brandImage from "./images/brand_image.jpeg";
import "./src/styles/Admin.css";

const productSections = [
  "Skin",
  "Perfume",
  "Face",
  "Lip",
  "Hair",
];

const productSectionLabels = {
  Skin: "Skin Care",
  Perfume: "Perfumes",
  Face: "Face Care",
  Lip: "Lip Care",
  Hair: "Hair Care",
};

const getFirstCategory = (section) =>
  sectionCategories[section]?.find((category) => category.id !== "all")?.id || "";

function AdminBrandHeader({ onBack, onLogout, logoutDisabled }) {
  return (
    <header className="admin-header">
      <a className="admin-brand" href="/face" onClick={(event) => { event.preventDefault(); onBack(); }}>
        <img src={logoIcon} alt="" />
        <span>Diosbrillo</span>
      </a>
      <div className="admin-header__actions">
        {onLogout && (
          <button className="admin-back" type="button" onClick={onLogout} disabled={logoutDisabled}>
            Sign out
          </button>
        )}
        <button className="admin-back" type="button" onClick={onBack}>Back to store</button>
      </div>
    </header>
  );
}

export default function Admin({ products, storageError, onProductAdded, onProductRemoved, onBack }) {
  const [authStatus, setAuthStatus] = useState("checking");
  const [loginUsername, setLoginUsername] = useState("Dev Tyagi");
  const [loginPassword, setLoginPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [section, setSection] = useState("Face");
  const [category, setCategory] = useState(getFirstCategory("Face"));
  const [description, setDescription] = useState("");
  const [ingredients, setIngredients] = useState("");
  const [suitableFor, setSuitableFor] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const imageInputRef = useRef(null);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/session", { credentials: "same-origin" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not verify the admin session.");
        const result = await response.json();
        if (active) setAuthStatus(result.authenticated ? "authenticated" : "signed-out");
      })
      .catch((sessionError) => {
        if (active) {
          setAuthStatus("signed-out");
          setAuthError(`${sessionError.message} Make sure the development server is running.`);
        }
      });
    return () => { active = false; };
  }, []);

  const availableCategories = useMemo(
    () => (sectionCategories[section] || []).filter((item) => item.id !== "all"),
    [section]
  );

  useEffect(() => {
    if (!imageFile) {
      setPreviewUrl("");
      return undefined;
    }

    const url = URL.createObjectURL(imageFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  const handleSectionChange = (event) => {
    const nextSection = event.target.value;
    setSection(nextSection);
    setCategory(getFirstCategory(nextSection));
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    setAuthError("");
    setAuthBusy(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ username: loginUsername, password: loginPassword }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Login failed.");
      setLoginPassword("");
      setAuthStatus("authenticated");
    } catch (loginError) {
      setAuthError(loginError.message);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    setAuthError("");
    setAuthBusy(true);
    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
      });
      if (!response.ok) throw new Error("Could not end the admin session.");
      setAuthStatus("signed-out");
    } catch (logoutError) {
      setAuthError(logoutError.message);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleImageChange = (event) => {
    const file = event.target.files?.[0] || null;
    setError("");

    if (file && !file.type.startsWith("image/")) {
      setImageFile(null);
      if (imageInputRef.current) imageInputRef.current.value = "";
      setError("Choose a valid image file.");
      return;
    }
    if (file && file.size > 8 * 1024 * 1024) {
      setImageFile(null);
      if (imageInputRef.current) imageInputRef.current.value = "";
      setError("Choose an image smaller than 8 MB.");
      return;
    }
    setImageFile(file);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");

    const numericPrice = Number(price);
    if (!name.trim() || !description.trim() || !ingredients.trim() || !suitableFor.trim()) {
      setError("Complete all product details before saving.");
      return;
    }
    if (!Number.isSafeInteger(numericPrice) || numericPrice < 1) {
      setError("Enter a whole-number price greater than zero.");
      return;
    }
    if (!category || !imageFile) {
      setError("Choose a product category and upload an image.");
      return;
    }

    setSaving(true);
    try {
      const id = globalThis.crypto?.randomUUID?.() || `custom-${Date.now()}`;
      await onProductAdded({
        id,
        name: name.trim(),
        section,
        category,
        shape: section === "Perfume" ? "spray" : "jar",
        rating: 5,
        reviews: 0,
        price: numericPrice,
        award: false,
        description: description.trim(),
        ingredients: ingredients.trim(),
        for: suitableFor.trim(),
        imageFile,
      });
      setName("");
      setPrice("");
      setDescription("");
      setIngredients("");
      setSuitableFor("");
      setImageFile(null);
      if (imageInputRef.current) imageInputRef.current.value = "";
      setNotice("Product added to the catalog.");
    } catch (saveError) {
      setError(`Could not save this product: ${saveError.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (product) => {
    setError("");
    setNotice("");
    try {
      await onProductRemoved(product);
      setNotice(`${product.name} removed from the catalog.`);
    } catch (deleteError) {
      setError(`Could not remove this product: ${deleteError.message}`);
    }
  };

  if (authStatus === "checking") {
    return (
      <main className="admin-page">
        <AdminBrandHeader onBack={onBack} />
        <img className="admin-banner" src={brandImage} alt="Diosbrillo — fine fragrances for modern living" />
        <p className="admin-auth-status" role="status">Checking admin session…</p>
      </main>
    );
  }

  if (authStatus !== "authenticated") {
    return (
      <main className="admin-page">
        <AdminBrandHeader onBack={onBack} />
        <img className="admin-banner" src={brandImage} alt="Diosbrillo — fine fragrances for modern living" />
        <div className="admin-login-wrap">
          <form className="admin-form admin-login" onSubmit={handleLogin}>
            <p className="admin-eyebrow">SECURE ADMIN ACCESS</p>
            <h1>Sign in</h1>
            <p className="admin-login__intro">Sign in to manage the Diosbrillo product catalog.</p>
            <label>
              Username
              <input
                autoComplete="username"
                value={loginUsername}
                onChange={(event) => setLoginUsername(event.target.value)}
                required
              />
            </label>
            <label>
              Password
              <input
                type="password"
                autoComplete="current-password"
                value={loginPassword}
                onChange={(event) => setLoginPassword(event.target.value)}
                required
              />
            </label>
            {authError && <p className="admin-message admin-message--error" role="alert">{authError}</p>}
            <button className="admin-submit" type="submit" disabled={authBusy}>
              {authBusy ? "Signing in…" : "Sign in"}
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="admin-page">
      <AdminBrandHeader onBack={onBack} onLogout={handleLogout} logoutDisabled={authBusy} />

      <img className="admin-banner" src={brandImage} alt="Diosbrillo — fine fragrances for modern living" />

      <div className="admin-content">
        <div className="admin-heading">
          <div>
            <p className="admin-eyebrow">STORE MANAGEMENT</p>
            <h1>Product admin</h1>
            <p>Add products, set their rupee prices, upload an image, and choose where they appear.</p>
          </div>
          <span className="admin-count">{products.length} custom {products.length === 1 ? "product" : "products"}</span>
        </div>
        {authError && <p className="admin-message admin-message--error" role="alert">{authError}</p>}
        <p className="admin-demo-notice">
          Product uploads are stored in this browser only and are not synchronized to other devices.
        </p>

        <div className="admin-layout">
          <form className="admin-form" onSubmit={handleSubmit}>
            <h2>Add a product</h2>
            <label>
              Product name
              <input value={name} onChange={(event) => setName(event.target.value)} maxLength={90} required />
            </label>

            <div className="admin-form__row">
              <label>
                Price (₹)
                <input
                  type="number"
                  min="1"
                  step="1"
                  inputMode="numeric"
                  value={price}
                  onChange={(event) => setPrice(event.target.value)}
                  required
                />
              </label>
              <label>
                Store section
                <select value={section} onChange={handleSectionChange}>
                  {productSections.map((item) => (
                    <option key={item} value={item}>{productSectionLabels[item]}</option>
                  ))}
                </select>
              </label>
            </div>

            <label>
              Category
              <select value={category} onChange={(event) => setCategory(event.target.value)} required>
                {availableCategories.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
              </select>
            </label>

            <label>
              Description
              <textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength={240} rows={3} required />
            </label>
            <label>
              Ingredients or materials
              <input value={ingredients} onChange={(event) => setIngredients(event.target.value)} maxLength={160} required />
            </label>
            <label>
              Especially for
              <input value={suitableFor} onChange={(event) => setSuitableFor(event.target.value)} maxLength={100} required />
            </label>
            <label className="admin-upload">
              Product image
              <input ref={imageInputRef} type="file" accept="image/*" onChange={handleImageChange} required />
              <span>Image files up to 8 MB.</span>
            </label>

            {previewUrl && imageFile && (
              <div className="admin-preview">
                <img src={previewUrl} alt="Selected product preview" />
                <span>{imageFile.name}</span>
                <button
                  type="button"
                  onClick={() => {
                    setImageFile(null);
                    if (imageInputRef.current) imageInputRef.current.value = "";
                  }}
                >
                  Remove image
                </button>
              </div>
            )}

            {error && <p className="admin-message admin-message--error" role="alert">{error}</p>}
            {storageError && <p className="admin-message admin-message--error" role="alert">Product storage is unavailable: {storageError}</p>}
            {notice && <p className="admin-message admin-message--success" role="status">{notice}</p>}
            <button className="admin-submit" type="submit" disabled={saving}>
              {saving ? "Saving product…" : "Add product"}
            </button>
          </form>

          <section className="admin-products" aria-labelledby="admin-products-title">
            <div className="admin-products__heading">
              <h2 id="admin-products-title">Your uploaded products</h2>
              <p>New products appear in their selected store section.</p>
            </div>
            {products.length === 0 ? (
              <div className="admin-empty">Your uploaded products will appear here.</div>
            ) : (
              <div className="admin-products__list">
                {products.map((product) => (
                  <article className="admin-product" key={product.id}>
                    <img src={product.imageUrl} alt={product.name} />
                    <div className="admin-product__info">
                      <strong>{product.name}</strong>
                      <span>₹{product.price.toLocaleString("en-IN")} · {product.section}</span>
                      <small>
                        {sectionCategories[product.section]?.find((item) => item.id === product.category)?.label || product.category}
                      </small>
                    </div>
                    <button type="button" aria-label={`Remove ${product.name}`} onClick={() => handleDelete(product)}>
                      Remove
                    </button>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}