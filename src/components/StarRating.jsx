export default function StarRating({ value, count }) {
  return (
    <div className="stars" aria-label={`Rated ${value} out of 5 from ${count} reviews`}>
      <span aria-hidden="true">
        {"★".repeat(value)}{"☆".repeat(5 - value)}
      </span>
      <small>{count}</small>
    </div>
  );
}
