import Link from 'next/link';
import { Hero, type SpotlightAgent } from './Hero';
import {
  ROLES,
  ROLE_BLURB,
  roleColor,
  mapSites,
  type Agent,
  type GameMap,
  type Weapon,
} from '@/lib/game';
import styles from './home.module.css';

const SPOTLIGHT = [
  {
    name: 'Jett',
    role: 'Duelist',
    origin: 'South Korea',
    id: 'add6443a-41bd-e414-f6ad-e58d267f4e95',
    description:
      'Jett rides the wind to reach high ground, dash through danger and strike with a storm of throwing knives.',
  },
  {
    name: 'Phoenix',
    role: 'Duelist',
    origin: 'United Kingdom',
    id: 'eb93336a-449b-9c1b-0a54-a891f7921d69',
    description:
      'Phoenix bends fire around corners and turns it into a wall of cover. His own flames can restore his health.',
  },
  {
    name: 'Viper',
    role: 'Controller',
    origin: 'United States',
    id: '707eab51-4836-f488-046a-cda6bf494859',
    description:
      'Viper splits a site with a toxic screen and controls sightlines with a poison cloud. Both draw from the same fuel supply.',
  },
  {
    name: 'Omen',
    role: 'Controller',
    origin: 'Unknown',
    id: '8e253930-4c05-31dd-1b6c-968525494517',
    description:
      'Omen casts shadows across the map, limits enemy vision and slips into unexpected positions with short teleports.',
  },
  {
    name: 'Reyna',
    role: 'Duelist',
    origin: 'Mexico',
    id: 'a3bfb853-43b2-7238-a4f1-ad90e9e46bcc',
    description:
      'Reyna draws power from fallen opponents. Each soul orb gives her a choice between healing and briefly becoming intangible.',
  },
];

const FEATURED_MAPS = ['Ascent', 'Lotus', 'Haven', 'Sunset', 'Bind', 'Split'];
const LOCAL_MAP_ART: Record<string, string> = {
  Ascent: '/dashboard/ascent.webp',
  Haven: '/dashboard/haven.webp',
  Lotus: '/dashboard/lotus.webp',
  Sunset: '/dashboard/sunset.webp',
};

function Arrow({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M4 12h15m-6-6 6 6-6 6" />
    </svg>
  );
}

function SectionHead({ eyebrow, title, text, href, cta }: { eyebrow: string; title: string; text?: string; href?: string; cta?: string }) {
  return (
    <div className={styles.head}>
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h2 className="display">{title}</h2>
        {text && <p>{text}</p>}
      </div>
      {href && (
        <Link className={styles.more} href={href}>
          {cta} <Arrow />
        </Link>
      )}
    </div>
  );
}

export function HomePage({ agents, maps, weapons }: { agents: Agent[]; maps: GameMap[]; weapons: Weapon[] }) {
  const byId = new Map(agents.map((agent) => [agent.uuid, agent]));
  const spotlight: SpotlightAgent[] = SPOTLIGHT.map((item) => ({
    ...item,
    abilities: (byId.get(item.id)?.abilities ?? [])
      .filter((ability) => ability.displayIcon)
      .slice(0, 4)
      .map((ability) => ({ name: ability.displayName, icon: ability.displayIcon! })),
  }));
  const featuredMaps = FEATURED_MAPS.map((name) => maps.find((map) => map.displayName === name)).filter(
    (map): map is GameMap => Boolean(map),
  );
  const callouts = maps.reduce((sum, map) => sum + (map.callouts?.length ?? 0), 0);
  const [feature, ...guns] = weapons;

  return (
    <>
      <Hero agents={spotlight} />
      <div className={styles.page}>
        <section aria-label="At a glance" className={styles.stats}>
          <div className={styles.stat}>
            <b>{agents.length || '—'}</b>
            <span>Agents</span>
          </div>
          <div className={styles.stat}>
            <b>{maps.length || '—'}</b>
            <span>Competitive maps</span>
          </div>
          <div className={styles.stat}>
            <b>{callouts || '—'}</b>
            <span>Map callouts</span>
          </div>
          <div className={styles.stat}>
            <b>4</b>
            <span>Roles</span>
          </div>
        </section>

        {agents.length > 0 && (
          <section aria-labelledby="roles-title">
            <SectionHead
              eyebrow="Find your main"
              title="Pick a role"
              text="Every agent fits one of four jobs. Start with the one that matches how you like to play."
              href="/catalog/agents"
              cta="Full roster"
            />
            <h2 id="roles-title" className="sr-only">Roles</h2>
            <div className={styles.roles}>
              {ROLES.map((role) => {
                const members = agents.filter((agent) => agent.role?.displayName === role);
                const icon = members[0]?.role?.displayIcon;
                return (
                  <Link
                    key={role}
                    href={`/catalog/agents?role=${role.toLowerCase()}`}
                    className={styles.roleCard}
                    style={{ ['--accent' as string]: roleColor(role) }}
                  >
                    <div className={styles.roleTop}>
                      <span className={styles.roleIcon}>
                        {/* eslint-disable-next-line @next/next/no-img-element -- remote game icon */}
                        {icon && <img src={icon} alt="" />}
                      </span>
                      <span className={`${styles.roleCount} font-mono-hud`}>{String(members.length).padStart(2, '0')} agents</span>
                    </div>
                    <h3 className="display">{role}</h3>
                    <p>{ROLE_BLURB[role]}</p>
                    <div className={styles.faces} aria-hidden="true">
                      {members.slice(0, 5).map((agent) => (
                        // eslint-disable-next-line @next/next/no-img-element -- remote game icon
                        <img key={agent.uuid} src={agent.displayIconSmall || agent.displayIcon} alt="" loading="lazy" />
                      ))}
                      {members.length > 5 && <em>+{members.length - 5}</em>}
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {featuredMaps.length > 0 && (
          <section aria-labelledby="maps-title">
            <SectionHead
              eyebrow="Battlegrounds"
              title="The map pool"
              text="Layouts, callouts and site counts for every competitive map."
              href="/catalog/maps"
              cta="All maps"
            />
            <h2 id="maps-title" className="sr-only">Maps</h2>
            <div className={styles.bento}>
              {featuredMaps.map((map, position) => {
                const sites = mapSites(map);
                const art = position === 0 ? map.splash : LOCAL_MAP_ART[map.displayName] || map.listViewIconTall || map.splash;
                return (
                  <Link key={map.uuid} href={`/catalog/maps/${map.uuid}`} className={styles.mapTile}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- remote and local map art */}
                    {art && <img src={art} alt="" loading={position < 2 ? 'eager' : 'lazy'} />}
                    {map.coordinates && <span className={`${styles.coords} font-mono-hud`}>{map.coordinates}</span>}
                    <span className={styles.go} aria-hidden="true">
                      <Arrow size={16} />
                    </span>
                    <h3 className="display">{map.displayName}</h3>
                    <div className={styles.mapMeta}>
                      {sites && <span>{sites} sites</span>}
                      {map.callouts?.length ? <span>{map.callouts.length} callouts</span> : null}
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {feature && (
          <section aria-labelledby="arsenal-title">
            <SectionHead
              eyebrow="Arsenal"
              title="Know your guns"
              text="Cost, fire rate, magazine and damage falloff for every weapon, plus every skin."
              href="/catalog/weapons"
              cta="All weapons"
            />
            <h2 id="arsenal-title" className="sr-only">Weapons</h2>
            <div className={styles.arsenal}>
              <Link href={`/catalog/weapons/${feature.uuid}`} className={styles.featureGun}>
                <div>
                  <span className="eyebrow">{feature.shopData?.categoryText || 'Rifle'}</span>
                  <h3 className="display" style={{ marginTop: 12 }}>
                    {feature.displayName}
                  </h3>
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element -- remote weapon art */}
                <img src={feature.displayIcon} alt="" />
                {feature.weaponStats && (
                  <div className={styles.gunStats}>
                    {feature.shopData && (
                      <div>
                        <b>{feature.shopData.cost.toLocaleString()}</b>
                        <span>Creds</span>
                      </div>
                    )}
                    <div>
                      <b>{feature.weaponStats.fireRate}</b>
                      <span>Rounds / sec</span>
                    </div>
                    <div>
                      <b>{feature.weaponStats.magazineSize}</b>
                      <span>Magazine</span>
                    </div>
                    {feature.weaponStats.damageRanges[0] && (
                      <div>
                        <b>{Math.round(feature.weaponStats.damageRanges[0].headDamage)}</b>
                        <span>Headshot</span>
                      </div>
                    )}
                  </div>
                )}
              </Link>
              <div className={styles.gunList}>
                {guns.slice(0, 4).map((gun) => (
                  <Link key={gun.uuid} href={`/catalog/weapons/${gun.uuid}`} className={styles.gun}>
                    <small>{gun.shopData?.categoryText || gun.category.split('::').pop()}</small>
                    {/* eslint-disable-next-line @next/next/no-img-element -- remote weapon art */}
                    <img src={gun.displayIcon} alt="" loading="lazy" />
                    <div className="flex items-end justify-between">
                      <h4>{gun.displayName}</h4>
                      {gun.shopData && <span className="font-mono-hud text-xs text-[#a9b1bd]">¤ {gun.shopData.cost}</span>}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        <section className={styles.tracker} aria-labelledby="tracker-title">
          <div>
            <span className="eyebrow">Your match log</span>
            <h2 id="tracker-title" className="display">Track every match</h2>
            <p>
              Log the score and your K/D/A after each game. Valorix turns it into win rate, K/D and form, saved right
              in your browser.
            </p>
            <Link className="btn btn-primary" href="/performance">
              Open my stats <Arrow />
            </Link>
          </div>
          <div className={styles.preview} aria-hidden="true">
            <div className={styles.previewHead}>
              <span>Example dashboard</span>
              <span>Last 8</span>
            </div>
            <div className={styles.kpis}>
              <div>
                <b>62%</b>
                <span>Win rate</span>
              </div>
              <div>
                <b>1.24</b>
                <span>K/D</span>
              </div>
              <div>
                <b>18.4</b>
                <span>Avg kills</span>
              </div>
            </div>
            <svg viewBox="0 0 300 80" width="100%" height="80" preserveAspectRatio="none">
              <defs>
                <linearGradient id="home-spark" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0" stopColor="#ff4655" stopOpacity="0.35" />
                  <stop offset="1" stopColor="#ff4655" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d="M0 58 L40 44 L80 52 L120 30 L160 36 L200 18 L240 28 L300 10 L300 80 L0 80 Z" fill="url(#home-spark)" />
              <path d="M0 58 L40 44 L80 52 L120 30 L160 36 L200 18 L240 28 L300 10" fill="none" stroke="#ff4655" strokeWidth="2" />
            </svg>
            <div className={styles.form} style={{ marginTop: 16 }}>
              {'WWLWLWWW'.split('').map((result, index) => (
                <i key={index} className={result === 'W' ? styles.w : styles.l}>
                  {result}
                </i>
              ))}
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
