export function Logo({ className = "" }) {
  return (
    <span data-testid="brand-logo" className={`font-serif-display font-semibold tracking-[0.32em] select-none text-[#121212] ${className}`}>
      REAVIA
    </span>
  );
}

// No monogram — wordmark only, per approved plan
export function Monogram() {
  return null;
}
