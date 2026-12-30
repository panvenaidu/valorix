import type { Metadata } from 'next';
import { CatalogFrame } from '@/components/catalog/CatalogFrame';
import { Landing, type HomeGun } from '@/components/landing/Landing';
import { Welcome } from '@/components/welcome/Welcome';
import { cleanAgents, isStandardMap, weaponArt, type Agent, type GameMap, type Weapon } from '@/lib/game';
import { listValorantCatalog } from '@/services/valorant';

export const revalidate = 3600;
export const metadata: Metadata = { alternates: { canonical: '/' } };

const SHOWN = 'Vandal';
function homeGun(weapons: Array<Weapon & { render?: string | null }>): HomeGun | null {
  const gun = weapons.find((weapon) => weapon.displayName === SHOWN);
  const stats = gun?.weaponStats;
  if (!gun || !stats) return null;
  const head = stats.damageRanges[0]?.headDamage;
  return {
    uuid: gun.uuid,
    name: gun.displayName,
    art: gun.render || weaponArt(gun),
    facts: [
      ...(gun.shopData ? [['Credits', gun.shopData.cost.toLocaleString('en-US')] as [string, string]] : []),
      ['Rounds a second', String(stats.fireRate)],
      ['Magazine', String(stats.magazineSize)],
      ...(head ? [['Headshot damage', String(Math.round(head))] as [string, string]] : []),
    ],
  };
}

export default async function Home() {
  const [agents, maps, weapons, bundles] = await Promise.allSettled([
    listValorantCatalog<Agent>('agents', { filters: { isPlayableCharacter: true } }),
    listValorantCatalog<GameMap>('maps'),
    listValorantCatalog<Weapon>('weapons'),
    listValorantCatalog<{ displayIcon?: string | null }>('bundles'),
  ]);
  return (
    <>
      <Welcome />
      <CatalogFrame wide>
        <Landing
          agents={agents.status === 'fulfilled' ? cleanAgents(agents.value.data) : []}
          maps={maps.status === 'fulfilled' ? maps.value.data.filter(isStandardMap) : []}
          weaponCount={weapons.status === 'fulfilled' ? weapons.value.data.length : 0}
          gun={weapons.status === 'fulfilled' ? homeGun(weapons.value.data) : null}
          bundles={bundles.status === 'fulfilled' ? bundles.value.data.flatMap((bundle) => bundle.displayIcon ?? []).slice(0, 3) : []}
        />
      </CatalogFrame>
    </>
  );
}
