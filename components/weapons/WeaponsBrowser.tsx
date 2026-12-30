import Link from 'next/link';
import { WEAPON_GROUPS, weaponGroup, type Weapon } from '@/lib/game';
import styles from './weapons.module.css';

export function WeaponsBrowser({ weapons }: { weapons: Weapon[] }) {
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
            <span className="font-mono-hud opacity-60">{group.items.length}</span>
          </a>
        ))}
        <Link href="/catalog/weapons?endpoint=weapon-skins" className="chip" style={{ ['--chip' as string]: 'var(--warn)' }}>
          All skins →
        </Link>
      </nav>
      </div>
      <div className={styles.groups}>
        {groups.map((group) => (
          <section key={group.key} id={group.key.toLowerCase()} aria-labelledby={`g-${group.key}`} className={styles.group}>
            <div className={styles.groupHead}>
              <h2 id={`g-${group.key}`} className="display">
                {group.label}
              </h2>
              <span className="font-mono-hud">{String(group.items.length).padStart(2, '0')}</span>
            </div>
            <ul className={`${styles.list} stagger`}>
              {group.items.map((weapon) => {
                const stats = weapon.weaponStats;
                return (
                  <li key={weapon.uuid}>
                    <Link href={`/catalog/weapons/${weapon.uuid}`} data-fx="" className={styles.card}>
                      <span className={styles.cardTop}>
                        <span className={`${styles.cardName} display`}>{weapon.displayName}</span>
                        <span className={`${styles.cost} font-mono-hud`}>
                          {weapon.shopData ? `¤ ${weapon.shopData.cost.toLocaleString()}` : 'Free'}
                        </span>
                      </span>
                      {/* eslint-disable-next-line @next/next/no-img-element -- remote weapon art */}
                      <img src={weapon.displayIcon} alt="" loading="lazy" />
                      {stats ? (
                        <span className={styles.cardStats}>
                          <span>
                            <b>{stats.fireRate}</b>
                            <small>Fire rate</small>
                          </span>
                          <span>
                            <b>{stats.magazineSize}</b>
                            <small>Mag</small>
                          </span>
                          <span>
                            <b>{stats.damageRanges[0] ? Math.round(stats.damageRanges[0].headDamage) : '—'}</b>
                            <small>Head</small>
                          </span>
                        </span>
                      ) : (
                        <span className={styles.cardStats}>
                          <span>
                            <b>{weapon.skins?.length ?? 0}</b>
                            <small>Skins</small>
                          </span>
                        </span>
                      )}
                    </Link>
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
