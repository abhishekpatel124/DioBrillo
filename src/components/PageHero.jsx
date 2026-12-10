import "../styles/PageHero.css";
import brandImage from "../../images/brand_image.jpeg";

export default function PageHero({ title, children }) {
  return (
    <section className="hero">
      <div className="hero__wash hero__wash--grey" />
      <div className="hero__wash hero__wash--peach" />
      <div className="container hero__brand">
        <img
          className="hero__brand-image"
          src={brandImage}
          alt="Diosbrillo — fine fragrances for modern living"
        />
      </div>
      <div className="container hero__inner">
        <h1 className="hero__title">{title}</h1>
        {children}
      </div>
    </section>
  );
}
