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
import { component, createHost } from '../shared/component.js';
import { createRegistry } from '../shared/registry.js';
import { createLocalizer } from '../shared/texts.js';
import type { VElement } from '../shared/vdom/types.js';
import { h } from '../shared/vdom/vdom.js';
import { appFrameStyles } from './styles.js';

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
 */
class AppFrameElement extends component({
  description:
    'The frame of one app: its header (the icon, the title, the modules as tabs, Back and Forward, the breadcrumb) and the app\'s content below it.',
  props: {
    heading: {
      type: String,
      default: '',
      attr: { reflected: true },
      description: 'The app\'s title, after its icon; `\'\'`: none.',
    },
    active: {
      type: String,
      default: '',
      attr: { reflected: true },
      description: 'The id of the current module (a link, also one of a folder); `\'\'`: none.',
    },
    homeHref: {
      type: String,
      default: '/',
      attr: { reflected: true },
      description: 'Where "Home", the breadcrumb\'s first entry, leads.',
    },
    hideBreadcrumb: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
      description: 'No breadcrumb below the header\'s line: for an app without pages below its modules.',
    },
    modules: {
      type: Array,
      default: [] as readonly AppFrameModule[],
      description: 'The app\'s modules: tabs of the header\'s line; a folder is a tab with a menu.',
    },
    crumbs: {
      type: Array,
      default: [] as readonly AppFrameCrumb[],
      description: 'The breadcrumb after "Home"; the last one is the current page. `[]`: the app\'s start page.',
    },
    switcher: {
      type: Array,
      default: [] as readonly AppFrameLink[],
      description:
        'The other apps the title switches to, with this one (`activeSwitcherItem`); `[]`: the title is text.',
    },
    activeSwitcherItem: {
      type: String,
      default: '',
      attr: { reflected: true },
      description: 'The id of the switcher\'s entry of this app; `\'\'`: none.',
    },
    back: {
      type: Object,
      default: null as AppFrameStep | null,
      description:
        'Back in the history is possible (its `page` in the tooltip); `null`: not, the button is disabled. With `back` and `forward` both `null`, neither button.',
    },
    forward: {
      type: Object,
      default: null as AppFrameStep | null,
      description: 'Forward in the history is possible; `null`: not.',
    },
  },
  styles: appFrameStyles,
  slots: {
    '': 'The app\'s content, below the header; it fills the rest and scrolls itself.',
    'icon': 'The app\'s icon, in the accent before the title.',
    'end': 'At the end of the header\'s line, before Back and Forward (a user menu).',
    'crumb-<index>': 'In place of the label of the crumb at that index (a name that is loaded).',
  },
  events: {
    navigate: {
      type: CustomEvent<AppFrameNavigateDetail>,
      description:
        'The user chose a module, a crumb, "Home" or an entry of the switcher (`detail.href`); not canceled, it is opened by script.',
    },
    back: {
      type: Event,
      description: 'The user clicked Back; not canceled, a step back in the browser\'s history.',
    },
    forward: {
      type: Event,
      description: 'The user clicked Forward; not canceled, a step forward in the browser\'s history.',
    },
  },
}) {
  readonly #host = createHost(this, () => this.#render());

  // Whether the slot `icon` has content: its place only then.
  #hasIcon = false;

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
            {this.hideBreadcrumb ? null : (
              <nav class="crumbs" aria-label={text('appFrameBreadcrumb', null)}>
                <ol>
                  <li>{this.#crumb(text('appFrameHome', null), this.homeHref, this.crumbs.length === 0, undefined)}</li>
                  {this.crumbs.map((crumb, index) => (
                    <li>{this.#crumb(crumb.label, crumb.href, index === this.crumbs.length - 1, index)}</li>
                  ))}
                </ol>
              </nav>
            )}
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
