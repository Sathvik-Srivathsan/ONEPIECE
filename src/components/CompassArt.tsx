export function CompassArt() {
  return (
    <svg
      className="hero__compass"
      viewBox="0 0 200 200"
      role="img"
      aria-label="A stylised compass rose marking the journey through the series"
      fill="none"
    >
      <circle cx="100" cy="100" r="86" stroke="#293A40" strokeWidth="1" />
      <circle cx="100" cy="100" r="66" stroke="#293A40" strokeWidth="1" strokeDasharray="1 5" />
      <circle cx="100" cy="100" r="4" fill="#D7AA62" />
      <path d="M100 14V186" stroke="#304148" strokeWidth="1" />
      <path d="M14 100H186" stroke="#304148" strokeWidth="1" />
      <path d="M100 46L112 100L100 154L88 100Z" fill="#27B8A4" fillOpacity="0.14" stroke="#27B8A4" strokeWidth="1" />
      <path d="M46 100L100 88L154 100L100 112Z" fill="none" stroke="#D7AA62" strokeWidth="1" strokeOpacity="0.7" />
      <path d="M100 26V40" stroke="#75D6C6" strokeWidth="1" />
      <path d="M100 160V174" stroke="#75D6C6" strokeWidth="1" />
      <path d="M26 100H40" stroke="#75D6C6" strokeWidth="1" />
      <path d="M160 100H174" stroke="#75D6C6" strokeWidth="1" />
      <circle cx="100" cy="100" r="27" stroke="#293A40" strokeWidth="1" />
    </svg>
  );
}
