export default function LoadingCatalog() {
  return (
    <div className="store-container store-page store-loading" aria-busy="true" data-storefront-loading>
      <div aria-hidden="true" className="motion-safe:animate-pulse">
        <div className="h-5 w-36 rounded-sm bg-border" />
        <div className="store-page-heading">
          <div className="h-12 w-3/4 max-w-64 rounded-sm bg-border" />
          <div className="mt-4 h-5 w-5/6 max-w-96 rounded-sm bg-border" />
        </div>
        <div className="grid gap-5 lg:grid-cols-[15rem_minmax(0,1fr)] xl:grid-cols-[16rem_minmax(0,1fr)] xl:gap-8">
          <div className="h-12 rounded-sm bg-[var(--media-bg)] lg:h-80" />
          <div className="store-product-grid">
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index} className="store-panel overflow-hidden">
                <div className="aspect-[3/2] bg-[var(--media-bg)]" />
                <div className="m-4 h-10 rounded-sm bg-border" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
