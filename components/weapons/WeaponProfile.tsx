import Link from 'next/link';
import { SkinGallery, type Skin } from './SkinGallery';
import { TIER_FALLBACK, wallPenetration, weaponArt, weaponGroup, type SkinTier, type Weapon } from '@/lib/game';
import styles from './weapons.module.css';

function label(value?: string | null) {
  return value?.split('::').pop()?.replace(/([a-z])([A-Z])/g, '$1 $2') ?? null;
}

function Bar({ name, value, max, unit, invert = false }: { name: string; value: number; max: number; unit?: string; invert?: boolean }) {
  const ratio = Math.max(0.04, Math.min(1, invert ? 1 - value / max + 0.15 : value / max));
  return (
    <div className={styles.bar}>
      <div className={styles.barHead}>
        <span>{name}</span>
        <b className="font-mono-hud">
          {value}
          {unit && <small>{unit}</small>}
        </b>
      </div>
      <div className={styles.barTrack}>
        <i style={{ width: `${ratio * 100}%` }} />
      </div>
    </div>
  );
}

export function WeaponProfile({ weapon, tiers = TIER_FALLBACK }: { weapon: Weapon; tiers?: Record<string, SkinTier> }) {
  const stats = weapon.weaponStats;
  const group = weaponGroup(weapon);
  const penetration = wallPenetration(stats?.wallPenetration);
  const skins: Skin[] = (weapon.skins ?? [])
    .filter((skin) => !/^(standard|random favorite)/i.test(skin.displayName))
    .map((skin) => ({
      uuid: skin.uuid,
      name: skin.displayName,
      image: skin.displayIcon || skin.chromas?.[0]?.displayIcon || skin.chromas?.find((chroma) => chroma.fullRender)?.fullRender || '',
      tier: skin.contentTierUuid ? tiers[skin.contentTierUuid] : undefined,
      chromas: skin.chromas?.length ?? 0,
      levels: skin.levels?.length ?? 0,
    }))
    .filter((skin) => skin.image)
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <article>
      <section className={`${styles.hero} grain`} aria-label={`${weapon.displayName} overview`}>
        <div className={`${styles.heroGrid} grid-bg`} aria-hidden="true" />
        <div className={styles.heroWord} data-depth="-0.3" data-side="x" aria-hidden="true">
          {weapon.displayName}
        </div>
        <div className={styles.heroInner}>
          <nav aria-label="Breadcrumb" className={styles.crumbs}>
            <Link href="/catalog/weapons">Weapons</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{weapon.displayName}</span>
          </nav>
          <div className={styles.heroRow}>
            <div>
              <span className="eyebrow">{weapon.shopData?.categoryText || group}</span>
              <h1 className={`${styles.heroName} display`}>{weapon.displayName}</h1>
              <div className={styles.tags}>
                <span className={styles.price}>{weapon.shopData ? `¤ ${weapon.shopData.cost.toLocaleString()}` : 'Free'}</span>
                {label(stats?.fireMode) && <span>{label(stats?.fireMode)}</span>}
                {label(stats?.feature) && <span>{label(stats?.feature)}</span>}
                {label(stats?.altFireType) && <span>Alt: {label(stats?.altFireType)}</span>}
                {stats?.adsStats && <span>{stats.adsStats.zoomMultiplier}× zoom</span>}
              </div>
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element -- remote weapon art */}
          <img className={styles.heroGun} data-depth="0.16" data-side="x" src={weaponArt(weapon)} alt={`${weapon.displayName}`} />
        </div>
      </section>

      {stats && (
        <section className={styles.section} aria-labelledby="stats-title">
          <span className="eyebrow">Spec sheet</span>
          <h2 id="stats-title" className="display">
            Stats
          </h2>
          <div className={styles.specGrid}>
            <div className={`${styles.specs} panel`}>
              <Bar name="Fire rate" value={stats.fireRate} max={16} unit="/s" />
              <Bar name="Magazine" value={stats.magazineSize} max={100} />
              <Bar name="Reload" value={stats.reloadTimeSeconds} max={5.5} unit="s" invert />
              <Bar name="Equip" value={stats.equipTimeSeconds} max={1.6} unit="s" invert />
              <Bar name="Run speed" value={Math.round(stats.runSpeedMultiplier * 100)} max={115} unit="%" />
              <Bar name="First shot spread" value={stats.firstBulletAccuracy} max={4} unit="°" invert />
              <div className={styles.pen}>
                <span>Wall penetration</span>
                <span className={styles.penBars} aria-label={`${label(stats.wallPenetration) ?? 'Unknown'} wall penetration`}>
                  {[1, 2, 3].map((level) => (
                    <i key={level} data-on={level <= penetration} />
                  ))}
                  <b>{label(stats.wallPenetration)}</b>
                </span>
              </div>
            </div>
            {stats.damageRanges.length > 0 && (
              <div className={`${styles.damage} panel`}>
                <h3>Damage by range{stats.shotgunPelletCount && stats.shotgunPelletCount > 1 ? ` · per pellet (×${stats.shotgunPelletCount})` : ''}</h3>
                <table>
                  <thead>
                    <tr>
                      <th scope="col">Range</th>
                      <th scope="col">Head</th>
                      <th scope="col">Body</th>
                      <th scope="col">Legs</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.damageRanges.map((range) => (
                      <tr key={range.rangeStartMeters}>
                        <th scope="row" className="font-mono-hud">
                          {range.rangeStartMeters}–{range.rangeEndMeters}m
                        </th>
                        {[range.headDamage, range.bodyDamage, range.legDamage].map((value, index) => (
                          <td key={index}>
                            <span className="font-mono-hud" data-lethal={index === 0 && value >= 150}>
                              {Math.round(value)}
                            </span>
                            <i style={{ width: `${Math.min(100, (value / 160) * 100)}%` }} />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className={styles.note}>Headshots at 150+ kill a full-armor target in one hit, marked in red.</p>
              </div>
            )}
          </div>
        </section>
      )}

      {skins.length > 0 && (
        <section className={styles.section} aria-labelledby="skins-title">
          <span className="eyebrow">Collection</span>
          <h2 id="skins-title" className="display">
            Skins
          </h2>
          <SkinGallery skins={skins} />
        </section>
      )}
    </article>
  );
}
