import type { QuickSearchItem, TopBarAction } from 'picoui';
import 'picoui/button';
import 'picoui/quick-search';

import type { Translate } from './i18n.js';
import { icons } from './icons.js';

export type { Search };
export { createSearch };

type Search = {
  /** The dialog, which its key opens too. */
  readonly element: HTMLElement;
  /** The button that looks like a field, for the bar. */
  readonly box: HTMLElement;
  /** The same as an icon, where the bar has no room for the box. */
  readonly action: TopBarAction;
  /** What it finds, in the language of `t`. */
  readonly update: (items: readonly QuickSearchItem[], t: Translate) => void;
};

/** The search of the shell: picoui's quick search, and what opens it. `open` goes to a chosen entry's URL. */
function createSearch(open: (href: string) => void): Search {
  const element = document.createElement('ui-quick-search');
  const box = document.createElement('ui-button');
  const icon = document.createElement('span');
  const label = document.createElement('span');
  const keys = document.createElement('kbd');

  const show = () => {
    element.open = true;
  };

  element.className = 'shell__search';
  element.addEventListener('select', (event) => {
    event.preventDefault();

    if (event.detail.href !== undefined) {
      open(event.detail.href);
    }
  });

  icon.className = 'shell__search-icon';
  icon.style.maskImage = icons.search;
  label.className = 'shell__search-label';
  keys.className = 'shell__search-keys';
  box.className = 'shell__search-box';
  box.slot = 'end';
  box.type = 'button';
  box.append(icon, label, keys);
  box.addEventListener('click', show);

  const search = {
    element,
    box,
    action: { id: 'search', label: '', icon: icons.search, onSelect: show, pinned: true },
    update: (items: readonly QuickSearchItem[], t: Translate) => {
      element.items = items;
      label.textContent = t('search');
      keys.textContent = element.shortcutLabel;
      // Without the keys, which a screen reader would spell.
      box.ariaLabel = t('search');
      search.action = { ...search.action, label: t('search') };
    },
  };

  return search;
}
