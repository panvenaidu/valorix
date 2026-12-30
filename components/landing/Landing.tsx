import Link from 'next/link';
import { AccountBand, HeroActions, SearchLauncher } from './HeroActions';
import { MapStage } from './MapStage';
import { Shelf } from './Shelf';
import { AgentScene } from '@/components/ui/AgentScene';
import { RoadmapBand } from '@/components/upcoming/Roadmap';
import { ICON_WIDTHS, PORTRAIT_WIDTHS, art, artSet } from '@/lib/art';
import { MAP_POOL_PATCH, ROLES, agentArt, agentGradient, inPool, mapSites, roleColor, type Agent, type GameMap } from '@/lib/game';
import styles from './landing.module.css';

export type HomeGun = { uuid: string; name: string; facts: Array<[string, string]> };

const Portrait = ({ agent, sizes, eager, className }: { agent: Agent; sizes: string; eager?: boolean; className?: string }) => (
  // eslint-disable-next-line @next/next/no-img-element -- small copy from /art
  <img
    {...artSet(agentArt(agent), PORTRAIT_WIDTHS, sizes)}
    alt=""
    className={className}
    loading={eager ? 'eager' : 'lazy'}
    fetchPriority={eager ? 'high' : 'auto'}
    decoding="async"
  />
);

/** Words that come into focus one after another as they are scrolled past. */
function Words({ text, from = 0, of }: { text: string; from?: number; of: number }) {
  return text.split(' ').map((word, index) => (
    <span key={index} className="word-in" style={{ ['--i' as string]: from + index, ['--of' as string]: of }}>
      {word}{' '}
    </span>
  ));
}

function Feature({ href, title, text, children, className = '' }: { href: string; title: string; text: string; children: React.ReactNode; className?: string }) {
  return (
    <Link href={href} data-fx="" data-reveal="" className={`group card ${styles.feature} ${className}`}>
      <span className={styles.featureCopy}>
        <span className="t-head block">{title}</span>
        <span className="t-body mt-2 block max-w-[26em]">{text}</span>
      </span>
      <span className={styles.featureArt} aria-hidden="true">{children}</span>
    </Link>
  );
}

export function Landing({ agents, maps, weaponCount, gun, bundles }: { agents: Agent[]; maps: GameMap[]; weaponCount: number; gun: HomeGun | null; bundles: string[] }) {
  const day = Math.floor(Date.now() / 86_400_000);
  const pick = (offset: number) => (agents.length ? agents[(day + offset) % agents.length]! : null);
  const [lead, left, right, last] = [pick(0), pick(7), pick(16), pick(22)];
  const callouts = maps.reduce((sum, map) => sum + (map.callouts?.length ?? 0), 0);
  const count = `${agents.length || 30} agents. ${maps.length || 12} maps. ${weaponCount || 21} weapons. ${callouts || 'Hundreds of'} callouts.`;
  const rest = 'All one search away.';
  const words = count.split(' ').length + rest.split(' ').length;
  const pool = maps.filter(inPool).map((map) => ({ id: map.uuid, name: map.displayName, splash: map.splash!, sites: mapSites(map), callouts: map.callouts?.length ?? 0 }));
  const five = [3, 9, 14, 19, 25].map(pick).filter((agent): agent is Agent => Boolean(agent));
  const clips = maps.slice(1, 4);

  return (
    <div className="overflow-x-clip">
      <section className={styles.hero} data-scrub="">
        <div className={styles.heroCopy}>
          <h1 className={`t-hero ${styles.heroTitle}`}>
            Play smarter. <br />
            Track everything.
          </h1>
          <p className="t-lead mx-auto mt-5 max-w-[34em]">Agents, maps and guns explained. Your lineups and matches, saved.</p>
          <div className="mt-7">
            <HeroActions />
          </div>
        </div>
        {lead && left && right && (
          <div className={styles.cast} aria-hidden="true">
            <Portrait agent={left} sizes="(max-width:760px) 92vw, 640px" className={styles.castLeft} />
            <Portrait agent={right} sizes="(max-width:760px) 92vw, 640px" className={styles.castRight} />
            <Portrait agent={lead} eager sizes="(max-width:760px) 132vw, 880px" className={styles.castLead} />
          </div>
        )}
        {lead && (
          <Link href={`/catalog/agents/${lead.uuid}`} className={`glass glass-thick gel ${styles.today}`}>
            <span className="text-ink-2">Agent of the day</span> <span className="font-semibold">{lead.displayName}</span>
          </Link>
        )}
      </section>

      <section className={`wrap section text-center ${styles.count}`} data-scrub="">
        <h2 className="t-title mx-auto max-w-[17em]">
          <Words text={count} of={words} /> <span className="text-ink-3"><Words text={rest} from={count.split(' ').length} of={words} /></span>
        </h2>
        <div className="mx-auto mt-10 max-w-xl">
          <SearchLauncher label="Search agents, maps and weapons" />
        </div>
      </section>

      {agents.length > 0 && (
        <section className={`tone-dark bg-canvas section ${styles.band}`} data-band="">
          <div className="wrap flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
            <h2 className="t-title">Meet the agents.</h2>
            <Link href="/catalog/agents" className="more pb-2">All {agents.length} agents</Link>
          </div>
          <Shelf label="Agents">
            {agents.map((agent) => {
              const [own = '#ff8a8a', body, deep] = agentGradient(agent);
              return (
                <li key={agent.uuid}>
                  <Link href={`/catalog/agents/${agent.uuid}`} prefetch={false} data-fx="" className={styles.agent} style={{ ['--a' as string]: body, ['--b' as string]: deep }}>
                    <AgentScene name={agent.displayName} color={own} shade={0.9} className={styles.agentScene} />
                    <span className={styles.agentName}>
                      <span className="t-card block">{agent.displayName}</span>
                      <span className="block text-[15px]" style={{ color: roleColor(agent.role?.displayName) }}>{agent.role?.displayName}</span>
                    </span>
                    <Portrait agent={agent} sizes="(max-width:760px) 420px, 560px" className={styles.agentArt} />
                  </Link>
                </li>
              );
            })}
          </Shelf>
        </section>
      )}

      {pool.length > 0 && <MapStage maps={pool} patch={MAP_POOL_PATCH} />}

      {gun && (
        <section className={`section text-center ${styles.guns}`} data-scrub="">
          <div className="wrap">
            <h2 className="t-title">Every gun, down to the numbers.</h2>
            <p className="t-lead mx-auto mt-4 max-w-[30em] text-balance">Cost, fire rate and damage by range, plus every skin with its video.</p>
          </div>
          {/* The game's own picture of this skin is 512 pixels wide, so these are enlarged copies kept with the site. */}
          {/* eslint-disable-next-line @next/next/no-img-element -- already sized */}
          <img
            sizes="(max-width:1000px) 118vw, 1180px"
            srcSet={[960, 1600, 2560].map((width) => `/images/gaia-vandal-${width}.webp ${width}w`).join(', ')}
            src="/images/gaia-vandal-1600.webp"
            width={2560}
            height={700}
            alt="Gaia's Vengeance Vandal in blue"
            loading="lazy"
            className={styles.gun}
          />
          <dl className={`wrap ${styles.facts}`}>
            {gun.facts.map(([label, value]) => (
              <div key={label}>
                <dd className="t-head">{value}</dd>
                <dt className="t-small mt-1">{label}</dt>
              </div>
            ))}
          </dl>
          <p className="mt-9 flex flex-wrap justify-center gap-x-8 gap-y-3">
            <Link href={`/catalog/weapons/${gun.uuid}`} className="more">See the {gun.name}</Link>
            <Link href="/catalog/weapons" className="more">All {weaponCount} weapons</Link>
          </p>
        </section>
      )}

      <section className="tone-soft bg-canvas section">
        <div className="wrap">
          <h2 className="t-title max-w-[12em]">Built for the way you play.</h2>
          <div className={styles.features}>
            <Feature href="/lineups" title="Lineups" text="Save a clip or a few screenshots. Find it again mid-round." className={styles.wide}>
              <span className={styles.clips}>
                {clips.map((map, index) => (
                  <span key={map.uuid} className={styles.clip}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- small copy from /art */}
                    <img src={art(map.splash!, 640)} alt="" loading="lazy" />
                    <span>
                      <b>{['A site smoke', 'Post-plant molly', 'B main recon'][index]}</b>
                      <small>{map.displayName}</small>
                    </span>
                  </span>
                ))}
              </span>
            </Feature>
            <Feature href="/tools/team-builder" title="Team builder" text="Pick five. See if the roles add up.">
              <span className={styles.squad}>
                {five.map((agent) => (
                  // eslint-disable-next-line @next/next/no-img-element -- small copy from /art
                  <img key={agent.uuid} {...artSet(agent.displayIcon, ICON_WIDTHS, '96px')} alt="" loading="lazy" />
                ))}
              </span>
              <span className={styles.balance}>
                {ROLES.map((role, index) => (
                  <i key={role} className="role-wave" style={{ background: roleColor(role), height: `${[92, 58, 76, 44][index]}%`, ['--i' as string]: index }} />
                ))}
              </span>
            </Feature>
            <Feature href="/performance" title="Match log" text="Win rate, K/D and form, from scores you log or a screenshot.">
              <svg className={styles.chart} viewBox="0 0 400 170" preserveAspectRatio="none">
                <path d="M0 140 C40 120 60 128 100 112 S160 118 200 84 S260 92 300 58 S360 52 400 20 V170 H0Z" fill="var(--brand)" opacity="0.1" />
                <path d="M0 140 C40 120 60 128 100 112 S160 118 200 84 S260 92 300 58 S360 52 400 20" pathLength={1} className="chart-draw" fill="none" stroke="var(--brand)" strokeWidth="3.5" vectorEffect="non-scaling-stroke" />
              </svg>
            </Feature>
            <Feature href="/catalog" title="The whole catalog" text="Skins, bundles, player cards, sprays, ranks and seasons." className={styles.wide}>
              <span className={styles.stack}>
                {bundles.map((src) => (
                  // eslint-disable-next-line @next/next/no-img-element -- small copy from /art
                  <img key={src} src={art(src, 640)} alt="" loading="lazy" />
                ))}
              </span>
            </Feature>
          </div>
        </div>
      </section>

      <RoadmapBand />

      <section className={`tone-dark bg-canvas ${styles.close}`} data-band="" data-scrub="">
        <div className={`wrap ${styles.closeInner}`}>
          <div className={styles.closeCopy}>
            <h2 className="t-title">On your phone. On your laptop. Always yours.</h2>
            <p className="t-lead mt-5 max-w-[26em]">One free account keeps your lineups, matches and main agent in step. Only you can see them.</p>
            <div className="mt-8">
              <AccountBand />
            </div>
          </div>
          {last && <Portrait agent={last} sizes="(max-width:760px) 120vw, 820px" className={styles.closeArt} />}
        </div>
      </section>
    </div>
  );
}
