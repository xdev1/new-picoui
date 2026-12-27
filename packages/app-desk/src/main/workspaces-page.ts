import { css, html, LitElement } from 'lit';

import type { ComboFieldElement, SelectFieldElement, TextFieldElement } from 'picoui';
import { DialogsController } from 'picoui';
import 'picoui/app-frame';
import 'picoui/avatar';
import 'picoui/badge';
import 'picoui/combo-field';
import 'picoui/form-layout';
import 'picoui/heading';
import 'picoui/select-field';
import 'picoui/status-view';
import 'picoui/switch';
import 'picoui/tabs';
import 'picoui/text';
import 'picoui/text-field';

import { messageOf } from './apps.js';
import { backend } from './backend.js';
import { timeZones, workspaceChoices } from './settings.js';
import type { NewTenant, Tenant } from './tenants.js';
import { slugErrorOf, slugOf } from './tenants.js';

const chevron = html`
  <svg class="chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
    <path d="M9 6l6 6l-6 6" stroke-linecap="round" stroke-linejoin="round" />
  </svg>
`;

/**
 * The user's tenants in a frame of their own, to open one, and the way to a new one. Fires `desk-open` (its detail: the path to show); a new
 * tenant is opened after `desk-change`.
 */
class DeskWorkspacesPage extends LitElement {
  static override properties = {
    tenants: { attribute: false },
    creatable: { attribute: false },
    single: { attribute: false },
    returnPath: { attribute: false },
  };

  static override styles = [
    css`
      :host,
      ui-app-frame {
        display: block;
        height: 100%;
      }

      .page {
        --accent: var(--ui-color-accent, currentcolor);
        --line: color-mix(in srgb, currentcolor 14%, transparent);

        box-sizing: border-box;
        width: 100%;
        max-width: 31rem;
        margin-inline: auto;
        padding: 3rem 0.5rem 1.5rem;
      }

      .head {
        display: grid;
        gap: 0.25rem;
        margin-block-end: 1.5rem;
        text-align: center;
      }

      .lead {
        opacity: 0.7;
      }

      .list {
        display: grid;
        gap: 0.5rem;
        margin: 0;
        padding: 0;
        list-style: none;
      }

      .workspace {
        display: grid;
        grid-template-columns: auto minmax(0, 1fr) auto auto;
        align-items: center;
        gap: 0.875rem;
        box-sizing: border-box;
        width: 100%;
        padding: 0.75rem 0.875rem;
        border: 1px solid var(--line);
        border-radius: 0.75rem;
        background: none;
        color: inherit;
        font: inherit;
        text-align: start;
        cursor: pointer;
        transition: border-color 120ms, background-color 120ms;
      }

      .workspace:hover {
        border-color: color-mix(in srgb, var(--accent) 60%, transparent);
        background: color-mix(in srgb, var(--accent) 5%, transparent);
      }

      .workspace:focus-visible {
        outline: 2px solid var(--accent);
        outline-offset: 2px;
      }

      .workspace--new {
        border-style: dashed;
      }

      /* In the place of a workspace's avatar, and as large. */
      .workspace--new .tile {
        display: grid;
        box-sizing: border-box;
        place-items: center;
        width: 3rem;
        height: 3rem;
        border: 1px dashed var(--line);
        border-radius: 0.375rem;
        color: var(--accent);
        font-size: 1.25rem;
      }

      .texts {
        display: grid;
        min-width: 0;
      }

      .name {
        overflow: hidden;
        font-weight: 600;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .slug {
        overflow: hidden;
        font-size: 0.8125rem;
        opacity: 0.65;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .chevron {
        width: 1rem;
        height: 1rem;
        opacity: 0.45;
      }

      .workspace:hover .chevron {
        color: var(--accent);
        opacity: 1;
      }

      .chevron:dir(rtl) {
        transform: scaleX(-1);
      }

      @media (prefers-reduced-motion: reduce) {
        .workspace {
          transition: none;
        }
      }
    `,
  ];

  declare tenants: readonly Tenant[];
  /** Whether the user may create a tenant. */
  declare creatable: boolean;
  /** The instance has one tenant: the page shows only while the user has none, to make it or to wait for it. */
  declare single: boolean;
  /** Where the user came from in a tenant, which the frame's Close button leads back to; `''`: no such button. */
  declare returnPath: string;

  readonly #dialogs = new DialogsController(this);

  constructor() {
    super();

    this.tenants = [];
    this.creatable = false;
    this.single = false;
    this.returnPath = '';
  }

  override connectedCallback() {
    super.connectedCallback();

    navigation.addEventListener('currententrychange', this.#historyChanged);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();

    navigation.removeEventListener('currententrychange', this.#historyChanged);
  }

  /** Back and Forward are steps in the browser's history, each only while there is one. */
  readonly #historyChanged = () => this.requestUpdate();

  override render() {
    return html`
      <ui-app-frame
        heading=${this.single ? 'Workspace' : 'Workspaces'}
        hide-breadcrumb
        .back=${navigation.canGoBack ? {} : null}
        .forward=${navigation.canGoForward ? {} : null}
        ?closable=${this.returnPath !== ''}
        @close=${() => this.#open(this.returnPath)}
      >
        <div class="page">${this.#picker()}</div>
      </ui-app-frame>
    `;
  }

  #picker() {
    return html`
      ${
      this.single ? '' : html`
        <div class="head">
          <ui-heading level="2">Choose a workspace</ui-heading>
          <ui-text class="lead">Each has its own members, apps and data.</ui-text>
        </div>
      `
    }

      ${this.tenants.length === 0 ? this.#empty() : ''}

      <ul class="list">
        ${this.tenants.map((tenant) => html`<li>${this.#row(tenant)}</li>`)}
        ${this.creatable ? html`<li>${this.#createRow()}</li>` : ''}
      </ul>
    `;
  }

  #empty() {
    const message = this.single
      ? (this.creatable ? 'Create the workspace of this instance.' : 'Ask an administrator to add you.')
      : this.creatable
      ? 'Create one, or ask an administrator to add you to theirs.'
      : 'Ask an administrator to add you to theirs.';

    return html`<ui-status-view kind="empty" heading="No workspace yet" message=${message}></ui-status-view>`;
  }

  #row(tenant: Tenant) {
    const admin = tenant.role === 'admin';

    return html`
      <button class="workspace" type="button" @click=${() => this.#open(tenant.slug)}>
        <ui-avatar name=${tenant.name} shape="square" size="large" aria-hidden="true"></ui-avatar>
        <span class="texts">
          <span class="name">${tenant.name}</span>
          <span class="slug">/${tenant.slug}</span>
        </span>
        <ui-badge appearance="tinted" tone=${admin ? 'info' : 'neutral'}>
          ${admin ? 'Administrator' : 'Member'}
        </ui-badge>
        ${chevron}
      </button>
    `;
  }

  #createRow() {
    return html`
      <button class="workspace workspace--new" type="button" @click=${this.#create}>
        <span class="tile" aria-hidden="true">+</span>
        <span class="texts">
          <span class="name">Create workspace</span>
          <span class="slug">A new one, with you as its administrator.</span>
        </span>
      </button>
    `;
  }

  #open(path: string) {
    this.dispatchEvent(new CustomEvent('desk-open', { detail: path }));
  }

  /** Asks for a new tenant's name, address and settings, makes it and opens it; a failed try keeps the dialog. */
  async #create() {
    const fields = newTenantFields();
    const form = this.#dialogs.form({
      title: 'Create workspace',
      width: 'medium',
      content: fields.element,
      buttons: { confirm: 'Create' },
    });

    for await (const attempt of form) {
      const tenant = fields.read();

      try {
        await backend().tenants.create(tenant);

        attempt.accept();
        this.dispatchEvent(new Event('desk-change'));
        this.#open(tenant.slug);
      } catch (error) {
        attempt.reject(messageOf(error));
      }
    }
  }
}

/** The time zone field's value for none of the tenant's: each member's device's. */
const DEVICE_ZONE = 'device';

function tab(value: string, label: string): HTMLElement {
  const element = Object.assign(document.createElement('ui-tab'), { value });

  element.textContent = label;

  return element;
}

/** A tab's panel: its fields with their labels aside. As high as the dialog's highest one, so it keeps its size. */
function panel(value: string, ...fields: HTMLElement[]): HTMLElement {
  const element = Object.assign(document.createElement('ui-tab-panel'), { value });
  const layout = Object.assign(document.createElement('ui-form-layout'), { labels: 'aside' as const });

  element.style.minHeight = '21rem';
  element.style.paddingBlockStart = '1rem';
  layout.append(...fields);
  element.append(layout);

  return element;
}

/** A text field of the form, with the given properties. */
function textField(properties: Partial<TextFieldElement>): TextFieldElement {
  return Object.assign(document.createElement('ui-text-field'), properties);
}

/**
 * The fields of a new tenant, on two tabs: its name, its address (the name's, until the user writes their own), the top bar's
 * texts, whether opened apps stay open, and its members' language, formats and time zone.
 */
function newTenantFields(): { element: HTMLElement; read: () => NewTenant } {
  const name = textField({ label: 'Name', required: true, maxLength: 60 });

  const slug = textField({
    label: 'Address',
    description: 'Its part of the URL, after "/". It cannot be changed later.',
    required: true,
    maxLength: 40,
  });

  const headline = textField({
    label: 'Headline',
    description: 'The top bar\'s title. Empty: "App Desk".',
    maxLength: 60,
  });

  const subheadline = textField({
    label: 'Subheadline',
    description: 'The text beside it. Empty: the workspace\'s name.',
    maxLength: 60,
  });

  const keep = Object.assign(document.createElement('ui-switch'), {
    label: 'Keep apps open',
    description: 'An opened app stays as it was left, and the taskbar lists it.',
    checked: true,
  });

  const language = Object.assign(document.createElement('ui-select-field') as SelectFieldElement, {
    label: 'Language',
    description: 'For the members who chose none of their own; so are the formats and the time zone.',
    required: true,
    options: workspaceChoices.language,
    value: workspaceChoices.language[0].value,
  });

  const region = Object.assign(document.createElement('ui-select-field') as SelectFieldElement, {
    label: 'Formats',
    description: 'Of dates and numbers',
    required: true,
    options: workspaceChoices.region,
    value: workspaceChoices.region[0].value,
  });

  const zone = Object.assign(document.createElement('ui-combo-field') as ComboFieldElement, {
    label: 'Time zone',
    required: true,
    options: [
      { value: DEVICE_ZONE, label: 'Each member\'s device\'s' },
      ...timeZones.map((timeZone) => ({ value: timeZone, label: timeZone.replaceAll('_', ' ') })),
    ],
    value: DEVICE_ZONE,
  });

  let ownSlug = false;
  const check = () => slug.setCustomValidity(slug.value === '' ? '' : slugErrorOf(slug.value));

  name.addEventListener('input', () => {
    if (!ownSlug) {
      slug.value = slugOf(name.value);
      check();
    }
  });

  slug.addEventListener('input', () => {
    ownSlug = slug.value !== '';
    check();
  });

  const element = document.createElement('ui-tabs');

  element.label = 'Create workspace';
  element.append(
    tab('general', 'General'),
    tab('region', 'Language and region'),
    panel('general', name, slug, headline, subheadline, keep),
    panel('region', language, region, zone),
  );

  return {
    element,
    read: () => ({
      name: name.value.trim(),
      slug: slug.value,
      headline: headline.value.trim(),
      subheadline: subheadline.value.trim(),
      keep_apps_open: keep.checked,
      language: language.value,
      region: region.value,
      time_zone: zone.value === DEVICE_ZONE ? '' : zone.value,
    }),
  };
}

customElements.define('desk-workspaces-page', DeskWorkspacesPage);
