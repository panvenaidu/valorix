export type Agent = {
  uuid: string;
  displayName: string;
  description: string;
  developerName?: string;
  displayIcon: string;
  displayIconSmall?: string;
  bustPortrait?: string | null;
  fullPortrait?: string | null;
  fullPortraitV2?: string | null;
  killfeedPortrait?: string | null;
  background?: string | null;
  backgroundGradientColors?: string[];
  isPlayableCharacter: boolean;
  role?: { uuid: string; displayName: string; description: string; displayIcon: string } | null;
  abilities?: Array<{
    slot: string;
    displayName: string;
    description: string;
    displayIcon?: string | null;
  }>;
};

export type GameMap = {
  uuid: string;
  displayName: string;
  narrativeDescription?: string | null;
  tacticalDescription?: string | null;
  coordinates?: string | null;
  displayIcon?: string | null;
  listViewIcon?: string | null;
  listViewIconTall?: string | null;
  splash?: string | null;
  stylizedBackgroundImage?: string | null;
  premierBackgroundImage?: string | null;
  mapUrl?: string;
  xMultiplier?: number;
  yMultiplier?: number;
  xScalarToAdd?: number;
  yScalarToAdd?: number;
  callouts?: Array<{
    regionName: string;
    superRegionName: string;
    location: { x: number; y: number };
  }> | null;
};

export type DamageRange = {
  rangeStartMeters: number;
  rangeEndMeters: number;
  headDamage: number;
  bodyDamage: number;
  legDamage: number;
};

export type Weapon = {
  uuid: string;
  displayName: string;
  category: string;
  displayIcon: string;
  killStreamIcon?: string;
  defaultSkinUuid?: string;
  weaponStats?: {
    fireRate: number;
    magazineSize: number;
    runSpeedMultiplier: number;
    equipTimeSeconds: number;
    reloadTimeSeconds: number;
    firstBulletAccuracy: number;
    shotgunPelletCount?: number;
    wallPenetration?: string;
    feature?: string | null;
    fireMode?: string | null;
    altFireType?: string | null;
    adsStats?: { zoomMultiplier: number; fireRate: number } | null;
    damageRanges: DamageRange[];
  } | null;
  shopData?: { cost: number; category: string; categoryText: string } | null;
  skins?: Array<{
    uuid: string;
    displayName: string;
    displayIcon?: string | null;
    wallpaper?: string | null;
    contentTierUuid?: string | null;
    chromas?: Array<{ uuid: string; displayName: string; displayIcon?: string | null; fullRender?: string | null; swatch?: string | null }>;
    levels?: Array<{ uuid: string; displayName: string; streamedVideo?: string | null }>;
  }>;
};

export type ContentTier = { uuid: string; displayName: string; devName?: string; rank?: number; highlightColor?: string; displayIcon?: string | null };
export type SkinTier = { name: string; color: string; icon?: string | null; rank: number };

/** Fallback names for the edition tiers in case the tier list cannot load. */
export const TIER_FALLBACK: Record<string, SkinTier> = {
  '12683d76-48d7-84a3-4e09-6985794f0445': { name: 'Select', color: '#5a9fe2', rank: 0 },
  '0cebb8be-46d7-c12a-d306-e9907bfc5a25': { name: 'Deluxe', color: '#009587', rank: 1 },
  '60bca009-4182-7998-dee7-b8a2558dc369': { name: 'Premium', color: '#d1548d', rank: 2 },
  'e046854e-406c-37f4-6607-19a9ba8426fc': { name: 'Exclusive', color: '#f5955b', rank: 3 },
  '411e4a55-4e59-7757-41f0-86a53f101bb5': { name: 'Ultra', color: '#fad663', rank: 4 },
};

export function tierMap(list: ContentTier[] | undefined): Record<string, SkinTier> {
  const map: Record<string, SkinTier> = { ...TIER_FALLBACK };
  for (const tier of list ?? []) {
    map[tier.uuid] = {
      name: tier.devName || tier.displayName.replace(/ Edition$/i, ''),
      color: hex(tier.highlightColor, TIER_FALLBACK[tier.uuid]?.color ?? '#8a93a1'),
      icon: tier.displayIcon,
      rank: tier.rank ?? TIER_FALLBACK[tier.uuid]?.rank ?? 0,
    };
  }
  return map;
}

/** Sharpest render of a weapon: its default skin's full render, else the shop icon. */
export function weaponArt(weapon: Weapon) {
  const standard = weapon.skins?.find((skin) => /^standard /i.test(skin.displayName)) ?? weapon.skins?.find((skin) => skin.uuid === weapon.defaultSkinUuid);
  return standard?.chromas?.find((chroma) => chroma.fullRender)?.fullRender || weapon.displayIcon;
}

/** Competitive rotation. Update when Riot changes the pool. Last checked: Patch 13.11, V26 Act 6, December 2026. */
export const MAP_POOL = ['Abyss', 'Bind', 'Corrode', 'Haven', 'Lotus', 'Summit', 'Sunset'];
export const MAP_POOL_PATCH = 'Patch 13.11';
export function inPool(map: Pick<GameMap, 'displayName'>) {
  return MAP_POOL.includes(map.displayName);
}

export const ROLES = ['Duelist', 'Initiator', 'Controller', 'Sentinel'] as const;
export type RoleName = (typeof ROLES)[number];

/** Named in app/theme.css, so each theme and tone gets a shade that reads well on it. */
export const ROLE_COLOR: Record<string, string> = {
  Duelist: 'var(--role-duelist)',
  Initiator: 'var(--role-initiator)',
  Controller: 'var(--role-controller)',
  Sentinel: 'var(--role-sentinel)',
};

export const ROLE_BLURB: Record<string, string> = {
  Duelist: 'Self-sufficient fraggers who take first contact and open the site.',
  Initiator: 'Scouts and disruptors who set up the team for the next engagement.',
  Controller: 'Smokes and walls that slice the map and shape every fight.',
  Sentinel: 'Defensive experts who lock down sites and watch the flanks.',
};

export function roleColor(role?: string | null) {
  return (role && ROLE_COLOR[role]) || 'var(--brand-ink)';
}

/** valorant-api colors come as RRGGBBAA. */
export function hex(value?: string | null, fallback = '#1b2430') {
  if (!value || !/^[0-9a-f]{6,8}$/i.test(value)) return fallback;
  return `#${value.slice(0, 6)}`;
}

export function agentGradient(agent: Pick<Agent, 'backgroundGradientColors'>) {
  const colors = agent.backgroundGradientColors ?? [];
  return [hex(colors[0], '#ff8a8a'), hex(colors[1], '#a24152'), hex(colors[2], '#4b1d2d'), hex(colors[3], '#1a0f18')];
}

export function agentArt(agent: Agent) {
  return agent.fullPortraitV2 || agent.fullPortrait || agent.bustPortrait || agent.displayIcon;
}

/** What a small agent picture needs: the face, the name art that moves behind it and the agent's colours. */
export type AgentLook = { name: string; icon: string; names: string; gradient: string[] };

export function agentLook(agent: Agent): AgentLook {
  return { name: agent.displayName, icon: agent.displayIcon, names: agent.background ?? '', gradient: agentGradient(agent) };
}

/** Unique, playable agents only, alphabetical. */
export function cleanAgents(list: Agent[]) {
  const seen = new Set<string>();
  return list
    .filter((agent) => agent.isPlayableCharacter)
    .filter((agent) => {
      const key = agent.displayName.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => a.displayName.localeCompare(b.displayName));
}

export function isStandardMap(map: GameMap) {
  return Boolean(map.tacticalDescription) && Boolean(map.splash);
}

export function mapSites(map: GameMap) {
  const match = map.tacticalDescription?.match(/([A-C](?:\/[A-C])*)\s*Sites?/i);
  if (!match) return null;
  return match[1]!.split('/').length;
}

export const WEAPON_GROUPS: Array<{ key: string; label: string }> = [
  { key: 'Sidearm', label: 'Sidearms' },
  { key: 'SMG', label: 'SMGs' },
  { key: 'Shotgun', label: 'Shotguns' },
  { key: 'Rifle', label: 'Rifles' },
  { key: 'Sniper', label: 'Snipers' },
  { key: 'Heavy', label: 'Heavy' },
  { key: 'Melee', label: 'Melee' },
];

export function weaponGroup(weapon: Pick<Weapon, 'category'>) {
  return weapon.category?.split('::').pop() ?? 'Other';
}

export function wallPenetration(value?: string) {
  const level = value?.split('::').pop();
  return level === 'High' ? 3 : level === 'Medium' ? 2 : level === 'Low' ? 1 : 0;
}

/** Strip valorant-api text tags and keep plain text. */
export function plain(text?: string | null) {
  return (text ?? '').replace(/<[^>]+>/g, '').trim();
}
