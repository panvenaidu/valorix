/** Which skins the weapons page shows off when you point at a gun. Shared by the site and the build script. */
const TIERS = {
  '60bca009-4182-7998-dee7-b8a2558dc369': 2, // Premium
  'e046854e-406c-37f4-6607-19a9ba8426fc': 3, // Exclusive
  '411e4a55-4e59-7757-41f0-86a53f101bb5': 4, // Ultra
};
// Team capsules, which are one look in many logos, and sets as dark and plain as the gun they would replace.
const PLAIN = /^(?:VCT\d* x|Rogue|Xenohunter|Blackspyre|Soulstrife|Protocol 781-A|Phaseguard|Prelude to Chaos|Black\.Market|Recon|Cryostasis) /;
const RENDER = /\/weaponskinchromas\/([0-9a-f-]{36})\/fullrender\.png$/;

/**
 * Premium, Exclusive and Ultra skins that have a full picture, for every gun in the weapons answer.
 * @param {Array<any>} weapons
 * @returns {Map<string, Array<{ id: string, name: string, tier: number }>>} by weapon uuid
 */
export function showcase(weapons) {
  const isMelee = (weapon) => weapon.category?.endsWith('Melee');
  const good = (skin) => TIERS[skin.contentTierUuid] && !PLAIN.test(skin.displayName);
  // The game calls every knife Exclusive, so a knife counts when its bundle has a gun that does.
  const themes = new Set(weapons.filter((weapon) => !isMelee(weapon)).flatMap((weapon) => weapon.skins.filter(good).map((skin) => skin.themeUuid)));
  return new Map(
    weapons.map((weapon) => [
      weapon.uuid,
      weapon.skins.flatMap((skin) => {
        const id = RENDER.exec(skin.chromas?.[0]?.fullRender ?? '')?.[1];
        if (!id || !good(skin) || (isMelee(weapon) && !themes.has(skin.themeUuid))) return [];
        const name = skin.displayName.trim();
        // The card already says which gun it is.
        const short = name.endsWith(` ${weapon.displayName}`) ? name.slice(0, -weapon.displayName.length - 1) : name;
        return [{ id, name: short, tier: TIERS[skin.contentTierUuid] }];
      }),
    ]),
  );
}

export const showcasePath = (id) => `weaponskinchromas/${id}/fullrender.png`;
