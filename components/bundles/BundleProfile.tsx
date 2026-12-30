import Link from 'next/link';
import { Caption, Crumbs, SectionHead, Stage, kit } from '@/components/catalog/kit';
import styles from '@/components/catalog/collections.module.css';
import { artSet } from '@/lib/art';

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

function itemArt(kind: string, image?: string | null) {
  if (!image) return {};
  if (kind === 'Player card') return artSet(image, [160, 240, 320], '(max-width:640px) 46vw, 220px');
  if (kind === 'Spray') return artSet(image, [160, 240, 320], '(max-width:640px) 36vw, 200px');
  if (kind === 'Buddy') return { src: image };
  return artSet(image, [320, 480], '(max-width:640px) 80vw, 380px');
}

export function BundleProfile({ bundle, items }: { bundle: Bundle; items: BundleItem[] }) {
  const banner = bundle.displayIcon || bundle.displayIcon2 || bundle.verticalPromoImage;
  const groups = ORDER.map((kind) => [kind, items.filter((item) => item.kind === kind)] as const).filter(([, list]) => list.length);
  const blurb = [bundle.extraDescription, bundle.promoDescription].find((text) => text && text.trim());
  return (
    <article>
      <Crumbs items={[['Bundles', '/catalog/bundles']]} current={bundle.displayName} />
      {banner && (
        // eslint-disable-next-line @next/next/no-img-element -- small copy from /art
        <img {...artSet(banner, [640, 960, 1280, 1920], '(max-width:640px) 155vw, 88vw')} alt="" fetchPriority="high" className={styles.banner} />
      )}
      <header className={styles.intro}>
        <h1 className={styles.title}>{bundle.displayName}</h1>
        {blurb && <p className={styles.lead}>{blurb}</p>}
        <p className={styles.count}>
          {items.length ? `${items.length} ${items.length === 1 ? 'item' : 'items'} in this bundle` : 'Item list not available for this bundle'}
        </p>
      </header>
      {groups.map(([kind, list]) => {
        const id = `group-${kind.toLowerCase().replace(' ', '-')}`;
        const shape = kind === 'Player card' ? 'tall' : kind === 'Weapon' || kind === 'Melee' ? 'wide' : 'square';
        return (
          <section key={kind} className={styles.block} aria-labelledby={id}>
            <SectionHead id={id} title={list.length > 1 ? (PLURAL[kind] ?? kind) : kind} />
            {kind === 'Title' ? (
              <ul className={kit.rows}>
                {list.map((item) => (
                  <li key={item.uuid}>
                    <Row item={item} />
                  </li>
                ))}
              </ul>
            ) : (
              <ul className={`${styles.grid} ${styles[shape]}`}>
                {list.map((item) => {
                  const card = (
                    <>
                      <Stage shape={shape} fill={shape === 'tall'} {...itemArt(kind, item.image)} />
                      <Caption title={item.name} />
                    </>
                  );
                  return (
                    <li key={item.uuid} className="min-w-0">
                      {item.href ? (
                        <Link href={item.href} prefetch={false} className={kit.item}>
                          {card}
                        </Link>
                      ) : (
                        <div className={kit.item}>{card}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        );
      })}
    </article>
  );
}

function Row({ item }: { item: BundleItem }) {
  const words = (
    <span>
      <b>{item.name}</b>
    </span>
  );
  return item.href ? (
    <Link href={item.href} prefetch={false} className={kit.row}>
      {words}
    </Link>
  ) : (
    <div className={kit.row}>{words}</div>
  );
}
