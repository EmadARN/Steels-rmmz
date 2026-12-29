export default function LoadingCart() {
  return (
    <div className="store-container store-page store-loading" aria-busy="true" data-storefront-loading>
      <div aria-hidden="true" className="motion-safe:animate-pulse">
        <div className="h-5 w-36 rounded-sm bg-border" />
        <div className="store-page-heading">
          <div className="h-12 w-2/3 max-w-72 rounded-sm bg-border" />
        </div>
        <div className="grid items-start gap-6 lg:grid-cols-[1.4fr_1fr]">
          <div className="store-panel grid gap-4 p-5">
            <div className="h-16 rounded-sm bg-[var(--media-bg)]" />
            <div className="h-11 w-1/2 rounded-sm bg-border" />
          </div>
          <div className="store-panel grid gap-4 p-5">
            <div className="h-8 w-4/5 rounded-sm bg-border" />
            <div className="h-11 rounded-sm bg-[var(--media-bg)]" />
            <div className="h-11 rounded-sm bg-[var(--media-bg)]" />
          </div>
        </div>
      </div>
    </div>
  );
}
