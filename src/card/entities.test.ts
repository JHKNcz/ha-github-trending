import { describe, expect, it } from "vitest";

import { resolveEntities } from "./entities";

// Shape of config/entity_registry/list_for_display: compact keys, no unique_id.
const daily = { ei: "sensor.muj_denni", pl: "github_trending", tk: "daily" };

describe("resolveEntities", () => {
  it("finds sensors by platform and translation_key", () => {
    const found = resolveEntities([daily], {}, {});
    expect(found.daily).toBe("sensor.muj_denni");
  });

  it("ignores another integration that uses the same translation_key", () => {
    const foreign = { ei: "sensor.cizi", pl: "jina_integrace", tk: "daily" };
    expect(resolveEntities([foreign], {}, {}).daily).toBeNull();
  });

  it("falls back to the conventional entity id", () => {
    const states = { "sensor.github_trending_weekly": {} };
    expect(resolveEntities([], states, {}).weekly).toBe("sensor.github_trending_weekly");
  });

  it("honours an explicit override", () => {
    expect(resolveEntities([daily], {}, { daily_entity: "sensor.x" }).daily).toBe(
      "sensor.x",
    );
  });

  it("returns nulls when the integration is gone", () => {
    expect(resolveEntities([], {}, {})).toEqual({
      daily: null,
      weekly: null,
      monthly: null,
    });
  });
});
