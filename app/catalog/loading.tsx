import { CatalogFrame } from '@/components/catalog/CatalogFrame';

export default function CatalogLoading() {
  return (
    <CatalogFrame>
      <section aria-busy="true" aria-label="Loading">
        <div className="h-3 w-32 animate-pulse bg-[#ff4655]/40" />
        <div className="mt-5 h-24 w-80 max-w-full animate-pulse bg-white/[0.05]" />
        <div className="mt-4 h-4 w-96 max-w-full animate-pulse bg-white/[0.04]" />
        <div className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
          {Array.from({ length: 10 }, (_, index) => (
            <div
              key={index}
              className="aspect-[3/4] animate-pulse border border-white/[0.05] bg-[linear-gradient(160deg,rgba(255,255,255,0.04),rgba(255,255,255,0.01))]"
              style={{ animationDelay: `${index * 60}ms` }}
            />
          ))}
        </div>
      </section>
    </CatalogFrame>
  );
}
