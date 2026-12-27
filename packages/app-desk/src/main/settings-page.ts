import { css, html, LitElement, nothing } from 'lit';

import type { AppFrameNavigateDetail, NavTreeItem, TableController } from 'picoui';
import { createDataTableController, DialogsController, singleRowAction, ToastsController } from 'picoui';
import 'picoui/app-frame';
import 'picoui/avatar';
import 'picoui/button';
import 'picoui/combo-field';
import 'picoui/data-table';
import 'picoui/email-field';
import 'picoui/form-actions';
import 'picoui/form-layout';
import 'picoui/nav-tree';
import 'picoui/page-header';
import 'picoui/password-field';
import 'picoui/radio-group';
import 'picoui/select-field';
import 'picoui/status-view';
import 'picoui/text-field';
import 'picoui/text';

import { messageOf } from './apps.js';
import { backend } from './backend.js';
import type { Profile } from './profiles.js';
import type { UserSettings } from './settings.js';
import {
  BROWSER_ZONE,
  currentLocale,
  currentSettings,
  currentTimeZone,
  saveSettings,
  settingChoices,
  timeZones,
} from './settings.js';
import { settingsIcons } from './settings-icons.js';
import type { Tenant } from './tenants.js';

/** The time zone field's value for none of the user's own: the tenant's. */
const WORKSPACE_ZONE = 'workspace';

/** The least length of a password: Supabase Auth's own default. */
const MIN_PASSWORD_LENGTH = 6;

/** The most bytes of a picture; the bucket has the same limit. */
const MAX_PICTURE_SIZE = 2 * 1024 * 1024;

/** A subject of the settings, a module of the frame, with its entries: the tree beside the chosen entry's page. */
type Subject = {
  id: string;
  label: string;
  icon: string;
  entries: readonly {
    id: string;
    label: string;
    icon: string;
    /** The line below the page's heading. */
    explanation: string;
  }[];
};

/** What `/` may open in an instance with one tenant: its start page, whatever the setting says of several. */
const singleStartChoices = [
  { value: 'workspaces', label: 'The dashboard' },
  { value: 'last', label: 'Where you were last' },
] as const;

const subjects: readonly Subject[] = [
  {
    id: 'account',
    label: 'Account',
    icon: settingsIcons.personal,
    entries: [
      { id: 'profile', label: 'Profile', icon: settingsIcons.personal, explanation: 'Who you are' },
      { id: 'password', label: 'Password', icon: settingsIcons.password, explanation: 'What you sign in with' },
      { id: 'devices', label: 'Devices', icon: settingsIcons.devices, explanation: 'Where you are signed in' },
      {
        id: 'workspaces',
        label: 'Workspaces',
        icon: settingsIcons.workspaces,
        explanation: 'The ones you are a member of',
      },
    ],
  },
  {
    id: 'appearance',
    label: 'Appearance',
    icon: settingsIcons.appearance,
    entries: [
      { id: 'look', label: 'Look', icon: settingsIcons.look, explanation: 'The colors and shapes, in every app' },
      {
        id: 'language',
        label: 'Language and region',
        icon: settingsIcons.language,
        explanation: 'Of the controls\' own texts, the dates, the numbers and the times, in every app',
      },
      {
        id: 'start',
        label: 'Start',
        icon: settingsIcons.start,
        explanation: 'What you see after the sign-in, and what becomes of the apps you opened',
      },
    ],
  },
];

/**
 * The user's own settings, with the name of their profile: a frame of subjects, beside its rail the chosen subject's
 * entries and the page of one. What the user chooses in a form is a draft, which "Save" applies and keeps and
 * "Discard" drops. Fires `desk-change` after a change, and `desk-open` (its detail the path) for a page of its own.
 */
class DeskSettingsPage extends LitElement {
  static override properties = {
    userId: { attribute: false },
    profile: { attribute: false },
    email: { attribute: false },
    tenants: { attribute: false },
    single: { attribute: false },
    basePath: { attribute: false },
    path: { attribute: false },
    closable: { attribute: false },
    settings: { state: true },
    draft: { state: true },
    nameDraft: { state: true },
  };

  static override styles = css`
    :host,
    ui-app-frame {
      display: block;
      height: 100%;
    }

    /* The frame's icon; its size is the frame's for a slotted icon, which the rule here would hide. */
    .icon {
      display: block;
      width: 1.25em;
      height: 1.25em;
      background: currentcolor;
      mask: center / contain no-repeat;
    }

    /* The tree of the subject beside the chosen page; each scrolls on its own. */
    .subject {
      display: flex;
      min-height: 0;
      container: subject / inline-size;
    }

    .tree {
      box-sizing: border-box;
      flex: 0 0 18em;
      min-height: 0;
      padding-inline-end: 1em;
      border-inline-end: 1px solid color-mix(in srgb, currentcolor 15%, transparent);
    }

    .page {
      box-sizing: border-box;
      flex: 1;
      min-width: 0;
      overflow: auto;
      overscroll-behavior: none;
      padding-inline: 1.5em 0.25em;
    }

    .content {
      max-width: 44em;
      padding-block-end: 2em;
    }

    .picture {
      display: flex;
      align-items: center;
      gap: 1em;
      margin-block-end: 1.5em;

      & input {
        display: none;
      }
    }

    .example {
      margin-block-start: 1.5em;
      opacity: 0.75;
    }

    ui-page-header {
      margin-block-end: 1em;
    }

    /* A select that always has a value is "required" to have no clear button: no mark for that. */
    ui-select-field::part(required-mark),
    ui-combo-field::part(required-mark) {
      display: none;
    }

    /* One of the two at a time; the breadcrumb leads back to the tree. */
    @container subject (width < 45em) {
      .subject[data-view='page'] > .tree,
      .subject[data-view='tree'] > .page {
        display: none;
      }

      .tree {
        flex: 1;
        padding-inline-end: 0;
        border: 0;
      }

      .page {
        padding-inline: 0.25em;
      }
    }
  `;

  declare userId: string;
  /** The user's profile, as the shell loaded it. */
  declare profile: Profile;
  declare email: string;
  /** The tenants the user is a member of. */
  declare tenants: readonly Tenant[];
  /** The instance has one tenant: nothing about several of them. */
  declare single: boolean;
  /** The path of the settings, without the slashes at its ends: `desk/settings`, or that after a tenant. */
  declare basePath: string;
  /** The path after it: `<subject>/<entry>`, `<subject>` (its first entry; in a narrow window its tree), or `''`. */
  declare path: string;
  /** Whether it is a task of the taskbar, which its close button closes (`desk-close`). */
  declare closable: boolean;
  /** The settings as they are saved. */
  declare settings: UserSettings;
  /** The settings as the forms show them: the saved ones with what the user chose since. */
  declare draft: UserSettings;
  /** The name as the user typed it; `null`: the profile's. */
  declare nameDraft: string | null;

  readonly #dialogs = new DialogsController(this);
  readonly #toasts = new ToastsController(this);

  readonly #workspaces: TableController<Tenant> = createDataTableController<Tenant>({
    source: async () => ({ rows: [...this.tenants], total: this.tenants.length }),
    rowKey: 'id',
    columns: [
      { key: 'name' },
      { key: 'role', width: '9em', render: (tenant) => (tenant.role === 'admin' ? 'Administrator' : 'Member') },
      {
        key: 'id',
        header: 'Default',
        width: '6em',
        render: (tenant) => (tenant.id === this.settings.default_tenant ? 'Default' : ''),
      },
    ],
    actions: [
      singleRowAction<Tenant>('default', (tenant) => this.#set('default_tenant', tenant.id), {
        label: 'Make default',
        visible: (tenant) => tenant.id !== this.settings.default_tenant,
      }),
      singleRowAction<Tenant>('no-default', () => this.#set('default_tenant', ''), {
        label: 'No longer default',
        visible: (tenant) => tenant.id === this.settings.default_tenant,
      }),
      singleRowAction<Tenant>('leave', (tenant) => this.#leave(tenant), { label: 'Leave', danger: true }),
    ],
    empty: 'You are a member of no workspace.',
  });

  constructor() {
    super();

    this.userId = '';
    this.profile = { name: '', picture: '' };
    this.email = '';
    this.tenants = [];
    this.single = false;
    this.basePath = '';
    this.path = '';
    this.closable = false;
    this.settings = currentSettings();
    this.draft = this.settings;
    this.nameDraft = null;
  }

  override render() {
    const base = `/${this.basePath}`;
    const [subjectId = '', entryId = ''] = this.path.split('/');
    const subject = subjects.find(({ id }) => id === (subjectId || subjects[0]?.id));
    // With one tenant there is no list of them.
    const entries = (subject?.entries ?? []).filter(({ id }) => !(this.single && id === 'workspaces'));
    const entry = entryId === '' ? entries[0] : entries.find(({ id }) => id === entryId);

    const items: NavTreeItem[] = entries.map(({ id, label, icon }) => ({
      id,
      label,
      icon,
      href: `${base}/${subject?.id}/${id}`,
    }));

    const crumbs = subject === undefined ? [] : [
      { label: subject.label, href: `${base}/${subject.id}` },
      ...(entryId !== '' && entry !== undefined ? [{ label: entry.label }] : []),
    ];

    return html`
      <ui-app-frame
        nav="rail"
        heading="Personal settings"
        home-href=${base}
        active=${subject?.id ?? ''}
        .modules=${subjects.map(({ id, label, icon }) => ({ id, label, icon, href: `${base}/${id}` }))}
        .crumbs=${crumbs}
        .back=${navigation.canGoBack ? {} : null}
        .forward=${navigation.canGoForward ? {} : null}
        ?closable=${this.closable}
        @close=${this.#close}
        @navigate=${this.#navigate}
      >
        <span slot="icon" class="icon" style=${`mask-image: ${settingsIcons.settings}`}></span>
        ${
      subject === undefined
        ? html`<ui-status-view kind="not-found"></ui-status-view>`
        : html`
            <div class="subject" data-view=${entryId === '' ? 'tree' : 'page'}>
              <nav class="tree" part="desk-sidebar" aria-label=${subject.label}>
                <ui-nav-tree .items=${items} active=${entry?.id ?? ''}></ui-nav-tree>
              </nav>
              <div class="page">
                ${
          entry === undefined
            ? html`<ui-status-view kind="not-found"></ui-status-view>`
            : html`
                    <div class="content">
                      <ui-page-header heading=${entry.label} subheading=${entry.explanation}></ui-page-header>
                      ${this.#form(entry.id)}
                    </div>
                  `
        }
              </div>
            </div>
          `
    }
      </ui-app-frame>
    `;
  }

  override willUpdate(changed: Map<string, unknown>) {
    // The saved name arrived with the profile: the field shows the profile's again.
    if (changed.has('profile') && this.nameDraft?.trim() === this.profile.name) {
      this.nameDraft = null;
    }
  }

  override updated(changed: Map<string, unknown>) {
    if (changed.has('tenants') && changed.get('tenants') !== undefined) {
      void this.#workspaces.reload();
    }
  }

  #form(entry: string) {
    const forms: Readonly<Record<string, () => unknown>> = {
      profile: () => this.#profileForm(),
      password: () => this.#passwordForm(),
      devices: () => this.#devicesForm(),
      workspaces: () => html`<ui-data-table .controller=${this.#workspaces} footer="none"></ui-data-table>`,
      look: () => this.#lookForm(),
      language: () => this.#languageForm(),
      start: () => this.#startForm(),
    };

    return forms[entry]?.();
  }

  #profileForm() {
    const { name, picture } = this.profile;

    const shown = html`
      <ui-avatar name=${name || this.email} src=${picture ?? ''} size="extra-large" aria-hidden="true"></ui-avatar>
    `;

    const remove = picture
      ? html`<ui-button type="button" variant="subtle" @click=${() => this.#setPicture(null)}>Remove</ui-button>`
      : nothing;

    return html`
      <div class="picture">
        ${shown}
        <input type="file" accept="image/png, image/jpeg, image/webp, image/gif" @change=${this.#pictureChosen} />
        <ui-button type="button" @click=${() => this.renderRoot.querySelector('input')?.click()}>
          ${picture ? 'Replace picture' : 'Upload picture'}
        </ui-button>
        ${remove}
      </div>

      <ui-form-layout labels="aside">
        <ui-text-field
          label="Name"
          description=${
      this.single ? 'What the other members see of you' : 'What the other members of your workspaces see of you'
    }
          required
          maxlength="80"
          .value=${this.nameDraft ?? name}
          @input=${this.#nameTyped}
        ></ui-text-field>
        <ui-email-field
          label="Email"
          description="Of your account, to sign in with"
          readonly
          .value=${this.email}
        ></ui-email-field>
        ${this.#actions()}
      </ui-form-layout>
    `;
  }

  #passwordForm() {
    return html`
      <form novalidate @submit=${this.#changePassword}>
        <ui-form-layout labels="aside">
          <ui-password-field
            name="current"
            label="Current password"
            autocomplete="current-password"
            required
          ></ui-password-field>
          <ui-password-field
            name="password"
            label="New password"
            description="At least 6 characters"
            autocomplete="new-password"
            required
          ></ui-password-field>
          <ui-password-field
            name="repeated"
            label="New password again"
            autocomplete="new-password"
            required
          ></ui-password-field>
          <ui-form-actions>
            <ui-button variant="primary">Change password</ui-button>
          </ui-form-actions>
        </ui-form-layout>
      </form>
    `;
  }

  #devicesForm() {
    return html`
      <ui-text>
        You stay signed in on a device until you sign out there. If you lost one, or used somebody else's, sign out
        everywhere but here.
      </ui-text>
      <ui-form-actions class="example">
        <ui-button type="button" @click=${this.#signOutOthers}>Sign out everywhere else</ui-button>
      </ui-form-actions>
    `;
  }

  #lookForm() {
    const { color_scheme, theme, accent, text_size } = this.draft;
    const [normal, small, large] = settingChoices.text_size;

    return html`
      <ui-form-layout labels="aside">
        <ui-radio-group
          label="Color scheme"
          appearance="segmented"
          .options=${settingChoices.color_scheme}
          .value=${color_scheme}
          @change=${this.#changed('color_scheme')}
        ></ui-radio-group>
        <ui-select-field
          label="Theme"
          required
          .options=${settingChoices.theme}
          .value=${theme}
          @change=${this.#changed('theme')}
        ></ui-select-field>
        <ui-select-field
          label="Accent color"
          required
          .options=${settingChoices.accent}
          .value=${accent}
          @change=${this.#changed('accent')}
        ></ui-select-field>
        <ui-radio-group
          label="Text size"
          appearance="segmented"
          .options=${[small, normal, large]}
          .value=${text_size}
          @change=${this.#changed('text_size')}
        ></ui-radio-group>
        ${this.#actions()}
      </ui-form-layout>
    `;
  }

  #languageForm() {
    const { language, region, time_zone } = this.draft;
    const locale = currentLocale();

    const zones = [
      { value: WORKSPACE_ZONE, label: 'As the workspace says' },
      { value: BROWSER_ZONE, label: `This device's (${Intl.DateTimeFormat().resolvedOptions().timeZone})` },
      ...timeZones.map((zone) => ({ value: zone, label: zone.replaceAll('_', ' ') })),
    ];

    const date = new Date().toLocaleString(locale, {
      dateStyle: 'full',
      timeStyle: 'short',
      timeZone: currentTimeZone(),
    });

    return html`
      <ui-form-layout labels="aside">
        <ui-select-field
          label="Language"
          required
          .options=${settingChoices.language}
          .value=${language}
          @change=${this.#changed('language')}
        ></ui-select-field>
        <ui-select-field
          label="Formats"
          description="Of dates and numbers"
          required
          .options=${settingChoices.region}
          .value=${region}
          @change=${this.#changed('region')}
        ></ui-select-field>
        <ui-combo-field
          label="Time zone"
          required
          .options=${zones}
          .value=${time_zone || WORKSPACE_ZONE}
          @change=${this.#zoneChanged}
        ></ui-combo-field>
        ${this.#actions()}
      </ui-form-layout>
      <ui-text class="example">Example: ${date} · ${(1234567.89).toLocaleString(locale)}</ui-text>
    `;
  }

  #startForm() {
    return html`
      <ui-form-layout labels="aside">
        <ui-radio-group
          label="Open with"
          .options=${this.single ? singleStartChoices : settingChoices.start}
          .value=${this.single && this.draft.start !== 'last' ? 'workspaces' : this.draft.start}
          @change=${this.#changed('start')}
        ></ui-radio-group>
        <ui-radio-group
          label="Opened apps"
          .options=${settingChoices.keep_apps_open}
          .value=${this.draft.keep_apps_open}
          @change=${this.#changed('keep_apps_open')}
        ></ui-radio-group>
        ${this.#actions()}
      </ui-form-layout>
    `;
  }

  /** A form's buttons: both off while the forms show what is saved. */
  #actions() {
    const unchanged = !this.#isChanged;

    return html`
      <ui-form-actions>
        <ui-button type="button" variant="primary" ?disabled=${unchanged} @click=${this.#save}>Save</ui-button>
        <ui-button type="button" ?disabled=${unchanged} @click=${this.#discard}>Discard</ui-button>
      </ui-form-actions>
    `;
  }

  get #isRenamed(): boolean {
    return this.nameDraft !== null && this.nameDraft.trim() !== this.profile.name;
  }

  get #isChanged(): boolean {
    const keys = Object.keys(this.settings) as (keyof UserSettings)[];

    return this.#isRenamed || keys.some((key) => this.draft[key] !== this.settings[key]);
  }

  /** The frame's own navigation, and its tree's inside: another page of the settings, by the shell's router. */
  async #navigate(event: CustomEvent<AppFrameNavigateDetail>) {
    event.preventDefault();
    event.stopPropagation();

    const path = event.detail.href.replace(/^\/+/, '');

    if (await this.#mayLeave()) {
      this.dispatchEvent(new CustomEvent('desk-open', { detail: path }));
    }
  }

  readonly #close = async () => {
    if (await this.#mayLeave()) {
      this.dispatchEvent(new CustomEvent('desk-close'));
    }
  };

  /** Asks before changes that are not saved are dropped; `false`: the user stays. */
  async #mayLeave(): Promise<boolean> {
    if (!this.#isChanged) {
      return true;
    }

    const answer = await this.#dialogs.confirm({
      content: 'Discard your changes? They are not saved yet.',
      buttons: { confirm: 'Discard' },
    });

    if (!answer.canceled) {
      this.#discard();
    }

    return !answer.canceled;
  }

  readonly #nameTyped = (event: Event) => {
    this.nameDraft = (event.target as HTMLElement & { value: string }).value;
  };

  /** Applies and keeps what the forms show. */
  readonly #save = async () => {
    const name = this.nameDraft?.trim() ?? '';

    if (this.#isRenamed && name === '') {
      this.renderRoot.querySelector('ui-text-field')?.reportValidity();

      return;
    }

    const draft = this.draft;

    try {
      if (draft !== this.settings) {
        await saveSettings(draft, this.userId);
        this.settings = draft;
      }

      if (this.#isRenamed) {
        await backend().profiles.saveName(this.userId, name);
      }

      this.#toasts.success('Saved');
    } catch (error) {
      void this.#dialogs.error({ content: messageOf(error) });
    }

    this.dispatchEvent(new Event('desk-change'));
    await this.#workspaces.reload();
  };

  readonly #discard = () => {
    this.draft = this.settings;
    this.nameDraft = null;
  };

  readonly #pictureChosen = (event: Event) => {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    // The same file can be chosen again.
    input.value = '';

    if (file) {
      void this.#setPicture(file);
    }
  };

  readonly #zoneChanged = (event: Event) => {
    const { value } = event.target as HTMLElement & { value: string };

    if (value) {
      this.draft = { ...this.draft, time_zone: value === WORKSPACE_ZONE ? '' : value };
    }
  };

  async #setPicture(file: File | null) {
    if (file && file.size > MAX_PICTURE_SIZE) {
      void this.#dialogs.error({ content: 'A picture can have at most 2 MB.' });

      return;
    }

    await this.#run(() => backend().profiles.savePicture(this.userId, file));
  }

  /** Checks the current password by a sign-in with it, then sets the new one. */
  async #changePassword(event: SubmitEvent) {
    event.preventDefault();

    // The form validates itself (`novalidate`): a field's message of a refused attempt would else block the next one.
    const form = event.target as HTMLFormElement;
    const data = new FormData(form);
    const current = String(data.get('current'));
    const password = String(data.get('password'));
    const fieldOf = (name: string) => form.querySelector<HTMLElement & { error: string }>(`[name="${name}"]`);
    const fields = { current: fieldOf('current'), password: fieldOf('password'), repeated: fieldOf('repeated') };

    if (!fields.current || !fields.password || !fields.repeated) {
      return;
    }

    fields.current.error = current ? '' : 'Please enter your current password.';
    fields.password.error = password.length >= MIN_PASSWORD_LENGTH ? '' : 'Please enter at least 6 characters.';
    fields.repeated.error = password === String(data.get('repeated')) ? '' : 'The two are not the same.';

    const invalid = [fields.current, fields.password, fields.repeated].find((field) => field.error);

    if (invalid) {
      invalid.focus();

      return;
    }

    if (!(await backend().auth.checkPassword(this.email, current))) {
      fields.current.error = 'This is not your password.';
      fields.current.focus();

      return;
    }

    try {
      await backend().auth.changePassword(password);
    } catch (error) {
      void this.#dialogs.error({ content: messageOf(error) });

      return;
    }

    form.reset();
    this.#toasts.success('Your password is changed.');
  }

  async #signOutOthers() {
    try {
      await backend().auth.signOutElsewhere();
      this.#toasts.success('You are signed out everywhere else.');
    } catch (error) {
      void this.#dialogs.error({ content: messageOf(error) });
    }
  }

  async #leave(tenant: Tenant) {
    const answer = await this.#dialogs.confirm({
      critical: true,
      content: `Leave "${tenant.name}"? You reach nothing of it then, until an administrator adds you again.`,
      buttons: { confirm: 'Leave' },
    });

    if (answer.canceled) {
      return;
    }

    let left = true;

    try {
      await backend().tenants.leave(tenant.id);
    } catch (error) {
      left = false;
      void this.#dialogs.error({ content: messageOf(error) });
    }

    // Out of the tenant that is left: its paths lead nowhere now.
    if (left && this.basePath.startsWith(`${tenant.slug}/`)) {
      this.dispatchEvent(new CustomEvent('desk-open', { detail: 'desk/settings/account/workspaces' }));
    }

    this.dispatchEvent(new Event('desk-change'));
  }

  #changed(key: keyof UserSettings) {
    return (event: Event) => {
      const { value } = event.target as HTMLElement & { value: string };

      if (value) {
        this.draft = { ...this.draft, [key]: value };
      }
    };
  }

  /** One setting that is no part of a form (the default workspace): saved at once, and told. */
  async #set(key: keyof UserSettings, value: string) {
    if (value === this.settings[key]) {
      return;
    }

    this.settings = { ...this.settings, [key]: value };
    this.draft = { ...this.draft, [key]: value };

    await this.#run(() => saveSettings(this.settings, this.userId));
    await this.#workspaces.reload();
  }

  /** A change on the server: a failure is a dialog; then the shell loads what it shows of it. */
  async #run(change: () => Promise<void>) {
    try {
      await change();
    } catch (error) {
      void this.#dialogs.error({ content: messageOf(error) });
    }

    this.dispatchEvent(new Event('desk-change'));
  }
}

customElements.define('desk-settings-page', DeskSettingsPage);
