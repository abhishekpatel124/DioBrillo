import { useEffect, useRef, useState } from "react";
import ProductCard from "./ProductCard.jsx";
import "../styles/ProductCarousel.css";

export default function ProductCarousel({ products, onAdd, onView }) {
  const trackRef = useRef(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || products.length <= 3 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return undefined;
    }

    const interval = window.setInterval(() => {
      const track = trackRef.current;
      if (!track) return;

      const card = track.querySelector(".carousel__item");
      if (!card) return;

      const gap = 24;
      const step = card.getBoundingClientRect().width + gap;
      const maxScroll = track.scrollWidth - track.clientWidth;

      if (track.scrollLeft >= maxScroll - 2) {
        track.scrollTo({ left: 0, behavior: "smooth" });
      } else {
        track.scrollBy({ left: step, behavior: "smooth" });
      }
    }, 3500);

    return () => window.clearInterval(interval);
  }, [paused, products.length]);

  const move = (direction) => {
    const track = trackRef.current;
    const card = track?.querySelector(".carousel__item");
    if (!track || !card) return;

    const step = card.getBoundingClientRect().width + 24;
    track.scrollBy({ left: step * direction, behavior: "smooth" });
  };

  if (products.length === 0) {
    return <p className="grid-empty">No products in this category yet. Try another one.</p>;
  }

  return (
    <div
      className="carousel"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          move(-1);
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          move(1);
        }
      }}
      tabIndex={0}
      aria-roledescription="carousel"
      aria-label="Featured products"
    >
      <div className="carousel__top">
        <span aria-live="polite">Showing {Math.min(3, products.length)} of {products.length} products</span>
        <div className="carousel__controls">
          <button type="button" onClick={() => move(-1)} aria-label="Previous products">‹</button>
          <button type="button" onClick={() => setPaused((value) => !value)} aria-label={paused ? "Play carousel" : "Pause carousel"}>
            {paused ? "▶" : "Ⅱ"}
          </button>
          <button type="button" onClick={() => move(1)} aria-label="Next products">›</button>
        </div>
      </div>
      <div className="carousel__track" ref={trackRef}>
        {products.map((product) => (
          <div className="carousel__item" key={product.id}>
            <ProductCard product={product} onAdd={onAdd} onView={onView} />
          </div>
        ))}
      </div>
    </div>
  );
}
