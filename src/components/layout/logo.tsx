export function Logo({ name }: { name: string }) {
  return (
    <span className="flex items-center gap-2.5">
      <svg width="34" height="34" viewBox="0 0 40 40" aria-hidden="true" className="shrink-0">
        <path fill="#70add5" d="M2 10 25 2l13 5-23 8z" />
        <path fill="#3866a2" d="M2 14l13 5 23-8v7l-23 8-13-5z" />
        <path fill="#213e77" d="M2 25l13 5 23-8v7l-23 8-13-5z" />
      </svg>
      <bdi className="min-w-0 text-sm font-extrabold leading-tight break-words text-text sm:text-base">
        {name}
      </bdi>
    </span>
  );
}
