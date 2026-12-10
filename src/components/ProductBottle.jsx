// Simple SVG stand-ins for product photos. Replace with <img> when you have real images.
const dark = "#16130f";
const gold = "#b79b6a";

const shapes = {
  dropper: (
    <>
      <rect x="44" y="6" width="12" height="26" rx="6" fill={dark} />
      <rect x="40" y="30" width="20" height="14" rx="2" fill={dark} />
      <rect x="26" y="44" width="48" height="110" rx="8" fill={dark} />
      <circle cx="50" cy="118" r="5" fill="none" stroke={gold} strokeWidth="1" />
    </>
  ),
  roller: (
    <>
      <rect x="40" y="16" width="20" height="26" rx="3" fill={dark} />
      <rect x="36" y="42" width="28" height="112" rx="6" fill={dark} />
      <rect x="44" y="100" width="12" height="1.5" fill={gold} />
    </>
  ),
  tube: (
    <>
      <path d="M32 24h36l-3 12H35z" fill={dark} />
      <rect x="32" y="36" width="36" height="112" rx="4" fill={dark} />
      <rect x="40" y="96" width="20" height="1.5" fill={gold} />
    </>
  ),
  pump: (
    <>
      <rect x="44" y="6" width="26" height="8" rx="3" fill={dark} />
      <rect x="47" y="14" width="6" height="22" fill={dark} />
      <rect x="30" y="36" width="40" height="118" rx="8" fill={dark} />
      <rect x="40" y="100" width="20" height="1.5" fill={gold} />
    </>
  ),
  spray: (
    <>
      <rect x="40" y="10" width="20" height="18" rx="3" fill={dark} />
      <rect x="46" y="28" width="8" height="10" fill={dark} />
      <rect x="28" y="38" width="44" height="116" rx="8" fill={dark} />
      <rect x="40" y="100" width="20" height="1.5" fill={gold} />
    </>
  ),
  jar: (
    <>
      <rect x="20" y="90" width="60" height="16" rx="3" fill={dark} />
      <rect x="22" y="106" width="56" height="48" rx="6" fill={dark} />
      <rect x="38" y="126" width="24" height="1.5" fill={gold} />
    </>
  ),
};

export default function ProductBottle({ shape = "dropper", label }) {
  return (
    <svg viewBox="0 0 100 160" role="img" aria-label={label} className="bottle">
      <ellipse cx="50" cy="156" rx="28" ry="3" fill="rgba(0,0,0,0.12)" />
      {shapes[shape]}
    </svg>
  );
}
