/** Finding the integration's sensors without hardcoding translated entity ids. */

export const WINDOWS = ["daily", "weekly", "monthly"] as const;
export type WindowKey = (typeof WINDOWS)[number];

export const DOMAIN = "github_trending";

export interface CardConfig {
  type?: string;
  title?: string;
  count?: number;
  default_window?: WindowKey;
  daily_entity?: string;
  weekly_entity?: string;
  monthly_entity?: string;
}

/** One entry of config/entity_registry/list_for_display (compact keys). */
export interface RegistryEntry {
  ei?: string;
  pl?: string;
  tk?: string;
}

export type ResolvedEntities = Record<WindowKey, string | null>;

const CONVENTIONAL_ID: Record<WindowKey, string> = {
  daily: `sensor.${DOMAIN}_daily`,
  weekly: `sensor.${DOMAIN}_weekly`,
  monthly: `sensor.${DOMAIN}_monthly`,
};

/**
 * Resolve the three sensor entity ids.
 *
 * Order: explicit config override, then the entity registry (platform +
 * translation_key, which survives renames and translations), then the
 * conventional entity id. `unique_id` is not used because
 * `config/entity_registry/list_for_display` does not expose it and
 * `config/entity_registry/list` is admin-only.
 */
export function resolveEntities(
  entities: readonly RegistryEntry[] | undefined,
  states: Record<string, unknown> | undefined,
  config: CardConfig,
): ResolvedEntities {
  const resolved = {} as ResolvedEntities;
  for (const window of WINDOWS) {
    const override = config[`${window}_entity` as keyof CardConfig];
    if (typeof override === "string" && override) {
      resolved[window] = override;
      continue;
    }
    const match = entities?.find(
      (entry) => entry.pl === DOMAIN && entry.tk === window && entry.ei,
    );
    if (match?.ei) {
      resolved[window] = match.ei;
      continue;
    }
    const conventional = CONVENTIONAL_ID[window];
    resolved[window] = states?.[conventional] ? conventional : null;
  }
  return resolved;
}
