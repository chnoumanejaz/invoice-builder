export function Logo({ className = "size-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <rect width="32" height="32" rx="9" fill="var(--hero)" />
      <path d="M10 7h12v18l-3-2-3 2-3-2-3 2z" fill="var(--lime)" />
      <path d="M13 12h6M13 16.5h6" stroke="var(--hero)" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
