/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import type * as api from '../../api/elements/app-frame/app-frame-element.js';
import type {
  AppFrameCrumb,
  AppFrameFolder,
  AppFrameLink,
  AppFrameModule,
  AppFrameNav,
  AppFrameNavigateDetail,
  AppFrameStep,
  BreadcrumbItem,
  MenuEntry,
  NavTreeFolder,
  NavTreeItem,
  NavTreeNavigateDetail,
} from '../../index.js';
import { BreadcrumbElement } from '../breadcrumb/breadcrumb-element.js';
import { ButtonElement } from '../button/button-element.js';
import { MenuButtonElement } from '../menu-button/menu-button-element.js';
import { NavTreeElement } from '../nav-tree/nav-tree-element.js';
import { iconOf } from '../nav-tree/parts.js';
import { component, createHost } from '../shared/component.js';
import { homeIcon } from '../shared/home-icon.js';
import { createRegistry } from '../shared/registry.js';
import { createLocalizer } from '../shared/texts.js';
import { withTooltip } from '../shared/tooltip.js';
import type { VElement } from '../shared/vdom/types.js';
import { Fragment, h } from '../shared/vdom/vdom.js';
import { TooltipElement } from '../tooltip/tooltip-element.js';
import { initialsOf } from '../top-bar/user.js';
import { appFrameStyles } from './styles.js';

export { AppFrameElement };

const breadcrumbTag = createRegistry('app-frame-breadcrumb', () => class extends BreadcrumbElement {});
const buttonTag = createRegistry('app-frame-button', () => class extends ButtonElement {});
const menuButtonTag = createRegistry('app-frame-menu-button', () => class extends MenuButtonElement {});
const tooltipTag = createRegistry('app-frame-tooltip', () => class extends TooltipElement {});
const navTreeTag = createRegistry('app-frame-nav-tree', () => class extends NavTreeElement {});

const navs = ['tabs', 'tree', 'rail', 'rail-minimal', 'auto'] as const;

// The frame's own widths (in its `em`) where the column of `nav="tree"` changes: below the first a rail (`auto`: the
// tabs), below the second none (the tabs' narrow header).
const RAIL_WIDTH = 64;
const NO_TREE_WIDTH = 45;

// How the column of `nav="tree"` shows at the frame's width: as the app chose (`collapsed`), always a rail, or not.
type TreeBand = 'free' | 'rail' | 'none';

// The column opening or closing: like the nav tree's folders.
// How long the content of another module fades in, in milliseconds.
const CONTENT_FADE_TIME = 350;

const slide = { duration: 180, easing: 'cubic-bezier(0.2, 0, 0, 1)' } as const;

const isFolder = (module: AppFrameModule): module is AppFrameFolder => 'children' in module;

/**
 * The frame of an app: its header, and the app's content (the default slot) below it. The header: one line with the
 * app's icon (the slot `icon`), its title (`heading`; a switcher with `switcher`), its modules as tabs (`modules`,
 * `active`; a menu in a narrow frame), the app's own content (the slot `end`) and Back and Forward (`back`,
 * `forward`) and, with `closable`, a close button, which fires `close`; below it the breadcrumb ("Home", then `crumbs`). With `nav="tree"` the icon, the title and the modules
 * are in a column at its start (this package's nav tree; a rail of icons while `collapsed`), and the header's line
 * starts with the breadcrumb.
 *
 * It never changes the URL itself: a click on a module, a crumb, "Home" or an entry of the switcher fires the
 * cancelable `navigate` (`AppFrameNavigateDetail`, bubbling, composed): a router cancels it and navigates itself;
 * else the frame opens the `href` by script. Back and Forward fire the cancelable `back` and `forward`; not
 * canceled, they step in the browser's history.
 *
 * The app registers it under a tag of its choice:
 * ```html
 * <app-frame heading="Board Manager" active="boards"><main>…</main></app-frame>
 * ```
 */
class AppFrameElement extends component({
  props: {
    heading: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
    nav: {
      type: String,
      default: 'tabs' as AppFrameNav,
      check: (value) => navs.includes(value),
      attr: { reflected: true },
    },
    collapsed: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
    },
    active: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
    homeHref: {
      type: String,
      default: '/',
      attr: { reflected: true },
    },
    hideBreadcrumb: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
    },
    modules: {
      type: Array,
      default: [] as readonly AppFrameModule[],
    },
    crumbs: {
      type: Array,
      default: [] as readonly AppFrameCrumb[],
    },
    switcher: {
      type: Array,
      default: [] as readonly AppFrameLink[],
    },
    activeSwitcherItem: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
    back: {
      type: Object,
      default: null as AppFrameStep | null,
    },
    forward: {
      type: Object,
      default: null as AppFrameStep | null,
    },
    closable: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
    },
  },
  styles: appFrameStyles,
  events: {
    navigate: {
      type: CustomEvent<AppFrameNavigateDetail>,
    },
    back: {
      type: Event,
    },
    forward: {
      type: Event,
    },
    toggle: {
      type: Event,
    },
    close: {
      type: Event,
    },
  },
}) implements api.AppFrameElement {
  readonly #host = createHost(this, () => this.#render());

  // Whether the slot `icon` has content: its place only then.
  #hasIcon = false;

  // The breadcrumb's entries, and what they were made from.
  #items:
    | {
      home: string | null;
      icon: string | undefined;
      homeHref: string;
      crumbs: readonly AppFrameCrumb[];
      items: readonly BreadcrumbItem[];
    }
    | undefined;

  // Whether the header is a phone's (below `37.5em`): the breadcrumb is short then. The stylesheet's container query
  // decides (the header's bar is one row); the script only reads what it did, after each resize.
  #phone = false;

  // The column of `nav="tree"` at the frame's own width; `free` until measured (also where nothing is laid out).
  #band: TreeBand = 'free';

  // The nav tree's items and folders, and the modules they were made from.
  #tree:
    | { modules: readonly AppFrameModule[]; items: readonly NavTreeItem[]; folders: readonly NavTreeFolder[] }
    | undefined;

  // The `nav` and the band of the last render, and the column's width before one that opens or closes it (else `null`).
  #renderedNav: AppFrameNav = 'tabs';

  #renderedBand: TreeBand = 'free';

  // The `active` of the last render (none yet: `undefined`): another one fades the content in.
  #renderedActive: string | undefined;

  #widthBefore: number | null = null;

  // Whether the user opened the rail: over the content, until a choice, Escape or a press or the focus outside.
  #expanded = false;

  #renderedExpanded = false;

  // The modules' width before a render that opens or closes the rail (else `null`).
  #modulesWidthBefore: number | null = null;

  // Ends the listeners of the opened rail.
  #expansion: AbortController | undefined;

  readonly #resizes = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(() => this.#measure());

  constructor() {
    super();

    this.#host.addController({
      hostConnected: () => this.#resizes?.observe(this),
      hostDisconnected: () => {
        this.#resizes?.disconnect();
        this.#expand(false);
      },
      hostUpdate: () => {
        this.#modulesWidthBefore = this.#togglesExpansion()
          ? this.shadowRoot!.querySelector('.side-modules')!.getBoundingClientRect().width
          : null;
        this.#widthBefore = this.#togglesColumn() ? this.#sideOf().getBoundingClientRect().width : null;
      },
      hostUpdated: () => {
        this.#renderedNav = this.nav;
        this.#renderedBand = this.#band;
        this.#slideColumn();
        this.#fadeContent();

        if (this.#modulesWidthBefore !== null) {
          this.#slideModules(this.#modulesWidthBefore);
        }

        this.#renderedExpanded = this.#expanded;

        // Another `nav`, or a wider or narrower frame: no rail to open.
        if (this.#expanded && !this.#layout().expandable) {
          this.#expand(false);
        }
      },
    });

    // The nav tree's `navigate` (retargeted to the frame, with the nav tree's detail) is the frame's: stopped before
    // anyone else hears it, and fired again with the frame's detail. Not one of a nav tree in the app's content.
    this.addEventListener('navigate', (event) => {
      const origin = event.composedPath()[0];

      if (origin instanceof NavTreeElement && origin.getRootNode() === this.shadowRoot) {
        event.preventDefault();
        event.stopImmediatePropagation();
        this.#go((event as CustomEvent<NavTreeNavigateDetail>).detail.href);
      }
    });
  }

  // Buttons, not links (no URL in the browser's status line): fires `navigate`; when nobody canceled it, the page
  // is opened by script.
  #go(href: string): void {
    const detail: AppFrameNavigateDetail = { href };

    this.#expand(false);

    if (this.dispatchEvent(new CustomEvent('navigate', { detail, bubbles: true, composed: true, cancelable: true }))) {
      window.location.assign(href);
    }
  }

  // After a change once more: another band is another room for the header (a rail in place of the open column).
  #measure(): void {
    const bar = this.shadowRoot?.querySelector('.bar');
    const phone = bar != null && getComputedStyle(bar).display === 'flex';
    const band = this.#measuredBand();

    if (phone !== this.#phone || band !== this.#band) {
      this.#phone = phone;
      this.#band = band;
      this.#host.requestUpdate();
      void this.#host.updateComplete.then(() => this.#measure());
    }
  }

  // The band of the frame's width, in its own `em`; a frame without a width (not laid out) keeps the one before.
  #measuredBand(): TreeBand {
    const width = this.getBoundingClientRect().width;

    if (width === 0) {
      return this.#band;
    }

    const em = width / (Number.parseFloat(getComputedStyle(this).fontSize) || 16);

    return em < NO_TREE_WIDTH ? 'none' : em < RAIL_WIDTH ? 'rail' : 'free';
  }

  #sideOf(): HTMLElement {
    return this.shadowRoot!.querySelector<HTMLElement>('.side')!;
  }

  // Whether the column is never open, at any width.
  #isAlwaysRail(): boolean {
    return this.nav === 'rail' || this.nav === 'rail-minimal';
  }

  // Whether the render to come opens or closes the column by `collapsed`: not one that follows `nav` or the
  // frame's width.
  #togglesColumn(): boolean {
    const shown = this.shadowRoot!.querySelector<HTMLElement>('.frame')?.dataset['tree'];

    return shown !== undefined
      && !this.#isAlwaysRail()
      && this.nav === this.#renderedNav
      && (shown === 'rail') !== this.collapsed
      && this.#band === 'free'
      && this.#renderedBand === 'free';
  }

  // Whether the render to come opens the rail over the content, or closes it.
  #togglesExpansion(): boolean {
    return this.#expanded !== this.#renderedExpanded
      && this.#layout().expandable
      && this.shadowRoot!.querySelector('.side-modules') !== null;
  }

  // What shows where, by `nav` and the frame's width.
  #layout(): { tree: boolean; rail: boolean; titleIsHome: boolean; minimal: boolean; expandable: boolean } {
    // `auto`: the column only where it fits open, else the tabs.
    const tree = this.nav === 'auto' ? this.#band === 'free' : this.nav !== 'tabs' && this.#band !== 'none';
    const alwaysRail = this.#isAlwaysRail() || this.#band === 'rail';
    const rail = tree && (alwaysRail || this.collapsed);
    // Beside the rail the title is the way home, in place of the breadcrumb's "Home"; not one that is the switcher's
    // button. With `rail-minimal` it is an entry of the breadcrumb itself, with the app's icon.
    const titleIsHome = rail && this.heading !== '' && !this.hideBreadcrumb && this.switcher.length === 0;
    const minimal = titleIsHome && this.nav === 'rail-minimal';

    // A rail the app cannot open by `collapsed`: its icon opens it over the content.
    return { tree, rail, titleIsHome, minimal, expandable: tree && alwaysRail && !minimal && this.modules.length > 0 };
  }

  // Opens the rail over the content, or closes it; the focus in it goes back to its button.
  #expand(expanded: boolean): void {
    if (expanded === this.#expanded) {
      return;
    }

    this.#expanded = expanded;
    this.#expansion?.abort();
    this.#host.requestUpdate();

    if (!expanded) {
      if (this.shadowRoot!.activeElement?.closest('.side') != null) {
        this.shadowRoot!.querySelector<HTMLElement>('.rail-toggle')?.focus();
      }

      return;
    }

    this.#expansion = new AbortController();

    const { signal } = this.#expansion;

    // A press or the focus outside of it; not the window losing the focus.
    const leave = (event: Event) => {
      if (!event.composedPath().includes(this.#sideOf())) {
        this.#expand(false);
      }
    };

    document.addEventListener('pointerdown', leave, { capture: true, signal });
    document.addEventListener('focusin', leave, { capture: true, signal });
    // A move of the focus inside the frame's own shadow root does not leave it.
    this.shadowRoot!.addEventListener('focusin', leave, { signal });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !event.defaultPrevented) {
        event.preventDefault();
        this.#expand(false);
      }
    }, { signal });
  }

  // Another module is the active one: the app's content, which the app changes with it, fades in. Not the first
  // content, and at once with reduced motion.
  #fadeContent(): void {
    const before = this.#renderedActive;

    this.#renderedActive = this.active;

    if (before === undefined || before === this.active || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const content = this.shadowRoot!.querySelector<HTMLElement>('.content');

    content?.getAnimations?.().forEach((animation) => animation.cancel());
    content?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: CONTENT_FADE_TIME, easing: 'ease-out' });
  }

  // The column opens or closes: its width slides from what it was (also in the middle of a slide), its modules and
  // what changed in the header's line fade in.
  #slideColumn(): void {
    const from = this.#widthBefore;
    const side = this.shadowRoot!.querySelector<HTMLElement>('.side');

    this.#widthBefore = null;

    if (from === null || side === null || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    // The slide before, if it still runs: the width to go to is the stylesheet's.
    side.getAnimations?.().forEach((animation) => animation.cancel());

    side.animate([{ width: `${from}px` }, { width: `${side.getBoundingClientRect().width}px` }], slide);

    this.shadowRoot!
      .querySelectorAll('.side .title, .side-modules, .line > :is(.title, .divider, .separator, .crumbs)')
      .forEach((part) => part.animate([{ opacity: 0 }, { opacity: 1 }], slide));
  }

  // The modules of the rail open over the content, or go back: their width slides, over what is beside them.
  #slideModules(from: number): void {
    const side = this.shadowRoot!.querySelector('.side');
    const modules = side?.querySelector('.side-modules');

    if (side == null || modules == null || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    [side, modules].forEach((part) => part.getAnimations?.().forEach((animation) => animation.cancel()));

    const { backgroundColor } = getComputedStyle(side);
    const frameOf = (width: number) => ({ width: `${width}px`, overflow: 'clip', backgroundColor });
    const above = { zIndex: 2, overflow: 'visible' };

    side.animate([above, above], slide);
    modules.animate([frameOf(from), frameOf(modules.getBoundingClientRect().width)], slide);
    modules.firstElementChild?.animate([{ opacity: 0 }, { opacity: 1 }], slide);
  }

  // The column's button or the app's icon: the app keeps `collapsed`, told by `toggle`.
  #toggleCollapsed(): void {
    this.collapsed = !this.collapsed;
    this.dispatchEvent(new Event('toggle'));
  }

  // Back or Forward: when nobody canceled the event, a step in the browser's history.
  #step(direction: 'back' | 'forward'): void {
    if (this.dispatchEvent(new Event(direction, { bubbles: true, composed: true, cancelable: true }))) {
      window.history[direction]();
    }
  }

  #render(): VElement {
    const text = createLocalizer(this.#host.i18n);
    const active = this.active;
    const steps = this.back !== null || this.forward !== null;
    const { tree, rail, titleIsHome, minimal, expandable } = this.#layout();
    const expanded = expandable && this.#expanded;
    const home = text('appFrameHome', null);
    const breadcrumb = this.hideBreadcrumb || (titleIsHome && !minimal && this.crumbs.length === 0)
      ? null
      : this.#breadcrumb(minimal ? this.heading : titleIsHome ? null : home, minimal);

    return (
      <div
        class="frame"
        data-tree={tree ? (rail ? 'rail' : 'open') : undefined}
        data-minimal={minimal ? '' : undefined}
        data-expanded={expanded ? '' : undefined}
      >
        {tree ? this.#side({ rail, expandable, expanded }, active, !minimal, titleIsHome ? home : null, text) : null}
        <div class="main">
          <header class="header" data-crumbs={this.crumbs.length > 0 && !this.hideBreadcrumb ? '' : undefined}>
            <div class="bar">
              <div class="line">
                {!rail || minimal ? null : titleIsHome ? this.#homeTitle() : this.#title()}
                {rail && !minimal && this.heading !== '' && breadcrumb !== null
                  ? <span class={titleIsHome ? 'separator' : 'divider'} aria-hidden="true" />
                  : null}
                {tree ? breadcrumb : (
                  <>
                    {this.#tile(false, text)}
                    {this.#title()}
                    {this.modules.length === 0 ? null : (
                      <nav class="modules" aria-label={text('appFrameModules', null)}>
                        <ul class="tabs">
                          {this.modules.map((module) => <li key={module.id}>{this.#tab(module, active)}</li>)}
                        </ul>
                        {this.#modulesMenu(active, text('appFrameModules', null))}
                      </nav>
                    )}
                  </>
                )}
                <span class="gap" />
                <div class="end">
                  <slot name="end" />
                </div>
                {steps
                  ? (
                    <div class="steps">
                      {this.#stepButton('back', this.back, text)}
                      {this.#stepButton('forward', this.forward, text)}
                    </div>
                  )
                  : null}
                {this.closable && steps ? <span class="divider close-divider" aria-hidden="true" /> : null}
                {this.closable ? this.#closeButton(text) : null}
              </div>
              {tree ? null : breadcrumb}
            </div>
          </header>
          <div class="content">
            <slot />
          </div>
        </div>
      </div>
    );
  }

  // The app's icon: at one place only (its tile, or the breadcrumb's first entry).
  #iconSlot(): VElement {
    return (
      <slot
        name="icon"
        class="icon-slot"
        hidden={!this.#hasIcon}
        onslotchange={(event: Event) => {
          const slot = event.target as HTMLSlotElement;

          // The slot of the layout before, which is gone: the icon is in the new one.
          if (!slot.isConnected) {
            return;
          }

          const filled = slot.assignedNodes().length > 0;

          if (filled !== this.#hasIcon) {
            this.#hasIcon = filled;
            this.#host.requestUpdate();
          }
        }}
      />
    );
  }

  // The app's icon on its tile. In the column, where the app may switch the rail (not in a band that is always a
  // rail), a button that does.
  #tile(toggles: boolean, text: ReturnType<typeof createLocalizer>): VElement {
    const slot = this.#iconSlot();

    if (!toggles) {
      return <span class="tile" hidden={!this.#hasIcon} aria-hidden="true">{slot}</span>;
    }

    const label = text(this.collapsed ? 'appFrameExpand' : 'appFrameCollapse', null);

    return (
      <button
        class="tile"
        type="button"
        hidden={!this.#hasIcon}
        aria-label={label}
        aria-expanded={this.collapsed ? 'false' : 'true'}
        onclick={() => this.#toggleCollapsed()}
      >
        {slot}
      </button>
    );
  }

  // The column of `nav="tree"`: the icon and the title on top (the line's height), the root the modules hang from, and
  // at the bottom the button that switches the rail (only where the app may). The rail has only the icon on top: the
  // title is in the header's line; without an icon a house, where the title is the way home (`home`: its name). Without
  // the `head` (`rail-minimal`) the icon and the title are the breadcrumb's first entry. A rail that is `expandable`
  // has a button in the icon's place, which opens it: `expanded`, the modules are a nav tree over the content.
  #side(
    { rail, expandable, expanded }: { rail: boolean; expandable: boolean; expanded: boolean },
    active: string,
    head: boolean,
    home: string | null,
    text: ReturnType<typeof createLocalizer>,
  ): VElement {
    const toggles = !this.#isAlwaysRail() && this.#band === 'free';

    return (
      <aside class="side" data-rail={rail ? '' : undefined} data-expanded={expanded ? '' : undefined}>
        {head
          ? (
            <div class="side-head" data-plain={this.modules.some(isFolder) ? undefined : ''}>
              {expandable ? this.#railToggle(expanded, text) : this.#tile(toggles, text)}
              {home !== null && !this.#hasIcon && !expandable ? this.#homeButton(home) : null}
              {rail ? null : this.#title()}
            </div>
          )
          : null}
        <nav class="side-modules" aria-label={text('appFrameModules', null)}>
          {rail && !expanded ? this.#rail(active) : this.#navTree(active, !rail)}
        </nav>
        {toggles ? <div class="side-foot">{this.#collapseButton(text)}</div> : null}
      </aside>
    );
  }

  // The app's icon on top of the rail, else three lines: the button that opens and closes it.
  #railToggle(expanded: boolean, text: ReturnType<typeof createLocalizer>): VElement {
    const label = text(expanded ? 'appFrameCollapse' : 'appFrameExpand', null);

    // The same elements in both states, so the button keeps the focus; open, a text would cover the first module.
    return h(
      tooltipTag(),
      { class: 'tooltip', text: expanded ? '' : label },
      <button
        class="rail-toggle"
        type="button"
        aria-label={label}
        aria-expanded={expanded ? 'true' : 'false'}
        onclick={() => this.#expand(!this.#expanded)}
      >
        {this.#iconSlot()}
        {this.#hasIcon ? null : <span class="menu-icon" aria-hidden="true" />}
      </button>,
    );
  }

  // The button that switches between the open column and the rail.
  #collapseButton(text: ReturnType<typeof createLocalizer>): VElement {
    const label = text(this.collapsed ? 'appFrameExpand' : 'appFrameCollapse', null);

    return withTooltip(
      tooltipTag(),
      label,
      h(
        buttonTag(),
        {
          class: 'collapse',
          type: 'button',
          variant: 'subtle',
          'aria-label': label,
          'aria-expanded': this.collapsed ? 'false' : 'true',
          onclick: () => this.#toggleCollapsed(),
        },
        <span class="collapse-icon" data-collapsed={this.collapsed ? '' : undefined} aria-hidden="true" />,
      ),
    );
  }

  // The modules as this package's nav tree: a folder a folder of it, which shows open while it has the active module
  // (`collapsed-folders`). Its `navigate` is the frame's (see the constructor).
  #navTree(active: string, rooted: boolean): VElement {
    const { items, folders } = this.#treeData(this.modules);

    return h(navTreeTag(), {
      class: 'tree',
      items,
      folders,
      active,
      collapsedFolders: true,
      selectionAppearance: 'accent',
      // With folders: its rows on a guide line below the icon and the title, their root (the nav tree's internal
      // attribute; not in the opened rail, which has none). Links alone are a plain list.
      'data-rooted': rooted && folders.length > 0 && (this.heading !== '' || this.#hasIcon) ? '' : undefined,
    });
  }

  // The same arrays while the modules stay the same: the nav tree renders only for a change.
  #treeData(modules: readonly AppFrameModule[]): { items: readonly NavTreeItem[]; folders: readonly NavTreeFolder[] } {
    if (this.#tree?.modules !== modules) {
      const link = (module: AppFrameLink, folder?: string): NavTreeItem => ({
        id: module.id,
        label: module.label,
        href: module.href,
        ...(module.icon === undefined ? {} : { icon: module.icon }),
        ...(folder === undefined ? {} : { folder }),
      });

      this.#tree = {
        modules,
        items: modules.flatMap((module) =>
          isFolder(module) ? module.children.map((child) => link(child, module.label)) : [link(module)]
        ),
        folders: modules.filter(isFolder).map((folder) => ({
          name: folder.label,
          ...(folder.icon === undefined ? {} : { icon: folder.icon }),
        })),
      };
    }

    return this.#tree;
  }

  // The rail: a module its icon (without one its label's initials in a frame), its label a tooltip; a folder a menu
  // button of its links, opening beside it.
  #rail(active: string): VElement {
    const mark = (module: AppFrameModule) =>
      module.icon === undefined
        ? <span class="rail-initials" aria-hidden="true">{initialsOf(module.label)}</span>
        : iconOf(module.icon);

    return (
      <ul class="rail">
        {this.modules.map((module) => (
          <li key={module.id}>
            {withTooltip(
              tooltipTag(),
              module.label,
              isFolder(module)
                ? h(
                  menuButtonTag(),
                  {
                    class: 'rail-folder',
                    variant: 'subtle',
                    chevronless: true,
                    placement: 'right-start',
                    'aria-label': module.label,
                    'data-current': module.children.some((child) => child.id === active) ? '' : undefined,
                    items: module.children.map((child) => this.#menuItem(child, active)),
                  },
                  mark(module),
                )
                : (
                  <button
                    class="rail-item"
                    type="button"
                    aria-label={module.label}
                    aria-current={module.id === active ? 'page' : undefined}
                    onclick={() => this.#go(module.href)}
                  >
                    {mark(module)}
                  </button>
                ),
            )}
          </li>
        ))}
      </ul>
    );
  }

  // The title as the way home, before the breadcrumb: a button, on the app's start page the current page (text).
  #homeTitle(): VElement {
    return this.crumbs.length === 0
      ? <h1 class="title" aria-current="page">{this.heading}</h1>
      : (
        <h1 class="title">
          <button class="home" type="button" onclick={() => this.#go(this.homeHref)}>{this.heading}</button>
        </h1>
      );
  }

  #homeButton(home: string): VElement {
    return withTooltip(
      tooltipTag(),
      home,
      <button class="rail-home" type="button" aria-label={home} onclick={() => this.#go(this.homeHref)}>
        {iconOf(homeIcon)}
      </button>,
    );
  }

  // The title: text, or with a switcher a menu button of the apps, this one checked.
  #title(): VElement | null {
    const heading = this.heading;

    if (heading === '') {
      return null;
    }

    if (this.switcher.length === 0) {
      return <h1 class="title">{heading}</h1>;
    }

    const current = this.activeSwitcherItem;

    const items: MenuEntry[] = this.switcher.map((app) => ({
      label: app.label,
      ...(app.icon === undefined ? {} : { icon: app.icon }),
      kind: 'radio',
      checked: app.id === current,
      onSelect: () => this.#go(app.href),
    }));

    return (
      <h1 class="title">
        {h(menuButtonTag(), { class: 'switcher', variant: 'subtle', items }, heading)}
      </h1>
    );
  }

  // A module in the line: a button, or a folder's menu button (current while it holds the active module).
  #tab(module: AppFrameModule, active: string): VElement {
    if (isFolder(module)) {
      return h(
        menuButtonTag(),
        {
          class: 'tab-folder',
          variant: 'subtle',
          'data-current': module.children.some((child) => child.id === active) ? '' : undefined,
          items: module.children.map((child) => this.#menuItem(child, active)),
        },
        iconOf(module.icon),
        <span class="tab-label">{module.label}</span>,
      );
    }

    return (
      <button
        class="tab"
        type="button"
        aria-current={module.id === active ? 'page' : undefined}
        onclick={() => this.#go(module.href)}
      >
        {iconOf(module.icon)}
        <span class="tab-label">{module.label}</span>
      </button>
    );
  }

  #menuItem(link: AppFrameLink, active: string): MenuEntry {
    return {
      label: link.label,
      ...(link.icon === undefined ? {} : { icon: link.icon }),
      kind: 'radio',
      checked: link.id === active,
      onSelect: () => this.#go(link.href),
    };
  }

  // The modules of a narrow frame: one menu button (the current module's label, else "Modules"), a folder's links
  // under its label.
  #modulesMenu(active: string, label: string): VElement {
    const links = this.modules.flatMap((module) => (isFolder(module) ? module.children : [module]));
    const current = links.find((link) => link.id === active);

    const items: MenuEntry[] = this.modules.map((module) =>
      isFolder(module)
        ? { label: module.label, items: module.children.map((child) => this.#menuItem(child, active)) }
        : this.#menuItem(module, active)
    );

    return h(
      menuButtonTag(),
      { class: 'modules-menu', variant: 'subtle', 'aria-label': label, items },
      <span class="modules-icon" aria-hidden="true" />,
      <span class="modules-label">{current?.label ?? label}</span>,
    );
  }

  // The breadcrumb: this package's, "Home" (with a house before it; `null`: the title is in its place, before the
  // breadcrumb) before the app's crumbs; `titled`: `home` is the app's title, with the app's icon, if there is one. Its
  // `navigate` is the frame's (the same detail), and it opens a page nobody canceled itself. The app's slot
  // `crumb-<index>` is passed on to the entry's slot, its label the fallback.
  #breadcrumb(home: string | null, titled: boolean): VElement {
    const items = this.#breadcrumbItems(home, titled && this.#hasIcon ? undefined : homeIcon);

    return h(
      breadcrumbTag(),
      { class: 'crumbs', items, compact: this.#phone },
      titled ? <span key="home" class="home-crumb" slot="item-0">{this.#iconSlot()}{home}</span> : null,
      ...this.crumbs.map((crumb, index) => (
        <slot key={`crumb-${index}`} name={`crumb-${index}`} slot={`item-${home === null ? index : index + 1}`}>
          {crumb.label}
        </slot>
      )),
    );
  }

  // The same array while nothing of it changed: the breadcrumb renders only for a change.
  #breadcrumbItems(home: string | null, icon: string | undefined): readonly BreadcrumbItem[] {
    const { homeHref, crumbs } = this;
    const made = this.#items;

    if (made?.home !== home || made.icon !== icon || made.homeHref !== homeHref || made.crumbs !== crumbs) {
      const first = home === null ? [] : [{ label: home, href: homeHref, ...(icon === undefined ? {} : { icon }) }];

      this.#items = { home, icon, homeHref, crumbs, items: [...first, ...crumbs] };
    }

    return this.#items!.items;
  }

  // The app's close button: the frame only tells, the app (or what shows it) closes.
  #closeButton(text: ReturnType<typeof createLocalizer>): VElement {
    const label = text('appFrameClose', null);

    return withTooltip(
      tooltipTag(),
      label,
      h(
        buttonTag(),
        {
          class: 'step close',
          part: 'close',
          type: 'button',
          variant: 'subtle',
          'aria-label': label,
          onclick: () => this.dispatchEvent(new Event('close')),
        },
        <span class="step-icon" data-direction="close" aria-hidden="true" />,
      ),
    );
  }

  #stepButton(
    direction: 'back' | 'forward',
    step: AppFrameStep | null,
    text: ReturnType<typeof createLocalizer>,
  ): VElement {
    const plain = text(direction === 'back' ? 'appFrameBack' : 'appFrameForward', null);

    const label = step?.page === undefined
      ? plain
      : text(direction === 'back' ? 'appFrameBackTo' : 'appFrameForwardTo', { page: step.page });

    return withTooltip(
      tooltipTag(),
      label,
      h(
        buttonTag(),
        {
          class: 'step',
          type: 'button',
          variant: 'subtle',
          disabled: step === null,
          'aria-label': label,
          onclick: () => this.#step(direction),
        },
        <span class="step-icon" data-direction={direction} aria-hidden="true" />,
      ),
    );
  }
}
