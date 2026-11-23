export function Logo({ name }: { name: string }) {
  return (
    <span className="flex items-center gap-2.5">
      <svg width="34" height="34" viewBox="0 0 40 40" aria-hidden="true" className="shrink-0">
        <path d="M4 30 14 18l8 8 14-18" fill="none" stroke="var(--brand)" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M4 36h32" stroke="var(--brand)" strokeWidth="3.4" strokeLinecap="round"/>
        <circle cx="14" cy="18" r="2.4" fill="var(--brand)"/>
        <circle cx="22" cy="26" r="2.4" fill="var(--brand)"/>
      </svg>
      <span className="text-[1.05rem] font-extrabold tracking-tight leading-tight text-text">{name}</span>
    </span>
  );
}
