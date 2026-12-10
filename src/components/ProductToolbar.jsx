import { ChevronIcon } from "./Icons.jsx";
import "../styles/ProductToolbar.css";

export default function ProductToolbar({ count, sort, onSortChange }) {
  return (
    <div className="toolbar">
      <p className="toolbar__count">{count} Products</p>
      <label className="toolbar__sort">
        <span className="sr-only">Sort products</span>
        <select value={sort} onChange={(e) => onSortChange(e.target.value)}>
          <option value="featured">Sort</option>
          <option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option>
          <option value="rating">Top rated</option>
        </select>
        <ChevronIcon />
      </label>
    </div>
  );
}
