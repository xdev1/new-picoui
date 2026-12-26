import type * as api from '../../api/elements/tabs/tabs-element.js';
import type { TabsAlign, TabsOrientation } from '../../index.js';
import { component, createHost } from '../shared/component.js';
import { REVEAL_REQUEST } from '../shared/reveal.js';
import { TabElement } from '../tab/tab-element.js';
import { TabPanelElement } from '../tab-panel/tab-panel-element.js';
import { tabsStyles } from './styles.js';
import { syncTabs } from './tab-channel.js';

export { TabsElement };

const orientations = ['horizontal', 'vertical'] as const satisfies readonly TabsOrientation[];

const aligns = ['start', 'end'] as const satisfies readonly TabsAlign[];

// Unique ids for the pairs of tabs and panels that have none.
let nextPair = 0;

/**
 * Tabs: its `TabElement` children make the tablist, its `TabPanelElement` children the panels, paired by their
 * `value`. One tab is selected (`value`, the first enabled tab while it names none) and only its panel shows; a
 * click or the arrow keys choose another (`change`). The ARIA tabs pattern: one tab stop, the arrow keys of the
 * orientation, Home and End, the panels linked to their tabs.
 *
 * The app registers the three classes under tags of its choice; the theme comes from the nearest
 * `AppRootElement`:
 * ```html
 * <app-tabs value="account" label="Settings">
 *   <app-tab value="account">Account</app-tab>
 *   <app-tab value="security">Security</app-tab>
 *   <app-tab-panel value="account">…</app-tab-panel>
 *   <app-tab-panel value="security">…</app-tab-panel>
 * </app-tabs>
 * ```
 */
class TabsElement extends component({
  props: {
    orientation: {
      type: String,
      default: 'horizontal' as TabsOrientation,
      check: (value) => orientations.includes(value),
      attr: { reflected: true },
    },
    tabAlign: {
      type: String,
      default: null as TabsAlign | null,
      check: (value) => aligns.includes(value),
      attr: { reflected: true },
    },
    label: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
  },
  styles: tabsStyles,
  observedAttributes: ['value'],
  events: {
    change: {
      type: Event,
    },
  },
}) implements api.TabsElement {
  readonly #host = createHost(this);

  readonly #tablist: HTMLElement;

  constructor() {
    super();

    this.#tablist = document.createElement('div');
    this.#tablist.className = 'tablist';
    this.#tablist.setAttribute('role', 'tablist');
    this.#tablist.setAttribute('part', 'tablist');

    const tabsSlot = document.createElement('slot');
    const panels = document.createElement('div');
    const panelsSlot = document.createElement('slot');

    panels.className = 'panels';
    panels.setAttribute('part', 'panels');
    panelsSlot.name = 'panel';
    tabsSlot.addEventListener('slotchange', () => this.#sync());
    panelsSlot.addEventListener('slotchange', () => this.#sync());
    this.#tablist.append(tabsSlot);
    panels.append(panelsSlot);
    // The host made the shadow root for the stylesheet.
    this.shadowRoot!.append(this.#tablist, panels);

    this.addEventListener('click', (event) => {
      const tab = this.#tabOf(event.target);

      if (tab !== undefined) {
        this.#pick(tab);
      }
    });

    this.addEventListener('keydown', (event) => this.#onKeyDown(event));
    this.addEventListener(REVEAL_REQUEST, (event) => this.#reveal(event));
    this.#host.addController({ hostUpdate: () => this.#sync() });
  }

  /**
   * The selected tab's value: the attribute's while it names a tab, else the first enabled tab's (the attribute stays,
   * so a tab that comes later, e.g. an element upgraded later, is still found). `''` without tabs.
   */
  get value(): string {
    return this.#selectedTab()?.value ?? '';
  }

  set value(value: string) {
    this.setAttribute('value', value);
  }

  /** Internal: a tab or a panel changed. */
  [syncTabs](): void {
    this.#sync();
  }

  // The tab the attribute names, else the first enabled one (no `change`: the user chose nothing).
  #selectedTab(): TabElement | undefined {
    const tabs = this.#tabs();
    const value = this.getAttribute('value');

    return tabs.find((tab) => tab.value === value) ?? tabs.find((tab) => !tab.disabled);
  }

  #tabs(): TabElement[] {
    return [...this.children].filter((child) => child instanceof TabElement);
  }

  #panels(): TabPanelElement[] {
    return [...this.children].filter((child) => child instanceof TabPanelElement);
  }

  // The tab of an event's target: one of this element's own (not of tabs nested in a panel).
  #tabOf(target: EventTarget | null): TabElement | undefined {
    let node = target instanceof Element ? target : null;

    while (node !== null && node.parentElement !== this) {
      node = node.parentElement;
    }

    return node instanceof TabElement ? node : undefined;
  }

  #sync(): void {
    const tabs = this.#tabs();
    const panels = this.#panels();
    const orientation = this.orientation;
    const label = this.label;

    this.dataset['align'] = this.tabAlign ?? (orientation === 'vertical' ? 'end' : 'start');
    this.#tablist.setAttribute('aria-orientation', orientation);

    if (label === '') {
      this.#tablist.removeAttribute('aria-label');
    } else {
      this.#tablist.setAttribute('aria-label', label);
    }

    const selected = this.#selectedTab();
    const tabStop = selected !== undefined && !selected.disabled ? selected : tabs.find((tab) => !tab.disabled);

    for (const tab of tabs) {
      const panel = panels.find((candidate) => candidate.value === tab.value);

      tab.setAttribute('aria-selected', String(tab === selected));
      tab.tabIndex = tab === tabStop ? 0 : -1;

      if (panel === undefined) {
        tab.removeAttribute('aria-controls');
        continue;
      }

      if (tab.id === '' || panel.id === '') {
        nextPair++;
        tab.id ||= `ui-tab-${nextPair}`;
        panel.id ||= `ui-tab-panel-${nextPair}`;
      }

      tab.setAttribute('aria-controls', panel.id);
      panel.setAttribute('aria-labelledby', tab.id);
    }

    for (const panel of panels) {
      panel.hidden = selected === undefined || panel.value !== selected.value;
    }
  }

  // Something in a panel asks to be shown (a form's first invalid field, before it takes the focus): its tab is
  // selected, like a choice of the user's, whose submit it follows. Tabs nested in a panel each show their own.
  #reveal(event: Event): void {
    const panel = this.#panels().find((candidate) => event.composedPath().includes(candidate));
    const tab = panel === undefined ? undefined : this.#tabs().find((candidate) => candidate.value === panel.value);

    if (tab !== undefined) {
      this.#pick(tab);
    }
  }

  #pick(tab: TabElement): void {
    if (tab.disabled || tab.value === this.value) {
      return;
    }

    this.value = tab.value;
    // At once, not at the batched render: the chosen tab is the tab stop when it takes the focus.
    this.#sync();
    this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  }

  // Only the keys on one of its own tabs: a field inside a panel keeps its own.
  #onKeyDown(event: KeyboardEvent): void {
    const tab = this.#tabOf(event.target);

    if (tab === undefined || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }

    const vertical = this.orientation === 'vertical';
    const rtl = getComputedStyle(this).direction === 'rtl';
    const forward = vertical ? 'ArrowDown' : rtl ? 'ArrowLeft' : 'ArrowRight';
    const backward = vertical ? 'ArrowUp' : rtl ? 'ArrowRight' : 'ArrowLeft';
    const enabled = this.#tabs().filter((candidate) => !candidate.disabled);
    const index = enabled.indexOf(tab);
    let next: TabElement | undefined;

    if (event.key === forward) {
      next = enabled[(index + 1) % enabled.length];
    } else if (event.key === backward) {
      next = enabled[(index - 1 + enabled.length) % enabled.length];
    } else if (event.key === 'Home') {
      next = enabled[0];
    } else if (event.key === 'End') {
      next = enabled.at(-1);
    }

    if (next === undefined) {
      return;
    }

    event.preventDefault();
    this.#pick(next);
    next.focus();
  }
}
