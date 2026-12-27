/** The Lovelace card: three windows, switched inside the card itself. */

import { LitElement, css, html, nothing } from "lit";

import {
  WINDOWS,
  resolveEntities,
  type CardConfig,
  type RegistryEntry,
  type ResolvedEntities,
  type WindowKey,
} from "./entities";
import { clip, formatDelta, formatStars, windowLabel } from "./format";
import {
  filterRepos,
  isValidTopic,
  normalizeTopic,
  PRESET_TOPICS,
  topTopics,
} from "./topics";

interface HassEntityState {
  state: string;
  attributes: Record<string, unknown>;
}

interface HassLike {
  states: Record<string, HassEntityState>;
  locale?: { language?: string };
  callWS?: <T>(msg: unknown) => Promise<T>;
  callService?: (
    domain: string,
    service: string,
    data?: Record<string, unknown>,
    target?: unknown,
    notifyOnError?: boolean,
    returnResponse?: boolean,
  ) => Promise<{ response?: any } | undefined>;
}

interface FilterState {
  raw: string;
  topic: string;
  invalid: boolean;
}

type SearchState =
  | { status: "loading"; key: string }
  | { status: "ready"; key: string; repos: any[]; windowUsed: string }
  | { status: "error"; key: string; message: string };

const MAX_DESC = 120;
const SEARCH_DEBOUNCE_MS = 400;

function dedupeByRepo(repos: Array<Record<string, any>>): Array<Record<string, any>> {
  const seen = new Set<string>();
  return repos.filter((repo) => {
    const name = String(repo.repo ?? "");
    if (seen.has(name)) {
      return false;
    }
    seen.add(name);
    return true;
  });
}

export class GitHubTrendingCard extends LitElement {
  static properties = {
    _config: { state: true },
    _window: { state: true },
    _entities: { state: true },
    _filter: { state: true },
    _search: { state: true },
  };

  // `declare` keeps TypeScript from emitting class fields that would shadow
  // Lit's reactive accessors (lit.dev/msg/class-field-shadowing).
  declare _config: CardConfig;
  declare _window: WindowKey;
  declare _entities: ResolvedEntities;
  declare _filter: FilterState;
  declare _search: SearchState | null;

  private declare _hass?: HassLike;
  private declare _registry?: RegistryEntry[];
  private _registryRequested = false;
  private _debounce: ReturnType<typeof setTimeout> | undefined;
  private _seq = 0;

  constructor() {
    super();
    this._config = {};
    this._window = "daily";
    this._entities = { daily: null, weekly: null, monthly: null };
    this._filter = { raw: "", topic: "", invalid: false };
    this._search = null;
  }

  setConfig(config: CardConfig): void {
    this._cancelWork();
    this._config = config ?? {};
    const wanted = this._config.default_window;
    this._window = wanted && WINDOWS.includes(wanted) ? wanted : "daily";
    this._filter = { raw: "", topic: "", invalid: false };
    this._entities = resolveEntities(this._registry, this._hass?.states, this._config);
  }

  set hass(hass: HassLike) {
    this._hass = hass;
    this._entities = resolveEntities(this._registry, hass.states, this._config);
    if (!this._registryRequested) {
      this._registryRequested = true;
      void this._loadRegistry();
    }
    void this._evaluate(false);
    this.requestUpdate();
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this._cancelWork();
  }

  getCardSize(): number {
    return 6;
  }

  private async _loadRegistry(): Promise<void> {
    const hass = this._hass;
    if (!hass?.callWS) {
      return;
    }
    try {
      const result = await hass.callWS<{ entities: RegistryEntry[] }>({
        type: "config/entity_registry/list_for_display",
      });
      this._registry = result?.entities ?? [];
      this._entities = resolveEntities(
        this._registry,
        this._hass?.states,
        this._config,
      );
    } catch {
      // Fall back to the conventional entity ids; resolveEntities already did.
    }
  }

  private _language(): string {
    return this._hass?.locale?.language ?? "en";
  }

  private _state(): HassEntityState | undefined {
    const entityId = this._entities[this._window];
    return entityId ? this._hass?.states[entityId] : undefined;
  }

  private _key(): string {
    return `${this._window}|${this._filter.topic}|${this._config.count ?? 10}`;
  }

  private async _evaluate(force = false): Promise<void> {
    if (!force && this._debounce !== undefined) {
      return;
    }
    const state = this._state();
    if (!state || state.state === "unavailable" || state.state === "unknown") {
      return;
    }
    const topic = this._filter.topic;
    if (!topic || this._filter.invalid) {
      if (this._search) {
        this._search = null;
      }
      return;
    }
    const repos = (state.attributes.repos ?? []) as Array<Record<string, any>>;
    const local = filterRepos(repos, topic);
    if (local.length >= 3) {
      this._seq++;
      this._search = null;
      return;
    }
    const key = this._key();
    if (!force && this._search?.key === key) {
      return;
    }
    this._search = { status: "loading", key };
    const seq = ++this._seq;
    try {
      const res = await this._hass?.callService?.(
        "github_trending",
        "search_topic",
        { topic, window: this._window, count: this._config.count ?? 10 },
        undefined,
        false,
        true,
      );
      if (seq !== this._seq) {
        return;
      }
      this._search = {
        status: "ready",
        key,
        repos: res?.response?.repos ?? [],
        windowUsed: res?.response?.window_used ?? this._window,
      };
    } catch (err) {
      if (seq !== this._seq) {
        return;
      }
      this._search = {
        status: "error",
        key,
        message: String((err as Error)?.message ?? err),
      };
    }
  }

  private _cancelWork(): void {
    if (this._debounce !== undefined) {
      clearTimeout(this._debounce);
      this._debounce = undefined;
    }
    this._seq++;
    this._search = null;
  }

  private _onInput(raw: string): void {
    const normalized = normalizeTopic(raw);
    if (raw.trim() === "") {
      this._cancelWork();
      this._filter = { raw, topic: "", invalid: false };
      return;
    }
    if (!isValidTopic(normalized)) {
      this._cancelWork();
      this._filter = { raw, topic: "", invalid: true };
      return;
    }
    this._cancelWork();
    this._filter = { raw, topic: normalized, invalid: false };
    this._debounce = setTimeout(() => {
      this._debounce = undefined;
      void this._evaluate(true);
    }, SEARCH_DEBOUNCE_MS);
  }

  private _onChip(topic: string): void {
    if (this._filter.topic === topic) {
      this._clearFilter();
      return;
    }
    this._cancelWork();
    this._filter = { raw: topic, topic, invalid: false };
    void this._evaluate(true);
  }

  private _clearFilter(): void {
    this._cancelWork();
    this._filter = { raw: "", topic: "", invalid: false };
  }

  private _onWindow(window: WindowKey): void {
    this._window = window;
    this._cancelWork();
    void this._evaluate(true);
  }

  private _filterBar(allRepos: Array<Record<string, any>>) {
    const excluded = PRESET_TOPICS.map((preset) => preset.topic);
    const chips = [
      ...PRESET_TOPICS.map((preset) => ({ label: preset.label, topic: preset.topic })),
      ...topTopics(allRepos, 8, excluded).map((topic) => ({ label: topic, topic })),
    ];
    return html`<div class="filters">
      <div class="chips">
        ${chips.map(
          (chip) => html`<button
            class=${this._filter.topic === chip.topic ? "chip active" : "chip"}
            @click=${() => this._onChip(chip.topic)}
          >
            #${chip.label}
          </button>`,
        )}
      </div>
      <input
        class="topic-input"
        type="text"
        placeholder="filter by topic…"
        .value=${this._filter.raw}
        @input=${(e: Event) => this._onInput((e.target as HTMLInputElement).value)}
      />
    </div>`;
  }

  private _list(repos: Array<Record<string, any>>, lang: string) {
    return html`<ol>
      ${repos.map((repo) => {
        const name = String(repo.repo ?? "");
        const stars = Number(repo.stars ?? 0);
        const delta = formatDelta(
          repo.today === null || repo.today === undefined ? null : Number(repo.today),
          lang,
        );
        const desc = repo.desc ? clip(String(repo.desc), MAX_DESC) : "";
        return html`<li>
          <a href="https://github.com/${name}" target="_blank" rel="noreferrer"
            >${name}</a
          >
          <span class="stars">★ ${formatStars(stars, lang)}</span>
          ${delta ? html`<span class="delta">${delta}</span>` : nothing}
          ${repo.lang ? html`<span class="lang">${repo.lang}</span>` : nothing}
          ${desc ? html`<div class="desc">${desc}</div>` : nothing}
        </li>`;
      })}
    </ol>`;
  }

  private _body() {
    const lang = this._language();
    const entityId = this._entities[this._window];
    if (!entityId) {
      return html`<p class="hint">
        GitHub Trending integration not found. Install it, then reload the page.
      </p>`;
    }
    const state = this._state();
    if (!state || state.state === "unavailable" || state.state === "unknown") {
      return html`<p class="hint">
        No data yet for ${windowLabel(this._window, lang)}.
      </p>`;
    }
    const allRepos = (state.attributes.repos ?? []) as Array<Record<string, any>>;
    const filterBar = this._filterBar(allRepos);
    const stale =
      state.attributes.stale === true
        ? html`<p class="stale">
            The last update failed, showing the previous data.
          </p>`
        : nothing;
    if (this._filter.invalid) {
      return html`${filterBar}${stale}<p class="hint">Invalid topic</p>`;
    }
    const active = Boolean(this._filter.topic);
    if (!allRepos.length && !active) {
      return html`${filterBar}${stale}<p class="hint">No repositories in this window.</p>`;
    }
    const count = this._config.count ?? 10;
    const local = active ? filterRepos(allRepos, this._filter.topic) : allRepos;
    const key = this._key();
    const searchFor = this._search && this._search.key === key ? this._search : null;
    const loading = searchFor?.status === "loading";
    const pending = active && local.length < 3 && this._debounce !== undefined;
    const showSearching = loading || pending;
    const searching = showSearching
      ? html`<p class="hint">Searching GitHub…</p>`
      : nothing;
    const searchRepos = searchFor?.status === "ready" ? searchFor.repos : [];
    const heading =
      searchFor && searchFor.status === "ready" && searchRepos.length
        ? html`<p class="hint">GitHub Search results for #${this._filter.topic} (${windowLabel(searchFor.windowUsed, lang)})</p>`
        : nothing;
    const error =
      searchFor && searchFor.status === "error"
        ? html`<p class="stale">Search failed: ${searchFor.message}</p>`
        : nothing;
    const merged = dedupeByRepo([...local, ...searchRepos]).slice(0, count);
    if (!merged.length && !showSearching && searchFor?.status !== "error") {
      return html`${filterBar}${stale}<p class="hint">
        No repositories match the topic filter “${this._filter.raw}”.
        <button class="clear" @click=${this._clearFilter}>clear</button>
      </p>`;
    }
    return html`${filterBar}${stale}${searching}${heading}${error}${this._list(merged, lang)}`;
  }

  protected render() {
    const lang = this._language();
    return html`
      <ha-card .header=${this._config.title ?? "GitHub Trending"}>
        <div class="content">
          <div class="windows" role="tablist">
            ${WINDOWS.map(
              (window) => html`<button
                role="tab"
                aria-selected=${window === this._window}
                class=${window === this._window ? "active" : ""}
                @click=${() => this._onWindow(window)}
              >
                ${windowLabel(window, lang)}
              </button>`,
            )}
          </div>
          ${this._body()}
          <div class="footer">
            <a href="https://github.com/trending" target="_blank" rel="noreferrer"
              >github.com/trending</a
            >
          </div>
        </div>
      </ha-card>
    `;
  }

  static styles = css`
    .content {
      padding: 0 16px 12px;
    }
    .windows {
      display: flex;
      gap: 4px;
      margin-bottom: 8px;
      flex-wrap: wrap;
    }
    .windows button {
      border: 1px solid var(--divider-color, #e0e0e0);
      background: transparent;
      border-radius: 16px;
      padding: 4px 12px;
      cursor: pointer;
      color: var(--primary-text-color);
      font-size: 0.85rem;
    }
    .windows button.active {
      background: var(--primary-color);
      border-color: var(--primary-color);
      color: var(--text-primary-color, #fff);
    }
    .filters {
      margin: 0 0 8px;
    }
    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
      margin-bottom: 6px;
    }
    .chip {
      border: 1px solid var(--divider-color, #e0e0e0);
      background: transparent;
      border-radius: 12px;
      padding: 2px 8px;
      font-size: 0.75rem;
      cursor: pointer;
      color: var(--secondary-text-color);
    }
    .chip.active {
      background: var(--primary-color);
      border-color: var(--primary-color);
      color: var(--text-primary-color, #fff);
    }
    .topic-input {
      width: 100%;
      box-sizing: border-box;
      padding: 4px 8px;
      border: 1px solid var(--divider-color, #e0e0e0);
      border-radius: 8px;
      background: transparent;
      color: var(--primary-text-color);
      font-size: 0.85rem;
    }
    .clear {
      border: 0;
      background: transparent;
      color: var(--primary-color);
      cursor: pointer;
      text-decoration: underline;
      font-size: 0.85rem;
    }
    ol {
      margin: 0;
      padding-left: 20px;
    }
    li {
      margin-bottom: 6px;
      line-height: 1.35;
    }
    a {
      color: var(--primary-color);
      text-decoration: none;
      font-weight: 500;
    }
    .stars {
      margin-left: 6px;
      white-space: nowrap;
      color: #96700a;
      /* HA sets <meta name="color-scheme"> from the active theme; a custom
         theme can override the gold with --github-trending-star-color */
      color: var(--github-trending-star-color, light-dark(#96700a, #f5c518));
    }
    .delta {
      margin-left: 6px;
      color: var(--success-color, #2e7d32);
      white-space: nowrap;
    }
    .lang {
      margin-left: 6px;
      color: var(--secondary-text-color);
      font-size: 0.85rem;
    }
    .desc {
      color: var(--secondary-text-color);
      font-size: 0.85rem;
    }
    .stale {
      color: var(--warning-color, #ff9800);
      font-size: 0.8rem;
      margin: 0 0 6px;
    }
    .hint {
      color: var(--secondary-text-color);
      margin: 8px 0;
    }
    .footer {
      margin-top: 8px;
      font-size: 0.75rem;
    }
    .footer a {
      color: var(--secondary-text-color);
    }
  `;
}

customElements.define("github-trending-card", GitHubTrendingCard);
