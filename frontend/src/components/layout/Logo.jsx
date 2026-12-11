export function Logo({ className = "" }) {
  return (
    <span data-testid="brand-logo" className={`font-serif-display tracking-[0.28em] select-none ${className}`}>
      REAVIA
    </span>
  );
}

export function Monogram({ className = "h-8 w-8" }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden>
      <circle cx="24" cy="24" r="23" stroke="currentColor" strokeWidth="1" />
      <path
        d="M16 34V14H24.5C28 14 30.5 16 30.5 19.5C30.5 22.2 28.8 24.1 26.2 24.8L31.5 34H26.8L22 25.5H19.8V34H16ZM19.8 22H24C26.2 22 27.2 21 27.2 19.5C27.2 18 26.1 17 24 17H19.8V22Z"
        fill="currentColor"
      />
      <circle cx="34" cy="15" r="2" fill="#C8A265" />
    </svg>
  );
}
