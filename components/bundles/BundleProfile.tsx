import Link from 'next/link';
import { art, artSet } from '@/lib/art';

export type BundleItem = { uuid: string; name: string; kind: string; image?: string | null; href?: string };
export type Bundle = {
  uuid: string;
  displayName: string;
  description?: string | null;
  extraDescription?: string | null;
  promoDescription?: string | null;
  displayIcon?: string | null;
  displayIcon2?: string | null;
  verticalPromoImage?: string | null;
};

const ORDER = ['Weapon', 'Melee', 'Buddy', 'Player card', 'Spray', 'Title'];
const PLURAL: Record<string, string> = { Weapon: 'Weapons', Melee: 'Melee', Buddy: 'Buddies', 'Player card': 'Player cards', Spray: 'Sprays', Title: 'Titles' };

export function BundleProfile({ bundle, items }: { bundle: Bundle; items: BundleItem[] }) {
  const banner = bundle.displayIcon || bundle.displayIcon2 || bundle.verticalPromoImage;
  const groups = ORDER.map((kind) => [kind, items.filter((item) => item.kind === kind)] as const).filter(([, list]) => list.length);
  const blurb = [bundle.extraDescription, bundle.promoDescription].find((text) => text && text.trim());
  return (
    <article className="mx-auto w-full max-w-6xl">
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-sm text-[#8b94a1]">
        <Link className="hover:text-white" href="/catalog/bundles">Bundles</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page" className="truncate text-[#a9b1bd]">{bundle.displayName}</span>
      </nav>
      <section className="relative isolate overflow-hidden rounded-[22px] border border-white/[0.08] bg-[#0f151c]">
        {banner && (
          // eslint-disable-next-line @next/next/no-img-element -- remote bundle art
          <img {...artSet(banner, [640, 960, 1280, 1920], '(max-width:1200px) 104vw, 1152px')} alt="" fetchPriority="high" className="aspect-[16/7] w-full object-cover" />
        )}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#06090e] via-[#06090e]/70 to-transparent p-6 pt-24 sm:p-9 sm:pt-32">
          <span className="eyebrow">Bundle</span>
          <h1 className="display mt-2 text-5xl text-[#f3f1ec] sm:text-7xl">{bundle.displayName}</h1>
          <p className="mt-2 text-sm text-[#a9b1bd]">
            {items.length ? `${items.length} items in this bundle` : 'Item list not available for this bundle'}
          </p>
        </div>
      </section>
      {blurb && <p className="mt-6 max-w-3xl text-[15px] leading-7 text-[#a9b1bd]">{blurb}</p>}
      {groups.map(([kind, list]) => (
        <section key={kind} className="mt-10" aria-labelledby={`group-${kind}`}>
          <h2 id={`group-${kind}`} className="display mb-4 text-3xl text-[#f3f1ec]">
            {list.length > 1 ? PLURAL[kind] : kind}
            <span className="font-mono-hud ml-3 text-sm text-[#8b94a1]">{String(list.length).padStart(2, '0')}</span>
          </h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {list.map((item) => {
              const card = (
                <div className="group h-full rounded-[22px] border border-white/[0.07] bg-[radial-gradient(80%_60%_at_50%_45%,rgba(255,255,255,0.05),transparent_70%),#0f151c] p-4 transition-colors hover:border-[#ff4655]/50">
                  <div className={`grid place-items-center ${kind === 'Player card' ? 'h-48' : 'h-28'}`}>
                    {item.image ? (
                      // eslint-disable-next-line @next/next/no-img-element -- remote item art
                      <img src={kind === 'Player card' || kind === 'Spray' ? art(item.image, 320) : item.image} alt="" loading="lazy" className="max-h-full max-w-full object-contain drop-shadow-[0_10px_16px_rgba(0,0,0,0.5)]" />
                    ) : (
                      <span className="font-mono-hud text-xs text-[#8b94a1] uppercase">{kind}</span>
                    )}
                  </div>
                  <p className="mt-3 text-sm font-semibold text-[#e5e8ec]">{item.name}</p>
                  <p className="mt-0.5 text-[10.5px] font-bold tracking-[0.14em] text-[#ff6b77] uppercase">{kind}</p>
                </div>
              );
              return <li key={item.uuid}>{item.href ? <Link href={item.href}>{card}</Link> : card}</li>;
            })}
          </ul>
        </section>
      ))}
    </article>
  );
}
