import { describe, expect, it } from "vitest";

import {
  filterRepos,
  isValidTopic,
  normalizeTopic,
  PRESET_TOPICS,
  topicMatches,
  topTopics,
} from "./topics";

describe("normalizeTopic / isValidTopic", () => {
  it("normalizes like the python side", () => {
    expect(normalizeTopic("  #Home Assistant ")).toBe("home-assistant");
    expect(normalizeTopic("ai_agents")).toBe("ai-agents");
    expect(normalizeTopic("ai--agents!!!")).toBe("ai-agents");
    expect(normalizeTopic("!!!")).toBe("");
  });

  it("validates topics", () => {
    expect(isValidTopic("ai")).toBe(true);
    expect(isValidTopic("home-assistant")).toBe(true);
    expect(isValidTopic("!!!")).toBe(false);
    expect(isValidTopic("-bad")).toBe(false);
    expect(isValidTopic("a".repeat(51))).toBe(false);
  });
});

describe("topicMatches / filterRepos", () => {
  const repos = [{ topics: ["ai"] }, { topics: ["rust"] }, { topics: ["ai-agents"] }];

  it("matches exact topic or q- prefix, not substrings", () => {
    expect(topicMatches(["ai", "llm"], "AI")).toBe(true);
    expect(topicMatches(["ai-agents"], "ai")).toBe(true);
    expect(topicMatches(["tailwind"], "ai")).toBe(false);
    expect(topicMatches(undefined, "ai")).toBe(false);
  });

  it("filters repos and returns all on empty query", () => {
    expect(filterRepos(repos, "ai")).toEqual([repos[0], repos[2]]);
    expect(filterRepos(repos, "")).toEqual(repos);
  });
});

describe("topTopics", () => {
  it("counts, excludes presets, limits to 8 and breaks ties by name", () => {
    const rows = [{ topics: ["ai", "llm"] }, { topics: ["llm", "rust"] }, { topics: ["zeta", "alpha"] }];
    expect(topTopics(rows, 8, PRESET_TOPICS.map((p) => p.topic))).toEqual([
      "llm",
      "alpha",
      "rust",
      "zeta",
    ]);
    const many = [{ topics: ["t1", "t2", "t3", "t4", "t5", "t6", "t7", "t8", "t9"] }];
    expect(topTopics(many)).toHaveLength(8);
  });
});
