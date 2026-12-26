import { css, html, LitElement } from 'lit';

import { ToastsController } from 'picoui';
import 'picoui/card';
import 'picoui/combo-field';
import 'picoui/description-list';
import 'picoui/form-layout';
import 'picoui/page-header';
import 'picoui/select-field';
import 'picoui/switch';
import 'picoui/text';
import 'picoui/text-field';

import { APP_TITLE } from './app-title.js';
import { messageOf } from './apps.js';
import { pageStyles } from './page-styles.js';
import { currentLocale, currentTimeZone, timeZones, workspaceChoices } from './settings.js';
import { settingsIcons } from './settings-icons.js';
import type { Tenant } from './tenants.js';
import {
  loadTenantCounts,
  loadTenantFacts,
  renameTenant,
  setTenantHeadlines,
  setTenantKeepsApps,
  setTenantLocale,
} from './tenants.js';

/** The time zone field's value for none of the tenant's: each member's device's. */
const DEVICE_ZONE = 'device';

const zoneOptions = [
  { value: DEVICE_ZONE, label: 'Each member\'s device\'s' },
  ...timeZones.map((zone) => ({ value: zone, label: zone.replaceAll('_', ' ') })),
];

/** What the page counts, each a tile that leads to its page. */
type Counts = { apps: number; members: number; administrators: number; groups: number };

/**
 * A tenant at a glance, for its administrators: how many apps, members and groups it has (each tile leads to its
 * page), and what it is: its name, to change, its address and its age. Fires `desk-change` after a change, and
 * `desk-entry` (its detail the entry's id) for a page of the administration.
 */
class DeskOverviewPage extends LitElement {
  static override properties = {
    tenant: { attribute: false },
    installed: { attribute: false },
    counts: { state: true },
    created: { state: true },
  };

  static override styles = [
    pageStyles,
    css`
      .tiles {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr));
        gap: 1rem;
        margin-block-end: 1.5rem;
      }

      .tile {
        display: grid;
        grid-template-columns: auto 1fr;
        gap: 0.125rem 0.875rem;
        align-items: center;
        padding: 1rem;
        border: 1px solid color-mix(in srgb, currentcolor 15%, transparent);
        border-radius: 0.5rem;
        background: none;
        color: inherit;
        font: inherit;
        text-align: start;
        cursor: pointer;

        &:hover {
          border-color: color-mix(in srgb, var(--ui-color-accent, currentcolor) 60%, transparent);
          background: color-mix(in srgb, var(--ui-color-accent, currentcolor) 5%, transparent);
        }

        &:focus-visible {
          outline: 2px solid var(--ui-color-accent, currentcolor);
          outline-offset: 2px;
        }
      }

      .mark {
        display: grid;
        grid-row: span 2;
        place-items: center;
        width: 2.5rem;
        height: 2.5rem;
        border-radius: 0.5rem;
        background: color-mix(in srgb, var(--ui-color-accent, currentcolor) 12%, transparent);
        color: var(--ui-color-accent, currentcolor);
      }

      .icon {
        width: 1.25rem;
        height: 1.25rem;
        background: currentcolor;
        mask: center / contain no-repeat;
      }

      .number {
        font-size: 1.5rem;
        font-weight: 600;
        line-height: 1.1;
      }

      .label {
        font-size: 0.875rem;
        opacity: 0.75;
      }

      ui-card {
        max-width: 44rem;
      }

      ui-card + ui-card {
        margin-block-start: 1rem;
      }

      .lead {
        margin-block-end: 1rem;
        opacity: 0.75;
      }

      ui-description-list {
        margin-block-start: 1.25rem;
      }
    `,
  ];

  declare tenant: Tenant | null;
  /** How many apps the tenant has installed. */
  declare installed: number;
  declare counts: Counts | null;
  /** When the tenant was made, an ISO text; `''`: not loaded yet. */
  declare created: string;

  readonly #toasts = new ToastsController(this);

  constructor() {
    super();

    this.tenant = null;
    this.installed = 0;
    this.counts = null;
    this.created = '';
  }

  override render() {
    const { tenant, counts } = this;
    const number = (value: number | undefined) => (value === undefined ? '–' : value.toLocaleString(currentLocale()));

    const tiles = [
      { entry: 'apps', icon: settingsIcons.apps, value: this.installed, label: 'Apps installed' },
      {
        entry: 'members',
        icon: settingsIcons.members,
        value: counts?.members,
        label: counts ? `Members, ${counts.administrators} of them administrators` : 'Members',
      },
      { entry: 'groups', icon: settingsIcons.groups, value: counts?.groups, label: 'Groups' },
    ];

    return html`
      <ui-page-header heading=${tenant?.name ?? ''} subheading="This workspace at a glance."></ui-page-header>

      <div class="tiles">
        ${
      tiles.map(({ entry, icon, value, label }) =>
        html`
          <button class="tile" type="button" @click=${() => this.#openEntry(entry)}>
            <span class="mark"><span class="icon" style=${`mask-image: ${icon}`}></span></span>
            <span class="number">${number(value)}</span>
            <span class="label">${label}</span>
          </button>
        `
      )
    }
      </div>

      <ui-card heading="General">
        <ui-form-layout labels="aside">
          <ui-text-field
            label="Name"
            description="What its members read in their list of workspaces"
            required
            .value=${tenant?.name ?? ''}
            @change=${this.#renamed}
          ></ui-text-field>
          <ui-text-field
            label="Headline"
            description="The top bar's title in this workspace"
            placeholder=${APP_TITLE}
            maxlength="60"
            clearable
            .value=${tenant?.headline ?? ''}
            @change=${(event: Event) => this.#headlined('headline', event)}
          ></ui-text-field>
          <ui-text-field
            label="Subheadline"
            description="The text beside it"
            placeholder=${tenant?.name ?? ''}
            maxlength="60"
            clearable
            .value=${tenant?.subheadline ?? ''}
            @change=${(event: Event) => this.#headlined('subheadline', event)}
          ></ui-text-field>
          <ui-switch
            label="Keep apps open"
            description="An opened app stays as it was left, and the taskbar lists the open ones. A member may choose otherwise."
            .checked=${tenant?.keep_apps_open ?? true}
            @change=${this.#keepChanged}
          ></ui-switch>
        </ui-form-layout>

        <ui-description-list>
          <ui-description-list-item label="Address">${location.origin}/${tenant?.slug}</ui-description-list-item>
          <ui-description-list-item label="Created">
            ${
      this.created
        ? new Date(this.created).toLocaleDateString(currentLocale(), {
          dateStyle: 'long',
          timeZone: currentTimeZone(),
        })
        : ''
    }
          </ui-description-list-item>
        </ui-description-list>
      </ui-card>

      <ui-card heading="Language and region">
        <ui-text class="lead" size="small">For the members who chose none of their own in their personal settings.</ui-text>
        <ui-form-layout labels="aside">
          <ui-select-field
            label="Language"
            required
            .options=${workspaceChoices.language}
            .value=${tenant?.language ?? 'en'}
            @change=${(event: Event) => this.#localeChanged('language', event)}
          ></ui-select-field>
          <ui-select-field
            label="Formats"
            description="Of dates and numbers"
            required
            .options=${workspaceChoices.region}
            .value=${tenant?.region ?? 'language'}
            @change=${(event: Event) => this.#localeChanged('region', event)}
          ></ui-select-field>
          <ui-combo-field
            label="Time zone"
            required
            .options=${zoneOptions}
            .value=${tenant?.time_zone || DEVICE_ZONE}
            @change=${(event: Event) => this.#localeChanged('time_zone', event)}
          ></ui-combo-field>
        </ui-form-layout>
      </ui-card>
    `;
  }

  override willUpdate(changed: Map<string, unknown>) {
    // Not with a new name: the tenant is another object then, with the same id.
    if (changed.has('tenant') && (changed.get('tenant') as Tenant | null | undefined)?.id !== this.tenant?.id) {
      void this.#load();
    }
  }

  async #load() {
    const { tenant } = this;

    if (!tenant) {
      return;
    }

    try {
      const [counts, facts] = await Promise.all([loadTenantCounts(tenant.id), loadTenantFacts(tenant.id)]);

      this.created = facts.created_at;
      this.counts = { apps: this.installed, ...counts };
    } catch (error) {
      this.#toasts.error(messageOf(error));
    }
  }

  #openEntry(entry: string) {
    this.dispatchEvent(new CustomEvent('desk-entry', { detail: entry }));
  }

  readonly #renamed = async (event: Event) => {
    const name = (event.target as HTMLElement & { value: string }).value.trim();

    if (!this.tenant || !name || name === this.tenant.name) {
      return;
    }

    try {
      await renameTenant(this.tenant.id, name);
      this.#toasts.success('The workspace has its new name.');
      this.dispatchEvent(new Event('desk-change'));
    } catch (error) {
      this.#toasts.error(messageOf(error));
    }
  };

  readonly #keepChanged = async (event: Event) => {
    const keep = (event.target as HTMLElement & { checked: boolean }).checked;

    if (!this.tenant || keep === this.tenant.keep_apps_open) {
      return;
    }

    try {
      await setTenantKeepsApps(this.tenant.id, keep);
      this.#toasts.success(keep ? 'Opened apps stay open now.' : 'Apps open one at a time now.');
      this.dispatchEvent(new Event('desk-change'));
    } catch (error) {
      this.#toasts.error(messageOf(error));
    }
  };

  async #localeChanged(key: 'language' | 'region' | 'time_zone', event: Event) {
    const chosen = (event.target as HTMLElement & { value: string }).value;
    const value = chosen === DEVICE_ZONE ? '' : chosen;

    if (!this.tenant || chosen === '' || value === this.tenant[key]) {
      return;
    }

    try {
      await setTenantLocale(this.tenant.id, { [key]: value });
      this.#toasts.success('Members without a choice of their own have it now.');
      this.dispatchEvent(new Event('desk-change'));
    } catch (error) {
      this.#toasts.error(messageOf(error));
    }
  }

  async #headlined(key: 'headline' | 'subheadline', event: Event) {
    const text = (event.target as HTMLElement & { value: string }).value.trim();

    if (!this.tenant || text === this.tenant[key]) {
      return;
    }

    try {
      await setTenantHeadlines(this.tenant.id, { [key]: text });
      this.#toasts.success('The top bar has its new text.');
      this.dispatchEvent(new Event('desk-change'));
    } catch (error) {
      this.#toasts.error(messageOf(error));
    }
  }
}

customElements.define('desk-overview-page', DeskOverviewPage);
