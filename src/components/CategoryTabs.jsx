import "../styles/CategoryTabs.css";

export default function CategoryTabs({ categories, active, onChange, label = "Product categories" }) {
  return (
    <div className="tabs" role="tablist" aria-label={label}>
      {categories.map((c) => (
        <button
          key={c.id}
          role="tab"
          aria-selected={active === c.id}
          className={`tabs__item ${active === c.id ? "is-active" : ""}`}
          onClick={() => onChange(c.id)}
        >
          {c.label}
        </button>
      ))}
    </div>
  );
}
