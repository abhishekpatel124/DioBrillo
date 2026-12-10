import ProductBottle from "./ProductBottle.jsx";
import StarRating from "./StarRating.jsx";
import "../styles/ProductCard.css";

export default function ProductCard({ product, onAdd, onView }) {
  const { name, shape, rating, reviews, description, ingredients, price, award } = product;

  return (
    <article className="card">
      <button className="card__media" type="button" onClick={() => onView?.(product)} aria-label={`View ${name}`}>
        {award && <span className="card__award" title="Award winner">Award<br />winner</span>}
        {product.imageUrl ? (
          <img className="card__photo" src={product.imageUrl} alt={name} />
        ) : (
          <ProductBottle shape={shape} label={name} />
        )}
      </button>

      <div className="card__body">
        <h2 className="card__title">
          <button className="card__title-button" type="button" onClick={() => onView?.(product)}>
            {name}
          </button>
        </h2>
        <StarRating value={rating} count={reviews} />
        <p className="card__desc">{description}</p>
        <p className="card__meta"><strong>Star ingredients:</strong> {ingredients}.</p>
        <p className="card__meta"><strong>Especially for:</strong> {product.for}</p>
        <button className="card__details" type="button" onClick={() => onView?.(product)}>
          View details
        </button>

        <button className="card__btn" onClick={() => onAdd(product)}>
          <span>Add to bag</span>
          <span>₹{price.toLocaleString("en-IN")}</span>
        </button>
      </div>
    </article>
  );
}
