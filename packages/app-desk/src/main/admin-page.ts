import { css, html, LitElement } from 'lit';
import { keyed } from 'lit/directives/keyed.js';

import type { AppFrameNavigateDetail, NavTreeItem } from 'picoui';
import 'picoui/app-frame';
import 'picoui/nav-tree';
import 'picoui/status-view';

import './app-view.js';
import type { AppRecord, ShellHost } from './apps.js';
import './groups-page.js';
import './members-page.js';
import './navigation-page.js';
import './overview-page.js';
import { settingsIcons } from './settings-icons.js';
import './tenant-apps-page.js';

import type { InstanceSettings } from './tenants.js';

/** The subject of the shell's own pages. */
const WORKSPACE = 'workspace';

/** The subject of the apps' own administrations, an entry per app. */
const APP_SETTINGS = 'app-settings';

const workspaceEntries = [
  { id: 'overview', label: 'Overview', icon: settingsIcons.workspaces },
  { id: 'apps', label: 'Apps', icon: settingsIcons.apps },
  { id: 'navigation', label: 'Navigation', icon: settingsIcons.navigation },
  { id: 'members', label: 'Members', icon: settingsIcons.members },
  { id: 'groups', label: 'Groups', icon: settingsIcons.groups },
] as const;

/**
 * A tenant's administration, for its administrators: a frame of subjects like the personal settings'. "Workspace"
 * has the shell's own pages (the apps, the navigation, the members, the groups); "App settings" an entry per installed app whose
 * module exports `admin`, its page that element (no subject without such an app). Fires `desk-change` after a
 * change of the shell's pages, and `desk-open` (its detail the path) for a page of its own.
 */
class DeskAdminPage extends LitElement {
  static override properties = {
    host: { attribute: false },
    apps: { attribute: false },
    operator: { attribute: false },
    instance: { attribute: false },
    basePath: { attribute: false },
    path: { attribute: false },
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

    /* The shell's pages bring their own room for a page of the cockpit. */
    .page > :not(ui-status-view) {
      padding: 0 0 2em;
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

  /** What an app's element gets; its tenant is the one administered. */
  declare host: ShellHost | null;
  /** The tenant's installed apps. */
  declare apps: readonly AppRecord[];
  /** The user is an operator of the instance, who has the catalog. */
  declare operator: boolean;
  /** How the instance is run; `null`: not known yet. */
  declare instance: InstanceSettings | null;
  /** The path of the administration, without the slashes at its ends: `acme/desk/admin`. */
  declare basePath: string;
  /**
   * The path after it: `workspace/<entry>` or `app-settings/<app id>`; a subject alone is its first entry (in a narrow
   * window its tree); `''`: the first subject.
   */
  declare path: string;

  constructor() {
    super();

    this.host = null;
    this.apps = [];
    this.operator = false;
    this.instance = null;
    this.basePath = '';
    this.path = '';
  }

  override render() {
    const base = `/${this.basePath}`;
    const [subjectId = '', entryId = ''] = this.path.split('/');
    const apps = this.apps.filter(({ admin }) => admin);

    // What the tree of each subject lists: the shell's pages, and the apps (one without an icon gets a box, so
    // the entries are in line).
    const subjects = [
      { id: WORKSPACE, label: 'Workspace', icon: settingsIcons.workspaces, entries: workspaceEntries },
      ...(apps.length > 0
        ? [{
          id: APP_SETTINGS,
          label: 'App settings',
          icon: settingsIcons.apps,
          entries: apps.map(({ id, name, icon }) => ({ id, label: name, icon: icon || settingsIcons.catalog })),
        }]
        : []),
    ];

    const subject = subjects.find(({ id }) => id === (subjectId || WORKSPACE));
    const entry = entryId === '' ? subject?.entries[0] : subject?.entries.find(({ id }) => id === entryId);
    const app = subject?.id === APP_SETTINGS ? apps.find(({ id }) => id === entry?.id) : undefined;

    const items: NavTreeItem[] = (subject?.entries ?? []).map(({ id, label, icon }) => ({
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
        heading="Administration"
        home-href=${base}
        active=${subject?.id ?? ''}
        .modules=${subjects.map(({ id, label, icon }) => ({ id, label, icon, href: `${base}/${id}` }))}
        .crumbs=${crumbs}
        .back=${navigation.canGoBack ? {} : null}
        .forward=${navigation.canGoForward ? {} : null}
        ?closable=${this.host?.close !== undefined}
        @close=${() => this.dispatchEvent(new CustomEvent('desk-close'))}
        @navigate=${this.#navigate}
      >
        <span slot="icon" class="icon" style=${`mask-image: ${settingsIcons.admin}`}></span>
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
            : app
            ? keyed(
              app.id,
              html`
                  <desk-app-view
                    admin
                    .host=${this.host}
                    .app=${app}
                    .base=${`${this.basePath}/${APP_SETTINGS}/${app.id}`}
                  ></desk-app-view>
                `,
            )
            : this.#page(entry.id)
        }
              </div>
            </div>
          `
    }
      </ui-app-frame>
    `;
  }

  /** One of the shell's own pages. */
  #page(entry: string) {
    const tenant = this.host?.tenant ?? null;

    const pages: Readonly<Record<string, () => unknown>> = {
      overview: () =>
        html`
          <desk-overview-page
            .tenant=${tenant}
            .installed=${this.apps.length}
            .instance=${this.instance}
            @desk-change=${this.#changed}
            @desk-entry=${(event: CustomEvent<string>) =>
          this.dispatchEvent(
            new CustomEvent('desk-open', { detail: `${this.basePath}/${WORKSPACE}/${event.detail}` }),
          )}
          ></desk-overview-page>
        `,
      apps: () =>
        html`<desk-tenant-apps-page .tenant=${tenant} .operator=${this.operator} .single=${
          this.instance?.workspaces === 'one'
        } .fixed=${this.instance?.apps === 'bundle'} @desk-change=${this.#changed}></desk-tenant-apps-page>`,
      navigation: () =>
        html`<desk-navigation-page .tenant=${tenant} .apps=${this.apps} @desk-change=${this.#changed}></desk-navigation-page>`,
      members: () =>
        html`<desk-members-page .tenant=${tenant} .userId=${this.host?.user.id ?? ''}></desk-members-page>`,
      groups: () => html`<desk-groups-page .tenant=${tenant} @desk-change=${this.#changed}></desk-groups-page>`,
    };

    return pages[entry]?.();
  }

  readonly #changed = () => {
    this.dispatchEvent(new Event('desk-change'));
  };

  /** The frame's own navigation, and its tree's inside: another page of the administration, by the shell's router. */
  #navigate(event: CustomEvent<AppFrameNavigateDetail>) {
    // An app's administration may fire `navigate` for itself.
    if (event.target instanceof HTMLElement && event.target.closest('desk-app-view')) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    this.dispatchEvent(new CustomEvent('desk-open', { detail: event.detail.href.replace(/^\/+/, '') }));
  }
}

customElements.define('desk-admin-page', DeskAdminPage);
