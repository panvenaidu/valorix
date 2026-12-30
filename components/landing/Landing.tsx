import Image from 'next/image';
import Link from 'next/link';
import { AccountBand, HeroActions, SearchLauncher } from './HeroActions';
import { RoadmapBand } from '@/components/upcoming/Roadmap';
import { ICON_WIDTHS, PORTRAIT_WIDTHS, art, artSet } from '@/lib/art';
import { MAP_POOL_PATCH, ROLES, agentArt, agentGradient, inPool, mapSites, plain, roleColor, type Agent, type GameMap } from '@/lib/game';

function Arrow() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M4 12h15m-6-6 6 6-6 6" />
    </svg>
  );
}

function Tile({ href, kicker, title, text, children, className = '' }: { href: string; kicker: string; title: string; text: string; children?: React.ReactNode; className?: string }) {
  return (
    <Link href={href} data-fx="" className={`group relative isolate flex min-h-64 flex-col justify-end overflow-hidden border border-white/[0.14] bg-[#0d1118] p-6 hover:border-[#ff4655]/55 ${className}`}>
      {children}
      <span className="relative">
        <span className="text-[10.5px] font-bold tracking-[0.2em] text-[#ff6b77] uppercase">{kicker}</span>
        <span className="display mt-2 block text-5xl text-[#f3f1ec]">{title}</span>
        <span className="mt-2 block max-w-sm text-sm leading-6 text-[#a3acb8]">{text}</span>
      </span>
      <span className="absolute top-5 right-5 bead grid size-10 place-items-center text-white transition group-hover:bg-[#ff4655]!">
        <Arrow />
      </span>
    </Link>
  );
}

export function Landing({ agents, maps, weaponCount }: { agents: Agent[]; maps: GameMap[]; weaponCount: number }) {
  const day = Math.floor(Date.now() / 86_400_000);
  const featured = agents.length ? agents[day % agents.length]! : null;
  const gradient = featured ? agentGradient(featured) : ['#ff4655', '#7a1d2b', '#2a0f18', '#0a0d12'];
  const callouts = maps.reduce((sum, map) => sum + (map.callouts?.length ?? 0), 0);
  const color = roleColor(featured?.role?.displayName);
  const icons = agents.slice(0, 12);

  return (
    <div className="overflow-hidden">
      {/* Hero */}
      <section className="relative isolate border-b border-white/[0.06]">
        <div className="grid-bg absolute inset-0 -z-10 opacity-70 [mask-image:radial-gradient(70%_70%_at_30%_40%,#000,transparent)]" aria-hidden="true" />
        <div className="absolute -top-40 -left-40 -z-10 size-[620px] rounded-full bg-[#ff4655]/20 blur-[140px]" aria-hidden="true" />
        <div className="mx-auto grid w-[var(--page-width)] grid-cols-[minmax(0,1fr)] items-center gap-10 pt-[120px] pb-14 md:pt-[152px] md:pb-20 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="stagger">
            <span className="eyebrow">Your VALORANT companion</span>
            <h1 className="display hero-title mt-5 text-[clamp(56px,17.5vw,64px)] md:text-[clamp(64px,10vw,150px)] text-[#f3f1ec]">
              <span className="hero-line"><span>Play smarter.</span></span>{' '}
              <span className="hero-line"><span><span className="text-[#ff4655]">Track</span> everything.</span></span>
            </h1>
            <p className="hero-lead mt-6 max-w-xl text-lg leading-8 text-[#a3acb8]">
              Every agent, map and gun explained. Save your own lineups, plan comps with your squad and log your matches. Free, with everything saved to your account.
            </p>
            <div className="mt-8">
              <SearchLauncher label={`Search ${agents.length || 30} agents, ${maps.length || 12} maps, ${weaponCount || 21} weapons…`} />
            </div>
            <div className="mt-6">
              <HeroActions />
            </div>
          </div>

          {featured && (
            <Link
              href={`/catalog/agents/${featured.uuid}`}
              data-fx=""
              data-depth="0.05"
              className="group hero-card relative isolate block aspect-[4/5] max-h-[640px] w-full overflow-hidden border border-white/[0.14]"
              style={{ background: `radial-gradient(90% 70% at 50% 35%, ${gradient[0]}55, transparent 70%), linear-gradient(160deg, ${gradient[1]}, ${gradient[3]})` }}
            >
              {featured.background && (
                // eslint-disable-next-line @next/next/no-img-element -- small copy from /art
                <img src={art(featured.background, 640)} alt="" loading="lazy" className="absolute inset-0 -z-10 size-full object-contain opacity-25 mix-blend-screen" />
              )}
              {/* eslint-disable-next-line @next/next/no-img-element -- small copy from /art */}
              <img
                {...artSet(agentArt(featured), PORTRAIT_WIDTHS, '(max-width:1024px) 130vw, 705px')}
                alt={`${featured.displayName} portrait`}
                fetchPriority="high"
                className="absolute inset-0 size-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.03]"
              />
              <span className="scan-line" aria-hidden="true" />
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#07090d] via-[#07090d]/80 to-transparent p-6 pt-24">
                <span className="text-[10.5px] font-bold tracking-[0.22em] uppercase" style={{ color }}>
                  Agent of the day · {featured.role?.displayName}
                </span>
                <span className="display mt-1 block text-7xl text-white">{featured.displayName}</span>
                <span className="mt-2 line-clamp-2 block max-w-md text-sm leading-6 text-[#c3cad3]">{plain(featured.description)}</span>
              </span>
            </Link>
          )}
        </div>
      </section>

      {/* Numbers */}
      <section className="border-b border-white/[0.06] bg-[#0a0d12]/70" aria-label="Valorix at a glance">
        <dl className="mx-auto grid w-[var(--page-width)] grid-cols-2 md:grid-cols-4">
          {[
            [agents.length, 'Agents'],
            [maps.length, 'Maps'],
            [weaponCount, 'Weapons'],
            [callouts, 'Callouts'],
          ].map(([value, label], index) => (
            <div key={String(label)} className={`px-2 py-7 md:px-6 ${index ? 'md:border-l md:border-white/[0.06]' : ''} ${index % 2 ? 'border-l border-white/[0.06] md:border-l' : ''}`}>
              <dt className="text-[10.5px] font-bold tracking-[0.2em] text-[#8b94a1] uppercase">{label}</dt>
              <dd data-count={value} className="display mt-1 text-6xl text-[#f3f1ec]">{value || '—'}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Features */}
      <section className="mx-auto w-[var(--page-width)] py-20">
        <span className="eyebrow">Everything in one place</span>
        <h2 className="display mt-3 text-[clamp(44px,6vw,84px)] text-[#f3f1ec]">Learn it. Plan it. Track it.</h2>
        <div className="stagger mt-10 grid gap-3 md:grid-cols-6">
          <Tile href="/catalog/agents" kicker="Roster" title="Agents" text="Every agent's role, story and full ability kit." className="md:col-span-3 md:row-span-3 md:min-h-[780px]">
            <div className="absolute inset-0 -z-10 grid grid-cols-4 gap-px opacity-80" aria-hidden="true">
              {icons.map((agent) => (
                <div key={agent.uuid} className="relative overflow-hidden bg-[#121823]">
                  {/* eslint-disable-next-line @next/next/no-img-element -- small copy from /art */}
                  <img {...artSet(agent.displayIcon, ICON_WIDTHS, '(max-width:768px) 110px, 270px')} alt="" loading="lazy" className="absolute inset-0 size-full object-cover grayscale-[0.35] transition duration-500 group-hover:grayscale-0" />
                </div>
              ))}
            </div>
            <span className="absolute inset-0 -z-10 bg-gradient-to-t from-[#07090d] via-[#07090d]/70 to-[#07090d]/10" aria-hidden="true" />
            <span className="scan-line -z-10" aria-hidden="true" />
          </Tile>
          <Tile href="/lineups" kicker="New · Your playbook" title="Lineups" text="Save clips or screenshots of your lineups for every agent. Folders, stars and search." className="md:col-span-3">
            <div className="absolute top-6 right-6 -z-10 grid grid-cols-3 gap-1.5 opacity-70" aria-hidden="true">
              {[0, 1, 2, 3, 4, 5].map((cell) => (
                <span key={cell} style={{ ['--i' as string]: cell }} className={`cell-pulse h-10 w-16 rounded-xl border ${cell === 1 ? 'border-[#ff4655] bg-[#ff4655]/20' : 'border-white/15 bg-white/[0.03]'}`} />
              ))}
            </div>
          </Tile>
          <Tile href="/catalog/maps" kicker="Battlegrounds" title="Maps" text="Spike sites and an interactive callout map for each one." className="md:col-span-3">
            <Image src="/dashboard/ascent.webp" alt="" fill sizes="(max-width:768px) 95vw, 48vw" className="-z-10 object-cover opacity-55 transition duration-700 group-hover:scale-105" />
            <span className="absolute inset-0 -z-10 bg-gradient-to-t from-[#07090d] to-transparent" aria-hidden="true" />
          </Tile>
          <Tile href="/catalog/weapons" kicker="Arsenal" title="Weapons" text="Cost, fire rate, damage by range and every skin." className="md:col-span-3">
            <Image src="/catalog/vandal.webp" alt="" width={520} height={180} className="absolute top-8 right-6 -z-10 w-[62%] -rotate-6 object-contain opacity-80 transition duration-700 group-hover:-rotate-3" />
          </Tile>
          <Tile href="/tools/team-builder" kicker="New tool" title="Team builder" text="Pick five agents and get a role balance score you can share." className="md:col-span-2">
            <div className="absolute top-6 left-6 flex gap-1.5" aria-hidden="true">
              {ROLES.map((role, index) => (
                <span key={role} className="role-wave h-10 w-7 rounded-lg" style={{ background: roleColor(role), ['--i' as string]: index }} />
              ))}
              <span className="h-10 w-7 rounded-lg border border-dashed border-white/30" />
            </div>
          </Tile>
          <Tile href="/performance" kicker="Your stats" title="Match log" text="Win rate, K/D and recent form, synced to your account." className="md:col-span-2">
            <svg className="absolute top-6 right-6 left-6 -z-10 h-20 w-[calc(100%-48px)]" viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true">
              <path d="M0 48 L25 40 L50 44 L75 26 L100 32 L125 18 L150 22 L175 10 L200 14" pathLength={1} className="chart-draw" fill="none" stroke="#ff4655" strokeWidth="2.5" />
              <path d="M0 48 L25 40 L50 44 L75 26 L100 32 L125 18 L150 22 L175 10 L200 14 V60 H0Z" fill="#ff4655" opacity="0.12" />
            </svg>
          </Tile>
          <Tile href="/catalog" kicker="Everything else" title="Catalog" text="Skins, ranks, cards, sprays, bundles and seasons." className="md:col-span-2" />
        </div>
      </section>

      {/* Maps rail */}
      {maps.length > 0 && (
        <section className="border-y border-white/[0.06] bg-[#0a0d12]/60 py-16" aria-label="Map pool">
          <div className="mx-auto flex w-[var(--page-width)] flex-wrap items-end justify-between gap-4">
            <div>
              <span className="eyebrow">Current map pool · {MAP_POOL_PATCH}</span>
              <h2 className="display mt-3 text-6xl text-[#f3f1ec]">In rotation now</h2>
            </div>
            <Link href="/catalog/maps" className="btn btn-ghost hidden sm:inline-flex">All maps <Arrow /></Link>
          </div>
          <div className="no-scrollbar mx-auto mt-8 flex w-[var(--page-width)] snap-x gap-3 overflow-x-auto pb-2">
            {[...maps].filter(inPool).map((map) => (
              <Link key={map.uuid} data-reveal="" href={`/catalog/maps/${map.uuid}`} className="group relative isolate soft h-64 w-56 shrink-0 snap-start overflow-hidden border border-white/[0.14] sm:w-64">
                {(map.listViewIconTall || map.splash) && (
                  // eslint-disable-next-line @next/next/no-img-element -- small copy from /art
                  <img {...artSet((map.listViewIconTall || map.splash)!, [480, 960], '455px')} alt="" loading="lazy" className="absolute inset-0 -z-10 size-full object-cover transition duration-700 group-hover:scale-105" />
                )}
                <span className="absolute inset-0 -z-10 bg-gradient-to-t from-[#07090d] via-[#07090d]/30 to-transparent" />
                <span className="absolute bottom-4 left-4">
                  <span className="display block text-4xl text-white">{map.displayName}</span>
                  <span className="text-[11px] font-bold tracking-[0.16em] text-[#c3cad3] uppercase">
                    {mapSites(map) ?? '?'} sites · {map.callouts?.length ?? 0} callouts
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <RoadmapBand />

      {/* Account */}
      <section className="mx-auto w-[var(--page-width)] py-20">
        <div className="soft relative isolate overflow-hidden border border-[#ff4655]/30 bg-[radial-gradient(70%_120%_at_100%_0%,rgba(255,70,85,0.28),transparent_60%),#0d1118] p-8 sm:p-12">
          <div className="grid-bg drift absolute -inset-14 -z-10 opacity-40" aria-hidden="true" />
          <span className="eyebrow">Free account</span>
          <h2 className="display mt-3 max-w-2xl text-[clamp(44px,6vw,80px)] text-[#f3f1ec]">Your stats, on every device</h2>
          <p className="mt-4 max-w-xl leading-7 text-[#a3acb8]">
            Sign in with your email. Your lineups, match log, main agent and rank follow you from your phone to your laptop, and only you can see them.
          </p>
          <div className="mt-8">
            <AccountBand />
          </div>
        </div>
      </section>
    </div>
  );
}
