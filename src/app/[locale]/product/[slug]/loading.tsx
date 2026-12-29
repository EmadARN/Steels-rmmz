export default function LoadingProduct() {
  return (
    <div className="store-container store-page store-loading" aria-busy="true" data-storefront-loading>
      <div aria-hidden="true" className="motion-safe:animate-pulse">
        <div className="h-5 w-2/3 max-w-sm rounded-sm bg-border" />
        <div className="store-page-heading">
          <div className="h-12 w-4/5 max-w-2xl rounded-sm bg-border" />
        </div>
        <div className="grid items-start gap-6 lg:grid-cols-[1.15fr_1fr] lg:gap-10">
          <div className="aspect-[4/3] rounded-lg bg-[var(--media-bg)]" />
          <div className="store-panel grid gap-5 p-6">
            <div className="h-8 w-2/3 rounded-sm bg-border" />
            <div className="h-12 rounded-sm bg-border" />
            <div className="h-11 rounded-sm bg-[var(--media-bg)]" />
          </div>
        </div>
      </div>
    </div>
  );
}
