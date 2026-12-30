import { Crumbs, SectionHead } from '@/components/catalog/kit';
import { art } from '@/lib/art';
import { TIER_FALLBACK, wallPenetration, weaponArt, weaponGroup, type SkinTier, type Weapon } from '@/lib/game';
import { SkinGallery, type Skin } from './SkinGallery';
import { decimal, price, words } from './format';
import styles from './weapons.module.css';

/** The length of the bar says how good the number is, so slow reloads get a short one. */
function Spec({ name, value, max, unit, invert = false }: { name: string; value: number; max: number; unit?: string; invert?: boolean }) {
  const ratio = Math.max(0.04, Math.min(1, invert ? 1 - value / max + 0.15 : value / max));
  return (
    <div className={styles.spec}>
      <dt>{name}</dt>
      <dd>
        {decimal(value)}
        {unit && <small>{unit}</small>}
      </dd>
      <dd className={styles.track} aria-hidden="true">
        <i style={{ width: `${ratio * 100}%` }} />
      </dd>
    </div>
  );
}

export function WeaponProfile({ weapon, tiers = TIER_FALLBACK }: { weapon: Weapon; tiers?: Record<string, SkinTier> }) {
  const stats = weapon.weaponStats;
  const kind = (weapon.shopData?.categoryText || weaponGroup(weapon)).replace(/ [A-Z](?=[a-z])/g, (part) => part.toLowerCase());
  const penetration = wallPenetration(stats?.wallPenetration);
  const pellets = stats?.shotgunPelletCount ?? 1;
  const traits = [
    words(stats?.fireMode),
    words(stats?.feature),
    words(stats?.altFireType),
    stats?.adsStats ? `${stats.adsStats.zoomMultiplier}× zoom` : null,
  ].filter(Boolean);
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
      <section className={styles.hero} aria-label={`${weapon.displayName} overview`}>
        <div className="wrap">
          <Crumbs items={[['Weapons', '/catalog/weapons']]} current={weapon.displayName} />
          <div className={styles.heroCopy}>
            <h1>{weapon.displayName}</h1>
            <p className={styles.lead}>
              {kind}. {price(weapon)}.
            </p>
            {traits.length > 0 && <p className={styles.traits}>{traits.join(' · ')}</p>}
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element -- small copy from /art */}
          <img className={styles.gun} src={art(weaponArt(weapon), 640)} alt={weapon.displayName} fetchPriority="high" />
        </div>
      </section>

      {stats && (
        <section className="wrap section" aria-labelledby="stats-title">
          <SectionHead id="stats-title" title="Stats" text="A longer bar is better." />
          <dl className={styles.specs}>
            <Spec name="Fire rate" value={stats.fireRate} max={16} unit="shots/s" />
            <Spec name="Magazine" value={stats.magazineSize} max={100} unit="bullets" />
            <Spec name="Reload" value={stats.reloadTimeSeconds} max={5.5} unit="s" invert />
            <Spec name="Equip" value={stats.equipTimeSeconds} max={1.6} unit="s" invert />
            <Spec name="Run speed" value={Math.round(stats.runSpeedMultiplier * 100)} max={115} unit="%" />
            <Spec name="First shot spread" value={stats.firstBulletAccuracy} max={4} unit="°" invert />
            <div className={styles.spec}>
              <dt>Wall penetration</dt>
              <dd>{words(stats.wallPenetration) ?? 'Unknown'}</dd>
              <dd className={styles.steps} aria-hidden="true">
                {[1, 2, 3].map((level) => (
                  <i key={level} data-on={level <= penetration} />
                ))}
              </dd>
            </div>
          </dl>

          {stats.damageRanges.length > 0 && (
            <div className={styles.damage}>
              <h3>Damage by distance</h3>
              {pellets > 1 && <p>For each of the {pellets} pellets in a shot.</p>}
              <table>
                <thead>
                  <tr>
                    <th scope="col">Distance</th>
                    <th scope="col">Head</th>
                    <th scope="col">Body</th>
                    <th scope="col">Legs</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.damageRanges.map((range) => (
                    <tr key={range.rangeStartMeters}>
                      <th scope="row">
                        {range.rangeStartMeters}–{range.rangeEndMeters} m
                      </th>
                      <td data-lethal={range.headDamage >= 150}>
                        {Math.round(range.headDamage)}
                        {range.headDamage >= 150 && <small>One shot</small>}
                      </td>
                      <td>{Math.round(range.bodyDamage)}</td>
                      <td>{Math.round(range.legDamage)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {stats.damageRanges.some((range) => range.headDamage >= 150) && (
                <p>“One shot” means a headshot takes down an enemy with full armor.</p>
              )}
            </div>
          )}
        </section>
      )}

      {skins.length > 0 && (
        <section className={`wrap ${styles.skinsBand}`} aria-labelledby="skins-title">
          <SectionHead id="skins-title" title="Skins" text="Open one to see its colors and upgrades." />
          <SkinGallery skins={skins} />
        </section>
      )}
    </article>
  );
}
