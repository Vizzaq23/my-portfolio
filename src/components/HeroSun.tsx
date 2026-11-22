/** A faceless, stepped pixel sun. */
export default function HeroSun() {
  return (
    <div className="hero-sun hidden sm:block" aria-hidden="true">
      <svg viewBox="-8 -8 48 48" width="40" height="40" shapeRendering="crispEdges">
        <path fill="#ffe596" d="M15 -7h2v6h-2z M15 33h2v6h-2z M-7 15h6v2h-6z M33 15h6v2h-6z M0 0h3v3H0z M29 0h3v3h-3z M0 29h3v3H0z M29 29h3v3h-3z" />
        <path d="M10 2h12v4h6v6h2v10h-4v6h-6v2H10v-4H4v-6H2V10h4V6h4Z" fill="#deaa3a" />
        <path d="M10 4h12v4h4v14h-4v4H10v-4H6V10h4Z" fill="#ffe58a" />
        <path d="M10 6h10v4H10v8H6v-8h4Z" fill="#fff9cf" />
      </svg>
    </div>
  );
}
