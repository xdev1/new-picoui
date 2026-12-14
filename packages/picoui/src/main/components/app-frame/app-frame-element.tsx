/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import type {
  AppFrameCrumb,
  AppFrameFolder,
  AppFrameLink,
  AppFrameModule,
  AppFrameNavigateDetail,
  AppFrameStep,
  MenuEntry,
} from '../../index.js';
import { ButtonElement } from '../button/button-element.js';
import { MenuButtonElement } from '../menu-button/menu-button-element.js';
import { iconOf } from '../nav-tree/parts.js';
import { createRegistry } from '../shared/registry.js';
import { createLocalizer } from '../shared/texts.js';
import { UiConfigLink } from '../shared/ui-config.js';
import type { VElement } from '../shared/vdom/types.js';
import { h, render } from '../shared/vdom/vdom.js';
import { appFrameStyleSheet } from './styles.js';

export { AppFrameElement };

const buttonTag = createRegistry('app-frame-button', () => class extends ButtonElement {});
const menuButtonTag = createRegistry('app-frame-menu-button', () => class extends MenuButtonElement {});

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
 *
 * @slot - The app's content, below the header; it fills the rest and scrolls itself.
 * @slot icon - The app's icon, on a tile in the accent before the title.
 * @slot end - At the end of the header's line, before Back and Forward (a user menu).
 * @slot crumb-<index> - In place of the label of the crumb at that index (a name that is loaded).
 * @customElement
 */
class AppFrameElement extends HTMLElement {
  static readonly observedAttributes = ['heading', 'active', 'home-href', 'active-switcher-item'];

  readonly #link: UiConfigLink;

  readonly #root: HTMLElement;

  #modules: readonly AppFrameModule[] = [];

  #crumbs: readonly AppFrameCrumb[] = [];

  #switcher: readonly AppFrameLink[] = [];

  #back: AppFrameStep | null = null;

  #forward: AppFrameStep | null = null;

  // Whether the slot `icon` has content: its tile only then.
  #hasIcon = false;

  #scheduled = false;

  constructor() {
    super();

    this.#link = new UiConfigLink({
      config: () => {
        this.shadowRoot!.adoptedStyleSheets = [appFrameStyleSheet(this.#link.theme)];
        this.#render();
      },
      texts: () => this.#render(),
    });

    const root = this.attachShadow({ mode: 'open' });

    root.adoptedStyleSheets = [appFrameStyleSheet(this.#link.theme)];
    this.#root = document.createElement('div');
    this.#root.style.display = 'contents';
    root.append(this.#root);

    for (const property of ['modules', 'crumbs', 'switcher', 'back', 'forward'] as const) {
      this.#upgradeProperty(property);
    }

    this.#render();
  }

  /** The app's title, after its icon; `''`: none. */
  get heading(): string {
    return this.getAttribute('heading') ?? '';
  }

  set heading(value: string) {
    this.setAttribute('heading', value);
  }

  /** The id of the current module (a link, also one of a folder); `''`: none. */
  get active(): string {
    return this.getAttribute('active') ?? '';
  }

  set active(value: string) {
    this.setAttribute('active', value);
  }

  /** Where "Home", the breadcrumb's first entry, leads (the attribute `home-href`); `/` by default. */
  get homeHref(): string {
    return this.getAttribute('home-href') ?? '/';
  }

  set homeHref(value: string) {
    this.setAttribute('home-href', value);
  }

  /** The app's modules: tabs of the header's line; a folder is a tab with a menu. */
  get modules(): readonly AppFrameModule[] {
    return this.#modules;
  }

  set modules(value: readonly AppFrameModule[]) {
    this.#modules = value;
    this.#schedule();
  }

  /** The breadcrumb after "Home"; the last one is the current page. `[]`: the app's start page. */
  get crumbs(): readonly AppFrameCrumb[] {
    return this.#crumbs;
  }

  set crumbs(value: readonly AppFrameCrumb[]) {
    this.#crumbs = value;
    this.#schedule();
  }

  /** The other apps the title switches to, with this one (`activeSwitcherItem`); `[]`: the title is text. */
  get switcher(): readonly AppFrameLink[] {
    return this.#switcher;
  }

  set switcher(value: readonly AppFrameLink[]) {
    this.#switcher = value;
    this.#schedule();
  }

  /** The id of the switcher's entry of this app (the attribute `active-switcher-item`); `''`: none. */
  get activeSwitcherItem(): string {
    return this.getAttribute('active-switcher-item') ?? '';
  }

  set activeSwitcherItem(value: string) {
    this.setAttribute('active-switcher-item', value);
  }

  /**
   * Back in the history is possible (its `page` in the tooltip); `null` (the default): not, the button is disabled.
   * With `back` and `forward` both `null`, the frame shows neither button.
   */
  get back(): AppFrameStep | null {
    return this.#back;
  }

  set back(value: AppFrameStep | null) {
    this.#back = value;
    this.#schedule();
  }

  /** Forward in the history is possible; `null` (the default): not. */
  get forward(): AppFrameStep | null {
    return this.#forward;
  }

  set forward(value: AppFrameStep | null) {
    this.#forward = value;
    this.#schedule();
  }

  connectedCallback(): void {
    this.#link.connect(this);
  }

  disconnectedCallback(): void {
    this.#link.disconnect();
  }

  attributeChangedCallback(): void {
    this.#schedule();
  }

  // A property set before the element was upgraded is an own property of the instance that hides our accessor.
  #upgradeProperty(property: string): void {
    if (Object.hasOwn(this, property)) {
      const value: unknown = Reflect.get(this, property);

      Reflect.deleteProperty(this, property);
      Reflect.set(this, property, value);
    }
  }

  // One render for the changes of a task's step (several properties set in a row).
  #schedule(): void {
    if (!this.#scheduled) {
      this.#scheduled = true;
      queueMicrotask(() => {
        this.#scheduled = false;
        this.#render();
      });
    }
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

  #render(): void {
    const text = createLocalizer(this.#link.i18n);
    const active = this.active;
    const steps = this.#back !== null || this.#forward !== null;

    render(
      <div class="frame">
        <header class="header" data-crumbs={this.#crumbs.length > 0 ? '' : undefined}>
          <div class="bar">
            <div class="line">
              <span class="tile" hidden={!this.#hasIcon} aria-hidden="true">
                <slot
                  name="icon"
                  onslotchange={(event: Event) => {
                    const filled = (event.target as HTMLSlotElement).assignedNodes().length > 0;

                    if (filled !== this.#hasIcon) {
                      this.#hasIcon = filled;
                      this.#render();
                    }
                  }}
                />
              </span>
              {this.#title()}
              {this.#modules.length === 0 ? null : (
                <nav class="modules" aria-label={text('appFrameModules', null)}>
                  <ul class="tabs">
                    {this.#modules.map((module) => <li key={module.id}>{this.#tab(module, active)}</li>)}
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
                    {this.#stepButton('back', this.#back, text)}
                    {this.#stepButton('forward', this.#forward, text)}
                  </div>
                )
                : null}
            </div>
            <nav class="crumbs" aria-label={text('appFrameBreadcrumb', null)}>
              <ol>
                <li>{this.#crumb(text('appFrameHome', null), this.homeHref, this.#crumbs.length === 0, undefined)}</li>
                {this.#crumbs.map((crumb, index) => (
                  <li>{this.#crumb(crumb.label, crumb.href, index === this.#crumbs.length - 1, index)}</li>
                ))}
              </ol>
            </nav>
          </div>
        </header>
        <div class="content">
          <slot />
        </div>
      </div>,
      this.#root,
    );
  }

  // The title: text, or with a switcher a menu button of the apps, this one checked.
  #title(): VElement | null {
    const heading = this.heading;

    if (heading === '') {
      return null;
    }

    if (this.#switcher.length === 0) {
      return <h1 class="title">{heading}</h1>;
    }

    const current = this.activeSwitcherItem;

    const items: MenuEntry[] = this.#switcher.map((app) => ({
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
        <span>{module.label}</span>,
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
        <span>{module.label}</span>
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
    const links = this.#modules.flatMap((module) => (isFolder(module) ? module.children : [module]));
    const current = links.find((link) => link.id === active);

    const items: MenuEntry[] = this.#modules.map((module) =>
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

  // A crumb: a button, the current page text. The app's slot `crumb-<index>` replaces its label.
  #crumb(label: string, href: string | undefined, current: boolean, index: number | undefined): VElement {
    const content = index === undefined ? label : <slot name={`crumb-${index}`}>{label}</slot>;

    return current || href === undefined
      ? <span class="crumb" aria-current={current ? 'page' : undefined}>{content}</span>
      : <button class="crumb" type="button" onclick={() => this.#go(href)}>{content}</button>;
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

    return h(
      buttonTag(),
      {
        class: 'step',
        type: 'button',
        variant: 'subtle',
        disabled: step === null,
        title: label,
        'aria-label': label,
        onclick: () => this.#step(direction),
      },
      <span class="step-icon" data-direction={direction} aria-hidden="true" />,
    );
  }
}
