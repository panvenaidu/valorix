import Link from 'next/link';

type Tier = { tier: number; tierName: string; divisionName?: string; color?: string; largeIcon?: string | null; smallIcon?: string | null };
export type TierSet = { uuid: string; assetObjectName?: string; tiers?: Tier[] };

function hex(value?: string) {
  return value && /^[0-9a-f]{6}/i.test(value) ? `#${value.slice(0, 6)}` : '#8a93a1';
}
function title(value: string) {
  return value.toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());
}

/** Ranks grouped by division, each with its badge. */
export function TierLadder({ set, name }: { set: TierSet; name: string }) {
  const tiers = (set.tiers ?? []).filter((tier) => tier.largeIcon && !/unused/i.test(tier.tierName));
  const divisions = [...new Set(tiers.map((tier) => tier.divisionName ?? ''))];
  return (
    <article className="mx-auto w-full max-w-6xl">
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-sm text-[#8b94a1]">
        <Link className="hover:text-white" href="/catalog/competitive-tiers">Ranks</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page" className="text-[#a9b1bd]">{name}</span>
      </nav>
      <span className="eyebrow">Competitive</span>
      <h1 className="display mt-3 text-6xl text-[#f3f1ec]">Ranks</h1>
      <p className="mt-3 max-w-2xl text-[#8f98a5]">Every rank from Iron to Radiant. Most ranks have three tiers, and you climb by winning competitive matches.</p>
      {divisions.map((division) => {
        const list = tiers.filter((tier) => (tier.divisionName ?? '') === division);
        const color = hex(list[0]?.color);
        return (
          <section key={division} className="mt-8 border-t border-white/[0.07] pt-6">
            <h2 className="display text-3xl" style={{ color }}>{title(division)}</h2>
            <ul className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
              {list.map((tier) => (
                <li key={tier.tier} className="rounded-[18px] border border-white/[0.07] bg-[#0f151c] p-4 text-center">
                  {/* eslint-disable-next-line @next/next/no-img-element -- remote rank badge */}
                  <img src={tier.largeIcon!} alt="" loading="lazy" className="mx-auto h-20 w-20 object-contain" />
                  <p className="mt-2 text-sm font-semibold text-[#e5e8ec]">{title(tier.tierName)}</p>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </article>
  );
}
