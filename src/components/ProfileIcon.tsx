// Original 16-unit sprites for the paper profile. The surrounding text supplies the label.
const sprites = {
  pad: <>
    <path d="M2 4h4V3h4v1h4v2h1v3h1v4h-1v1h-3v-1h-1v-2H5v2H4v1H1v-1H0V9h1V6h1z"/>
    <path fill="#8d83c9" d="M3 5h10v2h1v3h1v3h-2v-1h-1v-2H4v2H3v1H1v-3h1V7h1z"/>
    <path fill="#d9ceff" d="M3 5h10v1H3zM2 7h1v3H2z"/>
    <path d="M4 6h1v1h1v1H5v1H4V8H3V7h1z"/>
    <path fill="#ffe48c" d="M10 8h1v1h-1zM12 6h1v1h-1z"/>
  </>,
  laptop: <>
    <path d="M2 2h12v1h1v9h1v2h-1v1H1v-1H0v-2h1V3h1z"/>
    <path fill="#645999" d="M2 3h12v9H2z"/>
    <path fill="#232444" d="M3 4h10v7H3z"/>
    <path fill="#87efd2" d="M5 5h1v1H5zM4 6h1v1H4zM5 7h1v1H5zM6 8h1v1H6zM8 8h4v1H8z"/>
    <path fill="#c7c8ed" d="M1 13h14v1H1z"/>
  </>,
  castle: <>
    <path d="M0 3h2v2h1V3h2v4h2V2h1V1h5v3H8v3h3V3h2v2h1V3h2v6h-1v5h1v1H0v-1h1V9H0z"/>
    <path fill="#fff5d4" d="M1 6h3v2H1zM12 6h3v2h-3zM2 9h12v5H2z"/>
    <path d="M6 11h1v-1h2v1h1v3H6zM3 10h1v2H3zM12 10h1v2h-1z"/>
    <path fill="#e06039" d="M8 2h4v1H8z"/>
  </>,
  file: <>
    <path d="M2 1h8v1h1v1h1v1h1v1h1v10H2z"/>
    <path fill="#fffdf1" d="M3 2h6v4h4v8H3z"/>
    <path fill="#7969ae" d="M5 5h2v1H5zM5 8h6v1H5zM5 10h6v1H5zM5 12h4v1H5z"/>
  </>,
};

export default function ProfileIcon({ kind, size = 32 }: { kind: keyof typeof sprites; size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 16 16" fill="#0a0a1f" shapeRendering="crispEdges">
      {sprites[kind]}
    </svg>
  );
}
