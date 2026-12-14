import type { TabsAlign, TabsOrientation } from '../../index.js';
import { checkedValue, enumAttribute } from '../shared/attributes.js';
import { UiConfigLink } from '../shared/ui-config.js';
import { askUiConfig } from '../shared/ui-context.js';
import { constant } from '../shared/utils.js';
import { tabsStyleSheet } from './styles.js';
import { syncTabs } from './tab-channel.js';
import { TabElement } from './tab-element.js';
import { TabPanelElement } from './tab-panel-element.js';

export { TabsElement };

const ORIENTATIONS = constant(['horizontal', 'vertical'] as const satisfies readonly TabsOrientation[]);

const ALIGNS = constant(['start', 'end'] as const satisfies readonly TabsAlign[]);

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
class TabsElement extends HTMLElement {
  static readonly observedAttributes = ['value', 'orientation', 'tab-align', 'label'];

  readonly #link: UiConfigLink;

  readonly #tablist: HTMLElement;

  constructor() {
    super();

    this.#link = new UiConfigLink({ config: () => this.#configure(), texts: () => {} });

    const root = this.attachShadow({ mode: 'open' });

    root.adoptedStyleSheets = [tabsStyleSheet(this.#link.theme)];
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
    root.append(this.#tablist, panels);

    this.addEventListener('click', (event) => {
      const tab = this.#tabOf(event.target);

      if (tab !== undefined) {
        this.#pick(tab);
      }
    });

    this.addEventListener('keydown', (event) => this.#onKeyDown(event));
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

  /** `horizontal` (the default; also for a missing or invalid attribute): a row of tabs above the panel. */
  get orientation(): TabsOrientation {
    return enumAttribute(this.getAttribute('orientation'), ORIENTATIONS, 'horizontal');
  }

  set orientation(value: TabsOrientation) {
    this.setAttribute('orientation', checkedValue(value, ORIENTATIONS, 'orientation'));
  }

  /**
   * The side the tabs hug (the attribute `tab-align`): a row of tabs at its start or end, the labels of a column at
   * their start or end. `null` (no attribute, or an invalid one): `start` for a row, `end` for a column (next to the
   * panel).
   */
  get tabAlign(): TabsAlign | null {
    const value = this.getAttribute('tab-align');

    return ALIGNS.includes(value as TabsAlign) ? value as TabsAlign : null;
  }

  set tabAlign(value: TabsAlign | null) {
    if (value === null) {
      this.removeAttribute('tab-align');
    } else {
      this.setAttribute('tab-align', checkedValue(value, ALIGNS, 'tabAlign'));
    }
  }

  /** The tablist's name for a screen reader (e.g. `'Settings'`); `''` for none. */
  get label(): string {
    return this.getAttribute('label') ?? '';
  }

  set label(value: string) {
    this.setAttribute('label', value);
  }

  connectedCallback(): void {
    this.#link.connect(this);
    this.#sync();
  }

  disconnectedCallback(): void {
    this.#link.disconnect();
  }

  /** Internal: asks the provider again. */
  [askUiConfig](): void {
    this.#link.ask();
  }

  /** Internal: a tab or a panel changed. */
  [syncTabs](): void {
    this.#sync();
  }

  attributeChangedCallback(): void {
    this.#sync();
  }

  // A provider's new theme.
  #configure(): void {
    this.shadowRoot!.adoptedStyleSheets = [tabsStyleSheet(this.#link.theme)];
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

  #pick(tab: TabElement): void {
    if (tab.disabled || tab.value === this.value) {
      return;
    }

    this.value = tab.value;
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
