import { QuickLink } from '@/components/ui/QuickLink';
import { SectionHead, Stage, kit } from '@/components/catalog/kit';
import { art } from '@/lib/art';
import { WEAPON_GROUPS, weaponGroup, type Weapon } from '@/lib/game';
import { decimal, price } from './format';
import styles from './weapons.module.css';

/** The list answer carries one ready picture per gun, see slimRecord in services/valorant.ts. */
export type WeaponCard = Weapon & { render?: string | null };

const GROUP_TEXT: Record<string, string> = {
  Sidearm: 'Cheap picks for pistol rounds and saves.',
  SMG: 'Light, fast and best up close.',
  Shotgun: 'Made for tight corners.',
  Rifle: 'The guns that win most rounds.',
  Sniper: 'For holding long angles.',
  Heavy: 'Big magazines for spraying through walls.',
  Melee: 'Always with you, and always free.',
};

export function WeaponsBrowser({ weapons }: { weapons: WeaponCard[] }) {
  const groups = WEAPON_GROUPS.map((group) => ({
    ...group,
    items: weapons
      .filter((weapon) => weaponGroup(weapon) === group.key)
      .sort((a, b) => (a.shopData?.cost ?? 0) - (b.shopData?.cost ?? 0)),
  })).filter((group) => group.items.length);

  return (
    <div>
      <div className={`glass rail ${styles.jump}`}>
        <nav className="rail-track no-scrollbar" data-lens="" aria-label="Jump to weapon class">
          {groups.map((group) => (
            <a key={group.key} href={`#${group.key.toLowerCase()}`} className="chip">
              {group.label}
              <span className={styles.count}>{group.items.length}</span>
            </a>
          ))}
          <QuickLink href="/catalog/weapons?endpoint=weapon-skins" className="chip">
            All skins
          </QuickLink>
        </nav>
      </div>
      <div className={styles.groups}>
        {groups.map((group, groupIndex) => (
          <section key={group.key} id={group.key.toLowerCase()} aria-labelledby={`g-${group.key}`} className={styles.group}>
            <SectionHead id={`g-${group.key}`} title={group.label} text={GROUP_TEXT[group.key]} />
            <ul className={`${styles.list} stagger`}>
              {group.items.map((weapon, index) => {
                const stats = weapon.weaponStats;
                const first = groupIndex === 0 && index < 2;
                return (
                  <li key={weapon.uuid}>
                    <QuickLink href={`/catalog/weapons/${weapon.uuid}`} className={kit.item}>
                      {/* One size only: the pictures share a scale, so a pistol looks smaller than a rifle. */}
                      <Stage
                        shape="wide"
                        src={art(weapon.render || weapon.displayIcon, 640)}
                        loading={first ? 'eager' : 'lazy'}
                        fetchPriority={first ? 'high' : 'auto'}
                      />
                      <span className={styles.cardTop}>
                        <b>{weapon.displayName}</b>
                        <span>{price(weapon)}</span>
                      </span>
                      <span className={styles.cardStats}>
                        {stats ? (
                          <>
                            <span>
                              <b>{decimal(stats.fireRate)}</b> shots/s
                            </span>
                            <span>
                              <b>{stats.magazineSize}</b> bullets
                            </span>
                            {stats.damageRanges[0] && (
                              <span>
                                <b>{Math.round(stats.damageRanges[0].headDamage)}</b> to the head
                              </span>
                            )}
                          </>
                        ) : (
                          <span>
                            <b>{weapon.skins?.length ?? 0}</b> skins
                          </span>
                        )}
                      </span>
                    </QuickLink>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
