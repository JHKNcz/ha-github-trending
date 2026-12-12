// @vitest-environment jsdom
import { describe, expect, it } from "vitest";

import "./github-trending-card";

const REPOS = {
  daily: { repo: "owner/daily-repo", stars: 100, today: 5, lang: "Go", desc: "Daily." },
  weekly: { repo: "owner/weekly-repo", stars: 200, today: null, lang: "Rust", desc: "Weekly." },
};

function fakeHass() {
  const state = (repo: { repo: string; stars: number; today: number | null }) => ({
    state: repo.repo,
    attributes: { repos: [repo], count: 1, stale: false, updated: "2026-12-12T20:00:00+00:00" },
  });
  return {
    states: {
      "sensor.github_trending_daily": state(REPOS.daily),
      "sensor.github_trending_weekly": state(REPOS.weekly),
      "sensor.github_trending_monthly": state(REPOS.daily),
    },
    locale: { language: "en" },
    callWS: async () => ({
      entities: [
        { ei: "sensor.github_trending_daily", pl: "github_trending", tk: "daily" },
        { ei: "sensor.github_trending_weekly", pl: "github_trending", tk: "weekly" },
        { ei: "sensor.github_trending_monthly", pl: "github_trending", tk: "monthly" },
      ],
    }),
  };
}

async function mount() {
  const card = document.createElement("github-trending-card") as any;
  card.setConfig({ title: "GitHub Trending" });
  card.hass = fakeHass();
  document.body.appendChild(card);
  await card.updateComplete;
  await new Promise((resolve) => setTimeout(resolve, 0));
  await card.updateComplete;
  return card;
}

describe("github-trending-card", () => {
  it("shows the daily window first", async () => {
    const card = await mount();
    expect(card.shadowRoot.textContent).toContain("owner/daily-repo");
  });

  it("switches the list when another window is clicked", async () => {
    const card = await mount();
    const buttons = card.shadowRoot.querySelectorAll("button");
    expect(buttons.length).toBe(3);

    buttons[1].click(); // 7 dní / Last 7 days
    await card.updateComplete;

    expect(card.shadowRoot.textContent).toContain("owner/weekly-repo");
    expect(card.shadowRoot.textContent).not.toContain("owner/daily-repo");
  });
});
