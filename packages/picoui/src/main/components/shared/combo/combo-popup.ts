import { DEFAULT_THEME } from '../../../themes/default.js';
import { createLocalizer } from '../texts.js';
import { adoptSheet } from './placement.js';
import { getPopupTheme } from './popup-styles.js';
import type { Combo, ComboPopupConfig, ComboRender, ComboState } from './types.js';

export { comboPopup };

/**
 * The library's popup, a ready `render`: the listbox (a heading per group, a selection mark on the options), the
 * status line ("Loading…", "No matches", a failed load), its look from the theme. The client gives only an option's content
 * (`renderOption`, default its label), and keeps the field and the chips.
 */
function comboPopup<T>(config: ComboPopupConfig<T> = {}): ComboRender<T> {
  const { sheet, number } = getPopupTheme(config.theme ?? DEFAULT_THEME);

  return (state, combo) => {
    const popup = combo.popupContainer;

    adoptSheet(popup, sheet);
    popup.classList.add('combo-popup');
    popup.dataset['theme'] = String(number);
    const listbox = renderListbox(state, combo, config);
    const oldListbox = popup.querySelector(':scope > .combo-popup__listbox');
    const status = popup.querySelector<HTMLElement>(':scope > .combo-popup__status');

    // The status line stays (a live region is announced when its text changes, not when a new one appears); only the
    // listbox is new.
    if (oldListbox === null || status === null) {
      popup.replaceChildren(
        listbox,
        updateStatus(element('div', 'combo-popup__status', { role: 'status' }), state, config),
      );
    } else {
      oldListbox.replaceWith(listbox);
      updateStatus(status, state, config);
    }
  };
}

// The options, in groups where they have one; a pointer over an option highlights it, a click picks it.
function renderListbox<T>(state: ComboState<T>, combo: Combo<T>, config: ComboPopupConfig<T>): HTMLElement {
  const listbox = element('div', 'combo-popup__listbox', {
    id: state.listboxId,
    role: 'listbox',
    'aria-multiselectable': String(state.multiple),
  });

  let parent = listbox;
  let currentGroup: string | undefined;

  state.options.forEach((item, index) => {
    const group = state.getGroup(item);

    if (index === 0 || group !== currentGroup) {
      currentGroup = group;
      parent = listbox;

      if (group !== undefined) {
        const labelId = `${state.listboxId}-group-${index}`;
        const heading = element('div', 'combo-popup__group-label', { id: labelId });

        heading.textContent = group;
        parent = element('div', 'combo-popup__group', { role: 'group', 'aria-labelledby': labelId });
        parent.append(heading);
        listbox.append(parent);
      }
    }

    const option = element('div', 'combo-popup__option', {
      id: state.optionId(index),
      role: 'option',
      'aria-selected': String(state.isSelected(item)),
    });

    // The mark is drawn by the stylesheet; the content is the client's.
    const mark = element('span', 'combo-popup__selection-mark', { 'aria-hidden': 'true' });
    const content = element('span', 'combo-popup__option-content', {});

    content.append(config.renderOption?.(item) ?? state.getLabel(item));
    option.toggleAttribute('data-active', index === state.activeIndex);

    if (state.isDisabled(item)) {
      option.setAttribute('aria-disabled', 'true');
    }

    option.append(mark, content);
    option.addEventListener('pointermove', () => combo.highlight(index));
    option.addEventListener('click', () => combo.pick(index));
    parent.append(option);
  });

  listbox.hidden = state.options.length === 0;

  return listbox;
}

// A failed load, "Loading…" while there are no options yet, or "No matches" for typed text; hidden otherwise. The
// texts are read on each render; the text is set only when it changed (else it would be announced again).
function updateStatus<T>(status: HTMLElement, state: ComboState<T>, config: ComboPopupConfig<T>): HTMLElement {
  const text = createLocalizer(config.i18n);

  const next = state.error
    ? text('comboLoadError', null)
    : state.loading && state.options.length === 0
    ? text('comboLoading', null)
    : state.options.length === 0 && state.query.trim() !== ''
    ? text('comboNoMatches', null)
    : '';

  if (status.textContent !== next) {
    status.textContent = next;
  }

  status.hidden = next === '';

  return status;
}

function element(tag: string, className: string, attributes: Readonly<Record<string, string>>): HTMLElement {
  const result = document.createElement(tag);

  result.className = className;

  for (const [name, value] of Object.entries(attributes)) {
    result.setAttribute(name, value);
  }

  return result;
}
