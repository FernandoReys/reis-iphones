export default function Loading() {
  return (
    <div className="container-page pt-12" aria-busy aria-label="Carregando">
      <div className="h-10 w-64 animate-pulse rounded-full bg-white" />
      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="aspect-[4/6] animate-pulse rounded-3xl bg-white" />
        ))}
      </div>
    </div>
  );
}
