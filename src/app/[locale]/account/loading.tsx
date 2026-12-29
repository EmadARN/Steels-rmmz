export default function Loading() {
  return (
    <div className="store-container store-page store-loading" aria-busy="true" data-storefront-loading>
      <div className="motion-safe:animate-pulse" aria-hidden="true">
        <div className="h-5 w-32 rounded-sm bg-border" />
        <div className="mt-5 h-10 w-2/3 max-w-72 rounded-sm bg-border" />
        <div className="mt-6 h-48 max-w-3xl rounded-sm bg-[var(--media-bg)]" />
      </div>
    </div>
  );
}
