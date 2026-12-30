import { CatalogFrame } from '@/components/catalog/CatalogFrame';

export default function CatalogLoading() {
  return (
    <CatalogFrame>
      <section aria-busy="true" aria-label="Loading">
        <div className="h-3 w-32 animate-pulse bg-brand/40" />
        <div className="mt-5 h-24 w-80 max-w-full animate-pulse bg-fill" />
        <div className="mt-4 h-4 w-96 max-w-full animate-pulse bg-fill" />
        <div className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
          {Array.from({ length: 10 }, (_, index) => (
            <div
              key={index}
              className="aspect-[3/4] animate-pulse border border-line bg-[linear-gradient(160deg,color-mix(in_srgb,var(--ink)_4%,transparent),color-mix(in_srgb,var(--ink)_1%,transparent))]"
              style={{ animationDelay: `${index * 60}ms` }}
            />
          ))}
        </div>
      </section>
    </CatalogFrame>
  );
}
