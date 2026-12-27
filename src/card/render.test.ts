// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";

import "./github-trending-card";

const DAILY_REPOS = [
  { repo: "owner/ai-1", stars: 10, today: 1, lang: "Go", desc: "AI one.", topics: ["ai", "llm"] },
  { repo: "owner/ai-2", stars: 20, today: 2, lang: "Go", desc: "AI two.", topics: ["ai", "llm"] },
  { repo: "owner/ai-3", stars: 30, today: 3, lang: "Go", desc: "AI three.", topics: ["ai"] },
  { repo: "owner/ai-4", stars: 40, today: 4, lang: "Go", desc: "AI four.", topics: ["ai"] },
  { repo: "owner/rust-1", stars: 50, today: 5, lang: "Rust", desc: "Rust one.", topics: ["rust"] },
  { repo: "owner/rust-2", stars: 60, today: 6, lang: "Rust", desc: "Rust two.", topics: ["rust"] },
  { repo: "owner/go-1", stars: 70, today: 7, lang: "Go", desc: "Go one.", topics: ["go"] },
  { repo: "owner/plain-1", stars: 80, today: 8, lang: "Go", desc: "Plain one.", topics: [] },
  { repo: "owner/python-1", stars: 90, today: 9, lang: "Python", desc: "Python one.", topics: ["python"] },
  { repo: "owner/plain-2", stars: 100, today: 10, lang: "Go", desc: "Plain two.", topics: [] },
];

const WEEKLY_REPOS = [
  { repo: "owner/weekly-repo", stars: 200, today: null, lang: "Rust", desc: "Weekly.", topics: [] },
];

const MONTHLY_REPOS = [
  { repo: "owner/monthly-repo", stars: 300, today: null, lang: "Go", desc: "Monthly.", topics: [] },
];

const SEARCH_RESPONSE = {
  response: {
    repos: [
      {
        repo: "ha/x",
        stars: 1,
        today: null,
        lang: null,
        desc: null,
        topics: ["home-assistant"],
      },
    ],
    window_used: "monthly",
    updated: "2026-12-12T20:00:00+00:00",
  },
};

function makeHass(
  callService: any = vi.fn(async () => SEARCH_RESPONSE),
  dailyRepos: any[] = DAILY_REPOS,
) {
  const state = (repos: any[]): { state: string; attributes: Record<string, unknown> } => ({
    state: "ok",
    attributes: { repos, count: repos.length, stale: false, updated: "2026-12-12T20:00:00+00:00" },
  });
  const hass = {
    states: {
      "sensor.github_trending_daily": state(dailyRepos),
      "sensor.github_trending_weekly": state(WEEKLY_REPOS),
      "sensor.github_trending_monthly": state(MONTHLY_REPOS),
    },
    locale: { language: "en" },
    callWS: async () => ({
      entities: [
        { ei: "sensor.github_trending_daily", pl: "github_trending", tk: "daily" },
        { ei: "sensor.github_trending_weekly", pl: "github_trending", tk: "weekly" },
        { ei: "sensor.github_trending_monthly", pl: "github_trending", tk: "monthly" },
      ],
    }),
    callService,
  };
  return { hass, callService };
}

async function settle(card: any) {
  for (let i = 0; i < 10; i++) {
    await Promise.resolve();
  }
  await card.updateComplete;
  await card.updateComplete;
}

async function mount(options: { config?: any; callService?: any } = {}) {
  const { hass, callService } = makeHass(options.callService);
  const card = document.createElement("github-trending-card") as any;
  card.setConfig({ title: "GitHub Trending", ...(options.config ?? {}) });
  card.hass = hass;
  document.body.appendChild(card);
  await settle(card);
  return { card, callService, hass };
}

function chips(card: any): HTMLButtonElement[] {
  return Array.from(card.shadowRoot.querySelectorAll(".chips .chip"));
}

function clickChip(card: any, label: string) {
  const chip = chips(card).find((el) => (el.textContent ?? "").trim() === label);
  if (!chip) {
    throw new Error(`chip ${label} not found`);
  }
  chip.click();
}

function typeInto(card: any, value: string) {
  const input = card.shadowRoot.querySelector(".topic-input") as HTMLInputElement;
  input.value = value;
  input.dispatchEvent(new Event("input"));
  return input;
}

afterEach(() => {
  document.body.innerHTML = "";
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("github-trending-card", () => {
  it("shows the daily window first", async () => {
    const { card } = await mount();
    expect(card.shadowRoot.textContent).toContain("owner/ai-1");
  });

  it("switches the list when another window is clicked", async () => {
    const { card } = await mount();
    const buttons = card.shadowRoot.querySelectorAll(".windows button");
    expect(buttons.length).toBe(3);

    buttons[1].click(); // 7 dní / Last 7 days
    await settle(card);

    expect(card.shadowRoot.textContent).toContain("owner/weekly-repo");
    expect(card.shadowRoot.textContent).not.toContain("owner/ai-1");
  });

  it("renders preset chips first and window topics without duplicates", async () => {
    const { card } = await mount();
    const labels = chips(card).map((el) => (el.textContent ?? "").trim());
    expect(labels).toEqual([
      "#AI",
      "#Home Assistant",
      "#llm",
      "#rust",
      "#go",
      "#python",
    ]);
    expect(new Set(labels).size).toBe(labels.length);
  });

  it("filters locally and does not call the service when 3+ matches", async () => {
    const { card, callService } = await mount();
    clickChip(card, "#AI");
    await settle(card);

    expect(callService).not.toHaveBeenCalled();
    expect(card.shadowRoot.querySelectorAll("li").length).toBe(4);
    expect(card.shadowRoot.textContent).not.toContain("owner/rust-1");
    expect(card.shadowRoot.textContent).not.toContain("GitHub Search results");
  });

  it("calls search_topic when fewer than 3 local matches and shows the heading", async () => {
    const { card, callService } = await mount();
    clickChip(card, "#Home Assistant");
    await settle(card);

    expect(callService).toHaveBeenCalledWith(
      "github_trending",
      "search_topic",
      { topic: "home-assistant", window: "daily", count: 10 },
      undefined,
      false,
      true,
    );
    expect(card.shadowRoot.textContent).toContain("ha/x");
    expect(card.shadowRoot.textContent).toMatch(
      /GitHub Search results for #home-assistant \(Last 30 days\)/,
    );
  });

  it("debounces text input 400 ms", async () => {
    vi.useFakeTimers();
    const { card, callService } = await mount();
    typeInto(card, "home-assistant");
    await settle(card);

    await vi.advanceTimersByTimeAsync(399);
    await settle(card);
    expect(callService).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1);
    await settle(card);
    expect(callService).toHaveBeenCalledTimes(1);
    expect(callService).toHaveBeenCalledWith(
      "github_trending",
      "search_topic",
      { topic: "home-assistant", window: "daily", count: 10 },
      undefined,
      false,
      true,
    );
  });

  it("does not bypass the debounce on hass ticks and does not duplicate calls", async () => {
    vi.useFakeTimers();
    const { card, callService } = await mount();
    typeInto(card, "home-assistant");
    await settle(card);

    card.hass = makeHass(callService).hass;
    await settle(card);
    await vi.advanceTimersByTimeAsync(399);
    await settle(card);
    expect(callService).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1);
    await settle(card);
    expect(callService).toHaveBeenCalledTimes(1);
  });

  it("shows searching instead of no-match during the debounce pause", async () => {
    vi.useFakeTimers();
    const { card, callService } = await mount();
    typeInto(card, "home-assistant");
    await settle(card);

    expect(card.shadowRoot.textContent).toContain("Searching GitHub…");
    expect(card.shadowRoot.textContent).not.toContain("No repositories match");
    expect(callService).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(400);
    await settle(card);
    expect(callService).toHaveBeenCalledTimes(1);
    expect(card.shadowRoot.textContent).not.toContain("Searching GitHub…");
    expect(card.shadowRoot.textContent).toContain("ha/x");
  });

  it("keeps local matches and shows searching hint during the debounce pause", async () => {
    vi.useFakeTimers();
    const { card, callService } = await mount();
    typeInto(card, "go");
    await settle(card);

    expect(card.shadowRoot.textContent).toContain("owner/go-1");
    expect(card.shadowRoot.textContent).toContain("Searching GitHub…");
    await vi.advanceTimersByTimeAsync(400);
    await settle(card);
    expect(callService).toHaveBeenCalledTimes(1);
  });

  it("keeps raw input text while typing", async () => {
    vi.useFakeTimers();
    const { card } = await mount();
    const input = typeInto(card, "Home Assistant");
    await settle(card);

    expect(input.value).toBe("Home Assistant");
    expect(card._filter.topic).toBe("home-assistant");
    const active = card.shadowRoot.querySelector(".chip.active") as HTMLElement;
    expect((active.textContent ?? "").trim()).toBe("#Home Assistant");
  });

  it("invalid input shows heading and makes no call", async () => {
    vi.useFakeTimers();
    const { card, callService } = await mount();
    const input = typeInto(card, "!!!");
    await settle(card);

    expect(input.value).toBe("!!!");
    expect(card.shadowRoot.textContent).toContain("Invalid topic");
    expect(card.shadowRoot.querySelectorAll("li").length).toBe(0);
    await vi.advanceTimersByTimeAsync(400);
    await settle(card);
    expect(callService).not.toHaveBeenCalled();

    typeInto(card, "   ");
    await settle(card);
    expect(card.shadowRoot.textContent).not.toContain("Invalid topic");
    expect(card.shadowRoot.querySelectorAll("li").length).toBe(10);
    expect(callService).not.toHaveBeenCalled();
  });

  it("drops stale search responses", async () => {
    const resolvers: Array<(value: any) => void> = [];
    const callService = vi.fn(
      () =>
        new Promise((resolve) => {
          resolvers.push(resolve);
        }),
    );
    const { card } = await mount({ callService });

    clickChip(card, "#Home Assistant");
    await settle(card);
    expect(resolvers.length).toBe(1);

    const windowButtons = card.shadowRoot.querySelectorAll(".windows button");
    windowButtons[1].click();
    await settle(card);
    expect(resolvers.length).toBe(2);

    resolvers[1]({
      response: {
        repos: [{ repo: "new/result", stars: 2, today: null, lang: null, desc: null, topics: ["home-assistant"] }],
        window_used: "weekly",
        updated: "2026-12-12T20:00:00+00:00",
      },
    });
    await settle(card);
    expect(card.shadowRoot.textContent).toContain("new/result");

    resolvers[0]({
      response: {
        repos: [{ repo: "old/result", stars: 3, today: null, lang: null, desc: null, topics: ["home-assistant"] }],
        window_used: "daily",
        updated: "2026-12-12T20:00:00+00:00",
      },
    });
    await settle(card);
    expect(card.shadowRoot.textContent).not.toContain("old/result");
    expect(card.shadowRoot.textContent).toContain("new/result");
  });

  it("drops an in-flight search when local matches become 3+", async () => {
    const resolvers: Array<(value: any) => void> = [];
    const callService = vi.fn(
      () =>
        new Promise((resolve) => {
          resolvers.push(resolve);
        }),
    );
    const { card } = await mount({ callService });
    clickChip(card, "#Home Assistant");
    await settle(card);
    expect(resolvers.length).toBe(1);

    const localHaRepos = [1, 2, 3].map((n) => ({
      repo: `local/ha-${n}`,
      stars: n,
      today: null,
      lang: null,
      desc: null,
      topics: ["home-assistant"],
    }));
    card.hass = makeHass(callService, localHaRepos).hass;
    await settle(card);
    expect(card.shadowRoot.textContent).toContain("local/ha-1");
    expect(card.shadowRoot.textContent).not.toContain("GitHub Search results");

    resolvers[0]({
      response: {
        repos: [
          {
            repo: "search/late",
            stars: 1,
            today: null,
            lang: null,
            desc: null,
            topics: ["home-assistant"],
          },
        ],
        window_used: "daily",
        updated: "2026-12-12T20:00:00+00:00",
      },
    });
    await settle(card);
    expect(card._search).toBeNull();
    expect(card.shadowRoot.textContent).not.toContain("GitHub Search results");
    expect(card.shadowRoot.textContent).not.toContain("search/late");
  });

  it("does not search when the active window state is unavailable or unknown", async () => {
    const { card, callService } = await mount();
    clickChip(card, "#AI");
    await settle(card);
    expect(callService).not.toHaveBeenCalled();

    const unavailableHass = makeHass(callService).hass;
    unavailableHass.states["sensor.github_trending_daily"] = {
      state: "unavailable",
      attributes: {},
    };
    card.hass = unavailableHass;
    await settle(card);
    expect(card.shadowRoot.textContent).toContain("No data yet for Yesterday");
    expect(callService).not.toHaveBeenCalled();

    const unknownHass = makeHass(callService).hass;
    unknownHass.states["sensor.github_trending_daily"] = {
      state: "unknown",
      attributes: {},
    };
    card.hass = unknownHass;
    await settle(card);
    expect(callService).not.toHaveBeenCalled();
  });

  it("shows searching and error states", async () => {
    let rejectSearch!: (err: Error) => void;
    const callService = vi.fn(
      () =>
        new Promise((_resolve, reject) => {
          rejectSearch = reject;
        }),
    );
    const { card } = await mount({ callService });

    clickChip(card, "#Home Assistant");
    await settle(card);
    expect(card.shadowRoot.textContent).toContain("Searching GitHub…");

    rejectSearch(new Error("boom"));
    await settle(card);
    expect(card.shadowRoot.textContent).toContain("Search failed: boom");

    card.hass = makeHass(callService).hass;
    await settle(card);
    expect(callService).toHaveBeenCalledTimes(1);
    expect(card.shadowRoot.textContent).toContain("Search failed: boom");
  });

  it("shows no-match state when search is empty", async () => {
    const callService = vi.fn(async () => ({
      response: { repos: [], window_used: "daily", updated: "2026-12-12T20:00:00+00:00" },
    }));
    const { card } = await mount({ callService });

    clickChip(card, "#Home Assistant");
    await settle(card);
    expect(card.shadowRoot.textContent).toContain(
      "No repositories match the topic filter “home-assistant”.",
    );
    expect(card.shadowRoot.querySelector(".clear")).not.toBeNull();

    (card.shadowRoot.querySelector(".clear") as HTMLButtonElement).click();
    await settle(card);
    expect(card.shadowRoot.querySelectorAll("li").length).toBe(10);
    expect((card.shadowRoot.querySelector(".topic-input") as HTMLInputElement).value).toBe("");
    expect(callService).toHaveBeenCalledTimes(1);
  });

  it("dedupes search results against local matches and caps at count", async () => {
    const callService = vi.fn(async () => ({
      response: {
        repos: [
          { repo: "owner/rust-1", stars: 5, today: null, lang: null, desc: null, topics: ["rust"] },
          { repo: "ext/rust-3", stars: 6, today: null, lang: null, desc: null, topics: ["rust"] },
          { repo: "ext/rust-4", stars: 7, today: null, lang: null, desc: null, topics: ["rust"] },
        ],
        window_used: "daily",
        updated: "2026-12-12T20:00:00+00:00",
      },
    }));
    const { card } = await mount({ config: { count: 3 }, callService });

    clickChip(card, "#rust");
    await settle(card);

    expect(callService).toHaveBeenCalledWith(
      "github_trending",
      "search_topic",
      { topic: "rust", window: "daily", count: 3 },
      undefined,
      false,
      true,
    );
    const links = card.shadowRoot.querySelectorAll("li a") as NodeListOf<HTMLAnchorElement>;
    const names = Array.from(links).map((el) => (el.textContent ?? "").trim());
    expect(names).toEqual(["owner/rust-1", "owner/rust-2", "ext/rust-3"]);
  });

  it("switching window with an active filter re-evaluates", async () => {
    const { card, callService } = await mount();
    clickChip(card, "#Home Assistant");
    await settle(card);
    expect(callService).toHaveBeenCalledTimes(1);

    const windowButtons = card.shadowRoot.querySelectorAll(".windows button");
    windowButtons[1].click();
    await settle(card);

    expect(callService).toHaveBeenCalledTimes(2);
    expect(callService).toHaveBeenLastCalledWith(
      "github_trending",
      "search_topic",
      { topic: "home-assistant", window: "weekly", count: 10 },
      undefined,
      false,
      true,
    );
  });

  it("clearing the filter restores the trending list and cancels pending debounce", async () => {
    vi.useFakeTimers();
    const { card, callService } = await mount();
    typeInto(card, "Home Assistant");
    await settle(card);
    await vi.advanceTimersByTimeAsync(200);

    clickChip(card, "#Home Assistant");
    await settle(card);
    expect(card.shadowRoot.querySelectorAll("li").length).toBe(10);
    expect((card.shadowRoot.querySelector(".topic-input") as HTMLInputElement).value).toBe("");

    await vi.advanceTimersByTimeAsync(400);
    await settle(card);
    expect(callService).not.toHaveBeenCalled();
  });

  it("clearing state on disconnect cancels pending search", async () => {
    vi.useFakeTimers();
    let resolveSearch!: (value: any) => void;
    const callService = vi.fn(
      () =>
        new Promise((resolve) => {
          resolveSearch = resolve;
        }),
    );
    const { card } = await mount({ callService });
    clickChip(card, "#Home Assistant");
    await settle(card);
    expect(callService).toHaveBeenCalledTimes(1);

    card.remove();
    resolveSearch({
      response: {
        repos: [{ repo: "late/repo", stars: 1, today: null, lang: null, desc: null, topics: ["home-assistant"] }],
        window_used: "daily",
        updated: "2026-12-12T20:00:00+00:00",
      },
    });
    await settle(card);
    expect(card._search).toBeNull();
    expect(card.shadowRoot.textContent).not.toContain("late/repo");

    const secondCallService = vi.fn(async () => SEARCH_RESPONSE);
    const second = await mount({ callService: secondCallService });
    typeInto(second.card, "home-assistant");
    await settle(second.card);
    second.card.remove();
    await vi.advanceTimersByTimeAsync(400);
    await settle(second.card);
    expect(secondCallService).not.toHaveBeenCalled();
  });
});
