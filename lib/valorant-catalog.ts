/**
 * Typed index of the public Valorant-API.com v1 routes.
 * Route names and query behavior follow the upstream dashboard at
 * https://dash.valorant-api.com/ and the live API at https://valorant-api.com/v1.
 *
 * Captured and checked against the live API on 2026-12-08. Collection/detail
 * entries are explicit so clients can render both route levels without guessing.
 */

export interface CatalogOption {
  value: string;
  label: string;
  description?: string;
}

export interface CatalogQueryParam {
  name: string;
  type: "enum" | "boolean" | "string";
  options?: CatalogOption[];
  defaultValue?: string;
  description: string;
}

export type ValorantEndpointCategory =
  | "agents" | "buddies" | "bundles" | "ceremonies" | "contracts" | "competitive-tiers"
  | "content-editions" | "content-tiers" | "currencies" | "events" | "gamemodes"
  | "flex" | "gear" | "level-borders" | "maps" | "missions" | "objectives" | "player-cards"
  | "player-titles" | "seasons" | "sprays" | "themes" | "weapons" | "version";

export type ValorantEndpointId =
  | "agents" | "agent" | "buddies" | "buddy" | "buddy-levels" | "buddy-level"
  | "bundles" | "bundle" | "ceremonies" | "ceremony" | "contracts" | "contract"
  | "competitive-tiers" | "competitive-tier" | "content-editions" | "content-edition"
  | "content-tiers" | "content-tier" | "currencies" | "currency" | "events" | "event"
  | "gamemodes" | "gamemode" | "gamemode-equippables" | "gamemode-equippable"
  | "flex" | "flex-item" | "gear" | "gear-item" | "level-borders" | "level-border"
  | "maps" | "map" | "missions" | "mission" | "objectives" | "objective"
  | "player-cards" | "player-card" | "player-titles" | "player-title" | "seasons" | "season"
  | "competitive-seasons" | "competitive-season" | "sprays" | "spray" | "spray-levels" | "spray-level"
  | "themes" | "theme" | "weapons" | "weapon" | "weapon-skins" | "weapon-skin"
  | "weapon-skin-levels" | "weapon-skin-level" | "weapon-skin-chromas" | "weapon-skin-chroma" | "version";

export interface ValorantEndpoint {
  /** Stable, URL-safe endpoint identifier. */
  id: ValorantEndpointId;
  category: ValorantEndpointCategory;
  label: string;
  /** Exact upstream path template; dynamic values use `{uuid}` or `{locale}`. */
  path: string;
  method: "GET";
  dataShape: "collection" | "item" | "singleton";
  queryParams: CatalogQueryParam[];
  localized: boolean;
  singleton?: boolean;
  parent?: string;
}

const locales = [
  ["all", "All languages"], ["ar-AE", "Arabic (UAE)"], ["de-DE", "German"], ["en-US", "English (US)"],
  ["es-ES", "Spanish (Spain)"], ["es-MX", "Spanish (Mexico)"], ["fr-FR", "French"],
  ["id-ID", "Indonesian"], ["it-IT", "Italian"], ["ja-JP", "Japanese"], ["ko-KR", "Korean"],
  ["pl-PL", "Polish"], ["pt-BR", "Portuguese (Brazil)"], ["ru-RU", "Russian"],
  ["th-TH", "Thai"], ["tr-TR", "Turkish"], ["vi-VN", "Vietnamese"],
  ["zh-CN", "Chinese (Simplified)"], ["zh-TW", "Chinese (Traditional)"],
] satisfies readonly (readonly [string, string])[];

export const LOCALE_OPTIONS: CatalogOption[] = locales.map(([value, label]) => ({ value, label }));
const localizedQuery: CatalogQueryParam = {
  name: "language", type: "enum", options: LOCALE_OPTIONS, defaultValue: "en-US",
  description: "Return localized names and descriptions in this supported locale.",
};
const boolOptions: CatalogOption[] = [
  { value: "true", label: "True" }, { value: "false", label: "False" },
];
const playableQuery: CatalogQueryParam = {
  name: "isPlayableCharacter", type: "boolean", options: boolOptions,
  description: "Filter agents to playable characters or NPCs.",
};
function endpoint(
  id: ValorantEndpointId,
  category: ValorantEndpointCategory,
  label: string,
  path: string,
  dataShape: ValorantEndpoint["dataShape"],
  options: Partial<Pick<ValorantEndpoint, "queryParams" | "localized" | "singleton" | "parent">> = {},
): ValorantEndpoint {
  const localized = options.localized ?? !["version"].includes(category);
  return {
    id, category, label, path, method: "GET", dataShape,
    queryParams: options.queryParams ?? (localized ? [localizedQuery] : []),
    localized, ...options,
  };
}

/** Public v1 endpoint catalog, including collection and nested resource routes. */
export const VALORANT_ENDPOINTS: readonly ValorantEndpoint[] = [
  endpoint("agents", "agents", "Agents", "/v1/agents", "collection", { queryParams: [localizedQuery, playableQuery] }),
  endpoint("agent", "agents", "Agent", "/v1/agents/{uuid}", "item", { parent: "agents" }),
  endpoint("buddies", "buddies", "Buddies", "/v1/buddies", "collection"),
  endpoint("buddy", "buddies", "Buddy", "/v1/buddies/{uuid}", "item", { parent: "buddies" }),
  endpoint("buddy-levels", "buddies", "Buddy Levels", "/v1/buddies/levels", "collection", { parent: "buddies" }),
  endpoint("buddy-level", "buddies", "Buddy Level", "/v1/buddies/levels/{uuid}", "item", { parent: "buddy-levels" }),
  endpoint("bundles", "bundles", "Bundles", "/v1/bundles", "collection"),
  endpoint("bundle", "bundles", "Bundle", "/v1/bundles/{uuid}", "item", { parent: "bundles" }),
  endpoint("ceremonies", "ceremonies", "Ceremonies", "/v1/ceremonies", "collection"),
  endpoint("ceremony", "ceremonies", "Ceremony", "/v1/ceremonies/{uuid}", "item", { parent: "ceremonies" }),
  endpoint("contracts", "contracts", "Contracts", "/v1/contracts", "collection"),
  endpoint("contract", "contracts", "Contract", "/v1/contracts/{uuid}", "item", { parent: "contracts" }),
  endpoint("competitive-tiers", "competitive-tiers", "Competitive Tiers", "/v1/competitivetiers", "collection"),
  endpoint("competitive-tier", "competitive-tiers", "Competitive Tier", "/v1/competitivetiers/{uuid}", "item", { parent: "competitive-tiers" }),
  endpoint("content-editions", "content-editions", "Content Editions", "/v1/contenteditions", "collection"),
  endpoint("content-edition", "content-editions", "Content Edition", "/v1/contenteditions/{uuid}", "item", { parent: "content-editions" }),
  endpoint("content-tiers", "content-tiers", "Content Tiers", "/v1/contenttiers", "collection"),
  endpoint("content-tier", "content-tiers", "Content Tier", "/v1/contenttiers/{uuid}", "item", { parent: "content-tiers" }),
  endpoint("currencies", "currencies", "Currencies", "/v1/currencies", "collection"),
  endpoint("currency", "currencies", "Currency", "/v1/currencies/{uuid}", "item", { parent: "currencies" }),
  endpoint("events", "events", "Events", "/v1/events", "collection"),
  endpoint("event", "events", "Event", "/v1/events/{uuid}", "item", { parent: "events" }),
  endpoint("gamemodes", "gamemodes", "Game Modes", "/v1/gamemodes", "collection"),
  endpoint("gamemode", "gamemodes", "Game Mode", "/v1/gamemodes/{uuid}", "item", { parent: "gamemodes" }),
  endpoint("gamemode-equippables", "gamemodes", "Game Mode Equippables", "/v1/gamemodes/equippables", "collection", { parent: "gamemodes" }),
  endpoint("gamemode-equippable", "gamemodes", "Game Mode Equippable", "/v1/gamemodes/equippables/{uuid}", "item", { parent: "gamemode-equippables" }),
  endpoint("flex", "flex", "Flex", "/v1/flex", "collection"),
  endpoint("flex-item", "flex", "Flex Item", "/v1/flex/{uuid}", "item", { parent: "flex" }),
  endpoint("gear", "gear", "Gear", "/v1/gear", "collection"),
  endpoint("gear-item", "gear", "Gear Item", "/v1/gear/{uuid}", "item", { parent: "gear" }),
  endpoint("level-borders", "level-borders", "Level Borders", "/v1/levelborders", "collection"),
  endpoint("level-border", "level-borders", "Level Border", "/v1/levelborders/{uuid}", "item", { parent: "level-borders" }),
  endpoint("maps", "maps", "Maps", "/v1/maps", "collection"),
  endpoint("map", "maps", "Map", "/v1/maps/{uuid}", "item", { parent: "maps" }),
  endpoint("missions", "missions", "Missions", "/v1/missions", "collection"),
  endpoint("mission", "missions", "Mission", "/v1/missions/{uuid}", "item", { parent: "missions" }),
  endpoint("objectives", "objectives", "Objectives", "/v1/objectives", "collection"),
  endpoint("objective", "objectives", "Objective", "/v1/objectives/{uuid}", "item", { parent: "objectives" }),
  endpoint("player-cards", "player-cards", "Player Cards", "/v1/playercards", "collection"),
  endpoint("player-card", "player-cards", "Player Card", "/v1/playercards/{uuid}", "item", { parent: "player-cards" }),
  endpoint("player-titles", "player-titles", "Player Titles", "/v1/playertitles", "collection"),
  endpoint("player-title", "player-titles", "Player Title", "/v1/playertitles/{uuid}", "item", { parent: "player-titles" }),
  endpoint("seasons", "seasons", "Seasons", "/v1/seasons", "collection"),
  endpoint("season", "seasons", "Season", "/v1/seasons/{uuid}", "item", { parent: "seasons" }),
  endpoint("competitive-seasons", "seasons", "Competitive Seasons", "/v1/seasons/competitive", "collection", { parent: "seasons" }),
  endpoint("competitive-season", "seasons", "Competitive Season", "/v1/seasons/competitive/{uuid}", "item", { parent: "competitive-seasons" }),
  endpoint("sprays", "sprays", "Sprays", "/v1/sprays", "collection"),
  endpoint("spray", "sprays", "Spray", "/v1/sprays/{uuid}", "item", { parent: "sprays" }),
  endpoint("spray-levels", "sprays", "Spray Levels", "/v1/sprays/levels", "collection", { parent: "sprays" }),
  endpoint("spray-level", "sprays", "Spray Level", "/v1/sprays/levels/{uuid}", "item", { parent: "spray-levels" }),
  endpoint("themes", "themes", "Themes", "/v1/themes", "collection"),
  endpoint("theme", "themes", "Theme", "/v1/themes/{uuid}", "item", { parent: "themes" }),
  endpoint("weapons", "weapons", "Weapons", "/v1/weapons", "collection"),
  endpoint("weapon", "weapons", "Weapon", "/v1/weapons/{uuid}", "item", { parent: "weapons" }),
  endpoint("weapon-skins", "weapons", "Weapon Skins", "/v1/weapons/skins", "collection", { parent: "weapons" }),
  endpoint("weapon-skin", "weapons", "Weapon Skin", "/v1/weapons/skins/{uuid}", "item", { parent: "weapon-skins" }),
  endpoint("weapon-skin-levels", "weapons", "Weapon Skin Levels", "/v1/weapons/skinlevels", "collection", { parent: "weapon-skins" }),
  endpoint("weapon-skin-level", "weapons", "Weapon Skin Level", "/v1/weapons/skinlevels/{uuid}", "item", { parent: "weapon-skin-levels" }),
  endpoint("weapon-skin-chromas", "weapons", "Weapon Skin Chromas", "/v1/weapons/skinchromas", "collection", { parent: "weapon-skins" }),
  endpoint("weapon-skin-chroma", "weapons", "Weapon Skin Chroma", "/v1/weapons/skinchromas/{uuid}", "item", { parent: "weapon-skin-chromas" }),
  endpoint("version", "version", "Version", "/v1/version", "singleton", { localized: false, singleton: true }),
];

export function getEndpointById(endpointId: string): ValorantEndpoint | undefined {
  return VALORANT_ENDPOINTS.find(({ id }) => id === endpointId);
}
