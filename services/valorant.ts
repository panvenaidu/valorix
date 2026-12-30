import "server-only";

import { unstable_cache } from "next/cache";

import {
  getEndpointById,
  type ValorantEndpoint,
  type ValorantEndpointId,
} from "@/lib/valorant-catalog";
import { showcase } from "@/lib/showcase.mjs";

const VALORANT_API_ORIGIN = "https://valorant-api.com";
const DEFAULT_TIMEOUT_MS = 12_000;
// Game data changes with patches, every two weeks or so. Six hours also keeps free-plan cache writes low.
const REVALIDATE_SECONDS = 21_600;

export type ValorantLocale = string;
export type ValorantQueryValue = string | number | boolean;
export type ValorantQuery = Readonly<Record<string, ValorantQueryValue | null | undefined>>;

/** The common envelope returned by valorant-api.com. */
export interface ValorantApiResponse<T> {
  status: number;
  data: T;
  error?: string;
  errors?: Array<{ message?: string; code?: string }>;
}

interface ValorantFetchOptions {
  query?: ValorantQuery;
  signal?: AbortSignal;
  timeoutMs?: number;
}

export interface ValorantCatalogOptions {
  language?: ValorantLocale;
  filters?: ValorantQuery;
  signal?: AbortSignal;
  timeoutMs?: number;
}

export class ValorantApiError extends Error {
  readonly status?: number;
  readonly endpoint: string;
  readonly cause?: unknown;

  constructor(message: string, endpoint: string, status?: number, cause?: unknown) {
    super(message);
    this.name = "ValorantApiError";
    this.endpoint = endpoint;
    this.status = status;
    this.cause = cause;
  }
}

function makeUrl(path: string, query?: ValorantQuery): URL {
  // Paths come from the local catalog registry. Still validate them at the
  // boundary so arbitrary URLs, traversal, and unexpected hosts cannot pass.
  if (!path.startsWith("/v1/") || path.startsWith("//") || path.includes("..")) {
    throw new ValorantApiError("Invalid Valorant API path", path);
  }
  const url = new URL(path, VALORANT_API_ORIGIN);
  if (url.origin !== VALORANT_API_ORIGIN || url.pathname !== path || url.hash) {
    throw new ValorantApiError("Invalid Valorant API URL", path);
  }
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null) url.searchParams.set(key, String(value));
  }
  return url;
}

function catalogEndpoint(endpointId: ValorantEndpointId): ValorantEndpoint {
  const endpoint = getEndpointById(endpointId);
  if (!endpoint) throw new ValorantApiError(`Unknown Valorant catalog endpoint: ${endpointId}`, endpointId);
  return endpoint;
}

function catalogQuery(
  endpoint: ValorantEndpoint,
  filters?: ValorantQuery,
  language?: ValorantLocale,
): ValorantQuery | undefined {
  const query: Record<string, ValorantQueryValue | null | undefined> = { ...filters };
  if (language && endpoint.localized) query.language = language;
  for (const [name, value] of Object.entries(query)) {
    if (value === undefined || value === null) continue;
    const param = endpoint.queryParams.find((candidate) => candidate.name === name);
    if (!param) {
      throw new ValorantApiError(`Unsupported query parameter "${name}" for ${endpoint.id}`, endpoint.path);
    }
    if (param.options?.length && !param.options.some((option) => option.value === String(value))) {
      throw new ValorantApiError(`Unsupported value for query parameter "${name}" on ${endpoint.id}`, endpoint.path);
    }
  }
  return Object.keys(query).length ? query : undefined;
}

async function fetchValorantApi<T>(
  path: string,
  options: ValorantFetchOptions = {},
): Promise<ValorantApiResponse<T>> {
  const url = makeUrl(path, options.query);
  const timeoutMs = Math.max(1, Math.min(options.timeoutMs ?? DEFAULT_TIMEOUT_MS, 60_000));
  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  const signal = options.signal ? AbortSignal.any([options.signal, timeoutSignal]) : timeoutSignal;
  const useNextCache = !isKnownLargeResponse(url);

  let response: Response;
  try {
    response = await fetch(url, {
      signal,
      headers: { Accept: "application/json" },
      ...(useNextCache
        ? { next: { revalidate: REVALIDATE_SECONDS } }
        : { cache: "no-store" as const }),
    });
  } catch (cause) {
    const message = signal.aborted
      ? "Valorant API request timed out or was cancelled"
      : "Valorant API request failed";
    throw new ValorantApiError(message, url.pathname, undefined, cause);
  }

  if (!response.ok) {
    // Avoid reading potentially huge HTML error bodies into server memory.
    try {
      await response.body?.cancel();
    } catch {
      // Cancellation is best effort; the HTTP status remains the useful error.
    }
    throw new ValorantApiError(`Valorant API returned HTTP ${response.status}`, url.pathname, response.status);
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch (cause) {
    throw new ValorantApiError("Valorant API returned invalid JSON", url.pathname, response.status, cause);
  }
  if (!payload || typeof payload !== "object" || !("status" in payload) || !("data" in payload)) {
    throw new ValorantApiError("Valorant API returned an unexpected response shape", url.pathname, response.status);
  }
  const envelope = payload as { status: unknown; data: unknown };
  if (typeof envelope.status !== "number" || !Number.isInteger(envelope.status)) {
    throw new ValorantApiError("Valorant API returned an invalid status value", url.pathname, response.status);
  }
  if (envelope.status >= 400) {
    throw new ValorantApiError(`Valorant API returned HTTP ${envelope.status}`, url.pathname, envelope.status);
  }
  return payload as ValorantApiResponse<T>;
}

function isKnownLargeResponse(url: URL): boolean {
  // Next's Data Cache skips entries above 2 MiB. Keep large known collections
  // out of it proactively. Size checks against the live API on 2026-12-08:
  // all-language responses reach 10.9 MiB, and the default weapons/skins
  // collections are about 3.7 MiB each.
  return url.searchParams.get("language") === "all"
    || url.pathname === "/v1/weapons"
    || url.pathname === "/v1/weapons/skins";
}

export async function listValorantCatalog<T = unknown>(
  endpointId: ValorantEndpointId,
  options: ValorantCatalogOptions = {},
): Promise<ValorantApiResponse<T[]>> {
  const endpoint = catalogEndpoint(endpointId);
  if (endpoint.dataShape !== "collection") {
    throw new ValorantApiError(`Endpoint is not a collection: ${endpointId}`, endpoint.path);
  }
  const query = catalogQuery(endpoint, options.filters, options.language);
  const probe = makeUrl(endpoint.path, query);
  const response =
    isKnownLargeResponse(probe) && probe.searchParams.get("language") !== "all"
      ? ((await getSlimCollection(endpoint.path, probe.searchParams.toString())) as ValorantApiResponse<T[]>)
      : await fetchValorantApi<T[]>(endpoint.path, {
          query,
          signal: options.signal,
          timeoutMs: options.timeoutMs,
        });
  if (!Array.isArray(response.data)) {
    throw new ValorantApiError("Valorant API returned a non-list value for a collection endpoint", endpoint.path);
  }
  return response;
}

export async function getValorantCatalogDetail<T = unknown>(
  endpointId: ValorantEndpointId,
  uuid: string,
  options: Omit<ValorantCatalogOptions, "filters"> = {},
): Promise<ValorantApiResponse<T>> {
  if (!uuid || uuid.length > 128 || /[/?#]/.test(uuid)) {
    throw new ValorantApiError("Invalid Valorant catalog UUID", endpointId);
  }
  const endpoint = catalogEndpoint(endpointId);
  const template = endpoint.path;
  if (endpoint.dataShape !== "item" || !template.includes("{uuid}")) {
    throw new ValorantApiError(`Endpoint does not support detail lookup: ${endpointId}`, template);
  }
  const path = template.replace("{uuid}", encodeURIComponent(uuid));
  const response = await fetchValorantApi<T>(path, {
    query: catalogQuery(endpoint, undefined, options.language),
    signal: options.signal,
    timeoutMs: options.timeoutMs,
  });
  if (response.data === null || response.data === undefined) {
    throw new ValorantApiError("Valorant API item was not found", path, 404);
  }
  return response;
}

export async function getValorantCatalogSingleton<T = unknown>(
  endpointId: ValorantEndpointId,
  options: Omit<ValorantCatalogOptions, "filters"> = {},
): Promise<ValorantApiResponse<T>> {
  const endpoint = catalogEndpoint(endpointId);
  if (endpoint.dataShape !== "singleton") {
    throw new ValorantApiError(`Endpoint is not a singleton: ${endpointId}`, endpoint.path);
  }
  return fetchValorantApi<T>(endpoint.path, {
    query: catalogQuery(endpoint, undefined, options.language),
    signal: options.signal,
    timeoutMs: options.timeoutMs,
  });
}

type Loose = Record<string, unknown>;

function skinIcon(skin: Loose): unknown {
  const chromas = Array.isArray(skin.chromas) ? (skin.chromas as Loose[]) : [];
  const levels = Array.isArray(skin.levels) ? (skin.levels as Loose[]) : [];
  return skin.displayIcon ?? chromas[0]?.fullRender ?? chromas[0]?.displayIcon ?? levels[0]?.displayIcon ?? null;
}

/** The full picture of a gun's default skin. The shop icon is only a pale outline. */
function standardRender(weapon: Loose): unknown {
  const skins = weapon.skins as Loose[];
  const standard = skins.find((skin) => /^standard /i.test(String(skin.displayName))) ?? skins.find((skin) => skin.uuid === weapon.defaultSkinUuid);
  const chromas = Array.isArray(standard?.chromas) ? (standard.chromas as Loose[]) : [];
  return chromas.find((chroma) => chroma.fullRender)?.fullRender ?? null;
}

/** Keeps what list pages show so huge collections fit in the Data Cache. */
function slimRecords(items: unknown[]): unknown[] {
  const guns = items.filter((item): item is Loose => Boolean(item) && Array.isArray((item as Loose).skins));
  const shown = showcase(guns);
  return items.map((item) => {
    const slim = slimRecord(item);
    const skins = shown.get(String((item as Loose | null)?.uuid));
    return skins ? { ...(slim as Loose), showcase: skins } : slim;
  });
}

function slimRecord(item: unknown): unknown {
  if (!item || typeof item !== "object") return item;
  const record = item as Loose;
  if (Array.isArray(record.skins)) {
    return {
      ...record,
      render: standardRender(record),
      skins: (record.skins as Loose[]).map((skin) => ({ uuid: skin.uuid, displayName: skin.displayName })),
    };
  }
  if (Array.isArray(record.chromas) || Array.isArray(record.levels)) {
    return {
      uuid: record.uuid,
      displayName: record.displayName,
      displayIcon: skinIcon(record),
      themeUuid: record.themeUuid,
      contentTierUuid: record.contentTierUuid,
      assetPath: record.assetPath,
    };
  }
  return record;
}

const getSlimCollection = unstable_cache(
  async (path: string, search: string) => {
    const response = await fetchValorantApi<unknown[]>(path, {
      query: Object.fromEntries(new URLSearchParams(search)),
      timeoutMs: 30_000,
    });
    return { ...response, data: Array.isArray(response.data) ? slimRecords(response.data) : response.data };
  },
  ["valorant-slim-collection-v3"],
  { revalidate: 21_600 },
);
