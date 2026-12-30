import type { Weapon } from '@/lib/game';

/** 13.333 reads as 13.3, and 9.75 stays 9.75. */
export function decimal(value: number) {
  return String(Number(value.toFixed(value >= 10 ? 1 : 2)));
}

export function price(weapon: Pick<Weapon, 'shopData'>) {
  return weapon.shopData?.cost ? `${weapon.shopData.cost.toLocaleString('en-US')} credits` : 'Free';
}

const WORDS: Record<string, string> = {
  SemiAutomatic: 'Semi-automatic',
  ROFIncrease: 'Speeds up as it fires',
  DualZoom: 'Two zoom levels',
  ADS: 'Aims down sights',
  Shotgun: 'Shotgun alt fire',
  AirBurst: 'Air burst alt fire',
  VFX: 'Visual effects',
  SoundEffects: 'New sounds',
  Animation: 'New animations',
  Finisher: 'Finisher',
  KillBanner: 'Kill banner',
  KillEffect: 'Kill effect',
  KillCounter: 'Kill counter',
  TopFrag: 'Glows when you are top of the team',
  Transformation: 'Changes shape',
  InspectAndKill: 'Inspect and kill effects',
  SongShuffle: 'More songs',
  Voiceover: 'Voice lines',
  Randomizer: 'Random looks',
  AttackerDefenderSwap: 'Different look on attack and defense',
  HeartbeatAndMapSensor: 'Reacts to heartbeat and map',
  FishAnimation: 'Fish animation',
};

/** Turns a game value such as `EWeaponStatsFeature::DualZoom` into plain words. */
export function words(value?: string | null) {
  const key = value?.split('::').pop();
  if (!key) return null;
  return WORDS[key] ?? key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/ [A-Z](?=[a-z])/g, (part) => part.toLowerCase());
}
