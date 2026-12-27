/** Topic normalization, matching and ranking for the card. Kept free of Lit so it is unit-testable. */

export const PRESET_TOPICS: ReadonlyArray<{ label: string; topic: string }> = [
  { label: "AI", topic: "ai" },
  { label: "Home Assistant", topic: "home-assistant" },
];

const TOPIC_RE = /^[a-z0-9][a-z0-9-]{0,49}$/;

/** Normalize a topic to the shared lowercase hyphenated form (matches Python normalize_topic). */
export function normalizeTopic(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^#+/, "")
    .replace(/[ _]/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Return whether a normalized topic is acceptable for GitHub Search. */
export function isValidTopic(topic: string): boolean {
  return TOPIC_RE.test(topic);
}

/** Match a repo's topics against a query: exact topic or `q-` prefix. */
export function topicMatches(topics: readonly string[] | undefined, query: string): boolean {
  const q = normalizeTopic(query);
  if (!q) {
    return false;
  }
  return (topics ?? []).some((topic) => topic === q || topic.startsWith(q + "-"));
}

/** Filter repos by topic; an empty query returns all repos. */
export function filterRepos<T extends { topics?: string[] }>(repos: readonly T[], query: string): T[] {
  const q = normalizeTopic(query);
  if (!q) {
    return [...repos];
  }
  return repos.filter((repo) => topicMatches(repo.topics, q));
}

/** Most frequent topics across repos, excluding the given topics, sorted by count then name. */
export function topTopics(
  repos: readonly { topics?: string[] }[],
  limit = 8,
  exclude: readonly string[] = [],
): string[] {
  const excluded = new Set(exclude);
  const counts = new Map<string, number>();
  for (const repo of repos) {
    for (const topic of repo.topics ?? []) {
      if (!excluded.has(topic)) {
        counts.set(topic, (counts.get(topic) ?? 0) + 1);
      }
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([topic]) => topic);
}
