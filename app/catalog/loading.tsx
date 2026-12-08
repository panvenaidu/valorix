import { CatalogFrame } from '@/components/catalog/CatalogFrame';

export default function CatalogLoading() {
  return (
    <CatalogFrame>
      <section className="animate-pulse">
        <div className="bg-surface h-10 w-64 rounded-lg" />
        <div className="bg-surface mt-5 h-5 w-96 max-w-full rounded-lg" />
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 9 }, (_, index) => (
            <div key={index} className="bg-surface border-border h-48 rounded-2xl border" />
          ))}
        </div>
      </section>
    </CatalogFrame>
  );
}
