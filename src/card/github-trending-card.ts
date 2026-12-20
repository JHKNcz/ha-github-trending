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

interface HassEntityState {
  state: string;
  attributes: Record<string, unknown>;
}

interface HassLike {
  states: Record<string, HassEntityState>;
  locale?: { language?: string };
  callWS?: <T>(msg: unknown) => Promise<T>;
}

const MAX_DESC = 120;

export class GitHubTrendingCard extends LitElement {
  static properties = {
    _config: { state: true },
    _window: { state: true },
    _entities: { state: true },
  };

  // `declare` keeps TypeScript from emitting class fields that would shadow
  // Lit's reactive accessors (lit.dev/msg/class-field-shadowing).
  declare _config: CardConfig;
  declare _window: WindowKey;
  declare _entities: ResolvedEntities;

  private declare _hass?: HassLike;
  private declare _registry?: RegistryEntry[];
  private _registryRequested = false;

  constructor() {
    super();
    this._config = {};
    this._window = "daily";
    this._entities = { daily: null, weekly: null, monthly: null };
  }

  setConfig(config: CardConfig): void {
    this._config = config ?? {};
    const wanted = this._config.default_window;
    this._window = wanted && WINDOWS.includes(wanted) ? wanted : "daily";
    this._entities = resolveEntities(this._registry, this._hass?.states, this._config);
  }

  set hass(hass: HassLike) {
    this._hass = hass;
    this._entities = resolveEntities(this._registry, hass.states, this._config);
    if (!this._registryRequested) {
      this._registryRequested = true;
      void this._loadRegistry();
    }
    this.requestUpdate();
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

  private _body() {
    const entityId = this._entities[this._window];
    if (!entityId) {
      return html`<p class="hint">
        GitHub Trending integration not found. Install it, then reload the page.
      </p>`;
    }
    const state = this._state();
    if (!state || state.state === "unavailable" || state.state === "unknown") {
      return html`<p class="hint">
        No data yet for ${windowLabel(this._window, this._language())}.
      </p>`;
    }
    const repos = (state.attributes.repos ?? []) as Array<Record<string, any>>;
    if (!repos.length) {
      return html`<p class="hint">No repositories in this window.</p>`;
    }
    const lang = this._language();
    const count = this._config.count ?? 10;
    const stale = state.attributes.stale === true;
    return html`${stale
      ? html`<p class="stale">
          The last update failed, showing the previous data.
        </p>`
      : nothing}<ol>
      ${repos.slice(0, count).map((repo) => {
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
                @click=${() => {
                  this._window = window;
                }}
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
