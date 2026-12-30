import type { WeaponCard } from '@/components/weapons/WeaponsBrowser';
import { listValorantCatalog } from '@/services/valorant';

export const dynamic = 'force-static';
export const revalidate = 21600;

/** The skins each gun can put on in the weapons list. Asked for on the first move or scroll, so the page itself stays light. */
export async function GET() {
  const { data } = await listValorantCatalog<WeaponCard>('weapons');
  return Response.json(Object.fromEntries(data.map((weapon) => [weapon.uuid, weapon.showcase ?? []])));
}
