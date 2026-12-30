import Link from 'next/link';
import { PORTRAIT_WIDTHS, SCENE_WIDTHS, art, artSet } from '@/lib/art';
import { VALORANT_ENDPOINTS } from '@/lib/valorant-catalog';
import { CATEGORY_COPY } from './catalog-utils';
import { SectionHead, kit } from './kit';
import { PageHeader } from './PageHeader';
import styles from './collections.module.css';

type Group = {
  slug: string;
  title: string;
  description: string;
  collections: typeof VALORANT_ENDPOINTS[number][];
};

function titleCase(value: string) {
  return value.replaceAll('-', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getGroups(): Group[] {
  const categories = [...new Set(VALORANT_ENDPOINTS.map((endpoint) => endpoint.category))];
  return categories.map((slug) => {
    const endpoints = VALORANT_ENDPOINTS.filter((endpoint) => endpoint.category === slug);
    const root = endpoints.find((endpoint) => endpoint.id === slug);
    return {
      slug,
      title: root?.label ?? titleCase(slug),
      description: CATEGORY_COPY[slug] ?? `Explore ${titleCase(slug).toLowerCase()} game data.`,
      collections: endpoints.filter((endpoint) => endpoint.dataShape === 'collection'),
    };
  });
}

/** How the full list is split up. Anything not named here lands in the last group. */
const SHELVES: Array<[title: string, slugs: string[]]> = [
  ['Play', ['agents', 'maps', 'weapons', 'gamemodes', 'gear']],
  ['Collect', ['bundles', 'player-cards', 'player-titles', 'sprays', 'buddies', 'flex', 'level-borders', 'content-tiers', 'content-editions']],
  ['Progress', ['competitive-tiers', 'seasons', 'contracts', 'events', 'missions']],
  ['Game data', []],
];

const MEDIA = 'https://media.valorant-api.com/';
const JETT = `${MEDIA}agents/add6443a-41bd-e414-f6ad-e58d267f4e95/fullportrait.png`;
const VANDAL = `${MEDIA}weaponskinchromas/19629ae1-4996-ae98-7742-24a240d41f99/fullrender.png`;
const ASCENT = `${MEDIA}maps/7eaecc1b-4337-bbf6-6ab9-04b8f06b3319/splash.png`;
const REAVER = `${MEDIA}weaponskinchromas/2bd28382-48c6-8579-83e8-e9b64b783de3/fullrender.png`;
const ELDERFLAME = `${MEDIA}bundles/1ba50cf0-46dd-848f-13a9-dc92fb0a3e3b/displayicon.png`;
const RADIANT = `${MEDIA}competitivetiers/03621f52-342b-cf4e-4f86-9350a49c6d04/27/largeicon.png`;
const CARDS = ['8bbdc250-4ffc-f6ba-61a0-0d84c4756a4e', '6e3d1cd3-4494-8b21-cbc7-0797e8de75db', 'df3adf8c-4fa3-5f57-544d-eabf8b68713d'].map(
  (id) => `${MEDIA}playercards/${id}/largeart.png`,
);

/* eslint-disable @next/next/no-img-element -- small copies of game art from /art */
function Tiles() {
  return (
    <div className={styles.hub}>
      <Link href="/catalog/agents" className={`${styles.tile} ${styles.agents} tone-dark`} data-size="lead">
        <b>Agents</b>
        <span>Every kit, role and story.</span>
        <img className={styles.figure} {...artSet(JETT, PORTRAIT_WIDTHS, '(max-width:900px) 600px, 900px')} alt="" fetchPriority="high" />
      </Link>
      <Link href="/catalog/maps" className={`${styles.tile} tone-dark`} data-size="large" data-photo="">
        <b>Maps</b>
        <span>Layouts, sites and callouts.</span>
        <img className={styles.cover} {...artSet(ASCENT, SCENE_WIDTHS, '(max-width:900px) 130vw, 760px')} alt="" />
      </Link>
      <Link href="/catalog/weapons" className={`${styles.tile} ${styles.lit}`} data-size="large">
        <b>Weapons</b>
        <span>Cost, damage and fire rate for every gun.</span>
        <img className={styles.gun} src={art(VANDAL, 640)} alt="" />
      </Link>
      <Link href="/catalog/weapons?endpoint=weapon-skins" className={`${styles.tile} ${styles.lit}`}>
        <b>Skins</b>
        <span>All of them, by edition.</span>
        <img className={styles.resting} {...artSet(REAVER, [240, 320, 480], '(max-width:900px) 40vw, 280px')} alt="" loading="lazy" />
      </Link>
      <Link href="/catalog/bundles" className={`${styles.tile} tone-dark`} data-photo="">
        <b>Bundles</b>
        <span>Store collections, piece by piece.</span>
        <img className={styles.cover} {...artSet(ELDERFLAME, [480, 640, 800], '(max-width:900px) 100vw, 620px')} alt="" loading="lazy" />
      </Link>
      <Link href="/catalog/competitive-tiers" className={`${styles.tile} tone-dark`}>
        <b>Ranks</b>
        <span>Iron to Radiant.</span>
        <img className={styles.resting} src={art(RADIANT, 320)} alt="" loading="lazy" />
      </Link>
      <Link href="/catalog/player-cards" className={styles.tile}>
        <b>Player cards</b>
        <span>Full artwork for every card.</span>
        <span className={styles.fan} aria-hidden="true">
          {CARDS.map((card) => (
            <img key={card} src={art(card, 240)} alt="" loading="lazy" />
          ))}
        </span>
      </Link>
    </div>
  );
}
/* eslint-enable @next/next/no-img-element */

function Entry({ group }: { group: Group }) {
  const parts = group.collections.filter((item) => item.id !== group.slug);
  return (
    <li className={styles.entry}>
      <div>
        <Link className={styles.main} href={`/catalog/${group.slug}`}>
          {group.title}
        </Link>
        <p>{group.description}</p>
      </div>
      {parts.length > 0 && (
        <nav aria-label={`Inside ${group.title}`}>
          {parts.map((item) => (
            <Link key={item.id} href={`/catalog/${group.slug}?endpoint=${item.id}`}>
              {item.label}
            </Link>
          ))}
        </nav>
      )}
      <i aria-hidden="true">›</i>
    </li>
  );
}

export function CatalogIndex({ query }: { query: string }) {
  const groups = getGroups();
  const term = query.toLowerCase();
  const visible = groups.flatMap((group) => {
    const matches = [group.title, group.slug, group.description].some((text) => text.toLowerCase().includes(term));
    const collections = matches ? group.collections : group.collections.filter((item) => item.label.toLowerCase().includes(term));
    return matches || collections.length ? [{ ...group, collections }] : [];
  });
  const placed = new Set(SHELVES.flatMap(([, slugs]) => slugs));
  const shelves = SHELVES.map(([title, slugs], index) => ({
    title,
    list:
      index === SHELVES.length - 1
        ? visible.filter((group) => !placed.has(group.slug))
        : slugs.flatMap((slug) => visible.filter((group) => group.slug === slug)),
  })).filter((shelf) => shelf.list.length);

  return (
    <div className="w-full">
      <PageHeader
        title={query ? 'Results' : 'Catalog'}
        text={
          query
            ? `${visible.length} matching ${visible.length === 1 ? 'category' : 'categories'} for “${query}”.`
            : 'Agents, maps and weapons, plus every cosmetic, rank, contract and season in one place.'
        }
        aside={
          <form action="/catalog" className="w-[min(340px,86vw)]">
            <input name="q" defaultValue={query} type="search" placeholder="Filter collections" className="field" aria-label="Filter collections" />
          </form>
        }
      />
      {!query && <Tiles />}
      <section aria-label="Collections" className={query ? undefined : styles.block}>
        {!query && <SectionHead id="all-collections" title="All collections" text={`${visible.length} ways into the game's data.`} />}
        {visible.length ? (
          <div className={styles.groups}>
            {shelves.map((shelf) => (
              <div key={shelf.title} className={styles.group}>
                <h3>{shelf.title}</h3>
                <ul className={kit.rows}>
                  {shelf.list.map((group) => (
                    <Entry key={group.slug} group={group} />
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ) : (
          <div className={kit.empty}>
            <b>No matches</b>
            Try another name, such as maps or weapon skins.
          </div>
        )}
        {query && (
          <Link className="btn btn-ghost mt-8" href="/catalog">
            Clear search
          </Link>
        )}
      </section>
    </div>
  );
}
