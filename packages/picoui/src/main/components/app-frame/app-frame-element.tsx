/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import type * as api from '../../api/elements/app-frame/app-frame-element.js';
import type {
  AppFrameCrumb,
  AppFrameFolder,
  AppFrameLink,
  AppFrameModule,
  AppFrameNavigateDetail,
  AppFrameStep,
  BreadcrumbItem,
  MenuEntry,
} from '../../index.js';
import { BreadcrumbElement } from '../breadcrumb/breadcrumb-element.js';
import { ButtonElement } from '../button/button-element.js';
import { MenuButtonElement } from '../menu-button/menu-button-element.js';
import { iconOf } from '../nav-tree/parts.js';
import { component, createHost } from '../shared/component.js';
import { homeIcon } from '../shared/home-icon.js';
import { createRegistry } from '../shared/registry.js';
import { createLocalizer } from '../shared/texts.js';
import { withTooltip } from '../shared/tooltip.js';
import type { VElement } from '../shared/vdom/types.js';
import { h } from '../shared/vdom/vdom.js';
import { TooltipElement } from '../tooltip/tooltip-element.js';
import { appFrameStyles } from './styles.js';

export { AppFrameElement };

const breadcrumbTag = createRegistry('app-frame-breadcrumb', () => class extends BreadcrumbElement {});
const buttonTag = createRegistry('app-frame-button', () => class extends ButtonElement {});
const menuButtonTag = createRegistry('app-frame-menu-button', () => class extends MenuButtonElement {});
const tooltipTag = createRegistry('app-frame-tooltip', () => class extends TooltipElement {});

const isFolder = (module: AppFrameModule): module is AppFrameFolder => 'children' in module;

/**
 * The frame of an app: its header, and the app's content (the default slot) below it. The header: one line with the
 * app's icon (the slot `icon`), its title (`heading`; a switcher with `switcher`), its modules as tabs (`modules`,
 * `active`; a menu in a narrow frame), the app's own content (the slot `end`) and Back and Forward (`back`,
 * `forward`); below it the breadcrumb ("Home", then `crumbs`).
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
  },
}) implements api.AppFrameElement {
  readonly #host = createHost(this, () => this.#render());

  // Whether the slot `icon` has content: its place only then.
  #hasIcon = false;

  // The breadcrumb's entries, and what they were made from.
  #items:
    | { home: string; homeHref: string; crumbs: readonly AppFrameCrumb[]; items: readonly BreadcrumbItem[] }
    | undefined;

  // Whether the header is a phone's (below `37.5em`): the breadcrumb is short then. The stylesheet's container query
  // decides (the header's bar is one row); the script only reads what it did, after each resize.
  #phone = false;

  readonly #resizes = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(() => {
    const bar = this.shadowRoot?.querySelector('.bar');
    const phone = bar != null && getComputedStyle(bar).display === 'flex';

    if (phone !== this.#phone) {
      this.#phone = phone;
      this.#host.requestUpdate();
    }
  });

  constructor() {
    super();

    this.#host.addController({
      hostConnected: () => this.#resizes?.observe(this),
      hostDisconnected: () => this.#resizes?.disconnect(),
    });
  }

  // Buttons, not links (no URL in the browser's status line): fires `navigate`; when nobody canceled it, the page
  // is opened by script.
  #go(href: string): void {
    const detail: AppFrameNavigateDetail = { href };

    if (this.dispatchEvent(new CustomEvent('navigate', { detail, bubbles: true, composed: true, cancelable: true }))) {
      window.location.assign(href);
    }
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

    return (
      <div class="frame">
        <header class="header" data-crumbs={this.crumbs.length > 0 && !this.hideBreadcrumb ? '' : undefined}>
          <div class="bar">
            <div class="line">
              <span class="tile" hidden={!this.#hasIcon} aria-hidden="true">
                <slot
                  name="icon"
                  onslotchange={(event: Event) => {
                    const filled = (event.target as HTMLSlotElement).assignedNodes().length > 0;

                    if (filled !== this.#hasIcon) {
                      this.#hasIcon = filled;
                      this.#host.requestUpdate();
                    }
                  }}
                />
              </span>
              {this.#title()}
              {this.modules.length === 0 ? null : (
                <nav class="modules" aria-label={text('appFrameModules', null)}>
                  <ul class="tabs">
                    {this.modules.map((module) => <li key={module.id}>{this.#tab(module, active)}</li>)}
                  </ul>
                  {this.#modulesMenu(active, text('appFrameModules', null))}
                </nav>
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
            </div>
            {this.hideBreadcrumb ? null : this.#breadcrumb(text('appFrameHome', null))}
          </div>
        </header>
        <div class="content">
          <slot />
        </div>
      </div>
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

  // The breadcrumb: this package's, "Home" (with a house before it) before the app's crumbs. Its `navigate` is the frame's (the same detail),
  // and it opens a page nobody canceled itself. The app's slot `crumb-<index>` is passed on to the entry's slot, its
  // label the fallback.
  #breadcrumb(home: string): VElement {
    const crumbs = this.crumbs;
    const items = this.#breadcrumbItems(home, this.homeHref, crumbs);

    return h(
      breadcrumbTag(),
      { class: 'crumbs', items, compact: this.#phone },
      ...crumbs.map((crumb, index) => (
        <slot key={`crumb-${index}`} name={`crumb-${index}`} slot={`item-${index + 1}`}>{crumb.label}</slot>
      )),
    );
  }

  // The same array while nothing of it changed: the breadcrumb renders only for a change.
  #breadcrumbItems(home: string, homeHref: string, crumbs: readonly AppFrameCrumb[]): readonly BreadcrumbItem[] {
    const made = this.#items;

    if (made?.home !== home || made.homeHref !== homeHref || made.crumbs !== crumbs) {
      this.#items = { home, homeHref, crumbs, items: [{ label: home, href: homeHref, icon: homeIcon }, ...crumbs] };
    }

    return this.#items!.items;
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
