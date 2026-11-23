export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl animate-pulse px-6 py-10" aria-hidden="true">
      <div className="h-8 w-64 rounded bg-border" />
      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[...Array(8)].map((_, i) => <div key={i} className="aspect-[4/3] rounded-xl bg-border" />)}
      </div>
    </div>
  );
}
