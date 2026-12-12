import { describe, expect, it } from "vitest";

import { clip, formatDelta, formatStars, windowLabel } from "./format";

describe("formatStars", () => {
  it("uses the locale's thousands separator", () => {
    expect(formatStars(37581, "cs")).toBe("37 581");
    expect(formatStars(37581, "en")).toBe("37,581");
  });

  it("normalizes the non-breaking space Czech uses", () => {
    expect(formatStars(37581, "cs")).not.toContain("\u00a0");
  });
});

describe("formatDelta", () => {
  it("formats a positive delta", () => {
    expect(formatDelta(1273, "cs")).toBe("+1 273");
  });

  it("returns an empty string when there is no delta", () => {
    expect(formatDelta(null, "cs")).toBe("");
  });
});

describe("clip", () => {
  it("keeps short text untouched", () => {
    expect(clip("aa bb", 10)).toBe("aa bb");
  });

  it("cuts at a word boundary and marks it", () => {
    expect(clip("aa bb cc", 5)).toBe("aa…");
  });
});

describe("windowLabel", () => {
  it("labels the windows in Czech", () => {
    expect(windowLabel("daily", "cs")).toBe("Včera");
    expect(windowLabel("weekly", "cs")).toBe("7 dní");
    expect(windowLabel("monthly", "cs")).toBe("30 dní");
  });

  it("labels the windows in English", () => {
    expect(windowLabel("daily", "en")).toBe("Yesterday");
    expect(windowLabel("weekly", "en")).toBe("Last 7 days");
    expect(windowLabel("monthly", "en")).toBe("Last 30 days");
  });

  it("falls back to the key for an unknown window", () => {
    expect(windowLabel("yearly", "cs")).toBe("yearly");
  });
});
