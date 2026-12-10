import ProductCard from "./ProductCard.jsx";
import "../styles/ProductGrid.css";

export default function ProductGrid({ products, onAdd, onView }) {
  if (products.length === 0) {
    return <p className="grid-empty">No products in this category yet. Try another one.</p>;
  }
  return (
    <div className="grid">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} onAdd={onAdd} onView={onView} />
      ))}
    </div>
  );
}
