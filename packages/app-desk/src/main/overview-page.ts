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
import 'picoui/card-button';

import { APP_TITLE } from './app-title.js';
import { messageOf } from './apps.js';
import { backend } from './backend.js';
import { urlOf } from './base.js';
import { pageStyles } from './page-styles.js';
import { currentLocale, currentTimeZone, timeZones, workspaceChoices } from './settings.js';
import { settingsIcons } from './settings-icons.js';
import type { InstanceSettings, Tenant } from './tenants.js';

/** The time zone field's value for none of the tenant's: each member's device's. */
const DEVICE_ZONE = 'device';

const zoneOptions = [
  { value: DEVICE_ZONE, label: 'Each member\'s device\'s' },
  ...timeZones.map((zone) => ({ value: zone, label: zone.replaceAll('_', ' ') })),
];

/** What the page counts, each a card button that leads to its page. */
type Counts = { apps: number; members: number; administrators: number; groups: number };

/**
 * A tenant at a glance, for its administrators: how many apps, members and groups it has (each card button leads to its
 * page), and what it is: its name, to change, its address and its age. Fires `desk-change` after a change, and
 * `desk-entry` (its detail the entry's id) for a page of the administration.
 */
class DeskOverviewPage extends LitElement {
  static override properties = {
    tenant: { attribute: false },
    installed: { attribute: false },
    instance: { attribute: false },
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

      /* A card button's number: its heading, large. */
      ui-card-button::part(heading) {
        font-size: 1.5rem;
        line-height: 1.1;
      }

      /* A line break in a card button's description starts its second line. */
      ui-card-button::part(description) {
        white-space: pre-line;
      }

      .icon {
        width: 1.25rem;
        height: 1.25rem;
        background: currentcolor;
        mask: center / contain no-repeat;
      }

      /* Where a card button leads, at its top end: the page's name and an arrow, like a link. */
      .go {
        display: flex;
        align-items: center;
        gap: 0.25rem;
        color: var(--ui-color-accent, currentcolor);
        font-size: 0.8125rem;
        font-weight: normal;
      }

      .go .icon {
        width: 0.875rem;
        height: 0.875rem;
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
  /** How the instance is run; `null`: not known yet. */
  declare instance: InstanceSettings | null;
  declare counts: Counts | null;
  /** When the tenant was made, an ISO text; `''`: not loaded yet. */
  declare created: string;

  readonly #toasts = new ToastsController(this);

  constructor() {
    super();

    this.tenant = null;
    this.installed = 0;
    this.instance = null;
    this.counts = null;
    this.created = '';
  }

  override render() {
    const { tenant, counts } = this;
    const number = (value: number | undefined) => (value === undefined ? '–' : value.toLocaleString(currentLocale()));

    const tiles = [
      {
        entry: 'apps',
        icon: settingsIcons.apps,
        value: this.installed,
        label: this.instance?.apps === 'bundle' ? 'Apps' : 'Apps installed',
        page: 'Apps',
      },
      {
        entry: 'members',
        icon: settingsIcons.members,
        value: counts?.members,
        label: counts ? `Members\n${counts.administrators} of them administrators` : 'Members',
        page: 'Members',
      },
      { entry: 'groups', icon: settingsIcons.groups, value: counts?.groups, label: 'Groups', page: 'Groups' },
    ];

    return html`
      <ui-page-header heading=${tenant?.name ?? ''} subheading="This workspace at a glance."></ui-page-header>

      <div class="tiles">
        ${
      tiles.map(({ entry, icon, value, label, page }) =>
        html`
          <ui-card-button heading=${number(value)} description=${label} @click=${() => this.#openEntry(entry)}>
            <span slot="icon" class="icon" style=${`mask-image: ${icon}`}></span>
            <span slot="end" class="go">
              ${page}<span class="icon" style=${`mask-image: ${settingsIcons.arrow}`}></span>
            </span>
          </ui-card-button>
        `
      )
    }
      </div>

      <ui-card heading="General">
        <ui-form-layout labels="aside">
          <ui-text-field
            label="Name"
            description=${
      this.instance?.workspaces === 'one'
        ? 'What its members read as its name'
        : 'What its members read in their list of workspaces'
    }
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
          <ui-description-list-item label="Address">${location.origin}${
      urlOf(tenant?.slug ?? '')
    }</ui-description-list-item>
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
      const [counts, facts] = await Promise.all([
        backend().tenants.counts(tenant.id),
        backend().tenants.facts(tenant.id),
      ]);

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
      await backend().tenants.update(this.tenant.id, { name });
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
      await backend().tenants.update(this.tenant.id, { keep_apps_open: keep });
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
      await backend().tenants.update(this.tenant.id, { [key]: value });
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
      await backend().tenants.update(this.tenant.id, { [key]: text });
      this.#toasts.success('The top bar has its new text.');
      this.dispatchEvent(new Event('desk-change'));
    } catch (error) {
      this.#toasts.error(messageOf(error));
    }
  }
}

customElements.define('desk-overview-page', DeskOverviewPage);
